import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import HomeExperienceView from '@/views/HomeExperienceView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', name: 'home', component: HomeExperienceView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
    {
      path: '/planner',
      name: 'planner',
      component: () => import('@/views/PlannerView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginExperienceView.vue'),
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth || to.name === 'login') {
    await auth.initOnce()
  }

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
