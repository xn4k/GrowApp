<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

type Mode = 'login' | 'register'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const mode = ref<Mode>('login')
const displayName = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

const heading = computed(() => mode.value === 'login' ? 'Willkommen zurück' : 'Account erstellen')
const submitLabel = computed(() => mode.value === 'login' ? 'Einloggen' : 'Registrieren')

function destination() {
  const next = route.query.next
  if (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')) return next
  return '/planner'
}

async function submit() {
  error.value = ''
  loading.value = true

  try {
    if (mode.value === 'register') {
      await auth.signUp(email.value.trim(), password.value, displayName.value.trim())
    } else {
      await auth.signIn(email.value.trim(), password.value)
    }
    await router.replace(destination())
  } catch (reason: unknown) {
    error.value = humanizeAuthError(reason)
  } finally {
    loading.value = false
  }
}

async function google() {
  error.value = ''
  loading.value = true

  try {
    await auth.signInWithGoogle()
    await router.replace(destination())
  } catch (reason: unknown) {
    error.value = humanizeAuthError(reason)
  } finally {
    loading.value = false
  }
}

function changeMode(nextMode: Mode) {
  mode.value = nextMode
  error.value = ''
}

function errorCode(reason: unknown): string {
  if (typeof reason !== 'object' || reason === null || !('code' in reason)) return ''
  const code = reason.code
  return typeof code === 'string' ? code : ''
}

function humanizeAuthError(reason: unknown) {
  const code = errorCode(reason)
  if (code === 'auth/invalid-credential') return 'E-Mail oder Passwort stimmen nicht.'
  if (code === 'auth/email-already-in-use') return 'Diese E-Mail-Adresse ist bereits registriert.'
  if (code === 'auth/invalid-email') return 'Bitte gib eine gültige E-Mail-Adresse ein.'
  if (code === 'auth/weak-password') return 'Das Passwort muss mindestens sechs Zeichen haben.'
  if (code === 'auth/popup-closed-by-user') return 'Das Google-Fenster wurde geschlossen.'
  if (code === 'auth/too-many-requests') return 'Zu viele Versuche. Bitte warte kurz.'
  return 'Anmeldung fehlgeschlagen. Bitte versuche es noch einmal.'
}
</script>

<template>
  <div class="page-shell">
    <div class="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-white/9 bg-[#0d1a14]/92 shadow-2xl lg:grid-cols-[.9fr_1.1fr]">
      <section class="hidden border-r border-white/8 bg-gradient-to-br from-[#163323] to-[#0a1710] p-10 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p class="eyebrow">Plantlog</p>
          <h1 class="mt-4 text-4xl font-semibold tracking-tight">Dein Growboard wartet.</h1>
          <p class="mt-4 leading-7 text-[#9eb0a4]">Phasen, Restzeit und Notizen an einem ruhigen, privaten Ort.</p>
        </div>
        <ul class="space-y-3 text-sm text-[#b7c8bc]">
          <li class="flex gap-3"><span class="text-[#74ef9f]">✓</span> Eigene Daten pro Account</li>
          <li class="flex gap-3"><span class="text-[#74ef9f]">✓</span> Keine E-Mail im öffentlichen Chat</li>
          <li class="flex gap-3"><span class="text-[#74ef9f]">✓</span> Klare Zyklusübersicht</li>
        </ul>
      </section>

      <section class="p-6 sm:p-10 lg:p-12">
        <p class="eyebrow">{{ mode === 'login' ? 'Anmelden' : 'Neu bei Plantlog' }}</p>
        <h2 class="mt-3 text-3xl font-semibold tracking-tight">{{ heading }}</h2>
        <p class="mt-2 text-sm text-[#91a99a]">
          {{ mode === 'login' ? 'Öffne dein persönliches Growboard.' : 'Deine E-Mail bleibt privat und wird im Chat nie angezeigt.' }}
        </p>

        <form class="mt-8 space-y-4" @submit.prevent="submit">
          <div v-if="mode === 'register'">
            <label class="field-label" for="display-name">Anzeigename</label>
            <input
              id="display-name"
              v-model="displayName"
              class="field-control"
              maxlength="40"
              autocomplete="nickname"
              placeholder="z. B. GreenFox"
              required
            >
          </div>

          <div>
            <label class="field-label" for="email">E-Mail-Adresse</label>
            <input
              id="email"
              v-model="email"
              class="field-control"
              type="email"
              autocomplete="email"
              placeholder="du@beispiel.de"
              required
            >
          </div>

          <div>
            <label class="field-label" for="password">Passwort</label>
            <input
              id="password"
              v-model="password"
              class="field-control"
              type="password"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              minlength="6"
              placeholder="Mindestens 6 Zeichen"
              required
            >
          </div>

          <p v-if="error" class="rounded-xl border border-red-300/15 bg-red-300/7 px-3 py-2 text-sm text-[#ffaaaa]" role="alert">
            {{ error }}
          </p>

          <button class="primary-button w-full" type="submit" :disabled="loading">
            {{ loading ? 'Einen Moment…' : submitLabel }}
          </button>
        </form>

        <div class="my-5 flex items-center gap-3 text-xs text-[#6f8476]">
          <span class="h-px flex-1 bg-white/8"></span>
          oder
          <span class="h-px flex-1 bg-white/8"></span>
        </div>

        <button class="secondary-button w-full" type="button" :disabled="loading" @click="google">
          Mit Google fortfahren
        </button>

        <p class="mt-7 text-center text-sm text-[#91a99a]">
          {{ mode === 'login' ? 'Noch keinen Account?' : 'Schon registriert?' }}
          <button
            type="button"
            class="ml-1 font-semibold text-[#74ef9f] hover:text-[#9bf7b9]"
            @click="changeMode(mode === 'login' ? 'register' : 'login')"
          >
            {{ mode === 'login' ? 'Jetzt registrieren' : 'Zum Login' }}
          </button>
        </p>
      </section>
    </div>
  </div>
</template>
