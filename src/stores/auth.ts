import { defineStore } from 'pinia'
import type { User } from 'firebase/auth'

export interface PublicUser {
  uid: string
  email: string | null
  displayName: string
  isAdmin: boolean
}

function fallbackName(uid: string) {
  return 'Grower-' + uid.slice(0, 6).toUpperCase()
}

function safeDisplayName(user: User) {
  const name = user.displayName?.trim()
  if (name && !name.includes('@')) return name.slice(0, 40)
  return fallbackName(user.uid)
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

    async applyFirebaseUser(firebaseUser: User | null) {
      if (!firebaseUser) {
        this.user = null
        return
      }

      this.user = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: safeDisplayName(firebaseUser),
        isAdmin: await this.isAdministrator(firebaseUser.uid),
      }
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
                  void this.applyFirebaseUser(firebaseUser).finally(finish)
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
            displayName: safeDisplayName(firebaseUser),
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
      await updateProfile(credential.user, { displayName: displayName.slice(0, 40) })
      await this.applyFirebaseUser(credential.user)
      await this.saveProfile(credential.user)
    },

    async signIn(email: string, password: string) {
      const [{ signInWithEmailAndPassword }, { auth }] = await Promise.all([
        import('firebase/auth'),
        import('@/lib/firebase-auth'),
      ])
      const credential = await signInWithEmailAndPassword(auth, email, password)
      await this.applyFirebaseUser(credential.user)
    },

    async signInWithGoogle() {
      const [{ signInWithPopup }, { auth, googleProvider }] = await Promise.all([
        import('firebase/auth'),
        import('@/lib/firebase-auth'),
      ])
      const credential = await signInWithPopup(auth, googleProvider)
      await this.applyFirebaseUser(credential.user)
      await this.saveProfile(credential.user)
    },

    async refreshAdminStatus() {
      const { auth } = await import('@/lib/firebase-auth')
      if (!auth.currentUser) return
      await this.applyFirebaseUser(auth.currentUser)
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
