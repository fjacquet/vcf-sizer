import { describe, it, expect } from 'vitest'
import { vcfmsExportRows } from './vcfmsExportRows'

const t = (k: string) => k

describe('vcfmsExportRows', () => {
  it('lists nothing for 9.1.0', () => {
    expect(vcfmsExportRows({ vcfmsLogs: 'medium' }, '9.1', t)).toEqual([])
  })

  it('shows logs off and RTM off by default in 9.1.2, without replicas', () => {
    expect(vcfmsExportRows({}, '9.1.2', t)).toEqual([
      { label: 'export.vcfmsLogs', value: 'mgmt.vcfmsOverhead.logsOff' },
      { label: 'export.vcfmsRtm', value: 'export.no' },
    ])
  })

  it('shows size, replicas and RTM when chosen', () => {
    expect(vcfmsExportRows({ vcfmsLogs: 'large', vcfmsLogReplicas: 5, vcfmsRtm: true }, '9.1.2', t)).toEqual([
      { label: 'export.vcfmsLogs', value: 'large' },
      { label: 'export.vcfmsLogReplicas', value: '5' },
      { label: 'export.vcfmsRtm', value: 'export.yes' },
    ])
  })

  it('defaults replicas to 3', () => {
    const rows = vcfmsExportRows({ vcfmsLogs: 'small' }, '9.1.2', t)
    expect(rows.find(r => r.label === 'export.vcfmsLogReplicas')?.value).toBe('3')
  })
})
