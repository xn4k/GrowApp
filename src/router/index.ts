import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import HomeView from '@/views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/planner',
      name: 'planner',
      component: () => import('@/views/PlannerView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.initOnce()

  if (to.meta.requiresAuth && !auth.user) {
    return { name: 'login', query: { next: to.fullPath } }
  }

  if (to.name === 'login' && auth.user) {
    return { name: 'planner' }
  }
})

router.afterEach((to) => {
  const titles: Record<string, string> = {
    home: 'Plantlog — Grow-Zyklen im Blick',
    planner: 'Growboard — Plantlog',
    login: 'Anmelden — Plantlog',
  }
  document.title = titles[String(to.name)] ?? 'Plantlog'
})

export default router
