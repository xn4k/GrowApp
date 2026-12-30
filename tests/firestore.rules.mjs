import { after, before, test } from 'node:test'
import { readFile } from 'node:fs/promises'
import {
  assertFails as deny,
  assertSucceeds as allow,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'

let env, owner, other, admin, guest
const now = serverTimestamp()
const plant = {
  name: 'Minze',
  startDate: '2026-02-01',
  vegDays: 28,
  flowerDays: 56,
  status: 'running',
  createdAt: now,
  updatedAt: now,
}
const entry = {
  growId: 'mint',
  date: '2026-02-19T13:27',
  kind: 'water',
  text: 'Gegossen',
  hasPhoto: false,
  archived: false,
  createdAt: now,
  updatedAt: now,
}
const profile = { displayName: 'Garten', updatedAt: now }
const grow = 'users/anna/grows/mint'
const log = 'users/anna/entries/day'
const photo = 'users/anna/photos/day'
const jpeg = 'data:image/jpeg;base64,/9j/AAAA'
const chat = 'communityMessages'
function member(uid) {
  return env.authenticatedContext(uid, { firebase: { sign_in_provider: 'password' } }).firestore()
}

before(async () => {
  setLogLevel('silent')
  env = await initializeTestEnvironment({
    projectId: 'demo-plantlog',
    firestore: { host: '127.0.0.1', port: 8080, rules: await readFile('firestore.rules', 'utf8') },
  })
  await env.clearFirestore()
  owner = member('anna')
  other = member('ben')
  admin = member('mod')
  guest = env.unauthenticatedContext().firestore()
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'admins/mod'), { enabled: true })
    await setDoc(doc(context.firestore(), 'admins/ben'), { enabled: false })
    await setDoc(doc(context.firestore(), grow), plant)
    await setDoc(doc(context.firestore(), log), entry)
  })
})
after(async () => env?.cleanup())

test('Private Dokumente und Abfragen bleiben auch vor Moderatoren geschützt', async () => {
  for (const path of ['users/anna', grow, log, photo]) {
    await allow(getDoc(doc(owner, path)))
    for (const db of [guest, other, admin]) {
      await deny(getDoc(doc(db, path)))
      await deny(
        setDoc(
          doc(db, path),
          path === grow ? plant : path === log ? entry : path === photo ? { jpeg } : profile,
        ),
      )
      await deny(deleteDoc(doc(db, path)))
    }
  }
  for (const name of ['grows', 'entries', 'photos']) {
    await allow(getDocs(collection(owner, 'users/anna/' + name)))
    await deny(getDocs(collection(other, 'users/anna/' + name)))
  }
  await deny(getDocs(collection(owner, 'users')))
  await deny(getDoc(doc(owner, 'admins/mod')))
  await allow(getDoc(doc(admin, 'admins/mod')))
  await deny(setDoc(doc(owner, 'admins/anna'), { enabled: true }))
  await deny(updateDoc(doc(admin, 'admins/mod'), { enabled: false }))
})

test('Pflanzen, Serverzeiten und Archiv statt Löschung', async () => {
  const ref = doc(owner, 'users/anna/grows/basil')
  for (const patch of [
    { name: '   ' },
    { vegDays: -1 },
    { flowerDays: 366 },
    { vegDays: 1.5 },
    { status: 'fake' },
    { notes: 'a'.repeat(4001) },
    { startDate: '2026-02-31' },
    { admin: true },
    { createdAt: Timestamp.fromMillis(0) },
  ])
    await deny(setDoc(ref, { ...plant, ...patch }))
  await allow(setDoc(ref, plant))
  await allow(updateDoc(ref, { archived: true, updatedAt: now }))
  await deny(updateDoc(ref, { archived: 'true', updatedAt: now }))
  await deny(updateDoc(ref, { name: 'Name' }))
  await deny(updateDoc(ref, { createdAt: now, updatedAt: now }))
  await deny(deleteDoc(ref))
})

test('Einträge brauchen valide Angaben, unveränderliche Zuordnung und eine eigene Pflanze', async () => {
  const ref = doc(owner, 'users/anna/entries/test')
  for (const patch of [
    { growId: 'missing' },
    { kind: 'bad' },
    { date: '2026-13-01T22:00' },
    { text: '  ' },
    { hasPhoto: true },
    { text: 'p'.repeat(4001) },
    { other: true },
  ])
    await deny(setDoc(ref, { ...entry, ...patch }))
  await allow(setDoc(ref, entry))
  await allow(updateDoc(ref, { archived: true, updatedAt: now }))
  await deny(updateDoc(ref, { growId: 'basil', updatedAt: now }))
  await deny(deleteDoc(ref))
})

test('Foto und Eintrag ändern sich atomar', async () => {
  const ref = doc(owner, photo)
  await deny(setDoc(ref, { jpeg }))
  function attach(data) {
    const batch = writeBatch(owner)
    batch.update(doc(owner, log), { hasPhoto: true, updatedAt: now })
    batch.set(ref, { jpeg: data })
    return batch.commit()
  }
  await deny(attach('https://example.invalid/foo'))
  await deny(attach(jpeg + 'A'.repeat(280000)))
  await allow(attach(jpeg))
  await deny(deleteDoc(ref))
  await deny(updateDoc(doc(owner, log), { hasPhoto: false, updatedAt: now }))
  const batch = writeBatch(owner)
  batch.update(doc(owner, log), { hasPhoto: false, updatedAt: now })
  batch.delete(ref)
  await allow(batch.commit())
})

function send(db, uid, id, patch = {}) {
  const batch = writeBatch(db)
  batch.set(
    doc(db, 'users', uid),
    { ...profile, lastMessageId: id, lastMessageAt: now },
    { merge: true },
  )
  batch.set(doc(db, chat, id), {
    userId: uid,
    userName: profile.displayName,
    text: 'Hallo',
    createdAt: now,
    ...patch,
  })
  return batch.commit()
}

test('Chat prüft Profil, Autor, Text, Zeit und Sendepause', async () => {
  for (const displayName of ['a', 'test@example.invalid', '   ', 'A\nB', 'a'.repeat(41)])
    await deny(setDoc(doc(owner, 'users/anna'), { ...profile, displayName }))
  await allow(setDoc(doc(owner, 'users/anna'), profile))
  for (const patch of [
    { userId: 'ben' },
    { userName: 'Moderator' },
    { text: '   \n' },
    { text: 'a'.repeat(501) },
    { createdAt: Timestamp.fromMillis(0) },
    { admin: true },
  ])
    await deny(send(owner, 'anna', 'first', patch))
  await allow(send(owner, 'anna', 'first'))
  await deny(send(owner, 'anna', 'again'))
  await deny(setDoc(doc(owner, 'users/anna'), profile))
  await deny(
    setDoc(doc(owner, chat, 'extra'), {
      userId: 'anna',
      userName: 'Garten',
      text: 'Spam',
      createdAt: now,
    }),
  )
  await deny(updateDoc(doc(owner, chat, 'first'), { text: 'anders' }))
  await deny(deleteDoc(doc(other, chat, 'first')))
  await allow(deleteDoc(doc(owner, chat, 'first')))
})

test('Nur Mitglieder lesen den begrenzten Chat, die Moderation darf löschen', async () => {
  await allow(send(other, 'ben', 'second'))
  const anonymous = env
    .authenticatedContext('anon', { firebase: { sign_in_provider: 'anonymous' } })
    .firestore()
  for (const db of [guest, anonymous]) {
    await deny(getDoc(doc(db, chat, 'second')))
    await deny(getDocs(query(collection(db, chat), limit(50))))
    await deny(deleteDoc(doc(db, chat, 'second')))
  }
  await deny(getDoc(doc(owner, 'globalMessages/old')))
  await deny(getDocs(collection(owner, chat)))
  await deny(getDocs(query(collection(owner, chat), limit(51))))
  await allow(getDocs(query(collection(owner, chat), limit(50))))
  await allow(deleteDoc(doc(admin, chat, 'second')))
})
