import { parseLocalDate } from './grow'

export const statusLabels = {
  planned: 'Geplant',
  running: 'Aktiv',
  harvested: 'Geerntet',
  aborted: 'Abgebrochen',
} as const
export const kindLabels = {
  observation: 'Beobachtung',
  water: 'Gießen',
  feed: 'Düngen',
  care: 'Pflege',
} as const
export type GrowStatus = keyof typeof statusLabels
export type Kind = keyof typeof kindLabels

export interface Plant {
  name: string
  startDate: string
  vegDays: number
  flowerDays: number
  status: GrowStatus
  notes: string
  archived: boolean
}
export interface Observation {
  growId: string
  date: string
  kind: Kind
  text: string
  hasPhoto: boolean
  archived: boolean
}
export interface Stored<T> {
  id: string
  version: string
  value: T
}
export type Grow = Stored<Plant>
export type Entry = Stored<Observation>

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function validId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id) && !/^__.*__$/.test(id)
}

function days(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 365
}

export function readPlant(value: unknown): Plant {
  if (
    !isObject(value) ||
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    value.name.length > 80 ||
    typeof value.startDate !== 'string' ||
    !parseLocalDate(value.startDate) ||
    !days(value.vegDays) ||
    !days(value.flowerDays) ||
    typeof value.status !== 'string' ||
    !Object.prototype.hasOwnProperty.call(statusLabels, value.status) ||
    (value.notes !== undefined && (typeof value.notes !== 'string' || value.notes.length > 4000)) ||
    (value.archived !== undefined && typeof value.archived !== 'boolean')
  )
    throw new Error('Ungültige Pflanzendaten.')
  return {
    name: value.name,
    startDate: value.startDate,
    vegDays: value.vegDays,
    flowerDays: value.flowerDays,
    status: value.status as GrowStatus,
    notes: value.notes ?? '',
    archived: value.archived ?? false,
  }
}

export function readEntry(value: unknown): Observation {
  if (
    !isObject(value) ||
    !validId(value.growId) ||
    typeof value.date !== 'string' ||
    !parseLocalDate(value.date.slice(0, 10)) ||
    !/^.{10}T([01]\d|2[0-3]):[0-5]\d$/.test(value.date) ||
    typeof value.kind !== 'string' ||
    !Object.prototype.hasOwnProperty.call(kindLabels, value.kind) ||
    typeof value.text !== 'string' ||
    value.text.length > 4000 ||
    typeof value.hasPhoto !== 'boolean' ||
    (!value.hasPhoto && !value.text.trim()) ||
    typeof value.archived !== 'boolean'
  )
    throw new Error('Ungültiger Journaleintrag.')
  return {
    growId: value.growId,
    date: value.date,
    kind: value.kind as Kind,
    text: value.text,
    hasPhoto: value.hasPhoto,
    archived: value.archived,
  }
}

export function timeline(
  entries: Entry[],
  archived: boolean,
  search: string,
  kind: Kind | '',
  oldest: boolean,
) {
  const term = search.trim().toLocaleLowerCase('de')
  return entries
    .filter(
      ({ value }) =>
        value.archived === archived &&
        (!kind || value.kind === kind) &&
        (value.text + ' ' + kindLabels[value.kind] + ' ' + value.date)
          .toLocaleLowerCase('de')
          .includes(term),
    )
    .sort(
      (a, b) =>
        (oldest ? 1 : -1) * (a.value.date.localeCompare(b.value.date) || a.id.localeCompare(b.id)),
    )
}
