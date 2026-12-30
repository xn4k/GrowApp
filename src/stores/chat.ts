import { defineStore } from 'pinia'
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/lib/firebase-db'
import { safeName, useAuthStore } from './auth'

export interface ChatMessage {
  id: string
  text: string
  userId: string
  userName: string
  createdAt: Date | null
}

function parseMessage(id: string, data: DocumentData): ChatMessage {
  const userId = typeof data.userId === 'string' ? data.userId : ''

  return {
    id,
    text: typeof data.text === 'string' ? data.text : '',
    userId,
    userName: safeName(data.userName, userId),
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
  }
}

export const useChatStore = defineStore('chat', {
  state: () => ({
    messages: [] as ChatMessage[],
    isLoaded: false,
    sending: false,
    deletingIds: [] as string[],
    error: '',
    unsub: null as Unsubscribe | null,
  }),

  actions: {
    initListener() {
      if (this.unsub) return

      const auth = useAuthStore()
      if (!auth.user) {
        this.error = 'Bitte melde dich für den Chat an.'
        return
      }

      this.error = ''
      const messagesQuery = query(
        collection(db, 'communityMessages'),
        orderBy('createdAt', 'desc'),
        limit(50),
      )

      this.unsub = onSnapshot(
        messagesQuery,
        (snapshot) => {
          this.messages = snapshot.docs
            .map((snapshotDoc) => parseMessage(snapshotDoc.id, snapshotDoc.data()))
            .reverse()
          this.isLoaded = true
        },
        () => {
          this.unsub = null
          this.error = 'Der Chat konnte nicht geladen werden.'
          this.isLoaded = true
        },
      )
    },

    async send(text: string) {
      const auth = useAuthStore()
      const trimmed = text.trim()

      if (!auth.user) throw new Error('not-authenticated')
      if (!trimmed || this.sending) return
      if (trimmed.length > 500) throw new Error('message-too-long')

      const { uid, displayName } = auth.user
      this.sending = true
      this.error = ''

      try {
        const message = doc(collection(db, 'communityMessages'))
        await runTransaction(db, async (tx) => {
          if (auth.user?.uid !== uid || !navigator.onLine) throw new Error('offline')
          tx.set(
            doc(db, 'users', uid),
            {
              displayName,
              updatedAt: serverTimestamp(),
              lastMessageId: message.id,
              lastMessageAt: serverTimestamp(),
            },
            { merge: true },
          )
          tx.set(message, {
            text: trimmed,
            userId: uid,
            userName: displayName,
            createdAt: serverTimestamp(),
          })
        })
      } catch (reason: unknown) {
        if (auth.user?.uid === uid)
          this.error =
            'Senden fehlgeschlagen. Prüfe deine Verbindung und warte mindestens drei Sekunden zwischen Nachrichten.'
        throw reason
      } finally {
        if (auth.user?.uid === uid) this.sending = false
      }
    },

    canDelete(message: ChatMessage) {
      const user = useAuthStore().user
      return Boolean(user && (user.isAdmin || user.uid === message.userId))
    },

    async deleteMessage(message: ChatMessage) {
      if (!this.canDelete(message)) throw new Error('not-authorized')

      this.deletingIds.push(message.id)
      this.error = ''

      try {
        await runTransaction(db, async (tx) => {
          if (!this.canDelete(message) || !navigator.onLine) throw new Error('offline')
          tx.delete(doc(db, 'communityMessages', message.id))
        })
      } catch (reason: unknown) {
        this.error = 'Die Nachricht konnte nicht gelöscht werden.'
        throw reason
      } finally {
        this.deletingIds = this.deletingIds.filter((id) => id !== message.id)
      }
    },

    dispose() {
      this.unsub?.()
      this.unsub = null
      this.messages = []
      this.isLoaded = false
      this.sending = false
      this.deletingIds = []
      this.error = ''
    },
  },
})
