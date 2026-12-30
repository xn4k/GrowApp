<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { downloadBackup, missingRecords, parseBackup, fileLimit, type Backup } from '@/utils/backup'
import { JournalError, useGrowsStore } from '@/stores/grows'
import JournalDialog from './JournalDialog.vue'

const emit = defineEmits<{ close: [] }>()
const store = useGrowsStore()
const input = ref<HTMLInputElement>()
const busy = ref(false)
const error = ref('')
const info = ref('')
const data = shallowRef<Backup>()
const plan = computed(() => data.value && missingRecords(data.value, store.grows, store.entries))
const skip = computed(() =>
  data.value && plan.value
    ? data.value.grows.length +
      data.value.entries.length -
      plan.value.grows.length -
      plan.value.entries.length
    : 0,
)

async function run(action: 'export' | 'read' | 'import') {
  if (busy.value) return
  busy.value = true
  info.value = ''
  error.value = ''
  try {
    if (action === 'export') {
      const backup = await store.backup()
      try {
        downloadBackup(backup)
      } catch {
        throw new JournalError('Das Gesamtbackup überschreitet die Grenze von 64 MB.')
      }
      info.value = 'Download gestartet.'
    } else if (action === 'read') {
      data.value = undefined
      const file = input.value?.files?.[0]
      if (!file) return
      if (file.size > fileLimit) throw new JournalError('Die Datei überschreitet 64 MB.')
      data.value = parseBackup(JSON.parse(await file.text()))
    } else if (data.value) {
      const count = await store.restore(data.value)
      info.value = count + ' Datensätze importiert.'
      data.value = undefined
      if (input.value) input.value.value = ''
    }
  } catch (reason) {
    if (reason instanceof JournalError) error.value = reason.message
    else if (action === 'read')
      error.value = 'Ungültige Datei. Bitte wähle ein vollständiges Plantlog-Backup (Version 1).'
    else if (action === 'export')
      error.value = 'Kein vollständiger Export möglich. Prüfe Daten, Fotos und Verbindung.'
    else
      error.value =
        'Import unterbrochen. Prüfe Datei und Verbindung. Ein erneuter Import überspringt bereits gespeicherte Daten.'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <JournalDialog title="Datensicherung" :busy="busy" @close="emit('close')">
    <fieldset class="min-w-0 space-y-4" :disabled="busy || !store.current">
      <p class="muted">
        Sichere deine Pflanzen, Einträge und Fotos inklusive Archiv. Die JSON-Datei ist
        unverschlüsselt. Bewahre sie privat auf.
      </p>
      <button class="secondary-button" type="button" @click="run('export')">
        Backup herunterladen
      </button>
      <label class="block border-t border-white/10 pt-4"
        ><span class="field-label">Backup importieren · bis 64 MB</span>
        <input
          ref="input"
          type="file"
          accept=".json,application/json"
          class="field-control"
          @change="run('read')"
        />
      </label>
      <div v-if="plan" class="subtle-card space-y-3">
        <p>Neu · {{ plan.grows.length }} Pflanzen und {{ plan.entries.length }} Einträge</p>
        <p class="muted">
          {{ skip }} vorhandene Datensätze mit gleicher ID werden übersprungen. Auch bei Änderungen
          bleiben deine aktuellen Daten erhalten.
        </p>
        <button
          class="primary-button"
          :disabled="!plan.grows.length && !plan.entries.length"
          type="button"
          @click="run('import')"
        >
          Import bestätigen
        </button>
      </div>
      <p v-if="busy || info" role="status">{{ busy ? 'Bitte warten…' : info }}</p>
      <p v-if="error" role="alert" class="warning">{{ error }}</p>
    </fieldset>
  </JournalDialog>
</template>
