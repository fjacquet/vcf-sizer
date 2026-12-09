// VCF 9.x Storage Engine — vSAN ESA + FC/NFS
// Pure TypeScript — ZERO Vue imports allowed in this file (CALC-01)
// Ported from raidy with Decimal.js substitution for all arithmetic (PITFALLS #1)
// vSAN ESA Adaptive RAID-5 thresholds from CONTEXT.md / PITFALLS #2

import Decimal from 'decimal.js'
import type { FttLevel, RaidType, DeploymentMode } from './types'

// ─── vSAN ESA Adaptive RAID-5 constants ────────────────────────────────────
// Source: Duncan Epping Yellow Bricks Jan 2024 ESA post + Broadcom KB 405876, 463825, 444255
// (6 hosts already use 4+1). The 9.1 workbook's ">=7" reading is not backed by these sources.
// CRITICAL: Use HOST COUNT threshold (not drive count — that was raidy's OSA approach)
// 3–5 hosts: 2+1 scheme (1.5× overhead)
// 6+ hosts:  4+1 scheme (1.25× overhead)

export const VSAN_LFS_OVERHEAD = 0.13 // LFS ~13% of usable data written (STOR-03)
export const VSAN_METADATA_PCT = 0.10 // Global metadata pool ~10% of raw cluster capacity
export const VSAN_SAFE_SLACK = 0.70 // Reserve 30% slack for performance; keep 70% net usable

// ─── vsanEsaRaidOverhead ───────────────────────────────────────────────────

interface RaidOverheadResult {
  multiplier: number
  scheme: string
  minHostsRequired: number
}

/**
 * Returns the vSAN ESA RAID overhead multiplier and scheme description.
 *
 * Uses the HOST-COUNT gate (from CONTEXT.md / REQUIREMENTS.md) NOT raidy's drive-count gate.
 * RAID-5 Adaptive:
 *   - 3–5 hosts: 2+1 scheme → multiplier 1.5 (FTT=1)
 *   - 6+ hosts:  4+1 scheme → multiplier 1.25 (FTT=1)
 */
export function vsanEsaRaidOverhead(
  hostCount: number,
  fttLevel: FttLevel,
  raidType: RaidType
): RaidOverheadResult {
  if (raidType === 'raid1') {
    // RAID-1 (mirroring): multiplier = FTT + 1
    // FTT=1: 2 copies → 2.0x (min 3 hosts)
    // FTT=2: 3 copies → 3.0x (min 5 hosts)
    if (fttLevel === 1) {
      return { multiplier: 2.0, scheme: 'RAID-1 FTT=1 (2 copies)', minHostsRequired: 3 }
    } else {
      return { multiplier: 3.0, scheme: 'RAID-1 FTT=2 (3 copies)', minHostsRequired: 5 }
    }
  }

  if (raidType === 'raid5') {
    // ESA Adaptive RAID-5: host count determines the scheme
    // 3–5 hosts → 2+1 (1.5x); 6+ hosts → 4+1 (1.25x)
    if (hostCount >= 6) {
      return { multiplier: 1.25, scheme: '4+1 (FTT=1 RAID-5)', minHostsRequired: 6 }
    } else {
      return { multiplier: 1.5, scheme: '2+1 (FTT=1 RAID-5)', minHostsRequired: 4 }
    }
  }

  if (raidType === 'raid6') {
    // RAID-6 (4+2): FTT=2 → 1.5x overhead (min 6 hosts)
    return { multiplier: 1.5, scheme: 'RAID-6 FTT=2 (4+2)', minHostsRequired: 6 }
  }

  // Fallback (should not reach here with correct type)
  return { multiplier: 2.0, scheme: 'Unknown RAID', minHostsRequired: 3 }
}

// ─── calcMinHostsForVsanEsa ────────────────────────────────────────────────

/**
 * Compute the minimum number of ESXi hosts required so that vSAN ESA
 * safeUsableCapacity >= workload storage demand.
 *
 * Formula per host (constant RAID multiplier M, dedup factor D, stretch S):
 *   usablePerHost = H × (0.87×D / M − 0.10) × 0.70 × S
 *   minHosts = ceil(workloadTiB / usablePerHost)
 *
 * For RAID-5 adaptive (multiplier changes at 6 hosts):
 *   1. Compute with 4+1 (M=1.25). If result ≥ 6, use it.
 *   2. Compute with 2+1 (M=1.5). If result ≤ 5, use it.
 *   3. Otherwise, use 6 (boundary: switching to 4+1 at 6 hosts satisfies demand).
 */
export function calcMinHostsForVsanEsa(
  hostStorageTiB: number,
  fttLevel: FttLevel,
  raidType: RaidType,
  dedupEnabled: boolean,
  dedupRatio: number,
  deploymentMode: DeploymentMode,
  workloadStorageTiB: number,
): number {
  if (workloadStorageTiB <= 0 || hostStorageTiB <= 0) return 0

  const D = new Decimal(dedupEnabled ? dedupRatio : 1)
  const S = new Decimal(deploymentMode === 'stretch' ? 0.5 : 1.0)
  const H = new Decimal(hostStorageTiB)
  const LFS = new Decimal(1).minus(VSAN_LFS_OVERHEAD) // 0.87
  const META = new Decimal(VSAN_METADATA_PCT) // 0.10
  const SLACK = new Decimal(VSAN_SAFE_SLACK) // 0.70
  const workload = new Decimal(workloadStorageTiB)

  function minHostsForMultiplier(mult: number): number {
    const M = new Decimal(mult)
    // usablePerHost = H × (LFS × D / M − META) × SLACK × S
    const usablePerHost = H.times(LFS.times(D).dividedBy(M).minus(META)).times(SLACK).times(S)
    if (usablePerHost.lte(0)) return 9999 // Can't satisfy with this config
    return Math.ceil(workload.dividedBy(usablePerHost).toNumber())
  }

  if (raidType !== 'raid5') {
    // Fixed multiplier — compute directly
    const { multiplier, minHostsRequired } = vsanEsaRaidOverhead(4, fttLevel, raidType)
    return Math.max(minHostsForMultiplier(multiplier), minHostsRequired)
  }

  // RAID-5 adaptive: multiplier changes at 6 hosts
  const minHosts_41 = minHostsForMultiplier(1.25) // 4+1 scheme (≥6 hosts)
  const minHosts_21 = minHostsForMultiplier(1.5)  // 2+1 scheme (<6 hosts)

  let result: number
  if (minHosts_41 >= 6) {
    result = minHosts_41 // Need ≥6 hosts anyway → better 4+1 scheme applies
  } else if (minHosts_21 <= 5) {
    result = minHosts_21 // ≤5 hosts suffice with 2+1 scheme
  } else {
    result = 6 // Cross boundary: 6 hosts with 4+1 is enough
  }
  return Math.max(result, 4) // RAID-5 always needs ≥4 hosts
}
