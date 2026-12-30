<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
} from 'vue'
import { format, parseISO } from 'date-fns'
import { journalMessage, useGrowsStore } from '@/stores/grows'
import { statusLabels, type GrowStatus, type Grow, type Entry } from '@/utils/journal'
import PlantDetail from '@/components/journal/PlantDetail.vue'
import JournalEditor, { type Editor } from '@/components/journal/JournalEditor.vue'
import JournalBackup from '@/components/journal/JournalBackup.vue'

const GlobalChatFeed = defineAsyncComponent(() => import('@/components/GlobalChatFeed.vue'))
const store = useGrowsStore()
const editor = shallowRef<Editor>()
const detail = ref<InstanceType<typeof PlantDetail>>()
const backup = ref(false)
const section = ref<'plants' | 'archive' | 'chat'>('plants')
const selectedId = ref('')
const search = ref('')
const filter = ref<GrowStatus | ''>('')
const mobileDetail = ref(false)
const online = ref(navigator.onLine)
const archiving = ref(false)
const notice = ref('')
let noticeTimer: number
function notify(message: string) {
  window.clearTimeout(noticeTimer)
  notice.value = message
  noticeTimer = window.setTimeout(() => {
    notice.value = ''
  }, 5000)
}
const error = ref('')

const active = computed(() => store.grows.filter((row) => !row.value.archived))
const archived = computed(() => store.grows.filter((row) => row.value.archived))
const byGrow = computed(() => {
  const grouped = new Map<string, Entry[]>()
  for (const entry of store.entries) {
    const id = entry.value.growId
    const list = grouped.get(id) ?? []
    list.push(entry)
    grouped.set(id, list)
  }
  return grouped
})
const filtered = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('de')
  const rows = section.value === 'archive' ? archived.value : active.value
  return rows
    .filter(
      ({ value }) =>
        (!filter.value || value.status === filter.value) &&
        (value.name + ' ' + value.notes).toLocaleLowerCase('de').includes(term),
    )
    .sort(
      (a, b) =>
        b.value.startDate.localeCompare(a.value.startDate) ||
        a.value.name.localeCompare(b.value.name, 'de'),
    )
})
const selected = computed(
  () => filtered.value.find((row) => row.id === selectedId.value) ?? filtered.value[0],
)
const invalid = computed(() => store.invalid.grows + store.invalid.entries)
const available = computed(() => online.value && store.current)
function connection(event: Event) {
  online.value = event.type === 'online'
}
onMounted(() => {
  window.addEventListener('offline', connection)
  window.addEventListener('online', connection)
  store.load()
})
onBeforeUnmount(() => {
  window.clearTimeout(noticeTimer)
  window.removeEventListener('offline', connection)
  window.removeEventListener('online', connection)
  store.clear()
})

function show(next: typeof section.value) {
  section.value = next
  mobileDetail.value = false
  filter.value = ''
  search.value = ''
  selectedId.value = ''
  notice.value = ''
  error.value = ''
}
function select(id: string) {
  selectedId.value = id
  mobileDetail.value = true
  if (window.matchMedia('(max-width: 767px)').matches) window.scrollTo(0, 0)
}
async function saved(id: string) {
  if (editor.value?.type === 'plant') show('plants')
  editor.value = undefined
  select(id)
  await nextTick()
  detail.value?.reset()
  notify('Änderungen gespeichert.')
  error.value = ''
}

async function archive(record: Grow | Entry) {
  const restoring = record.value.archived
  const isEntry = 'growId' in record.value
  if (
    archiving.value ||
    (!restoring &&
      !window.confirm(
        isEntry ? 'Eintrag ins Archiv verschieben?' : 'Pflanze und Journal ins Archiv verschieben?',
      ))
  )
    return
  archiving.value = true
  error.value = ''
  notice.value = ''
  try {
    await store.save({ ...record.value, archived: !restoring }, record)
    if (!isEntry) {
      mobileDetail.value = false
      if (restoring) {
        show('plants')
        select(record.id)
      }
    } else detail.value?.reset()
    notify(
      restoring
        ? 'Wiederhergestellt.'
        : 'Archiviert. Du kannst den Datensatz jederzeit wiederherstellen.',
    )
  } catch (reason) {
    error.value = journalMessage(reason)
  } finally {
    archiving.value = false
  }
}
</script>

<template>
  <div class="page-shell">
    <header class="flex flex-wrap items-end justify-between gap-5">
      <div>
        <p class="eyebrow">Pflanzenjournal</p>
        <h1 class="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Mein Growboard</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="secondary-button"
          :disabled="!available"
          @click="backup = true"
        >
          Datensicherung
        </button>
        <button
          type="button"
          class="primary-button"
          :disabled="!available"
          @click="editor = { type: 'plant' }"
        >
          + Pflanze
        </button>
      </div>
    </header>
    <nav class="mt-5 flex gap-1 border-b border-white/10 sm:gap-4" aria-label="Growboard">
      <button type="button" :aria-pressed="section === 'plants'" @click="show('plants')">
        Pflanzen
      </button>
      <button type="button" :aria-pressed="section === 'archive'" @click="show('archive')">
        Archiv ({{ archived.length }})
      </button>
      <button type="button" :aria-pressed="section === 'chat'" @click="show('chat')">
        Community
      </button>
    </nav>
    <p
      v-if="!online || (!store.current && !store.loading && !store.error)"
      class="mt-4 text-amber-200"
      role="status"
    >
      {{ online ? 'Verbinde mit dem Server…' : 'Offline.' }} Daten können unvollständig sein. Zum
      Speichern ist eine Verbindung erforderlich.
    </p>
    <p v-if="store.error" role="alert" class="warning mt-4">
      {{ store.error }} <button class="secondary-button" @click="store.load()">Erneut laden</button>
    </p>
    <p v-if="invalid" class="warning mt-4" role="alert">
      {{ invalid }} fehlerhafte Datensätze bleiben unverändert und werden nicht angezeigt. Eine
      vollständige Sicherung ist derzeit nicht möglich.
    </p>
    <p v-if="error" class="warning mt-4" role="alert">{{ error }}</p>
    <p v-if="notice" role="status" class="mt-4 text-sm text-[#98edb5]">{{ notice }}</p>
    <GlobalChatFeed v-if="section === 'chat'" class="mt-6" />
    <div v-else-if="store.loading" class="surface-card muted mt-6" role="status">
      Journal wird geladen…
    </div>
    <template v-else-if="!store.error">
      <dl
        v-if="section === 'plants'"
        class="my-5 grid grid-cols-3 gap-2 sm:gap-4"
        :class="{ 'hidden md:grid': mobileDetail }"
      >
        <div class="subtle-card">
          <dt>Pflanzen</dt>
          <dd>{{ active.length }}</dd>
        </div>
        <div class="subtle-card">
          <dt>Aktiv</dt>
          <dd class="text-[#74ef9f]">
            {{ active.filter((row) => row.value.status === 'running').length }}
          </dd>
        </div>
        <div class="subtle-card">
          <dt>Geerntet</dt>
          <dd>{{ active.filter((row) => row.value.status === 'harvested').length }}</dd>
        </div>
      </dl>
      <p v-else class="muted my-5">
        Archivierte Pflanzen behalten ihr Journal. Zum Bearbeiten kannst du sie wiederherstellen.
      </p>
      <div
        v-if="!store.grows.length && available"
        class="surface-card grid min-h-60 place-items-center text-center"
      >
        <div>
          <h2 class="text-xl font-semibold">Deine erste Pflanze</h2>
          <p class="muted mx-auto mt-2 max-w-md">
            Lege eine Pflanze an oder importiere ein Backup über die Datensicherung.
          </p>
          <button type="button" class="primary-button mt-5" @click="editor = { type: 'plant' }">
            Pflanze anlegen
          </button>
        </div>
      </div>
      <div v-else class="grid items-start gap-5 md:grid-cols-[minmax(15rem,0.48fr)_minmax(0,1fr)]">
        <aside
          class="surface-card min-w-0"
          :class="{ 'hidden md:block': mobileDetail && selected }"
        >
          <h2 class="mb-4 text-lg font-semibold">
            {{ section === 'archive' ? 'Archiv' : 'Meine Pflanzen' }} · {{ filtered.length }}
          </h2>
          <input
            v-model="search"
            class="field-control"
            type="search"
            aria-label="Pflanzen durchsuchen"
            placeholder="Name oder Notizen…"
          />
          <select v-model="filter" class="field-control mt-2" aria-label="Status filtern">
            <option value="">Alle Status</option>
            <option v-for="(label, status) in statusLabels" :key="status" :value="status">
              {{ label }}
            </option>
          </select>
          <ul class="mt-4 space-y-2">
            <li v-for="row in filtered" :key="row.id">
              <button
                type="button"
                class="plant-choice"
                :aria-pressed="row.id === selected?.id"
                @click="select(row.id)"
              >
                <strong class="block font-semibold">{{ row.value.name }}</strong>
                <span class="muted"
                  >{{ statusLabels[row.value.status] }} ·
                  {{ format(parseISO(row.value.startDate), 'dd.MM.yyyy') }}</span
                >
              </button>
            </li>
          </ul>
          <p v-if="!filtered.length" class="muted" role="status">
            {{
              search || filter
                ? 'Keine passenden Pflanzen.'
                : section === 'archive'
                  ? 'Das Archiv ist leer.'
                  : 'Keine Pflanzen außerhalb des Archivs.'
            }}
          </p>
          <button
            v-if="search || filter"
            type="button"
            class="text-action"
            @click="show(section)"
          >
            Filter zurücksetzen
          </button>
        </aside>
        <div v-if="selected" class="min-w-0" :class="{ 'hidden md:block': !mobileDetail }">
          <button type="button" class="text-action my-2 md:hidden" @click="mobileDetail = false">
            ← Zur Pflanzenliste
          </button>
          <PlantDetail
            :key="selected.id"
            ref="detail"
            :grow="selected"
            :entries="byGrow.get(selected.id) ?? []"
            :busy="archiving || !available"
            @edit="editor = $event"
            @archive="archive"
          />
        </div>
      </div>
    </template>
    <JournalEditor
      v-if="editor"
      :editor="editor"
      :online="online"
      @close="editor = undefined"
      @saved="saved"
    />
    <JournalBackup v-if="backup" @close="backup = false" />
  </div>
</template>

<style scoped>
nav button {
  min-height: 3rem;
  padding: 0 clamp(0.32rem, 1.7vw, 1.1rem);
  border-bottom: 2px solid transparent;
  color: #a6baad;
  font-size: clamp(0.8rem, 3vw, 0.95rem);
  font-weight: 600;
}
nav button[aria-pressed='true'] {
  border-color: var(--accent);
  color: var(--accent);
}
dl div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem;
  padding: 0.8rem clamp(0.35rem, 2vw, 1.3rem);
}
dt {
  font-size: 0.875rem;
  color: #b1c7b9;
}
dd {
  font-size: 1.55rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.plant-choice {
  display: block;
  width: 100%;
  text-align: left;
  border: 1px solid var(--border);
  padding: 0.8rem;
  border-radius: 0.8rem;
  overflow-wrap: anywhere;
}
.plant-choice:hover,
.plant-choice[aria-pressed='true'] {
  border-color: #74ef9f66;
  background: #74ef9f0e;
}
@media (max-width: 560px) {
  dl div {
    flex-direction: column;
    gap: 0;
  }
  dt {
    font-size: 0.8rem;
  }
}
</style>
