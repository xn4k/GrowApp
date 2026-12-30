import {
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
} from 'firebase/auth'
import { app, emulated } from './firebase'

export const auth = emulated
  ? initializeAuth(app, { persistence: browserSessionPersistence })
  : getAuth(app)
if (emulated) connectAuthEmulator(auth, 'http://127.0.0.1:9099')
export const googleProvider = new GoogleAuthProvider()
