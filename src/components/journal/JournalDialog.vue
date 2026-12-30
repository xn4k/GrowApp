<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{ title: string; busy: boolean; dirty?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const modal = ref<HTMLDialogElement>()
const auth = useAuthStore()
function canLeave() {
  return (
    !auth.user ||
    (!props.busy && (!props.dirty || window.confirm('Ungespeicherte Änderungen verwerfen?')))
  )
}
function beforeUnload(event: BeforeUnloadEvent) {
  if (props.dirty || props.busy) {
    event.preventDefault()
    event.returnValue = true
  }
}
onBeforeRouteLeave(canLeave)
onMounted(() => {
  modal.value?.showModal()
  window.addEventListener('beforeunload', beforeUnload)
})
onBeforeUnmount(() => {
  modal.value?.close()
  window.removeEventListener('beforeunload', beforeUnload)
})
</script>
<template>
  <dialog
    ref="modal"
    aria-labelledby="modal-heading"
    class="surface-card"
    @cancel.prevent="canLeave() && emit('close')"
  >
    <div class="mb-5 flex items-center justify-between gap-3">
      <h2 id="modal-heading" class="text-xl font-semibold">{{ title }}</h2>
      <button
        type="button"
        class="secondary-button !px-3"
        aria-label="Schließen"
        :disabled="busy"
        @click="canLeave() && emit('close')"
      >
        ✕
      </button>
    </div>
    <slot />
  </dialog>
</template>
<style scoped>
dialog {
  margin: auto;
  width: min(32rem, calc(100vw - 1.5rem));
  max-width: none;
  max-height: 92dvh;
  overscroll-behavior: contain;
  color: var(--text);
  background-color: var(--background);
}
dialog::backdrop {
  background: #020a06cb;
  backdrop-filter: blur(5px);
}
:global(body:has(dialog[open])) {
  overflow: hidden;
}
</style>
