// VCF 9.x Management Domain — appliance resolution
// Pure TypeScript — ZERO Vue imports allowed in this file (CALC-01)
//
// Walks all 17 user-overridable categories: profile default → merge override
// → apply HA fanout (×3 for nsxManager/vrops/automation/vrli/vcfmsControl
//   in HA/Stretch; vcfmsWorker count: 9.1.0 size table, 9.1.2 calcVcfmsWorkers)
// → multiply per-node specs by nodeCount → emit ApplianceLine.
// Always-on: SDDC Manager + Fleet Manager.
// Validated solutions handled by calcValidatedSolutions().
//
// Reference: docs/superpowers/specs/2026-04-28-mgmt-domain-parity-design.md §5 steps 1 + 3

import {
  getApplianceSpec,
  SDDC_MANAGER_SPEC,
  FLEET_MANAGER_SPEC,
  VALIDATED_SOLUTIONS_SPECS,
  VCFMS_WORKER_NODES,
  VCFMS_WORKER_RUNTIME_DISK_GB,
} from './constants'
import { calcVcfmsWorkers } from './vcfmsWorkers'
import { resolveProfileEntry } from './profiles'
import type {
  ManagementDomainConfig,
  ApplianceLine,
  ApplianceLineCategory,
  MgmtApplianceCategory,
  ApplianceOverride,
  ProfileEntry,
  ApplianceSpec,
  ValidatedSolutionsConfig,
  SrmSize,
  VcfVersion,
} from './types'
import type { DeploymentMode } from '../types'

const HA_FANOUT_CATEGORIES: ReadonlySet<MgmtApplianceCategory> = new Set<MgmtApplianceCategory>([
  'nsxManager',
  'vrops',
  'automation',
  'vrli',
  // VCF Management Services control tier runs as a 3-node cluster under
  // HA/stretch, same fan-out pattern as NSX Manager/vROps.
  'vcfmsControl',
  'vcfmsWorker', // only for an explicit nodeCount override; the default is computed (vcfmsWorkerCount / calcVcfmsWorkers)
])

const ALL_CATEGORIES: readonly MgmtApplianceCategory[] = [
  'vcenter', 'nsxManager', 'nsxEdge', 'aviLb',
  'vrops', 'vropsCollector', 'vrli', 'vrni', 'vrniCollector',
  'automation', 'fleetManager', 'identityBroker', 'ssp',
  'vcfmsControl', 'vcfmsWorker', 'supervisor', 'licensingHub',
]

function applyHaFanout(
  category: MgmtApplianceCategory,
  baseNodeCount: number,
  mode: DeploymentMode,
): number {
  if (HA_FANOUT_CATEGORIES.has(category) && (mode === 'ha' || mode === 'stretch')) {
    return baseNodeCount * 3
  }
  return baseNodeCount
}

// Workbook "Management Domain Sizing" J21: Simple = 3 workers; HA/stretch by size.
function vcfmsWorkerCount(size: string, mode: DeploymentMode): number {
  if (mode === 'simple') return 3
  return VCFMS_WORKER_NODES[size] ?? 3
}

function mergeOverride(base: ProfileEntry, ovr: ApplianceOverride | undefined): ProfileEntry {
  if (!ovr) return base
  return {
    included: ovr.included ?? base.included,
    size: ovr.size ?? base.size,
    nodeCount: ovr.nodeCount ?? base.nodeCount,
  }
}

function buildLine(
  category: ApplianceLineCategory,
  spec: ApplianceSpec,
  nodeCount: number,
  source: ApplianceLine['source'],
): ApplianceLine {
  return {
    category,
    nodeCount,
    cores: spec.cores,
    ramGB: spec.ramGB,
    diskGB: spec.diskGB,
    totalCores: spec.cores * nodeCount,
    totalRamGB: spec.ramGB * nodeCount,
    totalDiskGB: spec.diskGB * nodeCount,
    source,
  }
}

export function calcAppliances(config: ManagementDomainConfig, version: VcfVersion = '9.1'): ApplianceLine[] {
  const profile = config.profile ?? 'standard'
  const mode = config.deploymentMode
  const overrides = config.overrides ?? {}

  const lines: ApplianceLine[] = []

  // Always-on: SDDC Manager
  lines.push(buildLine('sddcManager', SDDC_MANAGER_SPEC, 1, 'profile'))

  // 17 user-overridable categories. Fleet Manager is special (no size variants).
  for (const category of ALL_CATEGORIES) {
    const base = resolveProfileEntry(profile, category)
    const ovr = overrides[category]
    const merged = mergeOverride(base, ovr)
    if (!merged.included) continue
    // 9.1.2: log management runs on the VCFMS workers, there is no vrli appliance.
    if (version === '9.1.2' && category === 'vrli') continue
    // Supervisor and Licensing Hub exist only in the 9.1.2 workbook.
    if (version !== '9.1.2' && (category === 'supervisor' || category === 'licensingHub')) continue

    // Fleet Manager is a singleton — skip HA fanout (MGMT-04 invariant).
    // An explicit worker nodeCount override is a base count, fanned out like other tiers.
    const w912 = version === '9.1.2' && category === 'vcfmsWorker'
      ? calcVcfmsWorkers({
          mode, size: merged.size as 'small' | 'medium' | 'large',
          logs: config.vcfmsLogs ?? 'exclude', logReplicas: config.vcfmsLogReplicas ?? 3,
          rtm: config.vcfmsRtm ?? false,
        })
      : undefined
    const nodeCount = category === 'fleetManager'
      ? merged.nodeCount
      : category === 'licensingHub'
        ? 1   // single fixed appliance; ignore a nodeCount from a hand-made link
      : category === 'supervisor'
        ? (merged.nodeCount >= 2 ? 3 : 1)   // workbook offers 1 or 3 only; no HA fan-out
      : category === 'vcfmsWorker' && ovr?.nodeCount === undefined
        ? (w912?.nodeCount ?? vcfmsWorkerCount(merged.size, mode))
        : applyHaFanout(category, merged.nodeCount, mode)
    const wasOverridden = ovr !== undefined && Object.keys(ovr).length > 0

    if (category === 'fleetManager') {
      lines.push(buildLine(category, FLEET_MANAGER_SPEC, nodeCount, wasOverridden ? 'override' : 'profile'))
      continue
    }

    const spec = getApplianceSpec(category, merged.size, version)
    const line = buildLine(category, spec, nodeCount, wasOverridden ? 'override' : 'profile')
    if (w912) {
      // Workbook M23 is the whole tier's disk; per-node CPU/RAM come from the 9.1.2 tables.
      line.cores = w912.cpuPerNode; line.ramGB = w912.ramPerNode
      line.totalCores = w912.cpuPerNode * nodeCount
      line.totalRamGB = w912.ramPerNode * nodeCount
      line.totalDiskGB = w912.totalDiskGB
      lines.push(line)
      continue
    }
    // Worker runtime data volume sits on top of the per-node reference disk.
    if (category === 'vcfmsWorker') line.totalDiskGB += VCFMS_WORKER_RUNTIME_DISK_GB[merged.size] ?? 0
    lines.push(line)
  }

  return lines
}

export function calcValidatedSolutions(
  config: ValidatedSolutionsConfig,
  _mode: DeploymentMode,
): ApplianceLine[] {
  const lines: ApplianceLine[] = []

  if (config.siteProtection.included) {
    const size: SrmSize = config.siteProtection.mgmtSize ?? 'standard'
    const spec = VALIDATED_SOLUTIONS_SPECS.siteProtection[size]
    lines.push(buildLine('siteRecovery', spec, 1, 'validated-solution'))
  }
  if (config.ransomwareOnPrem.included) {
    lines.push(buildLine('ransomwareOnPrem', VALIDATED_SOLUTIONS_SPECS.ransomwareOnPrem, 1, 'validated-solution'))
  }
  if (config.ransomwareCloud.included) {
    lines.push(buildLine('ransomwareCloud', VALIDATED_SOLUTIONS_SPECS.ransomwareCloud, 1, 'validated-solution'))
  }
  if (config.crossCloudMobility.included) {
    lines.push(buildLine('crossCloudMobility', VALIDATED_SOLUTIONS_SPECS.crossCloudMobility, 1, 'validated-solution'))
  }

  return lines
}
