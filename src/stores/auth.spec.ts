import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { User } from 'firebase/auth'
import { useAuthStore } from './auth'

beforeEach(() => setActivePinia(createPinia()))

describe('Kontowechsel', () => {
  it('ignoriert verspätete Admin-Auskunft nach Kontowechsel', async () => {
    const store = useAuthStore()
    let finish!: (value: boolean) => void
    const slow = new Promise<boolean>((resolve) => {
      finish = resolve
    })
    vi.spyOn(store, 'isAdministrator').mockReturnValueOnce(slow).mockResolvedValue(false)
    store.applyFirebaseUser({ uid: 'alice' } as User)
    store.applyFirebaseUser({ uid: 'bob' } as User)
    finish(true)
    await slow
    expect(store.user).toMatchObject({ uid: 'bob', isAdmin: false })
  })
  it('ein alter Abruf meldet niemanden erneut an', async () => {
    const store = useAuthStore()
    vi.spyOn(store, 'isAdministrator').mockResolvedValue(true)
    store.applyFirebaseUser({ uid: 'alice' } as User)
    store.applyFirebaseUser(null)
    await Promise.resolve()
    expect(store.user).toBeNull()
  })
})
