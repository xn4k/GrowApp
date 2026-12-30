<script setup lang="ts">
import { ref } from 'vue'
import { useGrowsStore } from '@/stores/grows'
const props = defineProps<{ id: string; label: string }>()
const store = useGrowsStore()
const photo = ref('')
const loading = ref(false)
const failed = ref(false)

function fail() {
  failed.value = true
  photo.value = ''
}
async function toggle() {
  if (photo.value) {
    photo.value = ''
    return
  }
  loading.value = true
  failed.value = false
  try {
    photo.value = await store.getPhoto(props.id)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
</script>
<template>
  <div>
    <button
      class="text-action"
      type="button"
      :disabled="loading"
      :aria-expanded="!!photo"
      @click="toggle"
    >
      {{ loading ? 'Foto lädt…' : photo ? 'Foto schließen' : 'Foto anzeigen' }}
    </button>
    <p v-if="failed" role="alert" class="warning">Foto konnte nicht geladen werden.</p>
    <img
      v-if="photo"
      :src="photo"
      :alt="label"
      class="max-h-96 rounded-xl"
      @error="fail"
    />
  </div>
</template>
