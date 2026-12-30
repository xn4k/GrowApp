import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/lib/firebase-db'
import { useAuthStore } from './auth'
import {
  readPlant,
  readEntry,
  validId,
  type Plant,
  type Observation,
  type Grow,
  type Entry,
  type Stored,
} from '@/utils/journal'
import { isPhoto, verifyPhoto } from '@/utils/photo'
import { missingRecords, parseBackup, type Backup } from '@/utils/backup'

function version(data: DocumentData) {
  const stamp = data.updatedAt ?? data.createdAt
  if (!(stamp instanceof Timestamp) || !(data.createdAt instanceof Timestamp))
    throw new Error('Zeitstempel fehlt.')
  return stamp.seconds + '.' + stamp.nanoseconds
}

function timestamps() {
  return { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
}

export class JournalError extends Error {}

export function journalMessage(error: unknown) {
  if (error instanceof JournalError) return error.message
  return 'Speichern fehlgeschlagen. Prüfe Verbindung und Zugriffsrechte. Deine Eingaben bleiben im Formular.'
}

export const useGrowsStore = defineStore('grows', () => {
  const auth = useAuthStore()
  const grows = shallowRef<Grow[]>([])
  const entries = shallowRef<Entry[]>([])
  const error = ref('')
  const invalid = ref({ grows: 0, entries: 0 })
  const synced = ref({ grows: false, entries: false })
  const loading = ref(true)
  const current = computed(() => !error.value && synced.value.grows && synced.value.entries)
  let session = 0
  let owner = ''
  let stops: Unsubscribe[] = []

  function clear() {
    session++
    stops.forEach((stop) => stop())
    stops = []
    owner = ''
    grows.value = []
    entries.value = []
    error.value = ''
    loading.value = true
    invalid.value = { grows: 0, entries: 0 }
    synced.value = { grows: false, entries: false }
  }

  function assertSession(token: number) {
    if (!owner || auth.user?.uid !== owner || session !== token)
      throw new JournalError('Die Sitzung hat sich geändert.')
    if (!navigator.onLine)
      throw new JournalError(
        'Offline. Bitte stelle die Verbindung wieder her und versuche es erneut.',
      )
  }

  function refs(uid: string) {
    const user = doc(db, 'users', uid)
    return {
      grows: collection(user, 'grows'),
      entries: collection(user, 'entries'),
      photos: collection(user, 'photos'),
    }
  }

  function load() {
    clear()
    if (!auth.user) return
    owner = auth.user.uid
    const token = session
    const paths = refs(owner)
    const received = new Set<string>()
    function listen<T>(
      name: 'grows' | 'entries',
      read: (data: unknown) => T,
      publish: (records: Stored<T>[]) => void,
    ) {
      return onSnapshot(
        paths[name],
        { includeMetadataChanges: true },
        (snapshot) => {
          if (token !== session || owner !== auth.user?.uid || snapshot.metadata.hasPendingWrites)
            return
          const rows: Stored<T>[] = []
          let skipped = 0
          for (const item of snapshot.docs) {
            try {
              if (!validId(item.id)) throw new Error()
              const data = item.data()
              rows.push({ id: item.id, version: version(data), value: read(data) })
            } catch {
              skipped++
            }
          }
          // A cache-only response can be partial. Keep the last confirmed state while reconnecting.
          synced.value[name] = !snapshot.metadata.fromCache
          if (!snapshot.metadata.fromCache || (!received.has(name) && snapshot.size > 0)) {
            publish(rows)
            invalid.value[name] = skipped
          }
          received.add(name)
          loading.value = received.size < 2
        },
        () => {
          if (token !== session) return
          error.value =
            'Das Journal konnte nicht vollständig geladen werden. Prüfe deine Verbindung oder melde dich erneut an.'
          loading.value = false
        },
      )
    }
    stops.push(
      listen('grows', readPlant, (rows) => {
        grows.value = rows
      }),
    )
    stops.push(
      listen('entries', readEntry, (rows) => {
        entries.value = rows
      }),
    )
  }

  async function save<T extends Observation | Plant>(
    value: T,
    original?: Stored<T>,
    photo?: string | null,
  ) {
    const token = session
    assertSession(token)
    const paths = refs(owner)
    const data = 'growId' in value ? readEntry(value) : readPlant(value)
    const path = 'growId' in data ? paths.entries : paths.grows
    const target = original ? doc(path, original.id) : doc(path)
    await runTransaction(
      db,
      async (tx) => {
        assertSession(token)
        const snapshot = await tx.get(target)
        if (
          original
            ? !snapshot.exists() || version(snapshot.data()) !== original.version
            : snapshot.exists()
        ) {
          throw new JournalError(
            'Dieser Datensatz wurde inzwischen geändert. Kopiere deine Eingaben und öffne ihn erneut.',
          )
        }
        if ('growId' in data) {
          const parent = await tx.get(doc(paths.grows, data.growId))
          if (!parent.exists() || parent.data().archived)
            throw new JournalError(
              'Die Pflanze fehlt oder wurde archiviert. Stelle sie zuerst wieder her.',
            )
          const photoRef = doc(paths.photos, target.id)
          if (photo === null && snapshot.data()?.hasPhoto) tx.delete(photoRef)
          if (photo !== undefined && photo !== null) {
            if (!isPhoto(photo)) throw new JournalError('Das Foto ist ungültig.')
            tx.set(photoRef, { jpeg: photo })
          }
        }
        assertSession(token)
        if (original) tx.update(target, { ...data, updatedAt: serverTimestamp() })
        else tx.set(target, { ...data, ...timestamps() })
      },
      { maxAttempts: 3 },
    )
    return target.id
  }

  async function getPhoto(id: string) {
    const token = session
    assertSession(token)
    const snap = await getDocFromServer(doc(refs(owner).photos, id))
    assertSession(token)
    const data: unknown = snap.data()?.jpeg
    if (!isPhoto(data)) throw new JournalError('Ein Foto ist unvollständig.')
    return data
  }

  async function backup() {
    const token = session
    assertSession(token)
    const paths = refs(owner)
    const [plants, logs] = await Promise.all([
      getDocsFromServer(paths.grows),
      getDocsFromServer(paths.entries),
    ])
    const result: Backup = {
      format: 'plantlog',
      version: 1,
      exportedAt: new Date().toISOString(),
      grows: plants.docs.map((row) => ({ id: row.id, value: readPlant(row.data()) })),
      entries: [],
    }
    for (const row of logs.docs) {
      assertSession(token)
      const value = readEntry(row.data())
      const photo = value.hasPhoto ? await verifyPhoto(await getPhoto(row.id)) : undefined
      result.entries.push({ id: row.id, value, photo })
    }
    // Reject a mixed snapshot if another device edited anything while photos were loading.
    for (const [path, start] of [
      [paths.entries, logs],
      [paths.grows, plants],
    ] as const) {
      const latest = await getDocsFromServer(path)
      const versions = new Map(start.docs.map((item) => [item.id, version(item.data())]))
      if (
        latest.size !== start.size ||
        latest.docs.some((item) => versions.get(item.id) !== version(item.data()))
      )
        throw new JournalError(
          'Während der Sicherung gab es Änderungen. Bitte wiederhole den Export.',
        )
    }
    assertSession(token)
    return parseBackup(result)
  }

  async function restore(input: Backup) {
    const token = session
    assertSession(token)
    const paths = refs(owner)
    const data = parseBackup(input)
    const plan = missingRecords(data, grows.value, entries.value)
    for (const row of plan.entries) {
      if (row.photo) await verifyPhoto(row.photo)
    }

    let added = 0
    // Plants first. Five entries per transaction leave room for parent and photo rule lookups.
    for (const name of ['grows', 'entries'] as const) {
      const size = name === 'grows' ? 100 : 5
      for (let offset = 0; offset < plan[name].length; offset += size) {
        const batch = plan[name].slice(offset, offset + size)
        added += await runTransaction(db, async (tx) => {
          assertSession(token)
          const items = await Promise.all(batch.map((row) => tx.get(doc(paths[name], row.id))))
          assertSession(token)
          let count = 0
          for (const [index, row] of batch.entries()) {
            if (items[index]?.exists()) continue
            tx.set(doc(paths[name], row.id), { ...row.value, ...timestamps() })
            if ('photo' in row && row.photo) tx.set(doc(paths.photos, row.id), { jpeg: row.photo })
            count++
          }
          return count
        })
      }
    }
    return added
  }

  return {
    grows,
    entries,
    error,
    invalid,
    loading,
    current,
    load,
    clear,
    save,
    getPhoto,
    backup,
    restore,
  }
})
