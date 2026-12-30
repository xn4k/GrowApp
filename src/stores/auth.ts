import { defineStore } from 'pinia'
import type { User } from 'firebase/auth'

export interface PublicUser {
  uid: string
  email: string | null
  displayName: string
  isAdmin: boolean
}

export function validName(name: string) {
  return (
    [...name].length >= 2 && name.length <= 40 && name === name.trim() && !/[@\p{C}]/u.test(name)
  )
}

export function safeName(value: unknown, uid: string) {
  const name = typeof value === 'string' ? value.trim() : ''
  return validName(name) ? name : 'Grower-' + uid.slice(0, 6).toUpperCase()
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as PublicUser | null,
    ready: false,
    error: '',
    _readyPromise: null as Promise<void> | null,
  }),

  actions: {
    async isAdministrator(uid: string) {
      try {
        const [{ doc, getDoc }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('@/lib/firebase-db'),
        ])
        const snapshot = await getDoc(doc(db, 'admins', uid))
        return snapshot.exists() && snapshot.data().enabled === true
      } catch {
        return false
      }
    },

    applyFirebaseUser(firebaseUser: User | null) {
      if (!firebaseUser) {
        this.user = null
        return
      }

      this.user = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: safeName(firebaseUser.displayName, firebaseUser.uid),
        isAdmin: false,
      }
      const current = this.user
      void this.isAdministrator(current.uid).then((enabled) => {
        if (this.user === current) current.isAdmin = enabled
      })
    },

    initOnce() {
      if (this._readyPromise) return this._readyPromise

      this._readyPromise = Promise.all([import('firebase/auth'), import('@/lib/firebase-auth')])
        .then(
          ([{ onAuthStateChanged }, { auth }]) =>
            new Promise<void>((resolve) => {
              let resolved = false
              const finish = () => {
                this.ready = true
                if (!resolved) {
                  resolved = true
                  resolve()
                }
              }

              onAuthStateChanged(
                auth,
                (firebaseUser) => {
                  this.applyFirebaseUser(firebaseUser)
                  finish()
                },
                () => {
                  this.error = 'Die Anmeldung konnte nicht initialisiert werden.'
                  this.user = null
                  finish()
                },
              )
            }),
        )
        .catch(() => {
          this.error = 'Die Anmeldung konnte nicht initialisiert werden.'
          this.user = null
          this.ready = true
        })

      return this._readyPromise
    },

    async saveProfile(firebaseUser: User) {
      try {
        const [{ doc, serverTimestamp, setDoc }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('@/lib/firebase-db'),
        ])
        await setDoc(
          doc(db, 'users', firebaseUser.uid),
          {
            displayName: safeName(firebaseUser.displayName, firebaseUser.uid),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        )
      } catch {
        // Firebase Auth bleibt die verlässliche Quelle, falls alte Rules das Profil noch blockieren.
      }
    },

    async signUp(email: string, password: string, displayName: string) {
      const [{ createUserWithEmailAndPassword, updateProfile }, { auth }] = await Promise.all([
        import('firebase/auth'),
        import('@/lib/firebase-auth'),
      ])
      const credential = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(credential.user, { displayName })
      if (auth.currentUser !== credential.user) return
      this.applyFirebaseUser(credential.user)
      void this.saveProfile(credential.user)
    },

    async signIn(email: string, password: string) {
      const [{ signInWithEmailAndPassword }, { auth }] = await Promise.all([
        import('firebase/auth'),
        import('@/lib/firebase-auth'),
      ])
      await signInWithEmailAndPassword(auth, email, password)
      if (this.user?.uid !== auth.currentUser?.uid) this.applyFirebaseUser(auth.currentUser)
    },

    async signInWithGoogle() {
      const [{ signInWithPopup }, { auth, googleProvider }] = await Promise.all([
        import('firebase/auth'),
        import('@/lib/firebase-auth'),
      ])
      const credential = await signInWithPopup(auth, googleProvider)
      if (auth.currentUser !== credential.user) return
      this.applyFirebaseUser(credential.user)
      void this.saveProfile(credential.user)
    },

    async signOut() {
      const [{ signOut }, { auth }] = await Promise.all([
        import('firebase/auth'),
        import('@/lib/firebase-auth'),
      ])
      await signOut(auth)
      this.user = null
    },
  },
})
