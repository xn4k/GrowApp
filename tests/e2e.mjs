import { createServer } from 'vite'
import cypress from 'cypress'

// Run only with the local demo project. Vite owns the port for the duration of this process.
const hub = await fetch('http://127.0.0.1:4400/emulators', { signal: AbortSignal.timeout(3000) })
  .then((response) => response.json())
  .catch(() => null)
if (hub?.auth?.port !== 9099 || hub?.firestore?.port !== 8080)
  throw new Error('Zuerst npm run emulators starten.')

const server = await createServer({
  mode: 'emulator',
  configLoader: 'native',
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
})
try {
  await server.listen()
  if (process.argv.includes('--open')) await cypress.open({ testingType: 'e2e' })
  else {
    const result = await cypress.run({ testingType: 'e2e' })
    if (result.failures || result.totalFailed || !result.totalPassed) process.exitCode = 1
  }
} finally {
  await server.close()
}
