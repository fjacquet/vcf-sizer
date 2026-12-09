/// <reference types="vitest/globals" />
// hydrateFromUrl status contract: none / loaded / rejected (never throws, never half-applies)
import LZString from 'lz-string'
import { setActivePinia, createPinia } from 'pinia'
import { hydrateFromUrl, generateShareUrl } from '@/composables/useUrlState'
import { useInputStore } from '@/stores/inputStore'

function at(search: string) {
  vi.stubGlobal('window', { location: { search } })
}
const enc = (s: string) => LZString.compressToEncodedURIComponent(s)

beforeEach(() => {
  setActivePinia(createPinia())
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('hydrateFromUrl status', () => {
  it('no c key -> none', () => {
    at('?utm=x')
    expect(hydrateFromUrl()).toBe('none')
  })

  it('empty ?c= -> rejected (key present, empty value)', () => {
    at('?c=')
    expect(hydrateFromUrl()).toBe('rejected')
  })

  it('garbage ?c=%%% -> rejected', () => {
    at('?c=%%%')
    expect(hydrateFromUrl()).toBe('rejected')
  })

  it('valid LZ but not JSON -> rejected', () => {
    at(`?c=${enc('not json')}`)
    expect(hydrateFromUrl()).toBe('rejected')
  })

  it('extra params + valid payload -> loaded with 1 domain', () => {
    at(`?utm=x&c=${enc('{}')}`)
    expect(hydrateFromUrl()).toBe('loaded')
    expect(useInputStore().workloadDomains).toHaveLength(1)
  })

  it('schema-invalid payload -> rejected and store unchanged', () => {
    const store = useInputStore()
    const before = store.workloadDomains[0].vmCount
    at(`?c=${enc('{"workloadDomains":[{"vmCount":-1}]}')}`)
    expect(hydrateFromUrl()).toBe('rejected')
    expect(store.workloadDomains[0].vmCount).toBe(before)
  })

  it('input that makes lz-string throw (?c=y) -> rejected, no throw', () => {
    at('?c=y')
    expect(hydrateFromUrl()).toBe('rejected')
  })
})

describe('hydrateFromUrl vcfVersion', () => {
  it('link without vcfVersion loads as 9.1 (store default is 9.1.2)', () => {
    at(`?c=${enc('{}')}`)
    expect(hydrateFromUrl()).toBe('loaded')
    expect(useInputStore().vcfVersion).toBe('9.1')
  })
  it('explicit 9.1.2 loads', () => {
    at(`?c=${enc('{"vcfVersion":"9.1.2"}')}`)
    expect(hydrateFromUrl()).toBe('loaded')
    expect(useInputStore().vcfVersion).toBe('9.1.2')
  })
  it.each(['"9.2"', '9.1'])('vcfVersion %s -> rejected', (v) => {
    at(`?c=${enc(`{"vcfVersion":${v}}`)}`)
    expect(hydrateFromUrl()).toBe('rejected')
  })
  it('round trip through generateShareUrl keeps 9.1.2', () => {
    const store = useInputStore()
    store.vcfVersion = '9.1.2'
    at('')
    vi.stubGlobal('window', { location: { href: 'http://x/vcf-sizer/', search: '' } })
    const url = new URL(generateShareUrl())
    store.vcfVersion = '9.1'
    vi.stubGlobal('window', { location: { search: url.search } })
    hydrateFromUrl()
    expect(store.vcfVersion).toBe('9.1.2')
  })
})

describe('hydrateFromUrl 9.1.2 worker overhead inputs', () => {
  const md = (o: string) => `{"managementDomain":${o}}`
  it('absent = log management off, 3 replicas, RTM off', () => {
    at(`?c=${enc(md('{}'))}`)
    expect(hydrateFromUrl()).toBe('loaded')
    const m = useInputStore().managementDomain
    expect(m.vcfmsLogs).toBe('exclude')
    expect(m.vcfmsLogReplicas).toBe(3)
    expect(m.vcfmsRtm).toBe(false)
  })
  it('explicit values load', () => {
    at(`?c=${enc(md('{"vcfmsLogs":"medium","vcfmsLogReplicas":6,"vcfmsRtm":true}'))}`)
    expect(hydrateFromUrl()).toBe('loaded')
    const m = useInputStore().managementDomain
    expect([m.vcfmsLogs, m.vcfmsLogReplicas, m.vcfmsRtm]).toEqual(['medium', 6, true])
  })
  it.each(['"vcfmsLogs":"huge"', '"vcfmsLogReplicas":0', '"vcfmsLogReplicas":20', '"vcfmsRtm":"yes"'])(
    'invalid %s -> rejected',
    (f) => {
      at(`?c=${enc(md(`{${f}}`))}`)
      expect(hydrateFromUrl()).toBe('rejected')
    },
  )
})

describe('hydrateFromUrl 9.1.2 appliance overrides', () => {
  const md = (o: string) => `{"managementDomain":{"overrides":${o}}}`
  it('supervisor and licensingHub overrides load', () => {
    at(`?c=${enc(md('{"supervisor":{"included":true,"size":"xlarge","nodeCount":3},"licensingHub":{"included":true}}'))}`)
    expect(hydrateFromUrl()).toBe('loaded')
    const o = useInputStore().managementDomain.overrides!
    expect(o.supervisor).toEqual({ included: true, size: 'xlarge', nodeCount: 3 })
    expect(o.licensingHub).toEqual({ included: true })
  })
  it('an unknown supervisor size is stripped, not fatal', () => {
    at(`?c=${enc(md('{"supervisor":{"included":true,"size":"huge"}}'))}`)
    expect(hydrateFromUrl()).toBe('loaded')
    expect(useInputStore().managementDomain.overrides!.supervisor).toEqual({ included: true })
  })
})
