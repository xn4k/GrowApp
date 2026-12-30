<script setup lang="ts">
import { computed, ref } from 'vue'
import { format } from 'date-fns'
import JournalDialog from './JournalDialog.vue'
import { journalMessage, useGrowsStore } from '@/stores/grows'
import { harvestDateISO } from '@/utils/grow'
import {
  statusLabels,
  kindLabels,
  readEntry,
  readPlant,
  type Grow,
  type Entry,
  type Plant,
  type Observation,
} from '@/utils/journal'
import { compressPhoto } from '@/utils/photo'

export type Editor =
  { type: 'plant'; original?: Grow } | { type: 'entry'; growId: string; original?: Entry }
const props = defineProps<{ editor: Editor; online: boolean }>()
const emit = defineEmits<{ close: []; saved: [growId: string] }>()
const store = useGrowsStore()
const editor = props.editor
const plant = ref<Plant>(
  editor.type === 'plant' && editor.original
    ? { ...editor.original.value }
    : {
        name: '',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        vegDays: 28,
        flowerDays: 56,
        status: 'running',
        notes: '',
        archived: false,
      },
)
const entry = ref<Observation>(
  editor.type === 'entry' && editor.original
    ? { ...editor.original.value }
    : {
        growId: editor.type === 'entry' ? editor.growId : '',
        date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        kind: 'observation',
        text: '',
        hasPhoto: false,
        archived: false,
      },
)
const title =
  editor.type === 'plant'
    ? editor.original
      ? 'Pflanze bearbeiten'
      : 'Pflanze anlegen'
    : editor.original
      ? 'Eintrag bearbeiten'
      : 'Neuer Eintrag'
const saving = ref(false)
const converting = ref(false)
const photo = ref<string | null>()
const error = ref('')
const draft = computed(() => JSON.stringify(editor.type === 'plant' ? plant.value : entry.value))
const initial = draft.value
const dirty = computed(() => draft.value !== initial || photo.value !== undefined)
const harvest = computed(() =>
  harvestDateISO(plant.value.startDate, plant.value.vegDays, plant.value.flowerDays),
)

async function choosePhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  converting.value = true
  error.value = ''
  try {
    const converted = await compressPhoto(file)
    if (
      editor.type === 'entry' &&
      editor.original?.value.hasPhoto &&
      !window.confirm('Bisheriges Foto beim Speichern ersetzen?')
    )
      return
    photo.value = converted
    entry.value.hasPhoto = true
  } catch {
    error.value = 'Foto nicht übernommen. Bitte wähle ein lesbares JPEG, PNG oder WebP bis 12 MB.'
  } finally {
    converting.value = false
  }
}

function removePhoto() {
  photo.value = null
  entry.value.hasPhoto = false
}

async function submit() {
  if (saving.value || converting.value) return
  error.value = ''
  saving.value = true
  try {
    if (editor.type === 'plant') {
      const value = readPlant({ ...plant.value, name: plant.value.name.trim() })
      const id = await store.save(value, editor.original)
      emit('saved', id)
    } else {
      const value = readEntry(entry.value)
      await store.save(value, editor.original, photo.value)
      emit('saved', value.growId)
    }
  } catch (reason) {
    error.value = journalMessage(reason)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <JournalDialog :title="title" :busy="saving || converting" :dirty="dirty" @close="emit('close')">
    <form @submit.prevent="submit">
      <fieldset class="min-w-0 space-y-4" :disabled="saving || converting">
        <template v-if="editor.type === 'plant'">
          <label class="block"
            ><span class="field-label">Name</span>
            <input
              id="grow-name"
              v-model="plant.name"
              autofocus
              class="field-control"
              placeholder="z. B. Minze am Fenster"
              maxlength="80"
              required
            />
          </label>
          <div class="grid gap-3 sm:grid-cols-2">
            <label
              ><span class="field-label">Startdatum</span>
              <input
                id="grow-start"
                v-model="plant.startDate"
                class="field-control"
                type="date"
                min="0100-01-01"
                max="9999-12-31"
                required
              />
            </label>
            <label
              ><span class="field-label">Status</span>
              <select id="grow-status" v-model="plant.status" class="field-control">
                <option v-for="(label, status) in statusLabels" :key="status" :value="status">
                  {{ label }}
                </option>
              </select>
            </label>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <label
              ><span class="field-label">Vegetation (Tage)</span>
              <input
                id="veg-days"
                v-model.number="plant.vegDays"
                class="field-control"
                type="number"
                min="0"
                max="365"
                required
              />
            </label>
            <label
              ><span class="field-label">Blüte (Tage)</span>
              <input
                id="flower-days"
                v-model.number="plant.flowerDays"
                class="field-control"
                type="number"
                min="0"
                max="365"
                required
              />
            </label>
          </div>
          <p class="muted">
            Erntefenster · {{ plant.vegDays || plant.flowerDays ? harvest : 'Keine Prognose' }}
          </p>
          <label class="block"
            ><span class="field-label">Notizen zur Pflanze</span>
            <textarea
              id="plant-notes"
              v-model="plant.notes"
              class="field-control"
              maxlength="4000"
              rows="3"
              placeholder="Standort, Sorte, Besonderheiten…"
            ></textarea>
          </label>
        </template>
        <template v-else>
          <label class="block"
            ><span class="field-label">Datum und Uhrzeit</span>
            <input
              id="entry-date"
              v-model="entry.date"
              class="field-control"
              type="datetime-local"
              min="0100-01-01T00:00"
              max="9999-12-31T23:59"
              required
            />
          </label>
          <label class="block"
            ><span class="field-label">Kategorie</span>
            <select id="entry-kind" v-model="entry.kind" class="field-control">
              <option v-for="(label, kind) in kindLabels" :key="kind" :value="kind">
                {{ label }}
              </option>
            </select>
          </label>
          <label class="block"
            ><span class="field-label">Notiz</span>
            <textarea
              id="entry-text"
              v-model="entry.text"
              autofocus
              rows="4"
              class="field-control"
              maxlength="4000"
              placeholder="Was hat sich verändert?"
              :required="!entry.hasPhoto"
            ></textarea>
          </label>
          <div class="subtle-card">
            <label
              ><span class="field-label">{{
                entry.hasPhoto ? 'Foto ersetzen' : 'Foto hinzufügen'
              }}</span>
              <input
                id="entry-photo"
                class="w-full text-sm file:mr-2 file:cursor-pointer file:rounded-lg file:bg-white/10 file:p-2"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                @change="choosePhoto"
              />
            </label>
            <p class="muted mt-2">Bis 12 MB · Gespeichert wird ein verkleinertes JPEG.</p>
            <p v-if="converting" role="status">Foto wird verkleinert…</p>
            <img
              v-if="photo"
              :src="photo"
              class="mt-3 max-h-40 rounded-lg"
              alt="Vorschau des ausgewählten Fotos"
            />
            <button
              v-if="entry.hasPhoto"
              type="button"
              class="text-action"
              @click="removePhoto"
            >
              Foto entfernen
            </button>
            <p v-if="photo === null && editor.original?.value.hasPhoto" class="muted">
              Beim Speichern wird das bisherige Foto gelöscht.
            </p>
          </div>
        </template>
        <p v-if="error" class="warning" role="alert">{{ error }}</p>
        <p v-if="!store.current || !online" class="muted" role="status">
          Warte auf die Verbindung. Lass dieses Fenster geöffnet.
        </p>
        <button
          class="primary-button w-full"
          type="submit"
          :disabled="
            !store.current ||
            !online ||
            (editor.type === 'plant' ? !plant.name.trim() : !entry.text.trim() && !entry.hasPhoto)
          "
        >
          {{ saving ? 'Speichert…' : 'Speichern' }}
        </button>
      </fieldset>
    </form>
  </JournalDialog>
</template>
