/// <reference types="vitest/globals" />
import { isValidApplianceSize, getApplianceSpec, SDDC_MANAGER_SPEC, FLEET_MANAGER_SPEC, VALIDATED_SOLUTIONS_SPECS } from './constants'

describe('getApplianceSpec — vCenter sizes (9.1, Default storage tier)', () => {
  it('Tiny → 2 / 14 / 604', () => {
    expect(getApplianceSpec('vcenter', 'tiny')).toEqual({ cores: 2, ramGB: 14, diskGB: 604 })
  })
  it('Small → 4 / 21 / 694', () => {
    expect(getApplianceSpec('vcenter', 'small')).toEqual({ cores: 4, ramGB: 21, diskGB: 694 })
  })
  it('Medium → 8 / 30 / 858', () => {
    expect(getApplianceSpec('vcenter', 'medium')).toEqual({ cores: 8, ramGB: 30, diskGB: 858 })
  })
  it('Large → 16 / 39 / 1158', () => {
    expect(getApplianceSpec('vcenter', 'large')).toEqual({ cores: 16, ramGB: 39, diskGB: 1158 })
  })
  it('XLarge → 24 / 58 / 1783', () => {
    expect(getApplianceSpec('vcenter', 'xlarge')).toEqual({ cores: 24, ramGB: 58, diskGB: 1783 })
  })
})

describe('getApplianceSpec — NSX Manager sizes (9.1 adds Tiny + Small)', () => {
  it('Tiny → 2 / 8 / 300', () => {
    expect(getApplianceSpec('nsxManager', 'tiny')).toEqual({ cores: 2, ramGB: 8, diskGB: 300 })
  })
  it('Small → 4 / 16 / 300', () => {
    expect(getApplianceSpec('nsxManager', 'small')).toEqual({ cores: 4, ramGB: 16, diskGB: 300 })
  })
  it('Medium → 6 / 24 / 300', () => {
    expect(getApplianceSpec('nsxManager', 'medium')).toEqual({ cores: 6, ramGB: 24, diskGB: 300 })
  })
  it('Large → 12 / 48 / 300', () => {
    expect(getApplianceSpec('nsxManager', 'large')).toEqual({ cores: 12, ramGB: 48, diskGB: 300 })
  })
  it('XLarge → 24 / 96 / 400', () => {
    expect(getApplianceSpec('nsxManager', 'xlarge')).toEqual({ cores: 24, ramGB: 96, diskGB: 400 })
  })
})

describe('getApplianceSpec — NSX Edge sizes', () => {
  it('Small → 2 / 4 / 200', () => {
    expect(getApplianceSpec('nsxEdge', 'small')).toEqual({ cores: 2, ramGB: 4, diskGB: 200 })
  })
  it('Medium → 4 / 8 / 200', () => {
    expect(getApplianceSpec('nsxEdge', 'medium')).toEqual({ cores: 4, ramGB: 8, diskGB: 200 })
  })
  it('Large → 8 / 32 / 200', () => {
    expect(getApplianceSpec('nsxEdge', 'large')).toEqual({ cores: 8, ramGB: 32, diskGB: 200 })
  })
  it('XLarge → 16 / 64 / 200', () => {
    expect(getApplianceSpec('nsxEdge', 'xlarge')).toEqual({ cores: 16, ramGB: 64, diskGB: 200 })
  })
})

describe('getApplianceSpec — AVI Load Balancer sizes', () => {
  it('Small → 6 / 32 / 512', () => {
    expect(getApplianceSpec('aviLb', 'small')).toEqual({ cores: 6, ramGB: 32, diskGB: 512 })
  })
  it('Large → 16 / 48 / 1400', () => {
    expect(getApplianceSpec('aviLb', 'large')).toEqual({ cores: 16, ramGB: 48, diskGB: 1400 })
  })
  it('XLarge → 16 / 64 / 1750', () => {
    expect(getApplianceSpec('aviLb', 'xlarge')).toEqual({ cores: 16, ramGB: 64, diskGB: 1750 })
  })
})

describe('getApplianceSpec — VCF Operations (vROps)', () => {
  it('Tiny (Extra Small) → 2 / 8 / 274', () => {
    expect(getApplianceSpec('vrops', 'tiny')).toEqual({ cores: 2, ramGB: 8, diskGB: 274 })
  })
  it('Small → 4 / 16 / 274', () => {
    expect(getApplianceSpec('vrops', 'small')).toEqual({ cores: 4, ramGB: 16, diskGB: 274 })
  })
  it('Medium → 8 / 32 / 274', () => {
    expect(getApplianceSpec('vrops', 'medium')).toEqual({ cores: 8, ramGB: 32, diskGB: 274 })
  })
  it('Large → 16 / 48 / 274', () => {
    expect(getApplianceSpec('vrops', 'large')).toEqual({ cores: 16, ramGB: 48, diskGB: 274 })
  })
  it('XLarge → 24 / 128 / 274', () => {
    expect(getApplianceSpec('vrops', 'xlarge')).toEqual({ cores: 24, ramGB: 128, diskGB: 274 })
  })
})

describe('getApplianceSpec — VCF Operations Collector', () => {
  it('Small → 4 / 16 / 264', () => {
    expect(getApplianceSpec('vropsCollector', 'small')).toEqual({ cores: 4, ramGB: 16, diskGB: 264 })
  })
  it('Standard → 8 / 48 / 264', () => {
    expect(getApplianceSpec('vropsCollector', 'standard')).toEqual({ cores: 8, ramGB: 48, diskGB: 264 })
  })
})

describe('getApplianceSpec — vRLI (Logs) (9.1 raises CPU/RAM/disk)', () => {
  it('Small → 8 / 16 / 575', () => {
    expect(getApplianceSpec('vrli', 'small')).toEqual({ cores: 8, ramGB: 16, diskGB: 575 })
  })
  it('Medium → 12 / 24 / 575', () => {
    expect(getApplianceSpec('vrli', 'medium')).toEqual({ cores: 12, ramGB: 24, diskGB: 575 })
  })
  it('Large → 16 / 32 / 575', () => {
    expect(getApplianceSpec('vrli', 'large')).toEqual({ cores: 16, ramGB: 32, diskGB: 575 })
  })
})

describe('getApplianceSpec — vRNI (Networks)', () => {
  it('Small → 4 / 16 / 1024', () => {
    expect(getApplianceSpec('vrni', 'small')).toEqual({ cores: 4, ramGB: 16, diskGB: 1024 })
  })
  it('Medium → 8 / 32 / 1024', () => {
    expect(getApplianceSpec('vrni', 'medium')).toEqual({ cores: 8, ramGB: 32, diskGB: 1024 })
  })
  it('Large → 12 / 48 / 1024', () => {
    expect(getApplianceSpec('vrni', 'large')).toEqual({ cores: 12, ramGB: 48, diskGB: 1024 })
  })
  it('XLarge → 16 / 64 / 1024', () => {
    expect(getApplianceSpec('vrni', 'xlarge')).toEqual({ cores: 16, ramGB: 64, diskGB: 1024 })
  })
})

describe('getApplianceSpec — vRNI Collector', () => {
  it('Small → 2 / 4 / 250', () => {
    expect(getApplianceSpec('vrniCollector', 'small')).toEqual({ cores: 2, ramGB: 4, diskGB: 250 })
  })
  it('Medium → 4 / 12 / 250', () => {
    expect(getApplianceSpec('vrniCollector', 'medium')).toEqual({ cores: 4, ramGB: 12, diskGB: 250 })
  })
  it('Large → 8 / 16 / 250', () => {
    expect(getApplianceSpec('vrniCollector', 'large')).toEqual({ cores: 8, ramGB: 16, diskGB: 250 })
  })
})

describe('getApplianceSpec — VCF Automation (9.1 raises small disk to 717)', () => {
  it('Small → 24 / 96 / 717', () => {
    expect(getApplianceSpec('automation', 'small')).toEqual({ cores: 24, ramGB: 96, diskGB: 717 })
  })
  it('Medium → 24 / 96 / 334', () => {
    expect(getApplianceSpec('automation', 'medium')).toEqual({ cores: 24, ramGB: 96, diskGB: 334 })
  })
  it('Large → 32 / 128 / 430', () => {
    expect(getApplianceSpec('automation', 'large')).toEqual({ cores: 32, ramGB: 128, diskGB: 430 })
  })
})

describe('getApplianceSpec — Identity Broker (WSA) (9.1 shrinks substantially)', () => {
  it('Small → 2 / 4 / 10', () => {
    expect(getApplianceSpec('identityBroker', 'small')).toEqual({ cores: 2, ramGB: 4, diskGB: 10 })
  })
  it('Medium → 2 / 4 / 10', () => {
    expect(getApplianceSpec('identityBroker', 'medium')).toEqual({ cores: 2, ramGB: 4, diskGB: 10 })
  })
  it('Large → 4 / 8 / 20', () => {
    expect(getApplianceSpec('identityBroker', 'large')).toEqual({ cores: 4, ramGB: 8, diskGB: 20 })
  })
})

describe('getApplianceSpec — SSP (Security Services Platform)', () => {
  it('Medium → 112 / 414 / 4096', () => {
    expect(getApplianceSpec('ssp', 'medium')).toEqual({ cores: 112, ramGB: 414, diskGB: 4096 })
  })
  it('Large → 160 / 606 / 5120', () => {
    expect(getApplianceSpec('ssp', 'large')).toEqual({ cores: 160, ramGB: 606, diskGB: 5120 })
  })
  it('XLarge → 192 / 734 / 6656', () => {
    expect(getApplianceSpec('ssp', 'xlarge')).toEqual({ cores: 192, ramGB: 734, diskGB: 6656 })
  })
})

describe('getApplianceSpec — VCF Management Services Control Nodes (new in 9.1)', () => {
  it('Small → 4 / 10 / 100', () => {
    expect(getApplianceSpec('vcfmsControl', 'small')).toEqual({ cores: 4, ramGB: 10, diskGB: 100 })
  })
  it('Medium → 4 / 10 / 100', () => {
    expect(getApplianceSpec('vcfmsControl', 'medium')).toEqual({ cores: 4, ramGB: 10, diskGB: 100 })
  })
  it('Large → 8 / 14 / 100', () => {
    expect(getApplianceSpec('vcfmsControl', 'large')).toEqual({ cores: 8, ramGB: 14, diskGB: 100 })
  })
})

describe('getApplianceSpec — VCF Management Services Worker Nodes (new in 9.1)', () => {
  it('Small → 12 / 24 / 100', () => {
    expect(getApplianceSpec('vcfmsWorker', 'small')).toEqual({ cores: 12, ramGB: 24, diskGB: 100 })
  })
  it('Medium → 24 / 48 / 100', () => {
    expect(getApplianceSpec('vcfmsWorker', 'medium')).toEqual({ cores: 24, ramGB: 48, diskGB: 100 })
  })
  it('Large → 24 / 48 / 100', () => {
    expect(getApplianceSpec('vcfmsWorker', 'large')).toEqual({ cores: 24, ramGB: 48, diskGB: 100 })
  })
})

describe('Always-on appliance specs (no size variants)', () => {
  it('SDDC Manager → 4 / 16 / 914', () => {
    expect(SDDC_MANAGER_SPEC).toEqual({ cores: 4, ramGB: 16, diskGB: 914 })
  })
  it('Fleet Manager → 4 / 12 / 194', () => {
    expect(FLEET_MANAGER_SPEC).toEqual({ cores: 4, ramGB: 12, diskGB: 194 })
  })
})

describe('Validated solution specs', () => {
  it('Site Protection / SRM Standard → 8 / 24 / 800', () => {
    expect(VALIDATED_SOLUTIONS_SPECS.siteProtection.standard).toEqual({ cores: 8, ramGB: 24, diskGB: 800 })
  })
  it('Site Protection / SRM Light → 2 / 8 / 20', () => {
    expect(VALIDATED_SOLUTIONS_SPECS.siteProtection.light).toEqual({ cores: 2, ramGB: 8, diskGB: 20 })
  })
  it('Ransomware Recovery (on-prem) → 24 / 800 (HVM)', () => {
    expect(VALIDATED_SOLUTIONS_SPECS.ransomwareOnPrem).toEqual({ cores: 24, ramGB: 800, diskGB: 0 })
  })
  it('Cloud Ransomware Connector → 8 / 12 / 100', () => {
    expect(VALIDATED_SOLUTIONS_SPECS.ransomwareCloud).toEqual({ cores: 8, ramGB: 12, diskGB: 100 })
  })
  it('HCX Connector → 4 / 12 / 65', () => {
    expect(VALIDATED_SOLUTIONS_SPECS.crossCloudMobility).toEqual({ cores: 4, ramGB: 12, diskGB: 65 })
  })
})

describe('getApplianceSpec — invalid lookups', () => {
  it('throws on unknown category', () => {
    // @ts-expect-error testing runtime safety
    expect(() => getApplianceSpec('bogus', 'medium')).toThrow(/unknown mgmt appliance/i)
  })
  it('throws on unknown size for known category', () => {
    expect(() => getApplianceSpec('vcenter', 'humongous')).toThrow(/unknown size/i)
  })
  it('throws with a helpful message when called with fleetManager', () => {
    expect(() => getApplianceSpec('fleetManager', 'medium')).toThrow(/FLEET_MANAGER_SPEC/)
  })
})

describe('isValidApplianceSize', () => {
  it('true for a known size', () => expect(isValidApplianceSize('vcenter', 'medium')).toBe(true))
  it('false for an unknown size', () => expect(isValidApplianceSize('vcenter', 'huge')).toBe(false))
  it('false for fleetManager (no size variants)', () => expect(isValidApplianceSize('fleetManager', 'small')).toBe(false))
  it('false for an unknown category', () => expect(isValidApplianceSize('nope', 'small')).toBe(false))
  it('false for inherited object keys', () => expect(isValidApplianceSize('vcenter', 'constructor')).toBe(false))
})

describe('getApplianceSpec — VCF 9.1.2 overrides (workbook v1.9.1.200)', () => {
  const cases: Array<[string, string, number, number, number]> = [
    ['vcenter', 'tiny', 2, 14, 619],
    ['vcenter', 'small', 4, 21, 734],
    ['vcenter', 'medium', 8, 30, 933],
    ['vcenter', 'large', 16, 39, 1383],
    ['vcenter', 'xlarge', 24, 58, 2308],
    ['automation', 'small', 24, 96, 600],
    ['automation', 'medium', 24, 96, 900],
    ['automation', 'large', 32, 128, 1200],
    ['vrni', 'large', 12, 48, 2048],
    ['vrni', 'xlarge', 16, 64, 2048],
    ['ssp', 'medium', 64, 222, 3260],
    ['ssp', 'large', 96, 350, 3600],
    ['ssp', 'xlarge', 160, 606, 6120],
  ]
  it.each(cases)('%s %s at 9.1.2', (cat, size, cores, ramGB, diskGB) => {
    expect(getApplianceSpec(cat as never, size, '9.1.2')).toEqual({ cores, ramGB, diskGB })
  })
  it('default and explicit 9.1 keep 9.1.0 numbers', () => {
    expect(getApplianceSpec('vcenter', 'large').diskGB).toBe(1158)
    expect(getApplianceSpec('ssp', 'medium', '9.1')).toEqual({ cores: 112, ramGB: 414, diskGB: 4096 })
  })
  it('unchanged categories are identical across versions', () => {
    expect(getApplianceSpec('nsxManager', 'large', '9.1.2')).toEqual(getApplianceSpec('nsxManager', 'large'))
  })
  it('does not mutate the 9.1 table', () => {
    getApplianceSpec('vcenter', 'tiny', '9.1.2')
    expect(getApplianceSpec('vcenter', 'tiny').diskGB).toBe(604)
  })
  it('still throws for unknown size at 9.1.2', () => {
    expect(() => getApplianceSpec('vcenter', 'huge', '9.1.2')).toThrow()
  })
})

describe('9.1.2 additions: Supervisor and Licensing Hub (workbook R309-R312, R399-R416)', () => {
  it('Supervisor sizes: CPU / RAM / disk', () => {
    expect(getApplianceSpec('supervisor', 'tiny', '9.1.2')).toEqual({ cores: 2, ramGB: 8, diskGB: 48 })
    expect(getApplianceSpec('supervisor', 'small', '9.1.2')).toEqual({ cores: 4, ramGB: 16, diskGB: 48 })
    expect(getApplianceSpec('supervisor', 'medium', '9.1.2')).toEqual({ cores: 8, ramGB: 24, diskGB: 48 })
    expect(getApplianceSpec('supervisor', 'large', '9.1.2')).toEqual({ cores: 16, ramGB: 32, diskGB: 48 })
    expect(getApplianceSpec('supervisor', 'xlarge', '9.1.2')).toEqual({ cores: 32, ramGB: 64, diskGB: 48 })
  })
  it('Licensing hub is 6 / 12 / 256 whatever the size key', () => {
    expect(getApplianceSpec('licensingHub', 'medium', '9.1.2')).toEqual({ cores: 6, ramGB: 12, diskGB: 256 })
  })
})
