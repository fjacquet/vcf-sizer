/// <reference types="vitest/globals" />
// Bounds on shared-link input: untrusted ?c= data must stay inside what the app can itself produce.
import {
  WorkloadDomainSchema,
  ManagementDomainSchema,
  InputStateSchema,
} from '@/composables/useUrlState'
import { calcManagementFull } from '@/engine/mgmt'
import { createDefaultWorkloadDomain, MAX_WORKLOAD_DOMAINS, MAX_DOMAIN_NAME_LENGTH } from '@/engine/defaults'

describe('shared-link bounds', () => {
  it('rejects vmCount 1e9', () => {
    expect(WorkloadDomainSchema.safeParse({ vmCount: 1e9 }).success).toBe(false)
  })

  it('vmCount 5000 (above the 2000 slider max, typed in the number box) parses', () => {
    expect(WorkloadDomainSchema.safeParse({ vmCount: 5000 }).success).toBe(true)
  })

  it('rejects 51 workload domains', () => {
    const workloadDomains = Array.from({ length: MAX_WORKLOAD_DOMAINS + 1 }, (_, i) => createDefaultWorkloadDomain(i))
    expect(InputStateSchema.safeParse({ workloadDomains }).success).toBe(false)
  })

  it('accepts exactly 50 workload domains', () => {
    const workloadDomains = Array.from({ length: MAX_WORKLOAD_DOMAINS }, (_, i) => createDefaultWorkloadDomain(i))
    expect(InputStateSchema.safeParse({ workloadDomains }).success).toBe(true)
  })

  it('truncates a 200-char name to 64 instead of rejecting', () => {
    const r = WorkloadDomainSchema.safeParse({ name: 'x'.repeat(200) })
    expect(r.success).toBe(true)
    if (r.success) expect(r.data.name).toHaveLength(MAX_DOMAIN_NAME_LENGTH)
  })

  it('default payload ({}) parses', () => {
    expect(InputStateSchema.safeParse({}).success).toBe(true)
  })

  it('createDefaultWorkloadDomain(0) parses', () => {
    expect(WorkloadDomainSchema.safeParse(createDefaultWorkloadDomain(0)).success).toBe(true)
  })
})

describe('override size validation', () => {
  it('drops an unknown size, keeps other fields, and the engine does not throw', () => {
    const parsed = ManagementDomainSchema.parse({
      overrides: { vcenter: { size: 'huge', nodeCount: 2 }, fleetManager: { size: 'x' } },
    })
    expect(parsed.overrides.vcenter).toEqual({ nodeCount: 2 })
    expect(parsed.overrides.fleetManager.size).toBeUndefined()
    expect(() => calcManagementFull(parsed as never, [])).not.toThrow()
  })

  it('keeps a valid size', () => {
    const parsed = ManagementDomainSchema.parse({ overrides: { vcenter: { size: 'large' } } })
    expect(parsed.overrides.vcenter.size).toBe('large')
  })
})
