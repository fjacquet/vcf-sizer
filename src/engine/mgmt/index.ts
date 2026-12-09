// VCF 9.x Management Domain — public barrel + orchestrator
//
// P1 surface: types + sizing tables + profiles.
// P2 surface (this commit): adds calcManagementFull(config, wlds) — the
// full pipeline that consumes profiles + constants + appliances/storage/
// host-math/validation modules to produce a complete MgmtDomainResult.
//
// Reference: docs/superpowers/specs/2026-04-28-mgmt-domain-parity-design.md §5

export type {
  MgmtProfile,
  ApplianceSize,
  NsxEdgeSize,
  SspSize,
  SrmSize,
  CollectorSize,
  AnyApplianceSize,
  MgmtApplianceCategory,
  AutoApplianceCategory,
  ApplianceLineCategory,
  ApplianceSpec,
  ProfileEntry,
  ApplianceOverride,
  ValidatedSolutionsConfig,
  ManagementDomainConfig,
  ApplianceLine,
  MgmtDomainResult,
} from './types'

export {
  getApplianceSpec,
  SDDC_MANAGER_SPEC,
  FLEET_MANAGER_SPEC,
  VALIDATED_SOLUTIONS_SPECS,
} from './constants'

export {
  PROFILES,
  resolveProfileEntry,
} from './profiles'

// ─── Orchestrator (P2) ────────────────────────────────────────────────────

import { calcAppliances, calcValidatedSolutions } from './appliances'
import { calcWldOverhead } from './wldOverhead'
import { mgmtStorageDemand } from './storage'
import { perHostRequirements } from './hostMath'
import { validateMgmt } from './validation'
import { calcMinHostsForVsanEsa } from '../storage'
import { DEDICATED_MGMT_MIN_HOSTS, DEDICATED_MGMT_MIN_HOSTS_EXTERNAL } from './constants'
import type { ApplianceLine, ManagementDomainConfig, MgmtDomainResult, ValidatedSolutionsConfig, VcfVersion } from './types'
import type { WorkloadDomainConfig } from '../types'

// Dedicated-management PER-SITE minimum host floor, by storage type (Broadcom KB 392993 / 416270):
//   vSAN  → 4 hosts (vSAN is the storage layer; 4 single-site, 4 per site stretched)
//   FC/NFS → 2 hosts (external storage; only the vSphere-HA minimum, 2 per site stretched)
// This is PER SITE in every mode — stretch totals (8 vSAN / 4 FC) are 2 × the per-site floor,
// applied at the topology layer below (NOT duplicated again).
function perSiteFloor(isExternal: boolean): number {
  return isExternal ? DEDICATED_MGMT_MIN_HOSTS_EXTERNAL : DEDICATED_MGMT_MIN_HOSTS
}

const DEFAULT_VALIDATED_SOLUTIONS: ValidatedSolutionsConfig = {
  siteProtection: { included: false },
  ransomwareOnPrem: { included: false },
  ransomwareCloud: { included: false },
  crossCloudMobility: { included: false },
}

// File-local helper: sum totalCores + totalRamGB across all appliance lines
// whose category matches one of the provided categories. Used to populate
// the legacy (deprecated) flat fields on MgmtDomainResult — the canonical
// source remains the full `appliances` array.
function sumByCategory(
  lines: readonly ApplianceLine[],
  categories: readonly string[],
): { cores: number; ramGB: number } {
  const matching = lines.filter(l => categories.includes(l.category as string))
  return {
    cores: matching.reduce((s, l) => s + l.totalCores, 0),
    ramGB: matching.reduce((s, l) => s + l.totalRamGB, 0),
  }
}

/**
 * Run the full management-domain calculation pipeline.
 *
 * Steps (per spec §5):
 *   1-3. Resolve appliances (profile + overrides + HA fanout) + WLD overhead
 *        + validated solutions.
 *   4.   Sum totals (cores, RAM, disk).
 *   5.   Compute storage demand (FTT × reserve × growth).
 *   6.   Compute per-host requirements (N-1 model, dual oversubscription).
 *   7.   Compute recommendedHostCount = max(minHostsCpu, minHostsRam,
 *        minHostsStorage, deploymentFloor).
 *   8.   Run validation rules; attach warnings.
 */
export function calcManagementFull(
  config: ManagementDomainConfig,
  wlds: readonly WorkloadDomainConfig[],
  version: VcfVersion = '9.1',
): MgmtDomainResult {
  // The 9.1.2 workbook dropped the cloud ransomware and cross-cloud mobility
  // solutions: ignore them there (the stored values stay for a switch back to 9.1.0).
  const vs0 = config.validatedSolutions ?? DEFAULT_VALIDATED_SOLUTIONS
  const vs = version === '9.1.2'
    ? { ...vs0, ransomwareCloud: { included: false }, crossCloudMobility: { included: false } }
    : vs0
  config = { ...config, validatedSolutions: vs }

  // Step 1-3: appliance resolution
  const baseAppliances = calcAppliances(config, version)
  const validatedLines = calcValidatedSolutions(vs, config.deploymentMode)
  const appliances = [...baseAppliances, ...validatedLines]
  const wldOverhead = calcWldOverhead(wlds, version)

  // Step 4: totals
  const allLines = [...appliances, ...wldOverhead]
  const totalCores = allLines.reduce((s, l) => s + l.totalCores, 0)
  const totalRamGB = allLines.reduce((s, l) => s + l.totalRamGB, 0)
  const totalDiskGB = allLines.reduce((s, l) => s + l.totalDiskGB, 0)
  const totalSwapGB = totalRamGB

  // Step 5: storage demand
  const storage = mgmtStorageDemand({
    totalDiskGB,
    totalRamGB,
    storageType: config.storageType ?? 'vsan-esa',
    reservePct: config.reservePct ?? 30,
    growthPct: config.growthPct ?? 10,
  })

  // Step 6: per-host requirements (preliminary, with floor host count)
  const coresPerHost = config.coresPerSocket * config.socketsPerHost
  const ramPerHost = config.hostRamGB
  const perHost = perHostRequirements({
    totalCores,
    totalRamGB,
    storageDemandGB: storage.storageDemandGB,
    storageDemandTiB: storage.storageDemandTiB,
    hosts: 4,
    cpuOversubscription: config.cpuOversubscription ?? 2,
    ramOversubscription: config.ramOversubscription ?? 1,
    storageType: config.storageType ?? 'vsan-esa',
    coresPerHost,
    ramPerHost,
  })

  // Step 7: recommendedHostCount
  let minHostsForStorage = 0
  if ((config.storageType ?? 'vsan-esa') === 'vsan-esa') {
    // calcMinHostsForVsanEsa OWNS the RAID protection (÷ multiplier) and the 30%
    // safety slack — so it must receive the *logical* demand (demandBeforeFttTiB),
    // NOT storageDemandTiB (which pre-applies the 1.5× FTT factor and would double-
    // count protection). Pass 'simple' to get a PER-SITE count; the ×2 for stretch
    // happens exactly once at the topology layer below. This mirrors the workload
    // engine (src/engine/workload/index.ts), the working reference.
    minHostsForStorage = calcMinHostsForVsanEsa(
      config.hostStorageTiB,
      1,             // FTT level — mgmt domain default
      'raid5',       // RAID type — mgmt domain default
      false,         // dedup — mgmt domain default
      1,             // dedupRatio — mgmt domain default
      'simple',      // per-site; topology ×2 for stretch applied once below
      storage.demandBeforeFttTiB,
    )
  }
  // recommendedHostCount is PER SITE — a stretched cluster runs the full mgmt stack
  // independently at each site, so minHostsForCpu/Ram/Storage (derived from the full mgmt
  // load with oversubscription + N-1 host sizing) already represent one site's need. The
  // per-site floor is storage-type aware; the ×2 for stretch happens once, below.
  const isExternalStorage =
    (config.storageType ?? 'vsan-esa') === 'fc' || (config.storageType ?? 'vsan-esa') === 'nfs'
  const recommendedHostCount = Math.max(
    perHost.minHostsForCpu,
    perHost.minHostsForRam,
    minHostsForStorage,
    perSiteFloor(isExternalStorage),
  )

  // Recompute per-host using the actual recommended host count
  const perHostFinal = perHostRequirements({
    totalCores,
    totalRamGB,
    storageDemandGB: storage.storageDemandGB,
    storageDemandTiB: storage.storageDemandTiB,
    hosts: recommendedHostCount,
    cpuOversubscription: config.cpuOversubscription ?? 2,
    ramOversubscription: config.ramOversubscription ?? 1,
    storageType: config.storageType ?? 'vsan-esa',
  })

  // P5.5: per-site host counts in stretch mode — each site is procured as
  // an independent N-host cluster, so both halves equal recommendedHostCount.
  // Undefined for simple/HA modes (single-site).
  const isStretch = config.deploymentMode === 'stretch'
  const preferredSiteHosts = isStretch ? recommendedHostCount : undefined
  const secondarySiteHosts = isStretch ? recommendedHostCount : undefined
  // Grand total across both sites for stretch; single-site count otherwise. This is the
  // single authority for the dedicated mgmt host count (the store no longer recomputes it).
  const totalHosts = isStretch ? recommendedHostCount * 2 : recommendedHostCount

  // Build draft result, run validation
  const draft: MgmtDomainResult = {
    appliances,
    wldOverhead,
    totalCores,
    totalRamGB,
    totalDiskGB,
    totalSwapGB,
    perHostCores: perHostFinal.perHostCores,
    perHostRamGB: perHostFinal.perHostRamGB,
    perHostStorageGB: perHostFinal.perHostStorageGB,
    storageDemandTiB: storage.storageDemandTiB,
    minHostsForStorage,
    externalPoolRequiredTiB: perHostFinal.externalPoolRequiredTiB,
    recommendedHostCount,
    totalHosts,
    preferredSiteHosts,
    secondarySiteHosts,
    validationWarnings: [],
  }

  // Populate legacy flat fields (@deprecated; consumed by usePptxExport.ts
  // during the P3+ migration window). The full `appliances` array is the
  // canonical source — these are convenience aggregates summed from it.
  const vcenter = sumByCategory(draft.appliances, ['vcenter'])
  const sddc = sumByCategory(draft.appliances, ['sddcManager'])
  const nsx = sumByCategory(draft.appliances, ['nsxManager'])
  const ops = sumByCategory(draft.appliances, ['vrops', 'vropsCollector', 'fleetManager'])
  const automation = sumByCategory(draft.appliances, ['automation'])

  return {
    ...draft,
    vcenterCores: vcenter.cores,
    vcenterRamGB: vcenter.ramGB,
    sddcCores: sddc.cores,
    sddcRamGB: sddc.ramGB,
    nsxCores: nsx.cores,
    nsxRamGB: nsx.ramGB,
    opsCores: ops.cores,
    opsRamGB: ops.ramGB,
    automationCores: automation.cores,
    automationRamGB: automation.ramGB,
    validationWarnings: validateMgmt(config, draft),
  }
}
