import { describe, it, expect } from 'vitest'
import { calcVcfmsWorkers } from './vcfmsWorkers'
import { VCFMS_WORKER_GOLDEN } from './vcfmsWorkers.golden'

describe('calcVcfmsWorkers — 9.1.2 golden scenarios (workbook recalculation)', () => {
  for (const g of VCFMS_WORKER_GOLDEN) {
    const name = `${g.mode}/${g.size} logs=${g.logs}x${g.logReplicas} rtm=${g.rtm}`
    it(name, () => {
      const r = calcVcfmsWorkers({
        mode: g.mode, size: g.size, logs: g.logs, logReplicas: g.logReplicas, rtm: g.rtm,
      })
      expect(r.nodeCount).toBe(g.nodes)
      expect(r.cpuPerNode * r.nodeCount).toBe(g.totalCores)
      expect(r.ramPerNode * r.nodeCount).toBe(g.totalRamGB)
      expect(r.totalDiskGB).toBe(g.totalDiskGB)
    })
  }

  it('stretch behaves as HA; Simple with Medium/Large uses Small (workbook offers Simple/Small only)', () => {
    const ha = calcVcfmsWorkers({ mode: 'ha', size: 'medium', logs: 'exclude', logReplicas: 0, rtm: false })
    expect(calcVcfmsWorkers({ mode: 'stretch', size: 'medium', logs: 'exclude', logReplicas: 0, rtm: false })).toEqual(ha)
    const simpleSmall = calcVcfmsWorkers({ mode: 'simple', size: 'small', logs: 'exclude', logReplicas: 0, rtm: false })
    expect(calcVcfmsWorkers({ mode: 'simple', size: 'large', logs: 'exclude', logReplicas: 0, rtm: false })).toEqual(simpleSmall)
  })
})
