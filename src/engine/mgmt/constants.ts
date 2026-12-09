// VCF 9.x Management Domain — Frozen sizing tables
// Pure TypeScript — ZERO Vue imports allowed in this file (CALC-01)
//
// All values sourced from VMware's VCF 9.1 Planning and Preparation Workbook,
// "Static Reference Tables" sheet, rows 8–306 (current as of 2026-05-25).
// Reference: docs/vcf-9.1-planning-and-preparation-workbook.xlsx

import type { ApplianceSpec, MgmtApplianceCategory, VcfVersion } from './types'

export const VCF_VERSIONS: readonly VcfVersion[] = ['9.1', '9.1.2']

// ─── Sized appliance tables ───────────────────────────────────────────────

// vCenter disk uses the 9.1 "Default" storage tier (workbook rows R49–R61).
const VCENTER: Record<string, ApplianceSpec> = {
  tiny:   { cores: 2,  ramGB: 14, diskGB: 604 },
  small:  { cores: 4,  ramGB: 21, diskGB: 694 },
  medium: { cores: 8,  ramGB: 30, diskGB: 858 },
  large:  { cores: 16, ramGB: 39, diskGB: 1158 },
  xlarge: { cores: 24, ramGB: 58, diskGB: 1783 },
}

// 9.1 adds Extra_Small (tiny) and Small NSX Manager sizes (workbook rows R65–R81).
const NSX_MANAGER: Record<string, ApplianceSpec> = {
  tiny:   { cores: 2,  ramGB: 8,  diskGB: 300 },
  small:  { cores: 4,  ramGB: 16, diskGB: 300 },
  medium: { cores: 6,  ramGB: 24, diskGB: 300 },
  large:  { cores: 12, ramGB: 48, diskGB: 300 },
  xlarge: { cores: 24, ramGB: 96, diskGB: 400 },
}

const NSX_EDGE: Record<string, ApplianceSpec> = {
  small:  { cores: 2,  ramGB: 4,  diskGB: 200 },
  medium: { cores: 4,  ramGB: 8,  diskGB: 200 },
  large:  { cores: 8,  ramGB: 32, diskGB: 200 },
  xlarge: { cores: 16, ramGB: 64, diskGB: 200 },
}

const AVI_LB: Record<string, ApplianceSpec> = {
  small:  { cores: 6,  ramGB: 32, diskGB: 512 },
  large:  { cores: 16, ramGB: 48, diskGB: 1400 },
  xlarge: { cores: 16, ramGB: 64, diskGB: 1750 },
}

// 9.1 adds an Extra Small (tiny) VCF Operations size (workbook rows R149–R165).
const VROPS: Record<string, ApplianceSpec> = {
  tiny:   { cores: 2,  ramGB: 8,  diskGB: 274 },
  small:  { cores: 4,  ramGB: 16, diskGB: 274 },
  medium: { cores: 8,  ramGB: 32, diskGB: 274 },
  large:  { cores: 16, ramGB: 48, diskGB: 274 },
  xlarge: { cores: 24, ramGB: 128, diskGB: 274 },
}

const VROPS_COLLECTOR: Record<string, ApplianceSpec> = {
  small:    { cores: 4, ramGB: 16, diskGB: 264 },
  standard: { cores: 8, ramGB: 48, diskGB: 264 },
}

// 9.1 raises vRLI CPU/RAM and disk (workbook rows R136–R147).
const VRLI: Record<string, ApplianceSpec> = {
  small:  { cores: 8,  ramGB: 16, diskGB: 575 },
  medium: { cores: 12, ramGB: 24, diskGB: 575 },
  large:  { cores: 16, ramGB: 32, diskGB: 575 },
}

const VRNI: Record<string, ApplianceSpec> = {
  small:  { cores: 4,  ramGB: 16, diskGB: 1024 },
  medium: { cores: 8,  ramGB: 32, diskGB: 1024 },
  large:  { cores: 12, ramGB: 48, diskGB: 1024 },
  xlarge: { cores: 16, ramGB: 64, diskGB: 1024 },
}

const VRNI_COLLECTOR: Record<string, ApplianceSpec> = {
  small:  { cores: 2, ramGB: 4,  diskGB: 250 },
  medium: { cores: 4, ramGB: 12, diskGB: 250 },
  large:  { cores: 8, ramGB: 16, diskGB: 250 },
}

// 9.1 raises VCF Automation small disk to 717 GB (workbook rows R125–R135).
const AUTOMATION: Record<string, ApplianceSpec> = {
  small:  { cores: 24, ramGB: 96,  diskGB: 717 },
  medium: { cores: 24, ramGB: 96,  diskGB: 334 },
  large:  { cores: 32, ramGB: 128, diskGB: 430 },
}

// 9.1 substantially shrinks Identity Broker (workbook rows R109–R123).
const IDENTITY_BROKER: Record<string, ApplianceSpec> = {
  small:    { cores: 2, ramGB: 4, diskGB: 10 },
  medium:   { cores: 2, ramGB: 4, diskGB: 10 },
  large:    { cores: 4, ramGB: 8, diskGB: 20 },
}

const SSP: Record<string, ApplianceSpec> = {
  medium: { cores: 112, ramGB: 414, diskGB: 4096 },
  large:  { cores: 160, ramGB: 606, diskGB: 5120 },
  xlarge: { cores: 192, ramGB: 734, diskGB: 6656 },
}

// VCF Management Services (vcfms) — NEW in 9.1. The runtime is counted as two
// node tiers: control-plane nodes and worker nodes. Workbook "Static Reference
// Tables" rows R276–R306. Per-node disk is the reference-table value (100 GB);
// the worker runtime data volume (First Instance, "Management Domain Sizing"
// M21) is added at the line level in appliances.ts, not per node.
const VCFMS_CONTROL: Record<string, ApplianceSpec> = {
  small:  { cores: 4, ramGB: 10, diskGB: 100 },
  medium: { cores: 4, ramGB: 10, diskGB: 100 },
  large:  { cores: 8, ramGB: 14, diskGB: 100 },
}

const VCFMS_WORKER: Record<string, ApplianceSpec> = {
  small:  { cores: 12, ramGB: 24, diskGB: 100 },
  medium: { cores: 24, ramGB: 48, diskGB: 100 },
  large:  { cores: 24, ramGB: 48, diskGB: 100 },
}

// Worker node count in HA/stretch, by size (workbook R292-R294). Simple = 3.
export const VCFMS_WORKER_NODES: Record<string, number> = { small: 3, medium: 3, large: 4 }

// Extra runtime data volume for the whole worker tier, First Instance (workbook M21).
export const VCFMS_WORKER_RUNTIME_DISK_GB: Record<string, number> = { small: 2600, medium: 3000, large: 3702 }

// 9.1.2 only. Supervisor: workbook "Static Reference Tables" R399-R416 (CPU, RAM, disk 48 GB).
const SUPERVISOR: Record<string, ApplianceSpec> = {
  tiny:   { cores: 2,  ramGB: 8,  diskGB: 48 },
  small:  { cores: 4,  ramGB: 16, diskGB: 48 },
  medium: { cores: 8,  ramGB: 24, diskGB: 48 },
  large:  { cores: 16, ramGB: 32, diskGB: 48 },
  xlarge: { cores: 32, ramGB: 64, diskGB: 48 },
}
// vDefend and AVI Licensing Hub: one fixed spec (R309-R312, "SSP License").
const LICENSING_HUB: Record<string, ApplianceSpec> = {
  medium: { cores: 6, ramGB: 12, diskGB: 256 },
}

// ─── Always-on appliances (no size variants) ──────────────────────────────

export const SDDC_MANAGER_SPEC: ApplianceSpec = { cores: 4, ramGB: 16, diskGB: 914 }
export const FLEET_MANAGER_SPEC: ApplianceSpec = { cores: 4, ramGB: 12, diskGB: 194 }

// ─── Validated solution specs ─────────────────────────────────────────────

export const VALIDATED_SOLUTIONS_SPECS = {
  siteProtection: {
    light:    { cores: 2, ramGB: 8,  diskGB: 20  } as ApplianceSpec,
    standard: { cores: 8, ramGB: 24, diskGB: 800 } as ApplianceSpec,
  },
  // On-prem ransomware recovery is the HVM (Health/Validation Manager) appliance.
  // Workbook rows R196–R198 (Static Reference Tables): 24 cores / 800 GB RAM /
  // no fixed disk allocation (storage sized dynamically via the protected workload).
  // diskGB is 0 by design — not a TODO.
  ransomwareOnPrem:   { cores: 24, ramGB: 800, diskGB: 0 } as ApplianceSpec,
  ransomwareCloud:    { cores: 8,  ramGB: 12,  diskGB: 100 } as ApplianceSpec,
  crossCloudMobility: { cores: 4,  ramGB: 12,  diskGB: 65 } as ApplianceSpec,
} as const

// ─── Lookup ──────────────────────────────────────────────────────────────
//
// fleetManager is intentionally absent from TABLES — Fleet Manager has no
// size variants. Callers needing its spec should import FLEET_MANAGER_SPEC
// directly. Calling getApplianceSpec('fleetManager', ...) throws.

const TABLES: Partial<Record<MgmtApplianceCategory, Record<string, ApplianceSpec>>> = {
  vcenter: VCENTER,
  nsxManager: NSX_MANAGER,
  nsxEdge: NSX_EDGE,
  aviLb: AVI_LB,
  vrops: VROPS,
  vropsCollector: VROPS_COLLECTOR,
  vrli: VRLI,
  vrni: VRNI,
  vrniCollector: VRNI_COLLECTOR,
  automation: AUTOMATION,
  identityBroker: IDENTITY_BROKER,
  ssp: SSP,
  vcfmsControl: VCFMS_CONTROL,
  vcfmsWorker: VCFMS_WORKER,
  supervisor: SUPERVISOR,
  licensingHub: LICENSING_HUB,
}

// ─── 9.1.2 overrides ──────────────────────────────────────────────────────
// Only the values that differ from 9.1.0. Source: VCF 9.1.1/9.1.2 workbook
// (v1.9.1.200), "Static Reference Tables": vCenter disk R49–R73, Automation
// disk R143–R145, Operations for networks disk R223–R227, SSP R270–R280.
const V912_OVERRIDES: Partial<Record<MgmtApplianceCategory, Record<string, Partial<ApplianceSpec>>>> = {
  vcenter: {
    tiny:   { diskGB: 619 },
    small:  { diskGB: 734 },
    medium: { diskGB: 933 },
    large:  { diskGB: 1383 },
    xlarge: { diskGB: 2308 },
  },
  automation: {
    small:  { diskGB: 600 },
    medium: { diskGB: 900 },
    large:  { diskGB: 1200 },
  },
  vrni: {
    large:  { diskGB: 2048 },
    xlarge: { diskGB: 2048 },
  },
  ssp: {
    medium: { cores: 64,  ramGB: 222, diskGB: 3260 },
    large:  { cores: 96,  ramGB: 350, diskGB: 3600 },
    xlarge: { cores: 160, ramGB: 606, diskGB: 6120 },
  },
}

/** True only for a category with a size table that owns `size` (false for fleetManager/unknown). */
export function isValidApplianceSize(category: string, size: string): boolean {
  const table = (TABLES as Record<string, Record<string, ApplianceSpec> | undefined>)[category]
  return !!table && Object.prototype.hasOwnProperty.call(table, size)
}

/**
 * Look up the {cores, ramGB, diskGB} spec for a given (category, size).
 *
 * Throws on unknown category or unknown size — sizes vary per category
 * (NSX Edge has no `tiny`; vROps Collector uses `standard` not `medium`),
 * so the caller is responsible for passing a size valid for the category.
 *
 * Fleet Manager and SDDC Manager have no size variants; use the exported
 * FLEET_MANAGER_SPEC / SDDC_MANAGER_SPEC constants directly.
 */
export function getApplianceSpec(
  category: MgmtApplianceCategory,
  size: string,
  version: VcfVersion = '9.1',
): ApplianceSpec {
  if (category === 'fleetManager') {
    throw new Error(`fleetManager has no size variants — import FLEET_MANAGER_SPEC directly`)
  }
  const table = TABLES[category]
  if (!table) {
    throw new Error(`unknown mgmt appliance category: ${category}`)
  }
  const spec = table[size]
  if (!spec) {
    throw new Error(`unknown size '${size}' for mgmt appliance '${category}'`)
  }
  const override = version === '9.1.2' ? V912_OVERRIDES[category]?.[size] : undefined
  return override ? { ...spec, ...override } : spec
}

// Dedicated management cluster minimum hosts per site-set (Broadcom KB 392993 vSAN / KB 416270 FC-NFS — ARCH-01)
export const DEDICATED_MGMT_MIN_HOSTS = 4
export const DEDICATED_MGMT_MIN_HOSTS_EXTERNAL = 2
