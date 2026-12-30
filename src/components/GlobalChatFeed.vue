<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useChatStore, type ChatMessage } from '@/stores/chat'

const auth = useAuthStore()
const chat = useChatStore()
const draft = ref('')
const feed = ref<HTMLElement | null>(null)

const canSend = computed(() => {
  const length = draft.value.trim().length
  return length > 0 && length <= 500 && !chat.sending
})

watch(
  () => chat.messages[chat.messages.length - 1]?.id,
  async () => {
    await nextTick()
    if (feed.value) feed.value.scrollTop = feed.value.scrollHeight
  },
)

onMounted(() => {
  chat.initListener()
})

onBeforeUnmount(() => {
  chat.dispose()
})

async function handleSubmit() {
  if (!canSend.value) return

  try {
    await chat.send(draft.value)
    draft.value = ''
  } catch {
    // Der Store zeigt die passende Fehlermeldung direkt im Chat an.
  }
}

async function handleDelete(message: ChatMessage) {
  const action =
    auth.user?.isAdmin && auth.user.uid !== message.userId
      ? 'Diese Nachricht als Administrator löschen?'
      : 'Deine Nachricht löschen?'

  if (!window.confirm(action)) return

  try {
    await chat.deleteMessage(message)
  } catch {
    // Der Store zeigt die passende Fehlermeldung direkt im Chat an.
  }
}

function isOwnMessage(message: ChatMessage) {
  return auth.user?.uid === message.userId
}

function formatTime(date: Date) {
  const today = new Date()
  const sameDay = date.toDateString() === today.toDateString()

  return new Intl.DateTimeFormat(
    'de-DE',
    sameDay
      ? { hour: '2-digit', minute: '2-digit' }
      : { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' },
  ).format(date)
}
</script>

<template>
  <section class="surface-card chat-shell !p-0" aria-labelledby="chat-heading">
    <header
      class="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-5 py-4"
    >
      <div>
        <div class="flex items-center gap-2">
          <span
            class="chat-live size-2 rounded-full bg-[#74ef9f] shadow-[0_0_12px_rgba(116,239,159,.7)]"
          ></span>
          <h2 id="chat-heading" class="font-semibold">Mitglieder-Chat</h2>
          <span
            class="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#91a99a]"
          >
            Beta
          </span>
        </div>
        <p class="mt-1 text-sm text-[#91a99a]">
          Alle Mitglieder sehen deine Nachricht und deinen Anzeigenamen. Teile keine privaten Daten.
        </p>
      </div>
      <span
        v-if="auth.user?.isAdmin"
        class="rounded-full border border-[#74ef9f]/20 bg-[#74ef9f]/8 px-2.5 py-1 text-xs font-semibold text-[#74ef9f]"
      >
        Admin-Modus
      </span>
    </header>

    <div ref="feed" class="h-80 space-y-3 overflow-y-auto px-4 py-4 sm:px-5" aria-live="polite">
      <div v-if="!chat.isLoaded" class="grid h-full place-items-center text-sm text-[#718577]">
        Nachrichten werden geladen…
      </div>

      <div
        v-else-if="!chat.error && chat.messages.length === 0"
        class="grid h-full place-items-center text-center"
      >
        <div>
          <p class="font-medium">Noch ziemlich ruhig hier.</p>
          <p class="mt-1 text-sm text-[#718577]">Schreib die erste Nachricht.</p>
        </div>
      </div>

      <article
        v-for="message in chat.messages"
        v-else
        :key="message.id"
        class="chat-message group flex gap-2.5"
        :class="{ 'flex-row-reverse': isOwnMessage(message) }"
      >
        <span
          class="grid size-8 shrink-0 place-items-center rounded-full bg-white/6 text-xs font-bold text-[#b8cabd]"
        >
          {{ message.userName.slice(0, 1).toUpperCase() }}
        </span>
        <div class="max-w-[82%]" :class="{ 'text-right': isOwnMessage(message) }">
          <div
            class="mb-1 flex flex-wrap items-center gap-2 text-xs text-[#91a99a]"
            :class="{ 'justify-end': isOwnMessage(message) }"
          >
            <strong class="font-semibold text-[#a9bbae]">{{ message.userName }}</strong>
            <span>#{{ message.userId.slice(0, 6) }}</span>
            <span v-if="message.createdAt">{{ formatTime(message.createdAt) }}</span>
            <button
              v-if="chat.canDelete(message)"
              type="button"
              class="transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
              :class="
                chat.deletingIds.includes(message.id)
                  ? 'cursor-wait text-[#718577]'
                  : 'text-[#ff9999] hover:text-[#ffc0c0]'
              "
              :disabled="chat.deletingIds.includes(message.id)"
              :aria-label="'Nachricht von ' + message.userName + ' löschen'"
              @click="handleDelete(message)"
            >
              {{ chat.deletingIds.includes(message.id) ? '…' : 'Löschen' }}
            </button>
          </div>
          <p
            class="rounded-2xl px-3.5 py-2.5 text-left text-sm leading-6"
            :class="
              isOwnMessage(message)
                ? 'rounded-tr-md bg-[#74ef9f] text-[#06150c]'
                : 'rounded-tl-md bg-white/6 text-[#dce9df]'
            "
          >
            {{ message.text }}
          </p>
        </div>
      </article>
    </div>

    <p
      v-if="chat.error"
      class="border-t border-red-300/10 bg-red-300/5 px-5 py-2 text-xs text-[#ffaaaa]"
      role="alert"
    >
      {{ chat.error }}
      <button
        v-if="!chat.unsub"
        type="button"
        class="secondary-button"
        @click="chat.initListener()"
      >
        Erneut laden
      </button>
    </p>

    <form class="border-t border-white/8 p-3 sm:p-4" @submit.prevent="handleSubmit">
      <div class="flex items-end gap-2">
        <div class="min-w-0 flex-1">
          <label class="sr-only" for="chat-message">Nachricht</label>
          <textarea
            id="chat-message"
            v-model="draft"
            :disabled="chat.sending"
            class="field-control min-h-11 resize-none !py-2.5"
            rows="1"
            maxlength="500"
            placeholder="Schreib etwas in die Runde…"
            @keydown.enter.exact.prevent="handleSubmit"
          ></textarea>
        </div>
        <button class="primary-button h-11 shrink-0 !px-4" type="submit" :disabled="!canSend">
          {{ chat.sending ? '…' : 'Senden' }}
        </button>
      </div>
      <p
        v-if="draft.length >= 400"
        class="mt-1.5 text-right text-[11px]"
        :class="draft.length > 500 ? 'text-[#ff9999]' : 'text-[#718577]'"
      >
        {{ draft.length }} / 500
      </p>
    </form>
  </section>
</template>

<style scoped>
.chat-shell {
  box-shadow:
    0 24px 70px rgba(0, 0, 0, 0.28),
    0 0 50px rgba(116, 239, 159, 0.035);
}
.chat-live {
  animation: chat-pulse 1.8s ease-in-out 3;
}
.chat-message {
  overflow-wrap: anywhere;
  animation: message-in 380ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
}
@keyframes chat-pulse {
  50% {
    opacity: 0.45;
    transform: scale(0.72);
  }
}
@keyframes message-in {
  from {
    opacity: 0;
    transform: translateY(0.45rem) scale(0.985);
  }
}
@media (prefers-reduced-motion: reduce) {
  .chat-live,
  .chat-message {
    animation: none;
  }
}
</style>
