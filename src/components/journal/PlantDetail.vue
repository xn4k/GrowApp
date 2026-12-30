<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { format, parseISO } from 'date-fns'
import { cycleSnapshot, harvestDateISO } from '@/utils/grow'
import {
  statusLabels,
  kindLabels,
  timeline,
  type Grow,
  type Entry,
  type Kind,
} from '@/utils/journal'
import type { Editor } from './JournalEditor.vue'
import EntryPhoto from './EntryPhoto.vue'

const props = defineProps<{ grow: Grow; entries: Entry[]; busy: boolean }>()
const emit = defineEmits<{ edit: [editor: Editor]; archive: [record: Grow | Entry] }>()
const plant = computed(() => props.grow.value)
const now = ref(new Date())
let timer: number
onMounted(() => {
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 60_000)
})
onBeforeUnmount(() => clearInterval(timer))
const cycle = computed(() =>
  cycleSnapshot(plant.value.startDate, plant.value.vegDays, plant.value.flowerDays, now.value),
)
const plannedCycle = computed(() => !!(plant.value.vegDays || plant.value.flowerDays))
const phase = computed(() =>
  plant.value.status === 'running' && plannedCycle.value
    ? cycle.value.phaseLabel
    : statusLabels[plant.value.status],
)
const progress = computed(() =>
  plant.value.status === 'harvested'
    ? 100
    : plant.value.status === 'planned'
      ? 0
      : cycle.value.progress,
)
const term = ref('')
const kind = ref<Kind | ''>('')
const archived = ref(false)
const oldest = ref(false)
const visible = computed(() =>
  timeline(props.entries, archived.value, term.value, kind.value, oldest.value),
)
const archivedCount = computed(() => props.entries.filter((entry) => entry.value.archived).length)
const count = ref(25)
function reset() {
  term.value = ''
  kind.value = ''
  archived.value = false
  oldest.value = false
  count.value = 25
}
defineExpose({ reset })
</script>
<template>
  <section class="min-w-0 space-y-5" aria-labelledby="plant-name">
    <article class="surface-card plant">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0 flex-1">
          <span class="eyebrow">{{ phase }}</span>
          <h2 id="plant-name" class="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {{ plant.name }}
          </h2>
          <p class="muted mt-2">
            Start {{ format(parseISO(plant.startDate), 'dd.MM.yyyy') }} · {{ plant.vegDays }} Tage
            Vegetation · {{ plant.flowerDays }} Tage Blüte
          </p>
        </div>
        <div
          v-if="plannedCycle && plant.status !== 'aborted'"
          class="cycle-ring"
          :style="{ '--progress': progress + '%' }"
        >
          <span>{{ progress }} %</span>
        </div>
      </div>
      <div
        v-if="plannedCycle && plant.status !== 'aborted'"
        class="mt-4 flex flex-wrap justify-between gap-1 text-sm"
      >
        <span class="muted"
          >Prognose · {{ harvestDateISO(plant.startDate, plant.vegDays, plant.flowerDays) }}</span
        >
        <span v-if="plant.status === 'running' && cycle.remainingDays"
          >Noch ca. {{ cycle.remainingDays }} Tage</span
        >
      </div>
      <p
        v-if="plant.notes"
        class="mt-4 whitespace-pre-wrap border-t border-white/10 pt-4 text-sm leading-6"
      >
        {{ plant.notes }}
      </p>
      <div class="mt-3 flex flex-wrap gap-x-5">
        <button
          v-if="!plant.archived"
          class="text-action"
          type="button"
          @click="emit('edit', { type: 'plant', original: grow })"
        >
          Pflanze bearbeiten
        </button>
        <button class="text-action" type="button" :disabled="busy" @click="emit('archive', grow)">
          {{ plant.archived ? 'Pflanze wiederherstellen' : 'Pflanze archivieren' }}
        </button>
      </div>
    </article>
    <section class="surface-card" aria-labelledby="journal-title">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-xl font-semibold" id="journal-title">Journal</h2>
        <button
          v-if="!plant.archived"
          class="primary-button"
          type="button"
          @click="emit('edit', { type: 'entry', growId: grow.id })"
        >
          + Eintrag
        </button>
      </div>
      <template v-if="entries.length || archived || term || kind">
        <div class="mt-4 grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <input
            v-model="term"
            type="search"
            class="field-control col-span-2 sm:col-span-1"
            aria-label="Journal durchsuchen"
            placeholder="Einträge suchen…"
          />
          <select v-model="kind" class="field-control" aria-label="Kategorie filtern">
            <option value="">Alle Arten</option>
            <option v-for="(label, key) in kindLabels" :key="key" :value="key">{{ label }}</option>
          </select>
          <button type="button" class="secondary-button" @click="oldest = !oldest">
            {{ oldest ? '↑ Älteste' : '↓ Neueste' }}
          </button>
        </div>
        <label v-if="archivedCount || archived" class="muted mt-2 flex min-h-11 items-center gap-2">
          <input v-model="archived" type="checkbox" class="size-4 accent-[#74ef9f]" />Archivierte
          Einträge ({{ archivedCount }})
        </label>
      </template>
      <ol v-if="visible.length" class="timeline mt-5">
        <li
          v-for="{ id, value, version } in visible.slice(0, count)"
          :key="id"
          class="relative pl-6"
        >
          <div class="flex flex-wrap items-baseline gap-x-3">
            <h3 class="font-semibold">{{ kindLabels[value.kind] }}</h3>
            <time class="muted" :datetime="value.date">{{
              format(parseISO(value.date), 'dd.MM.yyyy · HH:mm')
            }}</time>
          </div>
          <p v-if="value.text" class="mt-2 whitespace-pre-wrap leading-7 text-[#dce9df]">
            {{ value.text }}
          </p>
          <EntryPhoto
            v-if="value.hasPhoto"
            :key="version"
            :id="id"
            :label="'Foto von ' + plant.name + ' am ' + format(parseISO(value.date), 'dd.MM.yyyy')"
          />
          <div v-if="!plant.archived" class="flex flex-wrap gap-x-5">
            <button
              v-if="!archived"
              class="text-action"
              type="button"
              @click="
                emit('edit', { type: 'entry', growId: grow.id, original: { id, value, version } })
              "
            >
              Bearbeiten
            </button>
            <button
              class="text-action"
              type="button"
              :disabled="busy"
              @click="emit('archive', { id, value, version })"
            >
              {{ archived ? 'Wiederherstellen' : 'Archivieren' }}
            </button>
          </div>
        </li>
      </ol>
      <p v-else class="muted py-6">
        {{
          entries.length || archived
            ? 'Keine passenden Einträge.'
            : 'Noch keine Einträge. Halte hier Beobachtungen, Pflege und Fotos fest.'
        }}
      </p>
      <button
        v-if="visible.length > count"
        type="button"
        class="secondary-button"
        @click="count += 25"
      >
        Weitere Einträge
      </button>
    </section>
  </section>
</template>
<style scoped>
section {
  overflow-wrap: anywhere;
}
.plant {
  background:
    radial-gradient(ellipse at 98% 0%, #29654166, transparent 65%),
    linear-gradient(145deg, #13271c, #0b1811);
}
.cycle-ring {
  display: grid;
  place-items: center;
  width: clamp(4rem, 14vw, 5.25rem);
  aspect-ratio: 1;
  border-radius: 50%;
  background: conic-gradient(var(--accent) var(--progress), #ffffff12 0);
}
.cycle-ring span {
  width: calc(100% - 0.55rem);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #10251c;
  font-size: 0.95rem;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.timeline li {
  border-left: 1px solid #74ef9f40;
  margin-left: 0.4rem;
  padding-bottom: 1.5rem;
}
.timeline li:last-child {
  border-color: transparent;
  padding-bottom: 0;
}
.timeline li::before {
  content: '';
  background: #74ef9f;
  border: 3px solid #224732;
  width: 0.85rem;
  height: 0.85rem;
  border-radius: 50%;
  position: absolute;
  left: -0.45rem;
  top: 0.34rem;
}
</style>
