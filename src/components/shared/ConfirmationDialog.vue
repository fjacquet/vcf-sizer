<script setup lang="ts">
import { ref, watch, onMounted, useId } from 'vue'

const props = defineProps<{
  visible: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

function sync() {
  const el = dialog.value
  if (!el) return
  if (props.visible && !el.open) el.showModal()
  else if (!props.visible && el.open) el.close()
}

watch(() => props.visible, sync)
onMounted(sync)

// Fires for Escape (native) and for our own close(). Only a close the parent
// did not ask for (visible still true) counts as a cancel.
function onClose() {
  if (props.visible) emit('cancel')
}

function onBackdropClick(e: MouseEvent) {
  if (e.target === dialog.value) emit('cancel')
}
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    class="m-auto bg-transparent p-0 backdrop:bg-black/40"
    @close="onClose"
    @click="onBackdropClick"
  >
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-sm w-full mx-4 border border-gray-200 dark:border-gray-700">
      <h3 :id="titleId" class="text-base font-semibold text-gray-900 dark:text-gray-100">{{ title }}</h3>
      <p class="mt-2 text-sm text-gray-600 dark:text-gray-400">{{ message }}</p>
      <div class="mt-4 flex justify-end gap-2">
        <button
          type="button"
          class="px-4 py-2 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-400 font-medium transition-colors"
          @click="emit('cancel')"
        >
          {{ cancelLabel }}
        </button>
        <button
          type="button"
          class="px-4 py-2 text-sm rounded bg-blue-600 text-white border border-blue-600 hover:bg-blue-700 font-medium transition-colors"
          @click="emit('confirm')"
        >
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </dialog>
</template>
