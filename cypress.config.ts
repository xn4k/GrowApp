import { defineConfig } from 'cypress'

export default defineConfig({
  allowCypressEnv: false,
  defaultCommandTimeout: 10000,
  e2e: {
    specPattern: 'cypress/e2e/**/*.{cy,spec}.{js,jsx,ts,tsx}',
    baseUrl: 'http://127.0.0.1:4173',
  },
})
