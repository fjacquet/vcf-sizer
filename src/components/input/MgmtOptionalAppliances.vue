<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useInputStore } from '@/stores/inputStore'
import { resolveProfileEntry } from '@/engine/mgmt/profiles'
import MgmtCollapsibleSection from '@/components/shared/MgmtCollapsibleSection.vue'
import NumberSliderInput from '@/components/shared/NumberSliderInput.vue'
import type { MgmtApplianceCategory, ApplianceOverride } from '@/engine/mgmt/types'

const { t } = useI18n()
const input = useInputStore()

interface CategorySpec {
  key: Extract<MgmtApplianceCategory,
    'nsxEdge' | 'aviLb' | 'vrli' | 'vrni' | 'identityBroker' | 'ssp' | 'supervisor' | 'licensingHub'>
  labelKey: string
  sizes: readonly string[]
  v912Only?: boolean      // appliance exists only in the 9.1.2 workbook
  hideSize?: boolean      // single fixed spec
  hideNodes?: boolean     // always one node
  nodeMax?: number        // Supervisor: 1 (single) or 3 (HA) -> max 3, step 2
  nodeStep?: number
}

// Sizes per category — these are the keys that exist in src/engine/mgmt/constants.ts
// for each category. Keep in sync with constants.ts if new sizes are added.
const CATEGORIES: readonly CategorySpec[] = [
  { key: 'nsxEdge',        labelKey: 'mgmt.optionalAppliances.categories.nsxEdge',        sizes: ['small', 'medium', 'large', 'xlarge'] },
  { key: 'aviLb',          labelKey: 'mgmt.optionalAppliances.categories.aviLb',          sizes: ['small', 'large', 'xlarge'] },
  { key: 'vrli',           labelKey: 'mgmt.optionalAppliances.categories.vrli',           sizes: ['small', 'medium', 'large'] },
  { key: 'vrni',           labelKey: 'mgmt.optionalAppliances.categories.vrni',           sizes: ['small', 'medium', 'large', 'xlarge'] },
  { key: 'identityBroker', labelKey: 'mgmt.optionalAppliances.categories.identityBroker', sizes: ['small', 'medium', 'large'] },
  { key: 'ssp',            labelKey: 'mgmt.optionalAppliances.categories.ssp',            sizes: ['medium', 'large', 'xlarge'] },
  { key: 'supervisor',     labelKey: 'mgmt.optionalAppliances.categories.supervisor',     sizes: ['tiny', 'small', 'medium', 'large', 'xlarge'], v912Only: true, nodeMax: 3, nodeStep: 2 },
  { key: 'licensingHub',   labelKey: 'mgmt.optionalAppliances.categories.licensingHub',   sizes: ['medium'], v912Only: true, hideSize: true, hideNodes: true },
]

function applianceState(cat: MgmtApplianceCategory) {
  return computed({
    get: () => {
      const profile = input.managementDomain.profile ?? 'standard'
      const base = resolveProfileEntry(profile, cat)
      const ovr = input.managementDomain.overrides?.[cat] ?? {}
      return {
        included: ovr.included ?? base.included,
        size: (ovr.size ?? base.size) as string,
        nodeCount: ovr.nodeCount ?? base.nodeCount,
      }
    },
    set: (next: { included: boolean; size: string; nodeCount: number }) => {
      const newOverride: ApplianceOverride = {
        included: next.included,
        size: next.size as ApplianceOverride['size'],
        nodeCount: next.nodeCount,
      }
      const oldOverrides = input.managementDomain.overrides ?? {}
      input.updateManagementDomain({
        overrides: { ...oldOverrides, [cat]: newOverride },
      })
    },
  })
}

// 9.1.2 has no vRLI appliance: log management runs on the VCFMS workers.
const is912 = computed(() => input.vcfVersion === '9.1.2')
const LOG_OPTIONS = ['exclude', 'small', 'medium', 'large'] as const
const logs = computed(() => input.managementDomain.vcfmsLogs ?? 'exclude')
const logReplicas = computed(() => input.managementDomain.vcfmsLogReplicas ?? 3)
const rtm = computed(() => input.managementDomain.vcfmsRtm ?? false)
// vRLI is ignored in 9.1.2: warn when the profile still counts it and logs are off.
const vrliState = applianceState('vrli')
const vrliDropped = computed(() => is912.value && vrliState.value.included && logs.value === 'exclude')

const states = CATEGORIES.map(c => ({
  spec: c,
  state: applianceState(c.key),
}))

function setIncluded(idx: number, value: boolean) {
  states[idx].state.value = { ...states[idx].state.value, included: value }
}
function setSize(idx: number, value: string) {
  states[idx].state.value = { ...states[idx].state.value, size: value }
}
function setNodeCount(idx: number, value: number) {
  states[idx].state.value = { ...states[idx].state.value, nodeCount: value }
}

const sspIncluded = computed(() => {
  const ssp = states.find(s => s.spec.key === 'ssp')
  return ssp?.state.value.included ?? false
})
</script>

<template>
  <MgmtCollapsibleSection :title="t('mgmt.optionalAppliances.title')">
    <div class="space-y-3">
      <p class="text-xs text-gray-500 dark:text-gray-400">{{ t('mgmt.optionalAppliances.hint') }}</p>

      <template v-for="(row, idx) in states" :key="row.spec.key">
      <div
        v-if="!(is912 && row.spec.key === 'vrli') && (!row.spec.v912Only || is912)"
        class="grid grid-cols-1 md:grid-cols-[1fr_auto_12rem] gap-3 items-center p-2 border border-gray-100 dark:border-gray-800 rounded"
      >
        <label class="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            :checked="row.state.value.included"
            class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            @change="setIncluded(idx, ($event.target as HTMLInputElement).checked)"
          />
          <span :class="['font-medium', row.state.value.included ? 'text-gray-900 dark:text-gray-100' : 'text-gray-400 dark:text-gray-600']">
            {{ t(row.spec.labelKey) }}
          </span>
          <span v-if="row.spec.key === 'ssp' && row.state.value.included" class="text-xs text-amber-600 dark:text-amber-400">
            ⚠
          </span>
        </label>

        <div v-if="!row.spec.hideSize" class="flex items-center gap-2" :class="{ 'opacity-50': !row.state.value.included }">
          <span class="text-xs text-gray-500 dark:text-gray-400">{{ t('mgmt.optionalAppliances.size') }}:</span>
          <select
            :aria-label="`${t(row.spec.labelKey)}: ${t('mgmt.optionalAppliances.size')}`"
            :value="row.state.value.size"
            :disabled="!row.state.value.included"
            class="text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-2 py-1 disabled:opacity-50"
            @change="setSize(idx, ($event.target as HTMLSelectElement).value)"
          >
            <option v-for="size in row.spec.sizes" :key="size" :value="size">{{ size }}</option>
          </select>
        </div>

        <div v-if="!row.spec.hideNodes" :class="{ 'opacity-50 pointer-events-none': !row.state.value.included }">
          <NumberSliderInput
            :model-value="row.state.value.nodeCount"
            :label="t('mgmt.optionalAppliances.nodes')"
            :min="1"
            :max="row.spec.nodeMax ?? 20"
            :step="row.spec.nodeStep ?? 1"
            @update:model-value="setNodeCount(idx, $event)"
          />
        </div>
      </div>
      </template>

      <fieldset v-if="is912" class="p-2 border border-gray-100 dark:border-gray-800 rounded space-y-2">
        <legend class="text-sm font-medium text-gray-900 dark:text-gray-100 px-1">{{ t('mgmt.vcfmsOverhead.title') }}</legend>
        <p class="text-xs text-gray-500 dark:text-gray-400">{{ t('mgmt.vcfmsOverhead.hint') }}</p>
        <p v-if="vrliDropped" class="text-xs text-amber-700 dark:text-amber-400" role="note">{{ t('mgmt.vcfmsOverhead.vrliDropped') }}</p>
        <div class="flex flex-wrap items-center gap-3">
          <label class="flex items-center gap-2 text-sm">
            <span>{{ t('mgmt.vcfmsOverhead.logs') }}</span>
            <select
              :value="logs"
              class="text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-2 py-1"
              @change="input.updateManagementDomain({ vcfmsLogs: ($event.target as HTMLSelectElement).value as typeof LOG_OPTIONS[number] })"
            >
              <option v-for="o in LOG_OPTIONS" :key="o" :value="o">{{ o === 'exclude' ? t('mgmt.vcfmsOverhead.logsOff') : o }}</option>
            </select>
          </label>
          <label class="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              :checked="rtm"
              class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              @change="input.updateManagementDomain({ vcfmsRtm: ($event.target as HTMLInputElement).checked })"
            />
            <span>{{ t('mgmt.vcfmsOverhead.rtm') }}</span>
          </label>
        </div>
        <div v-if="logs !== 'exclude'" class="w-full md:w-72">
          <NumberSliderInput
            :model-value="logReplicas"
            :label="t('mgmt.vcfmsOverhead.replicas')"
            :min="1"
            :max="19"
            :step="1"
            @update:model-value="input.updateManagementDomain({ vcfmsLogReplicas: $event })"
          />
        </div>
      </fieldset>

      <p
        v-if="sspIncluded"
        class="text-xs text-amber-600 dark:text-amber-400 p-2 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded"
      >
        {{ t('mgmt.optionalAppliances.sspWarning') }}
      </p>
    </div>
  </MgmtCollapsibleSection>
</template>
