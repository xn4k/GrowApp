import { getApp, getApps, initializeApp } from 'firebase/app'

export const emulated = import.meta.env.MODE === 'emulator'
const firebaseConfig = emulated
  ? {
      apiKey: 'demo-plantlog',
      projectId: 'demo-plantlog',
      authDomain: 'localhost',
      appId: 'demo-plantlog',
    }
  : {
      apiKey: import.meta.env.VITE_FB_API_KEY,
      authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FB_PROJECT_ID,
      appId: import.meta.env.VITE_FB_APP_ID,
    }

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
