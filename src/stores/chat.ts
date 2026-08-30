import { defineStore } from 'pinia'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/lib/firebase-db'
import { useAuthStore } from './auth'

export interface ChatMessage {
  id: string
  text: string
  userId: string
  userName: string
  createdAt: Date | null
}

function fallbackName(userId: string) {
  return 'Grower-' + userId.slice(0, 6).toUpperCase()
}

function safeMessageName(value: unknown, userId: string) {
  if (typeof value !== 'string') return fallbackName(userId)
  const name = value.trim()
  if (!name || name.includes('@')) return fallbackName(userId)
  return name.slice(0, 40)
}

function parseMessage(id: string, data: DocumentData): ChatMessage {
  const userId = typeof data.userId === 'string' ? data.userId : ''

  return {
    id,
    text: typeof data.text === 'string' ? data.text : '',
    userId,
    userName: safeMessageName(data.userName, userId),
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
        collection(db, 'globalMessages'),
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
          this.error = 'Der Chat konnte nicht geladen werden.'
          this.isLoaded = true
        },
      )
    },

    async send(text: string) {
      const auth = useAuthStore()
      const trimmed = text.trim()

      if (!auth.user) throw new Error('not-authenticated')
      if (!trimmed) return
      if (trimmed.length > 500) throw new Error('message-too-long')

      this.sending = true
      this.error = ''

      try {
        await addDoc(collection(db, 'globalMessages'), {
          text: trimmed,
          userId: auth.user.uid,
          userName: auth.user.displayName,
          createdAt: serverTimestamp(),
        })
      } catch (reason: unknown) {
        this.error = 'Die Nachricht konnte nicht gesendet werden.'
        throw reason
      } finally {
        this.sending = false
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
        await deleteDoc(doc(db, 'globalMessages', message.id))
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
