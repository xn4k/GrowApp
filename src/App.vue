<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useChatStore } from '@/stores/chat'
import { useGrowsStore } from '@/stores/grows'

const auth = useAuthStore()
const chat = useChatStore()
const grows = useGrowsStore()
const route = useRoute()
const router = useRouter()
const signingOut = ref(false)
const shellError = ref('')

watch(
  () => auth.user?.uid,
  async (uid, previousUid) => {
    if (uid && previousUid && uid !== previousUid) {
      grows.clear()
      chat.dispose()
      return
    }

    if (!uid) {
      grows.clear()
      chat.dispose()

      if (route.meta.requiresAuth) {
        await router.replace({
          name: 'login',
          query: { next: route.fullPath },
        })
      }
    }
  },
)

async function logout() {
  shellError.value = ''
  signingOut.value = true

  try {
    await auth.signOut()
  } catch {
    shellError.value = 'Abmelden fehlgeschlagen. Bitte versuche es noch einmal.'
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div class="min-h-screen">
    <header class="sticky top-0 z-40 border-b border-white/8 bg-[#07110d]/88 backdrop-blur-xl">
      <div class="mx-auto flex h-17 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <RouterLink to="/" class="group flex shrink-0 items-center gap-2.5" aria-label="Plantlog Startseite">
          <span class="grid size-9 place-items-center rounded-xl bg-[#74ef9f] text-[#06150c] shadow-[0_0_32px_rgba(116,239,159,.18)]">
            <svg viewBox="0 0 24 24" class="size-5" aria-hidden="true">
              <path
                fill="currentColor"
                d="M19.8 3.2C13.4 3.5 8.7 5.5 6.1 9c-2 2.7-2.1 5.8-.8 8.2l-2 2a1 1 0 0 0 1.4 1.4l2-2c2.5 1.3 5.5 1.1 8.2-.8 3.6-2.6 5.5-7.3 5.9-13.7a.9.9 0 0 0-1-1Zm-4.2 5.2-7.5 7.5c-.6-1.7-.2-3.7 1.2-5.6 1.7-2.2 4.5-3.8 8.5-4.6-.5 1-1.2 1.9-2.2 2.7Z"
              />
            </svg>
          </span>
          <span class="text-lg font-semibold tracking-tight">Plantlog</span>
        </RouterLink>

        <nav class="ml-2 flex items-center gap-1 text-sm" aria-label="Hauptnavigation">
          <RouterLink
            to="/"
            class="rounded-lg px-3 py-2 text-[#91a99a] transition hover:bg-white/5 hover:text-white"
            active-class="!text-white bg-white/5"
          >
            Start
          </RouterLink>
          <RouterLink
            v-if="auth.user"
            to="/planner"
            class="rounded-lg px-3 py-2 text-[#91a99a] transition hover:bg-white/5 hover:text-white"
            active-class="!text-white bg-white/5"
          >
            Growboard
          </RouterLink>
        </nav>

        <div class="ml-auto flex min-w-0 items-center gap-2">
          <template v-if="auth.user">
            <div class="hidden min-w-0 items-center gap-2 sm:flex">
              <span class="grid size-8 shrink-0 place-items-center rounded-full border border-[#74ef9f]/25 bg-[#74ef9f]/10 text-xs font-bold text-[#74ef9f]">
                {{ auth.user.displayName.slice(0, 1).toUpperCase() }}
              </span>
              <div class="min-w-0 leading-tight">
                <p class="max-w-36 truncate text-sm font-medium">{{ auth.user.displayName }}</p>
                <p v-if="auth.user.isAdmin" class="text-[10px] font-semibold uppercase tracking-wider text-[#74ef9f]">
                  Administrator
                </p>
              </div>
            </div>
            <button class="secondary-button !px-3 !py-2" type="button" :disabled="signingOut" @click="logout">
              {{ signingOut ? 'Moment…' : 'Logout' }}
            </button>
          </template>
          <RouterLink v-else to="/login" class="primary-button !px-4 !py-2">
            Anmelden
          </RouterLink>
        </div>
      </div>
    </header>

    <p
      v-if="shellError"
      class="mx-auto mt-3 max-w-7xl px-4 text-sm text-[#ff9d9d] sm:px-6 lg:px-8"
      role="alert"
    >
      {{ shellError }}
    </p>

    <main>
      <RouterView />
    </main>

    <footer class="border-t border-white/6">
      <div class="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-7 text-xs text-[#6f8476] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>Plantlog · private Grow-Daten, klar organisiert.</p>
        <p>Deine Grows bleiben deinem Account zugeordnet.</p>
      </div>
    </footer>
  </div>
</template>
