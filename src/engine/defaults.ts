// src/engine/defaults.ts
// Pure TypeScript factory functions — CALC-01 compliant (zero Vue imports)

import type { WorkloadDomainConfig, ManagementDomainConfig } from './types'

/** Hard caps shared by the store and the shared-link schema, so the app never produces what its own schema rejects. */
export const MAX_WORKLOAD_DOMAINS = 50
export const MAX_DOMAIN_NAME_LENGTH = 64

export function createDefaultWorkloadDomain(index: number): WorkloadDomainConfig {
  return {
    id: crypto.randomUUID(),
    name: `WLD-${index + 1}`,
    coresPerSocket: 16,
    socketsPerHost: 2,
    hostRamGB: 512,
    hostStorageTiB: 3.84,
    externalStorageUsableTiB: 100,
    nvmeTieringEnabled: false,
    activeMemoryPct: 50,
    vmCount: 100,
    avgVcpuPerVm: 4,
    avgVramGbPerVm: 8,
    avgStorageGbPerVm: 100,
    cpuOvercommitRatio: 4,
    ramOvercommitRatio: 1,
    gpuVmCount: 0,
    vgpuMemoryGB: 16,
    hostFailuresToTolerate: 1,
    storageType: 'vsan-esa',
    fttLevel: 1,
    raidType: 'raid5',
    dedupEnabled: false,
    dedupRatio: 2,
    vsanMaxProfile: 'med',
    vsanMaxStorageNodes: 4,
    networkSpeedGbE: 25,
    deploymentMode: 'ha',
  }
}

export function createDefaultManagementDomain(): ManagementDomainConfig {
  return {
    coresPerSocket: 16,
    socketsPerHost: 2,
    hostRamGB: 512,
    hostStorageTiB: 3.84,
    deploymentMode: 'ha',
    storageType: 'vsan-esa',
    profile: 'standard',
    cpuOversubscription: 2,
    ramOversubscription: 1,
    reservePct: 30,
    growthPct: 10,
    overrides: {},
    validatedSolutions: {
      siteProtection: { included: false },
      ransomwareOnPrem: { included: false },
      ransomwareCloud: { included: false },
      crossCloudMobility: { included: false },
    },
  }
}
