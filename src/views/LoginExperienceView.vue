<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuroraBackdrop from '@/components/motion/AuroraBackdrop.vue'
import RevealOnScroll from '@/components/motion/RevealOnScroll.vue'
import SpotlightCard from '@/components/motion/SpotlightCard.vue'
import { useAuthStore, validName } from '@/stores/auth'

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
const heading = computed(() => (mode.value === 'login' ? 'Welcome back.' : 'Join the garden.'))

function destination() {
  const next = route.query.next
  return typeof next === 'string' && /^\/planner(?:[?#]|$)/.test(next) ? next : '/planner'
}

async function submit() {
  if (loading.value) return
  if (mode.value === 'register' && !validName(displayName.value.trim())) {
    error.value = 'Bitte wähle einen Anzeigenamen mit 2 bis 40 Zeichen ohne @ oder Steuerzeichen.'
    return
  }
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
  return typeof reason.code === 'string' ? reason.code : ''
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
  <div class="login-page">
    <AuroraBackdrop />
    <div class="login-grid">
      <RevealOnScroll class="login-story">
        <div>
          <p class="system-kicker"><i></i> Secure grow space</p>
          <h1>Back to your <span>garden.</span></h1>
          <p>
            Dein Growboard wartet mit allen Zyklen, Notizen und Signalen genau dort, wo du aufgehört
            hast.
          </p>
        </div>
        <div class="orbit-visual" aria-hidden="true">
          <div class="orbit orbit-one"><i></i></div>
          <div class="orbit orbit-two"><i></i></div>
          <div class="orbit-core">
            <svg viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M19.8 3.2C13.4 3.5 8.7 5.5 6.1 9c-2 2.7-2.1 5.8-.8 8.2l-2 2a1 1 0 0 0 1.4 1.4l2-2c2.5 1.3 5.5 1.1 8.2-.8 3.6-2.6 5.5-7.3 5.9-13.7a.9.9 0 0 0-1-1Z"
              />
            </svg>
          </div>
          <span class="orbit-label label-one">encrypted</span>
          <span class="orbit-label label-two">synced</span>
          <span class="orbit-label label-three">private</span>
        </div>
        <div class="trust-row">
          <span>01 · private data</span><span>02 · masked identity</span><span>03 · live sync</span>
        </div>
      </RevealOnScroll>

      <RevealOnScroll :delay="100">
        <SpotlightCard class="auth-card" glow="116, 239, 159" :tilt="false">
          <div class="mode-switch" role="group" aria-label="Anmeldemodus">
            <button
              type="button"
              :class="{ active: mode === 'login' }"
              :aria-pressed="mode === 'login'"
              :disabled="loading"
              @click="changeMode('login')"
            >
              Login
            </button>
            <button
              type="button"
              :class="{ active: mode === 'register' }"
              :aria-pressed="mode === 'register'"
              :disabled="loading"
              @click="changeMode('register')"
            >
              Registrieren
            </button>
          </div>
          <p class="eyebrow">
            {{ mode === 'login' ? 'Identity confirmed?' : 'New signal detected' }}
          </p>
          <h2>{{ heading }}</h2>
          <p class="auth-lead">
            {{
              mode === 'login'
                ? 'Öffne dein persönliches Pflanzenjournal.'
                : 'Im Chat ist dein Anzeigename für Mitglieder sichtbar.'
            }}
          </p>

          <form @submit.prevent="submit">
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
              />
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
              />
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
              />
            </div>
            <p v-if="error || auth.error" class="auth-error" role="alert">
              {{ error || auth.error }}
            </p>
            <button class="primary-button submit-button" type="submit" :disabled="loading">
              {{
                loading ? 'Verbinden…' : mode === 'login' ? 'Growboard öffnen' : 'Account erstellen'
              }}
              <span>↗</span>
            </button>
          </form>

          <div class="divider"><span></span>oder<span></span></div>
          <button
            class="secondary-button google-button"
            type="button"
            :disabled="loading"
            @click="google"
          >
            <b>G</b> Mit Google fortfahren
          </button>
          <p class="privacy-note"><i></i> Firebase Authentication · verschlüsselte Verbindung</p>
        </SpotlightCard>
      </RevealOnScroll>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  z-index: 0;
  display: grid;
  min-height: calc(100vh - 4.5rem);
  place-items: center;
  overflow: hidden;
}
.login-grid {
  display: grid;
  width: min(100%, 72rem);
  padding: 4rem 1rem;
  gap: clamp(2.5rem, 7vw, 7rem);
  align-items: center;
}
.login-story {
  display: none;
}
.system-kicker {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  color: #829789;
  font-family: monospace;
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.system-kicker i,
.privacy-note i {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 50%;
  background: #7dffad;
  box-shadow: 0 0 0.8rem #7dffad;
}
.login-story h1 {
  max-width: 9ch;
  margin-top: 1rem;
  font-size: clamp(3.5rem, 6vw, 6rem);
  font-weight: 660;
  line-height: 0.92;
  letter-spacing: -0.065em;
}
.login-story h1 span {
  color: #7dffad;
}
.login-story > div > p:last-child {
  max-width: 31rem;
  margin-top: 1.5rem;
  color: #8da294;
  line-height: 1.75;
}
.orbit-visual {
  position: relative;
  width: 19rem;
  height: 19rem;
  margin: 2.5rem auto 1.5rem;
}
.orbit {
  position: absolute;
  inset: 0;
  border: 1px solid #7dffad1c;
  border-radius: 50%;
  animation: spin 13s linear 1;
}
.orbit-two {
  inset: 2.5rem;
  border-color: #b994ff29;
  animation-direction: reverse;
  animation-duration: 9s;
}
.orbit i {
  position: absolute;
  top: 50%;
  left: -0.27rem;
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: #7dffad;
  box-shadow: 0 0 1rem #7dffad;
}
.orbit-two i {
  top: auto;
  right: 1.4rem;
  bottom: 1rem;
  left: auto;
  background: #b994ff;
  box-shadow: 0 0 1rem #b994ff;
}
.orbit-core {
  position: absolute;
  inset: 5.5rem;
  display: grid;
  place-items: center;
  border: 1px solid #7dffad38;
  border-radius: 50%;
  color: #07150c;
  background: radial-gradient(circle, #a4ffc3, #4bd87c);
  box-shadow: 0 0 4rem #74ef9f38;
}
.orbit-core svg {
  width: 2.8rem;
}
.orbit-label {
  position: absolute;
  padding: 0.42rem 0.62rem;
  border: 1px solid #ffffff12;
  border-radius: 0.55rem;
  color: #789082;
  background: #0a1710d9;
  font-family: monospace;
  font-size: 0.52rem;
  letter-spacing: 0.09em;
}
.label-one {
  top: 1rem;
  right: -1rem;
}
.label-two {
  bottom: 2.5rem;
  left: -1.6rem;
}
.label-three {
  right: -2rem;
  bottom: 5.5rem;
}
.trust-row {
  display: flex;
  justify-content: space-between;
  color: #53675a;
  font-family: monospace;
  font-size: 0.5rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.auth-card {
  padding: clamp(1.5rem, 4vw, 2.6rem);
  border: 1px solid #a6ffc526;
  border-radius: 1.7rem;
  background: linear-gradient(145deg, #101e17f2, #07110cf7);
  box-shadow: 0 3rem 8rem #0006;
}
.mode-switch {
  display: grid;
  margin-bottom: 2.2rem;
  padding: 0.28rem;
  grid-template-columns: 1fr 1fr;
  border: 1px solid #ffffff0d;
  border-radius: 0.72rem;
  background: #ffffff05;
}
.mode-switch button {
  padding: 0.55rem;
  border: 0;
  border-radius: 0.5rem;
  color: #687f70;
  background: transparent;
  font-size: 0.72rem;
  font-weight: 700;
  transition: 0.2s;
}
.mode-switch button.active {
  color: #e9fff0;
  background: #ffffff0d;
  box-shadow: 0 1px 0 #ffffff0a inset;
}
.auth-card h2 {
  margin-top: 0.7rem;
  font-size: clamp(2.2rem, 5vw, 3.5rem);
  font-weight: 650;
  line-height: 1;
  letter-spacing: -0.055em;
}
.auth-lead {
  margin-top: 0.7rem;
  color: #829789;
  font-size: 0.82rem;
}
.auth-card form {
  display: flex;
  margin-top: 2rem;
  flex-direction: column;
  gap: 1rem;
}
.submit-button,
.google-button {
  width: 100%;
  min-height: 3rem;
  gap: 0.7rem;
}
.auth-error {
  padding: 0.7rem 0.8rem;
  border: 1px solid #ff7b7b26;
  border-radius: 0.7rem;
  color: #ffaaaa;
  background: #ff7b7b0f;
  font-size: 0.75rem;
}
.divider {
  display: flex;
  margin: 1.2rem 0;
  align-items: center;
  gap: 0.7rem;
  color: #586c5f;
  font-size: 0.62rem;
}
.divider span {
  height: 1px;
  flex: 1;
  background: #ffffff0d;
}
.google-button b {
  display: grid;
  width: 1.25rem;
  height: 1.25rem;
  place-items: center;
  border-radius: 0.3rem;
  color: #07110d;
  background: #e7f6eb;
  font-size: 0.7rem;
}
.privacy-note {
  display: flex;
  margin-top: 1.3rem;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  color: #52675a;
  font-family: monospace;
  font-size: 0.51rem;
}
.privacy-note i {
  width: 0.3rem;
  height: 0.3rem;
}
@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}
@media (min-width: 900px) {
  .login-grid {
    grid-template-columns: 1fr minmax(24rem, 0.82fr);
    padding-inline: 2rem;
  }
  .login-story {
    display: block;
  }
}
@media (prefers-reduced-motion: reduce) {
  .orbit {
    animation: none;
  }
}
</style>
