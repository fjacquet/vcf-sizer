<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { useInputStore } from '@/stores/inputStore'
import { createDefaultWorkloadDomain } from '@/engine/defaults'
import type { WorkloadDomainConfig } from '@/engine/types'
import { nextTabIndex } from '@/utils/tabNav'
import ConfirmationDialog from '@/components/shared/ConfirmationDialog.vue'

const { t } = useI18n()
const input = useInputStore()

// Inline rename state (local to this component)
const renamingId = ref<string | null>(null)
const renameBuffer = ref('')
const renameRefs = ref<Map<string, HTMLInputElement>>(new Map())

function setRenameRef(id: string, el: HTMLInputElement | null) {
  if (el) renameRefs.value.set(id, el)
  else renameRefs.value.delete(id)
}

// Tab buttons by domain id — for roving focus after arrow keys / rename / delete
const tabRefs = new Map<string, HTMLButtonElement>()
function setTabRef(id: string, el: HTMLButtonElement | null) {
  if (el) tabRefs.set(id, el)
  else tabRefs.delete(id)
}
function focusActiveTab() {
  nextTick(() => {
    const d = input.workloadDomains[input.activeDomainIndex]
    if (d) tabRefs.get(d.id)?.focus()
  })
}

function onTabKeydown(e: KeyboardEvent, index: number, domain: WorkloadDomainConfig) {
  if (e.key === 'F2') {
    e.preventDefault()
    startRename(domain)
    return
  }
  const next = nextTabIndex(index, input.workloadDomains.length, e.key)
  if (next !== index || ['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault()
    input.activeDomainIndex = next
    focusActiveTab()
  }
}

function onAddDomain() {
  input.addDomain()
  focusActiveTab()
}

function startRename(domain: WorkloadDomainConfig) {
  renamingId.value = domain.id
  renameBuffer.value = domain.name
  nextTick(() => {
    renameRefs.value.get(domain.id)?.focus()
    renameRefs.value.get(domain.id)?.select()
  })
}

function commitRename(id: string, refocus = false) {
  if (renamingId.value !== id) return  // guard against double-fire from blur+enter
  const trimmed = renameBuffer.value.trim()
  if (trimmed) input.renameDomain(id, trimmed)
  renamingId.value = null
  if (refocus) focusActiveTab()  // blur must not pull focus back from wherever the user went
}

function cancelRename() {
  renamingId.value = null
  focusActiveTab()
}

// Delete with confirmation for non-default data
function hasNonDefaultData(domain: WorkloadDomainConfig): boolean {
  const defaults = createDefaultWorkloadDomain(0)
  const skip = new Set<keyof WorkloadDomainConfig>(['id', 'name'])
  return (Object.keys(defaults) as Array<keyof WorkloadDomainConfig>)
    .filter(k => !skip.has(k))
    .some(k => domain[k] !== defaults[k])
}

const activeDomain = computed(() => input.workloadDomains[input.activeDomainIndex])
const pendingDelete = ref<WorkloadDomainConfig | null>(null)

function deleteNow(id: string) {
  input.removeDomain(id)
  focusActiveTab()
}

function requestDelete(domain: WorkloadDomainConfig) {
  if (hasNonDefaultData(domain)) {
    pendingDelete.value = domain
    return
  }
  deleteNow(domain.id)
}

function confirmDelete() {
  if (pendingDelete.value) deleteNow(pendingDelete.value.id)
  pendingDelete.value = null
}

function cancelDelete() {
  pendingDelete.value = null // <dialog> restores focus to the delete button itself
}
</script>

<template>
  <div class="flex items-end gap-0 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
    <!-- Only tabs live inside the tablist; the action buttons follow it. -->
    <div role="tablist" :aria-label="t('domain.tablistLabel')" class="flex items-end">
      <div
        v-for="(domain, index) in input.workloadDomains"
        :key="domain.id"
        role="presentation"
        :class="[
          'px-3 py-2 text-sm border-b-2 select-none whitespace-nowrap',
          input.activeDomainIndex === index
            ? 'border-blue-600 text-blue-700 dark:text-blue-400 font-semibold bg-white dark:bg-gray-900'
            : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:border-gray-300'
        ]"
      >
        <!-- Inline rename input (replaces the tab button while editing) -->
        <input
          v-if="renamingId === domain.id"
          :ref="(el) => setRenameRef(domain.id, el as HTMLInputElement)"
          :value="renameBuffer"
          :aria-label="t('domain.rename')"
          class="w-24 text-sm border border-blue-400 rounded px-1 py-0.5 bg-white dark:bg-gray-900 dark:text-gray-100"
          @input="renameBuffer = ($event.target as HTMLInputElement).value"
          @blur="commitRename(domain.id)"
          @keydown.enter.prevent="commitRename(domain.id, true)"
          @keydown.escape.prevent="cancelRename()"
        />
        <button
          v-else
          :id="`domain-tab-${domain.id}`"
          :ref="(el) => setTabRef(domain.id, el as HTMLButtonElement)"
          type="button"
          role="tab"
          :aria-selected="input.activeDomainIndex === index"
          :aria-controls="input.activeDomainIndex === index ? 'domain-panel' : undefined"
          :tabindex="input.activeDomainIndex === index ? 0 : -1"
          :title="t('domain.rename')"
          class="max-w-32 truncate cursor-pointer"
          @click="input.activeDomainIndex = index"
          @dblclick.stop="startRename(domain)"
          @keydown="onTabKeydown($event, index, domain)"
        >
          {{ domain.name }}
        </button>
      </div>
    </div>
    <!-- Actions for the selected domain -->
    <div v-if="activeDomain" class="flex items-center gap-1 px-2 py-2">
      <button
        type="button"
        class="text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 rounded"
        :aria-label="t('domain.copyDomain', { name: activeDomain.name })"
        @click="input.duplicateDomain(activeDomain.id, `${activeDomain.name} ${t('domain.copyNameSuffix')}`)"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 16 16"
             fill="none" stroke="currentColor" stroke-width="1.5"
             stroke-linecap="round" stroke-linejoin="round"
             aria-hidden="true" focusable="false">
          <rect x="5" y="5" width="9" height="9" rx="1" />
          <path d="M2 11V2h9" />
        </svg>
      </button>
      <button
        v-if="input.workloadDomains.length > 1"
        type="button"
        class="text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded"
        :aria-label="t('domain.deleteLabel', { name: activeDomain.name })"
        @click="requestDelete(activeDomain)"
      >
        <span aria-hidden="true">&times;</span>
      </button>
    </div>
    <!-- Add Domain button (UI-02) -->
    <button
      type="button"
      class="px-3 py-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 whitespace-nowrap border-b-2 border-transparent"
      @click="onAddDomain"
    >
      + {{ t('domain.addDomain') }}
    </button>
  </div>
  <ConfirmationDialog
    :visible="pendingDelete !== null"
    :title="t('domain.deleteTitle')"
    :message="pendingDelete ? t('domain.deleteConfirm', { name: pendingDelete.name }) : ''"
    :confirm-label="t('domain.deleteCta')"
    :cancel-label="t('domain.deleteKeep')"
    @confirm="confirmDelete"
    @cancel="cancelDelete"
  />
</template>
