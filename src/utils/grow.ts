import { addDays, differenceInCalendarDays, format, startOfDay } from 'date-fns'

export interface CycleSnapshot {
  progress: number
  remainingDays: number
  elapsedDays: number
  phaseLabel: string
}

export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return startOfDay(date)
}

export function estimatedHarvestDate(start: string, veg = 0, flower = 0): Date | null {
  const startDate = parseLocalDate(start)
  if (!startDate) return null

  if (!Number.isFinite(veg) || !Number.isFinite(flower)) return null
  const totalDays = Math.max(0, Math.round(veg)) + Math.max(0, Math.round(flower))
  return addDays(startDate, totalDays)
}

export function harvestDateISO(start: string, veg = 0, flower = 0): string {
  const date = estimatedHarvestDate(start, veg, flower)
  return date ? format(date, 'dd.MM.yyyy') : '—'
}

export function cycleSnapshot(
  start: string,
  veg = 0,
  flower = 0,
  today = new Date(),
): CycleSnapshot {
  const startDate = parseLocalDate(start)
  const vegDays = Math.max(0, Math.round(veg))
  const flowerDays = Math.max(0, Math.round(flower))
  const totalDays = vegDays + flowerDays

  if (!startDate) {
    return { progress: 0, remainingDays: totalDays, elapsedDays: 0, phaseLabel: 'Nicht gestartet' }
  }

  const elapsedDays = differenceInCalendarDays(startOfDay(today), startDate)
  if (totalDays === 0) {
    return { progress: 0, remainingDays: 0, elapsedDays: Math.max(0,elapsedDays), phaseLabel: elapsedDays < 0 ? 'Geplant' : 'Aktiv' }
  }
  const progress = totalDays > 0
    ? Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)))
    : 0

  let phaseLabel = 'Geplant'
  if (elapsedDays >= totalDays && totalDays > 0) phaseLabel = 'Erntefenster'
  else if (elapsedDays >= vegDays) phaseLabel = 'Blüte'
  else if (elapsedDays >= 0) phaseLabel = 'Vegetation'

  return {
    progress,
    remainingDays: Math.max(0, totalDays - elapsedDays),
    elapsedDays: Math.max(0, elapsedDays),
    phaseLabel,
  }
}
