// VCFMS worker tier sizing for VCF 9.1.2 (First Instance).
// Pure TypeScript — ZERO Vue imports (CALC-01).
// Source: workbook v1.9.1.200 "Static Reference Tables" R313-R398 and
// "Management Domain Sizing" J23:M23. Node count is driven by Day-N overhead
// (log management, real-time metrics) on top of a Day-0 baseline.
import type { DeploymentMode } from '../types'

export type VcfmsSize = 'small' | 'medium' | 'large'
export type VcfmsLogs = 'exclude' | 'small' | 'medium' | 'large'

export interface VcfmsWorkerInputs {
  mode: DeploymentMode
  size: VcfmsSize
  logs: VcfmsLogs
  logReplicas: number
  rtm: boolean
}

export interface VcfmsWorkerResult {
  nodeCount: number
  cpuPerNode: number
  ramPerNode: number
  totalDiskGB: number
}

// Per-node spec and tier disk by model/size (R341-R366, First Instance).
// The workbook offers Simple/Small only; Simple with another size uses Small.
const TIER = {
  simple: { cpu: 12, ram: 24, disk: 2900 },
  ha: {
    small:  { cpu: 10, ram: 16, disk: 2800 },
    medium: { cpu: 12, ram: 24, disk: 3300 },
    large:  { cpu: 16, ram: 32, disk: 4002 },
  },
}

// Day-0 baseline (CPU, RAM) already rounded up, by model/size (workbook C398/D398).
const DAY0 = {
  simple: { cpu: 9, ram: 14 },
  ha: { small: { cpu: 12, ram: 18 }, medium: { cpu: 19, ram: 29 }, large: { cpu: 29, ram: 51 } },
}

// Real-time metrics cost (R368-R376) and extra disk (E394 = 205).
const RTM = {
  simple: { cpu: 16, ram: 20 },
  ha: { small: { cpu: 16, ram: 20 }, medium: { cpu: 31, ram: 41 }, large: { cpu: 47, ram: 62 } },
}
const RTM_DISK_GB = 205

// Log management cost per replica (R378-R386) and disk per replica (R155-R157).
const LOGS = {
  small:  { cpu: 8,  ram: 16 },
  medium: { cpu: 16, ram: 32 },
  large:  { cpu: 32, ram: 64 },
}
const LOG_DISK_GB_PER_REPLICA = 575

export function calcVcfmsWorkers(i: VcfmsWorkerInputs): VcfmsWorkerResult {
  const simple = i.mode === 'simple'
  const size: VcfmsSize = simple ? 'small' : i.size
  const tier = simple ? TIER.simple : TIER.ha[size]
  const base = simple ? DAY0.simple : DAY0.ha[size]
  const rtm = simple ? RTM.simple : RTM.ha[size]

  const logsOn = i.logs !== 'exclude'
  const reps = logsOn ? i.logReplicas : 0
  const logCost = logsOn ? LOGS[i.logs as Exclude<VcfmsLogs, 'exclude'>] : { cpu: 0, ram: 0 }

  const cpuReq = base.cpu + reps * logCost.cpu + (i.rtm ? rtm.cpu : 0)
  const ramReq = base.ram + reps * logCost.ram + (i.rtm ? rtm.ram : 0)

  // Per-node override when log management is chosen (F393/G393).
  const cpuPerNode = logsOn ? (i.logs === 'small' ? 16 : 24) : tier.cpu
  const ramPerNode = logsOn ? (i.logs === 'small' ? 32 : 48) : tier.ram

  const need = Math.max(
    Math.ceil(ramReq / Math.max(1, ramPerNode - 8)),
    Math.ceil(cpuReq / Math.max(1, cpuPerNode - 4)),
  )
  let nodeCount: number
  if (!logsOn && !i.rtm) nodeCount = size === 'large' ? need + 1 : need
  else if (size === 'large') nodeCount = need
  else nodeCount = Math.max(simple ? 4 : 5, need)

  const totalDiskGB =
    tier.disk + reps * LOG_DISK_GB_PER_REPLICA + (i.rtm ? RTM_DISK_GB : 0)

  return { nodeCount, cpuPerNode, ramPerNode, totalDiskGB }
}
