import { isObject, readEntry, readPlant, validId, type Plant, type Observation } from './journal'
import { isPhoto } from './photo'

export interface Backup {
  format: 'plantlog'
  version: 1
  exportedAt: string
  grows: { id: string; value: Plant }[]
  entries: { id: string; value: Observation; photo?: string }[]
}

export const fileLimit = 64 * 1024 ** 2

function invalid(): never {
  throw new Error('Das Backup ist unvollständig, beschädigt oder hat ein unbekanntes Format.')
}

function record(input: unknown, ids: Set<string>) {
  if (!isObject(input) || !validId(input.id) || ids.has(input.id) || !isObject(input.value))
    invalid()
  ids.add(input.id)
  return { id: input.id, value: input.value }
}

function exact(input: Record<string, unknown>, parsed: object) {
  if (Object.keys(input).some((key) => !Object.prototype.hasOwnProperty.call(parsed, key)))
    invalid()
}

export function parseBackup(input: unknown): Backup {
  if (
    !isObject(input) ||
    input.format !== 'plantlog' ||
    input.version !== 1 ||
    typeof input.exportedAt !== 'string' ||
    !Number.isFinite(Date.parse(input.exportedAt)) ||
    !Array.isArray(input.grows) ||
    !Array.isArray(input.entries)
  )
    invalid()
  const plantIds = new Set<string>()
  const entryIds = new Set<string>()
  const grows = input.grows.map((row) => {
    const { id, value } = record(row, plantIds)
    const parsed = readPlant(value)
    exact(value, parsed)
    exact(row, { id, value })
    return { id, value: parsed }
  })
  const entries = input.entries.map((row) => {
    const { id, value } = record(row, entryIds)
    const parsed = readEntry(value)
    exact(value, parsed)
    exact(row, { id, value, photo: undefined })
    if (!plantIds.has(parsed.growId)) invalid()
    if (parsed.hasPhoto) {
      if (!isPhoto(row.photo)) invalid()
      return { id, value: parsed, photo: row.photo as string }
    }
    if (row.photo !== undefined) invalid()
    return { id, value: parsed }
  })
  const backup: Backup = {
    format: 'plantlog',
    version: 1,
    exportedAt: input.exportedAt,
    grows,
    entries,
  }
  exact(input, backup)
  return backup
}

export function missingRecords(backup: Backup, grows: { id: string }[], entries: { id: string }[]) {
  const growIds = new Set(grows.map((g) => g.id))
  const entryIds = new Set(entries.map((e) => e.id))
  return {
    grows: backup.grows.filter((g) => !growIds.has(g.id)),
    entries: backup.entries.filter((e) => !entryIds.has(e.id)),
  }
}

export function downloadBackup(backup: Backup) {
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' })
  if (blob.size > fileLimit) throw new Error('Das Gesamtbackup überschreitet die Grenze von 64 MB.')
  const link = document.createElement('a')
  link.download = 'plantlog-' + backup.exportedAt.slice(0, 10) + '.json'
  const url = URL.createObjectURL(blob)
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
