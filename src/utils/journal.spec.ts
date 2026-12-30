import { describe, expect, it } from 'vitest'
import { readEntry, readPlant, timeline, type Entry } from './journal'
import { parseBackup, missingRecords } from './backup'
import { isPhoto, photoLimit } from './photo'
import { safeName, validName } from '@/stores/auth'

const plant = {
  name: 'Minze',
  startDate: '2024-02-29',
  vegDays: 0,
  flowerDays: 20,
  status: 'planned',
}
const entry = {
  growId: 'p1',
  date: '2026-03-07T08:03',
  kind: 'water',
  text: 'Blätter grün',
  archived: false,
  hasPhoto: false,
}
const backup = {
  format: 'plantlog',
  version: 1,
  exportedAt: '2026-03-10T00:00:00Z',
  grows: [{ id: 'p1', value: plant }],
  entries: [{ id: 'e1', value: entry }],
}

describe('Journal', () => {
  it('akzeptiert alte Pflanzen ohne Notiz und Archivstatus', () => {
    expect(readPlant(plant)).toEqual({ ...plant, notes: '', archived: false })
  })
  it.each([
    { name: '  ' },
    { vegDays: -1 },
    { flowerDays: 366 },
    { vegDays: 1.2 },
    { vegDays: '' },
    { status: 'constructor' },
    { startDate: '2023-02-29' },
    { archived: 0 },
    { notes: null },
  ])('lehnt ungültige Pflanzendaten ab %o', (patch) => {
    expect(() => readPlant({ ...plant, ...patch })).toThrow()
  })
  it.each([
    { text: ' \n ' },
    { date: '2026-04-31T00:01' },
    { date: '2026-04-01T24:00' },
    { kind: 'toString' },
    { growId: '../fremd' },
    { text: 'a'.repeat(4001) },
  ])('prüft Einträge vor dem Schreiben', (patch) => {
    expect(() => readEntry({ ...entry, ...patch })).toThrow()
  })
  it('sortiert und filtert ohne das Original zu verändern', () => {
    const row = (id: string, patch: object): Entry => ({
      id,
      version: '1',
      value: readEntry({ ...entry, ...patch }),
    })
    const rows = [
      row('a', {}),
      row('b', { date: '2026-03-07T09:00', kind: 'care' }),
      row('c', { archived: true }),
    ]
    expect(timeline(rows, false, ' BLÄTTER ', '', false).map((r) => r.id)).toEqual(['b', 'a'])
    expect(timeline(rows, false, '', '', true).map((r) => r.id)).toEqual(['a', 'b'])
    expect(timeline(rows, true, 'gießen', 'water', false).map((r) => r.id)).toEqual(['c'])
    expect(timeline(rows, false, '', 'care', true).map((r) => r.id)).toEqual(['b'])
    expect(rows.map((r) => r.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('Datensicherung', () => {
  it('liest nach JSON-Rundlauf Archiv und Fotos und überspringt vorhandene IDs', () => {
    const row = {
      id: 'e1',
      value: { ...entry, hasPhoto: true, archived: true, text: '' },
      photo: 'data:image/jpeg;base64,/9j/AAAA',
    }
    const data = parseBackup(JSON.parse(JSON.stringify({ ...backup, entries: [row] })))
    expect(data.entries[0]).toEqual(row)
    expect(missingRecords(data, data.grows, data.entries)).toEqual({ grows: [], entries: [] })
    expect(missingRecords(data, data.grows, []).entries).toEqual([row])
  })
  it.each([
    { version: 2 },
    { grows: [] },
    { grows: [...backup.grows, ...backup.grows] },
    { entries: [...backup.entries, ...backup.entries] },
    { entries: [{ id: 'abc/def', value: entry }] },
    { entries: [{ id: 'e1', value: { ...entry, hasPhoto: true } }] },
    { entries: [{ id: 'e1', value: entry, photo: 'https://example.invalid/a' }] },
    { grows: [{ id: 'p1', value: { ...plant, userId: 'other' } }] },
    { role: 'admin' },
  ])('verwirft das gesamte fehlerhafte Backup', (patch) => {
    expect(() => parseBackup({ ...backup, ...patch })).toThrow()
  })
  it('verweigert fremde URLs und zu große Fotos', () => {
    expect(isPhoto('javascript:alert(1)')).toBe(false)
    expect(isPhoto('data:image/svg+xml;base64,/9j/AAAA')).toBe(false)
    expect(isPhoto('data:image/jpeg;base64,/9j/' + 'A'.repeat(photoLimit))).toBe(false)
  })
})

describe('Anzeigenamen', () => {
  it('verhindert Adressen und unsichtbare Steuerzeichen', () => {
    expect(safeName('name@example.invalid', 'abc1234')).toBe('Grower-ABC123')
    expect(validName('A\u202EB')).toBe(false)
    expect(validName('  ')).toBe(false)
    expect(safeName('  Kräuter  ', 'uid')).toBe('Kräuter')
  })
})
