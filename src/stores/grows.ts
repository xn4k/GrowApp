import { defineStore } from 'pinia'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '@/lib/firebase-db'
import { useAuthStore } from './auth'

export type GrowStatus = 'planned' | 'running' | 'harvested' | 'aborted'

export interface Grow {
  id: string
  name: string
  startDate: string
  vegDays: number
  flowerDays: number
  status: GrowStatus
  notes: string
  createdAt?: Date
  updatedAt?: Date
}

export type NewGrow = Omit<Grow, 'id' | 'createdAt' | 'updatedAt'>
type GrowPatch = Partial<
  Pick<Grow, 'name' | 'startDate' | 'vegDays' | 'flowerDays' | 'status' | 'notes'>
>

const statuses: GrowStatus[] = ['planned', 'running', 'harvested', 'aborted']

export function isGrowStatus(value: unknown): value is GrowStatus {
  return typeof value === 'string' && statuses.includes(value as GrowStatus)
}

function asDate(value: unknown) {
  return value instanceof Timestamp ? value.toDate() : undefined
}

function asNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0
}

function parseGrow(id: string, data: DocumentData): Grow {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : 'Unbenannter Grow',
    startDate: typeof data.startDate === 'string' ? data.startDate : '',
    vegDays: asNumber(data.vegDays),
    flowerDays: asNumber(data.flowerDays),
    status: isGrowStatus(data.status) ? data.status : 'planned',
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: asDate(data.createdAt),
    updatedAt: asDate(data.updatedAt),
  }
}

function errorMessage(reason: unknown) {
  if (reason instanceof Error && reason.message === 'not-authenticated') {
    return 'Bitte melde dich erneut an.'
  }
  return 'Die Grow-Daten konnten nicht gespeichert werden.'
}

export const useGrowsStore = defineStore('grows', {
  state: () => ({
    grows: [] as Grow[],
    loading: false,
    error: '',
  }),

  actions: {
    clear() {
      this.grows = []
      this.loading = false
      this.error = ''
    },

    colRef() {
      const uid = useAuthStore().user?.uid
      if (!uid) throw new Error('not-authenticated')
      return collection(db, 'users', uid, 'grows')
    },

    async load() {
      this.loading = true
      this.error = ''

      try {
        const growsQuery = query(this.colRef(), orderBy('createdAt', 'desc'))
        const snapshot = await getDocs(growsQuery)
        this.grows = snapshot.docs.map((snapshotDoc) =>
          parseGrow(snapshotDoc.id, snapshotDoc.data()),
        )
      } catch (reason: unknown) {
        this.error = errorMessage(reason)
        throw reason
      } finally {
        this.loading = false
      }
    },

    async add(grow: NewGrow) {
      this.error = ''

      try {
        const reference = await addDoc(this.colRef(), {
          ...grow,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        this.grows.unshift({
          id: reference.id,
          ...grow,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
      } catch (reason: unknown) {
        this.error = errorMessage(reason)
        throw reason
      }
    },

    async updatePatch(id: string, patch: GrowPatch) {
      this.error = ''

      try {
        await updateDoc(doc(this.colRef(), id), {
          ...patch,
          updatedAt: serverTimestamp(),
        })

        const current = this.grows.find((grow) => grow.id === id)
        if (current) Object.assign(current, patch, { updatedAt: new Date() })
      } catch (reason: unknown) {
        this.error = errorMessage(reason)
        throw reason
      }
    },

    async updateStatus(id: string, status: GrowStatus) {
      await this.updatePatch(id, { status })
    },

    async updateNotes(id: string, notes: string) {
      await this.updatePatch(id, { notes: notes.slice(0, 4000) })
    },

    async deleteGrow(id: string) {
      this.error = ''

      try {
        await deleteDoc(doc(this.colRef(), id))
        this.grows = this.grows.filter((grow) => grow.id !== id)
      } catch (reason: unknown) {
        this.error = errorMessage(reason)
        throw reason
      }
    },
  },
})
