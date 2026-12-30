import { describe, expect, it } from 'vitest'
import {
  cycleSnapshot,
  estimatedHarvestDate,
  harvestDateISO,
  parseLocalDate,
} from './grow'

describe('Grow-Zyklus', () => {
  it('erfindet ohne Phasendauer keine Blüte oder Restzeit', () => {
    expect(cycleSnapshot('2026-03-01',0,0,new Date(2026,3,1))).toMatchObject({
      phaseLabel:'Aktiv', progress:0, remainingDays:0,
    })
  })

  it('nutzt Kalendertage über die Zeitumstellung hinweg', () => {
    expect(cycleSnapshot('2026-03-28',2,5,new Date(2026,2,30)).elapsedDays).toBe(2)
    expect(harvestDateISO('2026-03-28',Number.NaN,5)).toBe('—')
  })
  it('lehnt ungültige Kalenderdaten ab', () => {
    expect(parseLocalDate('2026-02-31')).toBeNull()
    expect(parseLocalDate('kein-datum')).toBeNull()
  })

  it('berechnet das Erntefenster aus Vegetation und Blüte', () => {
    expect(harvestDateISO('2026-01-01', 28, 56)).toBe('26.03.2026')
    expect(estimatedHarvestDate('2026-01-01', 28, 56)?.getFullYear()).toBe(2026)
  })

  it('ordnet einen laufenden Zyklus der Blüte zu', () => {
    const result = cycleSnapshot('2026-01-01', 28, 56, new Date(2026, 1, 10))

    expect(result.phaseLabel).toBe('Blüte')
    expect(result.elapsedDays).toBe(40)
    expect(result.remainingDays).toBe(44)
    expect(result.progress).toBe(48)
  })

  it('begrenzt Fortschritt und Restzeit nach dem Erntefenster', () => {
    const result = cycleSnapshot('2026-01-01', 10, 10, new Date(2026, 2, 1))

    expect(result.phaseLabel).toBe('Erntefenster')
    expect(result.progress).toBe(100)
    expect(result.remainingDays).toBe(0)
  })
})
