<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useInputStore } from '@/stores/inputStore'
import { createDefaultWorkloadDomain } from '@/engine/defaults'
import type { WorkloadDomainConfig } from '@/engine/types'
import NumberSliderInput from '@/components/shared/NumberSliderInput.vue'

const { t } = useI18n()
const props = defineProps<{ domainId: string }>()
const input = useInputStore()

function domainField<K extends keyof WorkloadDomainConfig>(key: K) {
  return computed({
    get: () => {
      const d = input.workloadDomains.find(d => d.id === props.domainId)
      return (d ?? createDefaultWorkloadDomain(0))[key]
    },
    set: (val: WorkloadDomainConfig[K]) => {
      input.updateDomain(props.domainId, { [key]: val } as Partial<WorkloadDomainConfig>)
    },
  })
}

const vmCount = domainField('vmCount')
const avgVcpuPerVm = domainField('avgVcpuPerVm')
const avgVramGbPerVm = domainField('avgVramGbPerVm')
const avgStorageGbPerVm = domainField('avgStorageGbPerVm')
const cpuOvercommitRatio = domainField('cpuOvercommitRatio')
const ramOvercommitRatio = domainField('ramOvercommitRatio')
const gpuVmCount = domainField('gpuVmCount')
const vgpuMemoryGB = domainField('vgpuMemoryGB')
</script>

<template>
  <section class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 space-y-4">
    <h2 class="text-base font-semibold text-gray-900 dark:text-gray-100">{{ t('workload.label') }}</h2>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <NumberSliderInput
        v-model="vmCount"
        :label="t('workload.vmCount')"
        :min="1"
        :max="2000"
        :step="1"
      />
      <NumberSliderInput
        v-model="avgVcpuPerVm"
        :label="t('workload.avgVcpu')"
        unit="vCPU"
        :min="1"
        :max="64"
        :step="1"
      />
      <NumberSliderInput
        v-model="avgVramGbPerVm"
        :label="t('workload.avgVram')"
        unit="GB"
        :min="1"
        :max="512"
        :step="1"
      />
      <NumberSliderInput
        v-model="avgStorageGbPerVm"
        :label="t('workload.avgStorage')"
        unit="GB"
        :min="10"
        :max="10240"
        :step="10"
      />
      <label class="space-y-1">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">{{ t('workload.cpuOvercommit') }}</span>
        <select
          v-model="cpuOvercommitRatio"
          class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
        >
          <option :value="1">1:1</option>
          <option :value="2">2:1</option>
          <option :value="4">4:1</option>
          <option :value="8">8:1</option>
        </select>
      </label>
      <label class="space-y-1">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">{{ t('workload.ramOvercommit') }}</span>
        <select
          v-model="ramOvercommitRatio"
          class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
        >
          <option :value="1">1:1</option>
          <option :value="1.5">1.5:1</option>
          <option :value="2">2:1</option>
        </select>
      </label>
    </div>

    <!-- AI / GPU Workloads (GPU-01/02/03) -->
    <div class="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-700">
      <h3 class="text-sm font-semibold text-gray-700 dark:text-gray-300">{{ t('workload.gpu.label') }}</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberSliderInput
          v-model="gpuVmCount"
          :label="t('workload.gpu.vmCount')"
          :min="0"
          :max="50"
          :step="1"
        />
        <NumberSliderInput
          v-if="gpuVmCount > 0"
          v-model="vgpuMemoryGB"
          :label="t('workload.gpu.memoryGB')"
          unit="GB"
          :min="8"
          :max="80"
          :step="8"
        />
      </div>
    </div>
  </section>
</template>
