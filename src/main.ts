import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import App from './AppExperience.vue'
import router from './router'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
await router.isReady()
app.mount('#app')

window.setTimeout(() => {
  void useAuthStore().initOnce()
}, 2500)
