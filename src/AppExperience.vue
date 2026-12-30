<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import AuroraBackdrop from '@/components/motion/AuroraBackdrop.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const signingOut = ref(false)
const shellError = ref('')

watch(
  () => auth.user?.uid,
  async (uid) => {
    if (!uid) {
      if (route.meta.requiresAuth) {
        await router.replace({ name: 'login', query: { next: route.fullPath } })
      }
    }
  },
)

async function logout() {
  shellError.value = ''
  signingOut.value = true
  try {
    if (route.meta.requiresAuth && (await router.push('/'))) return
    await auth.signOut()
  } catch {
    shellError.value = 'Abmelden fehlgeschlagen. Bitte versuche es noch einmal.'
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div class="app-frame">
    <AuroraBackdrop class="global-aurora" variant="subtle" />
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#07110d] focus:p-4"
      >Zum Inhalt</a
    >

    <header class="app-header">
      <div class="nav-shell">
        <RouterLink to="/" class="brand" aria-label="Plantlog Startseite">
          <span class="brand-mark">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M19.8 3.2C13.4 3.5 8.7 5.5 6.1 9c-2 2.7-2.1 5.8-.8 8.2l-2 2a1 1 0 0 0 1.4 1.4l2-2c2.5 1.3 5.5 1.1 8.2-.8 3.6-2.6 5.5-7.3 5.9-13.7a.9.9 0 0 0-1-1Zm-4.2 5.2-7.5 7.5c-.6-1.7-.2-3.7 1.2-5.6 1.7-2.2 4.5-3.8 8.5-4.6-.5 1-1.2 1.9-2.2 2.7Z"
              />
            </svg>
          </span>
          <span><strong>Plantlog</strong><small>grow intelligence</small></span>
        </RouterLink>

        <nav class="nav-pill" aria-label="Hauptnavigation">
          <RouterLink to="/" active-class="active">Start</RouterLink>
          <RouterLink v-if="auth.user" to="/planner" active-class="active">Growboard</RouterLink>
        </nav>

        <div class="account-area">
          <template v-if="auth.user">
            <div class="user-chip">
              <span>{{ auth.user.displayName.slice(0, 1).toUpperCase() }}</span>
              <div>
                <strong>{{ auth.user.displayName }}</strong>
                <small><i></i>{{ auth.user.isAdmin ? 'Administration' : 'Mitglied' }}</small>
              </div>
            </div>
            <button
              class="icon-button"
              type="button"
              :disabled="signingOut"
              aria-label="Abmelden"
              @click="logout"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
              </svg>
            </button>
          </template>
          <RouterLink v-else-if="auth.ready" to="/login" class="primary-button nav-login"
            >Anmelden <span>↗</span></RouterLink
          >
          <span v-else class="text-sm text-[#91a99a]" role="status">Laden…</span>
        </div>
      </div>
    </header>

    <p v-if="shellError" class="shell-error" role="alert">{{ shellError }}</p>

    <main id="main" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <Transition v-if="!route.meta.requiresAuth" name="route" mode="out-in">
          <component :is="Component" v-if="Component" />
          <p v-else class="page-shell" role="status">Plantlog wird geladen…</p>
        </Transition>
        <component :is="Component" v-else-if="auth.user" :key="auth.user.uid" />
      </RouterView>
    </main>

    <footer class="app-footer">
      <div>
        <span class="footer-brand"><i></i>Plantlog</span>
        <p>Dein privates Pflanzenjournal</p>
      </div>
      <p>Built for every phase · 2026</p>
    </footer>
  </div>
</template>

<style scoped>
.app-frame {
  position: relative;
  z-index: 0;
  min-height: 100vh;
}
.app-frame > main {
  min-height: calc(100vh - 4.5rem);
}
.global-aurora {
  position: fixed;
  opacity: 0.55;
}
.app-header {
  position: sticky;
  top: 0;
  z-index: 40;
  padding: 0.7rem 1rem 0;
  pointer-events: none;
}
.nav-shell {
  display: flex;
  width: min(100%, 80rem);
  min-height: 3.65rem;
  margin: auto;
  padding: 0.45rem 0.55rem 0.45rem 0.65rem;
  align-items: center;
  gap: 1rem;
  border: 1px solid #ffffff12;
  border-radius: 1rem;
  background: #08130df7;
  box-shadow:
    0 1rem 3rem #0000003d,
    0 1px 0 #ffffff0a inset;
  pointer-events: auto;
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.7rem;
}
.brand-mark {
  position: relative;
  display: grid;
  width: 2.45rem;
  height: 2.45rem;
  place-items: center;
  border-radius: 0.72rem;
  color: #06150c;
  background: linear-gradient(145deg, #a2ffc1, #53df83);
  box-shadow: 0 0 1.8rem #74ef9f26;
}
.brand-mark:after {
  position: absolute;
  inset: -0.28rem;
  border: 1px solid #74ef9f1f;
  border-radius: 0.95rem;
  content: '';
}
.brand-mark svg {
  width: 1.3rem;
}
.brand > span:last-child {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}
.brand strong {
  font-size: 0.92rem;
  letter-spacing: -0.02em;
}
.brand small {
  margin-top: 0.26rem;
  color: #607669;
  font-family: monospace;
  font-size: 0.48rem;
  letter-spacing: 0.11em;
  text-transform: uppercase;
}
.nav-pill {
  display: flex;
  margin-left: 0.4rem;
  padding: 0.24rem;
  gap: 0.12rem;
  border: 1px solid #ffffff0a;
  border-radius: 0.72rem;
  background: #ffffff05;
}
.nav-pill a {
  padding: 0.48rem 0.75rem;
  border-radius: 0.52rem;
  color: #788e80;
  font-size: 0.73rem;
  font-weight: 650;
  transition: 0.2s;
}
.nav-pill a:hover {
  color: #dcebe1;
}
.nav-pill a.active {
  color: #dffbea;
  background: #ffffff0a;
  box-shadow: 0 1px 0 #ffffff0a inset;
}
.account-area {
  display: flex;
  min-width: 0;
  margin-left: auto;
  align-items: center;
  gap: 0.55rem;
}
.user-chip {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.58rem;
}
.user-chip > span {
  display: grid;
  width: 2.15rem;
  height: 2.15rem;
  flex: none;
  place-items: center;
  border: 1px solid #74ef9f2e;
  border-radius: 0.65rem;
  color: #74ef9f;
  background: #74ef9f12;
  font-size: 0.72rem;
  font-weight: 800;
}
.user-chip > div {
  display: none;
  min-width: 0;
  flex-direction: column;
}
.user-chip strong {
  max-width: 8rem;
  overflow: hidden;
  font-size: 0.72rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.user-chip small {
  display: flex;
  margin-top: 0.15rem;
  align-items: center;
  gap: 0.3rem;
  color: #61766a;
  font-size: 0.52rem;
}
.user-chip small i,
.footer-brand i {
  width: 0.34rem;
  height: 0.34rem;
  border-radius: 50%;
  background: #74ef9f;
  box-shadow: 0 0 0.6rem #74ef9f;
}
.icon-button {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  border: 1px solid #ffffff12;
  border-radius: 0.65rem;
  color: #82978a;
  background: #ffffff05;
  transition: 0.2s;
}
.icon-button:hover {
  border-color: #ff8c8c40;
  color: #ffb0b0;
  background: #ff6c6c0d;
}
.icon-button svg {
  width: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}
.nav-login {
  min-height: 2.35rem;
  gap: 0.5rem;
  padding: 0.45rem 0.8rem;
}
.shell-error {
  width: min(100%, 80rem);
  margin: 0.7rem auto 0;
  padding: 0 1rem;
  color: #ffaaaa;
  font-size: 0.8rem;
}
.app-footer {
  display: flex;
  width: min(100%, 80rem);
  margin: 2rem auto 0;
  padding: 2.2rem 1rem;
  justify-content: space-between;
  gap: 1rem;
  border-top: 1px solid #ffffff0d;
  color: #5f7467;
  font-size: 0.64rem;
}
.footer-brand {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: #7c9384;
  font-family: monospace;
  font-size: 0.58rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.app-footer div > p {
  margin-top: 0.35rem;
}
.route-enter-active,
.route-leave-active {
  transition:
    opacity 0.28s ease,
    transform 0.28s ease;
}
.route-enter-from {
  opacity: 0;
  transform: translateY(0.45rem);
}
.route-leave-to {
  opacity: 0;
  transform: translateY(-0.3rem);
}
@media (min-width: 640px) {
  .user-chip > div {
    display: flex;
  }
  .app-header {
    padding-inline: 1.4rem;
  }
  .nav-shell {
    padding-inline: 0.65rem;
  }
  .app-footer {
    padding-inline: 1.4rem;
  }
}
@media (max-width: 520px) {
  .nav-shell {
    gap: 0.55rem;
  }
  .nav-pill:not(:has(a:nth-child(2))) {
    display: none;
  }
  .brand > span:last-child,
  .nav-pill a:first-child {
    display: none;
  }
  .nav-pill {
    margin-left: 0;
  }
  .app-footer {
    flex-direction: column;
  }
  .app-footer > p {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .route-enter-active,
  .route-leave-active {
    transition: none;
  }
}
</style>
