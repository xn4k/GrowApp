<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { format } from 'date-fns'
import GlobalChatFeed from '@/components/GlobalChatFeed.vue'
import CountUp from '@/components/motion/CountUp.vue'
import RevealOnScroll from '@/components/motion/RevealOnScroll.vue'
import SpotlightCard from '@/components/motion/SpotlightCard.vue'
import { isGrowStatus, useGrowsStore, type Grow, type GrowStatus } from '@/stores/grows'
import { cycleSnapshot, harvestDateISO, type CycleSnapshot } from '@/utils/grow'

type FilterValue = 'all' | GrowStatus

const store = useGrowsStore()
const name = ref('')
const start = ref(format(new Date(), 'yyyy-MM-dd'))
const veg = ref(28)
const flower = ref(56)
const status = ref<GrowStatus>('running')
const filter = ref<FilterValue>('all')
const saving = ref(false)
const formError = ref('')
const savingNotes = ref<string[]>([])
const savingStatuses = ref<string[]>([])
const deleting = ref<string[]>([])

const statusLabels: Record<GrowStatus, string> = {
  planned: 'Geplant',
  running: 'Aktiv',
  harvested: 'Geerntet',
  aborted: 'Abgebrochen',
}

const harvest = computed(() => harvestDateISO(start.value, veg.value, flower.value))
const activeCount = computed(() => store.grows.filter((grow) => grow.status === 'running').length)
const harvestedCount = computed(
  () => store.grows.filter((grow) => grow.status === 'harvested').length,
)
const filteredGrows = computed(() => {
  if (filter.value === 'all') return store.grows
  return store.grows.filter((grow) => grow.status === filter.value)
})

onMounted(async () => {
  try {
    await store.load()
  } catch {
    // Der Store zeigt die passende Fehlermeldung im Dashboard.
  }
})

onBeforeUnmount(() => {
  store.clear()
})

async function addGrow() {
  formError.value = ''
  if (!name.value.trim()) return

  const vegDays = Math.max(0, Math.min(365, Math.round(Number(veg.value) || 0)))
  const flowerDays = Math.max(0, Math.min(365, Math.round(Number(flower.value) || 0)))
  saving.value = true

  try {
    await store.add({
      name: name.value.trim().slice(0, 80),
      startDate: start.value,
      vegDays,
      flowerDays,
      status: status.value,
      notes: '',
    })
    name.value = ''
  } catch {
    formError.value = 'Der Grow konnte nicht angelegt werden.'
  } finally {
    saving.value = false
  }
}

async function saveNotes(grow: Grow) {
  if (savingNotes.value.includes(grow.id)) return
  savingNotes.value.push(grow.id)

  try {
    grow.notes = grow.notes.trim().slice(0, 4000)
    await store.updateNotes(grow.id, grow.notes)
  } catch {
    // Der Store zeigt die passende Fehlermeldung im Dashboard.
  } finally {
    savingNotes.value = savingNotes.value.filter((id) => id !== grow.id)
  }
}

async function changeStatus(grow: Grow, value: unknown) {
  if (!isGrowStatus(value) || savingStatuses.value.includes(grow.id)) return
  savingStatuses.value.push(grow.id)

  try {
    await store.updateStatus(grow.id, value)
  } catch {
    // Der Store zeigt die passende Fehlermeldung im Dashboard.
  } finally {
    savingStatuses.value = savingStatuses.value.filter((id) => id !== grow.id)
  }
}

async function removeGrow(grow: Grow) {
  if (
    !window.confirm(
      '„' + grow.name + '“ wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.',
    )
  )
    return

  deleting.value.push(grow.id)
  try {
    await store.deleteGrow(grow.id)
  } catch {
    // Der Store zeigt die passende Fehlermeldung im Dashboard.
  } finally {
    deleting.value = deleting.value.filter((id) => id !== grow.id)
  }
}

function snapshot(grow: Grow): CycleSnapshot {
  return cycleSnapshot(grow.startDate, grow.vegDays, grow.flowerDays)
}

function phaseLabel(grow: Grow) {
  if (grow.status === 'harvested') return 'Geerntet'
  if (grow.status === 'aborted') return 'Gestoppt'
  if (grow.status === 'planned') return 'Geplant'
  return snapshot(grow).phaseLabel
}

function remainingLabel(grow: Grow) {
  if (grow.status === 'harvested') return 'Abgeschlossen'
  if (grow.status === 'aborted') return 'Gestoppt'
  const days = snapshot(grow).remainingDays
  return days === 0 ? 'Erntefenster' : 'Noch ca. ' + days + ' Tage'
}

function progress(grow: Grow) {
  if (grow.status === 'harvested') return 100
  return snapshot(grow).progress
}

function statusTone(growStatus: GrowStatus) {
  if (growStatus === 'running') return 'border-[#74ef9f]/20 bg-[#74ef9f]/8 text-[#74ef9f]'
  if (growStatus === 'harvested') return 'border-sky-300/20 bg-sky-300/8 text-sky-200'
  if (growStatus === 'aborted') return 'border-red-300/20 bg-red-300/8 text-red-200'
  return 'border-amber-200/20 bg-amber-200/8 text-amber-100'
}
</script>

<template>
  <div class="page-shell">
    <RevealOnScroll
      as="section"
      class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        <p class="eyebrow">Persönliches Dashboard</p>
        <h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Mein Growboard</h1>
        <p class="mt-2 max-w-2xl text-[#91a99a]">
          Zyklen planen, Fortschritt einordnen und Beobachtungen direkt am Grow festhalten.
        </p>
      </div>
      <label class="w-full sm:w-44">
        <span class="field-label">Ansicht filtern</span>
        <select v-model="filter" class="field-control">
          <option value="all">Alle Grows</option>
          <option value="planned">Geplant</option>
          <option value="running">Aktiv</option>
          <option value="harvested">Geerntet</option>
          <option value="aborted">Abgebrochen</option>
        </select>
      </label>
    </RevealOnScroll>

    <RevealOnScroll as="section" class="mt-7 grid gap-3 sm:grid-cols-3" :delay="50">
      <SpotlightCard class="subtle-card stat-card" :tilt="false">
        <p class="text-xs font-semibold uppercase tracking-wider text-[#718577]">Gesamt</p>
        <p class="mt-2 text-3xl font-semibold"><CountUp :value="store.grows.length" /></p>
      </SpotlightCard>
      <SpotlightCard class="subtle-card stat-card" :tilt="false">
        <p class="text-xs font-semibold uppercase tracking-wider text-[#718577]">Aktiv</p>
        <p class="mt-2 text-3xl font-semibold text-[#74ef9f]"><CountUp :value="activeCount" /></p>
      </SpotlightCard>
      <SpotlightCard class="subtle-card stat-card" :tilt="false">
        <p class="text-xs font-semibold uppercase tracking-wider text-[#718577]">Geerntet</p>
        <p class="mt-2 text-3xl font-semibold"><CountUp :value="harvestedCount" /></p>
      </SpotlightCard>
    </RevealOnScroll>

    <p
      v-if="store.error"
      class="mt-5 rounded-xl border border-red-300/15 bg-red-300/7 px-4 py-3 text-sm text-[#ffaaaa]"
      role="alert"
    >
      {{ store.error }}
    </p>

    <div class="mt-7 grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
      <aside class="surface-card lg:sticky lg:top-24">
        <p class="eyebrow">Neuer Eintrag</p>
        <h2 class="mt-2 text-xl font-semibold">Grow anlegen</h2>
        <p class="mt-1 text-sm text-[#718577]">Die Werte bleiben später jederzeit anpassbar.</p>

        <form class="mt-6 space-y-4" @submit.prevent="addGrow">
          <div>
            <label class="field-label" for="grow-name">Name</label>
            <input
              id="grow-name"
              v-model="name"
              class="field-control"
              maxlength="80"
              placeholder="z. B. Polar Gelato"
              required
            />
          </div>

          <div>
            <label class="field-label" for="grow-start">Startdatum</label>
            <input id="grow-start" v-model="start" class="field-control" type="date" required />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="field-label" for="veg-days">Vegetation</label>
              <div class="relative">
                <input
                  id="veg-days"
                  v-model.number="veg"
                  class="field-control pr-12"
                  type="number"
                  min="0"
                  max="365"
                  required
                />
                <span
                  class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#718577]"
                  >Tage</span
                >
              </div>
            </div>
            <div>
              <label class="field-label" for="flower-days">Blüte</label>
              <div class="relative">
                <input
                  id="flower-days"
                  v-model.number="flower"
                  class="field-control pr-12"
                  type="number"
                  min="0"
                  max="365"
                  required
                />
                <span
                  class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#718577]"
                  >Tage</span
                >
              </div>
            </div>
          </div>

          <div>
            <label class="field-label" for="grow-status">Status</label>
            <select id="grow-status" v-model="status" class="field-control">
              <option value="planned">Geplant</option>
              <option value="running">Aktiv</option>
              <option value="harvested">Geerntet</option>
              <option value="aborted">Abgebrochen</option>
            </select>
          </div>

          <div class="subtle-card !p-3.5">
            <p class="text-xs text-[#718577]">Voraussichtliches Erntefenster</p>
            <p class="mt-1 font-semibold text-[#dce9df]">{{ harvest }}</p>
          </div>

          <p v-if="formError" class="text-sm text-[#ffaaaa]" role="alert">{{ formError }}</p>

          <button class="primary-button w-full" type="submit" :disabled="saving">
            {{ saving ? 'Wird gespeichert…' : 'Grow speichern' }}
          </button>
        </form>
      </aside>

      <section aria-labelledby="grow-list-heading">
        <div class="mb-4 flex items-center justify-between">
          <h2 id="grow-list-heading" class="text-xl font-semibold">Deine Grows</h2>
          <span class="text-sm text-[#718577]">{{ filteredGrows.length }} Einträge</span>
        </div>

        <div
          v-if="store.loading"
          class="surface-card grid min-h-52 place-items-center text-sm text-[#718577]"
        >
          Grow-Daten werden geladen…
        </div>

        <div
          v-else-if="filteredGrows.length === 0"
          class="surface-card grid min-h-52 place-items-center text-center"
        >
          <div>
            <p class="text-lg font-semibold">Hier ist noch Platz.</p>
            <p class="mt-1 max-w-sm text-sm leading-6 text-[#718577]">
              {{
                filter === 'all'
                  ? 'Lege links deinen ersten Grow an.'
                  : 'Für diesen Filter gibt es noch keine Einträge.'
              }}
            </p>
          </div>
        </div>

        <div v-else class="space-y-4">
          <SpotlightCard
            v-for="grow in filteredGrows"
            :key="grow.id"
            as="article"
            class="surface-card grow-card"
            :tilt="false"
          >
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="truncate text-xl font-semibold">{{ grow.name }}</h3>
                  <span
                    class="rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                    :class="statusTone(grow.status)"
                  >
                    {{ phaseLabel(grow) }}
                  </span>
                </div>
                <p class="mt-1 text-sm text-[#718577]">
                  Start {{ grow.startDate }} · Veg {{ grow.vegDays }} T. · Blüte
                  {{ grow.flowerDays }} T.
                </p>
              </div>

              <select
                class="field-control !w-auto min-w-32 !py-2 text-sm"
                :value="grow.status"
                :disabled="savingStatuses.includes(grow.id)"
                :aria-label="'Status von ' + grow.name"
                @change="changeStatus(grow, ($event.target as HTMLSelectElement).value)"
              >
                <option v-for="(label, value) in statusLabels" :key="value" :value="value">
                  {{ label }}
                </option>
              </select>
            </div>

            <div class="mt-5">
              <div class="mb-2 flex items-center justify-between text-sm">
                <span class="text-[#91a99a]">{{ remainingLabel(grow) }}</span>
                <strong>{{ progress(grow) }} %</strong>
              </div>
              <div class="h-2 overflow-hidden rounded-full bg-white/7">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-[#3dd879] to-[#9bf7b9] transition-[width] duration-500"
                  :style="{ width: progress(grow) + '%' }"
                ></div>
              </div>
              <p class="mt-2 text-xs text-[#718577]">
                Prognose: {{ harvestDateISO(grow.startDate, grow.vegDays, grow.flowerDays) }}
              </p>
            </div>

            <div class="mt-5">
              <div class="mb-1.5 flex items-center justify-between">
                <label class="text-sm font-medium" :for="'notes-' + grow.id">Notizen</label>
                <span v-if="savingNotes.includes(grow.id)" class="text-xs text-[#718577]"
                  >Speichert…</span
                >
              </div>
              <textarea
                :id="'notes-' + grow.id"
                v-model="grow.notes"
                class="field-control min-h-24 resize-y"
                maxlength="4000"
                rows="3"
                placeholder="Geruch, Stretch, EC/pH, Auffälligkeiten…"
                @blur="saveNotes(grow)"
              ></textarea>
            </div>

            <div class="mt-4 flex justify-end border-t border-white/7 pt-4">
              <button
                type="button"
                class="danger-button"
                :disabled="deleting.includes(grow.id)"
                @click="removeGrow(grow)"
              >
                {{ deleting.includes(grow.id) ? 'Wird gelöscht…' : 'Grow löschen' }}
              </button>
            </div>
          </SpotlightCard>
        </div>
      </section>
    </div>

    <section class="mt-8">
      <div class="mb-4">
        <p class="eyebrow">Community</p>
        <h2 class="mt-1 text-xl font-semibold">Austausch mit Mitgliedern</h2>
      </div>
      <GlobalChatFeed />
    </section>
  </div>
</template>

<style scoped>
.stat-card,
.grow-card {
  transition:
    border-color 220ms ease,
    box-shadow 220ms ease;
}
.stat-card:hover,
.grow-card:hover {
  border-color: rgba(116, 239, 159, 0.28);
  box-shadow:
    0 24px 70px rgba(0, 0, 0, 0.3),
    0 0 38px rgba(116, 239, 159, 0.045);
}
</style>
