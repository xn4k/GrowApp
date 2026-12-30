import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { app, emulated } from './firebase'

export const db = getFirestore(app)
if (emulated) connectFirestoreEmulator(db, '127.0.0.1', 8080)
