import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import {
  collection, doc, getDoc, getDocs, query, where, setDoc, updateDoc, deleteDoc,
  writeBatch, Timestamp, serverTimestamp
} from 'firebase/firestore';

const projectId = 'quiet-counter-security-audit';
const emulatorAddress = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
let env;
const now = Timestamp.fromMillis(1798640000000);
const scoreData = (uid, name, score, position) => ({
  uid, name, score, position, createdAt: now, updatedAt: now, scoreUpdatedAt: now
});

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'rooms/room-one'), { members: ['alice', 'bob'], inviteId: 'one-time-invite-secret', createdAt: now });
    await setDoc(doc(db, 'rooms/room-one/invites/one-time-invite-secret'), { joinedBy: 'bob', active: true, createdAt: now });
    await setDoc(doc(db, 'rooms/room-one/scores/alice'), scoreData('alice', 'Alice', 4, 0));
    await setDoc(doc(db, 'rooms/room-one/scores/bob'), scoreData('bob', 'Bob', 8, 1));
    await setDoc(doc(db, 'users/alice'), { displayName: 'Alice', email: 'alice@example.test', updatedAt: now });
    await setDoc(doc(db, 'users/bob'), { displayName: 'Bob', email: 'bob@example.test', updatedAt: now });
    await setDoc(doc(db, 'rooms/room-one/notificationPreferences/alice'), { uid: 'alice', enabled: true, token: 'alice-fcm-token', updatedAt: now });
    await setDoc(doc(db, 'rooms/room-one/notificationPreferences/bob'), { uid: 'bob', enabled: true, token: 'bob-fcm-token', updatedAt: now });
    await setDoc(doc(db, 'rooms/room-one/notificationBatches/alice'), { actorUid: 'alice', recipientUid: 'bob', revision: 1 });
  });
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: emulatorAddress[0] || '127.0.0.1',
      port: Number(emulatorAddress[1]) || 8080,
      rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
    }
  });
});
after(async () => { await env.cleanup(); });
beforeEach(seed);

test('outsider cannot read or enumerate rooms, scores, history or adds', async () => {
  const db = env.authenticatedContext('mallory').firestore();
  await assertFails(getDoc(doc(db, 'rooms/room-one')));
  await assertFails(getDocs(collection(db, 'rooms')));
  await assertFails(getDocs(query(collection(db, 'rooms'), where('members', 'array-contains', 'alice'))));
  const ownRooms = await assertSucceeds(getDocs(query(collection(db, 'rooms'), where('members', 'array-contains', 'mallory'))));
  assert.equal(ownRooms.size, 0);
  await assertFails(getDoc(doc(db, 'rooms/room-one/scores/alice')));
  await assertFails(getDocs(collection(db, 'rooms/room-one/scores')));
  await assertFails(getDocs(collection(db, 'rooms/room-one/history')));
  await assertFails(getDocs(collection(db, 'rooms/room-one/adds')));
});

test('member can read room avatars, but not another private profile, email or FCM token', async () => {
  const db = env.authenticatedContext('bob').firestore();
  await assertSucceeds(getDoc(doc(db, 'rooms/room-one')));
  const otherScore = await assertSucceeds(getDoc(doc(db, 'rooms/room-one/scores/alice')));
  assert.equal(otherScore.get('email'), undefined);
  await assertFails(getDoc(doc(db, 'users/alice')));
  await assertSucceeds(getDoc(doc(db, 'users/bob')));
  await assertFails(getDoc(doc(db, 'rooms/room-one/notificationPreferences/alice')));
  await assertSucceeds(getDoc(doc(db, 'rooms/room-one/notificationPreferences/bob')));
  await assertFails(getDocs(collection(db, 'rooms/room-one/notificationPreferences')));
  await assertFails(getDoc(doc(db, 'rooms/room-one/notificationBatches/alice')));
});

test('a known invite code reveals only its invite status, not the room or scores', async () => {
  const db = env.authenticatedContext('mallory').firestore();
  await assertSucceeds(getDoc(doc(db, 'rooms/room-one/invites/one-time-invite-secret')));
  await assertFails(getDoc(doc(db, 'rooms/room-one')));
  await assertFails(getDoc(doc(db, 'rooms/room-one/scores/alice')));
});

test('new room, invite and initial score can be created atomically by the owner', async () => {
  const dave = env.authenticatedContext('dave').firestore();
  const batch = writeBatch(dave);
  batch.set(doc(dave, 'rooms/daves-room'), { members: ['dave'], inviteId: 'dave-invite-secret', createdAt: now });
  batch.set(doc(dave, 'rooms/daves-room/invites/dave-invite-secret'), { joinedBy: null, active: true, createdAt: now });
  batch.set(doc(dave, 'rooms/daves-room/scores/dave'), scoreData('dave', 'Dave', 0, 0));
  await assertSucceeds(batch.commit());
  await assertSucceeds(getDoc(doc(dave, 'rooms/daves-room')));
});

test('a valid invite lets exactly one new account join as the second member', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'rooms/waiting-room'), { members: ['alice'], inviteId: 'waiting-invite-secret', createdAt: now });
    await setDoc(doc(db, 'rooms/waiting-room/invites/waiting-invite-secret'), { joinedBy: null, active: true, createdAt: now });
    await setDoc(doc(db, 'rooms/waiting-room/scores/alice'), scoreData('alice', 'Alice', 12, 0));
  });
  const carol = env.authenticatedContext('carol').firestore();
  await assertSucceeds(getDoc(doc(carol, 'rooms/waiting-room/invites/waiting-invite-secret')));
  const batch = writeBatch(carol);
  batch.update(doc(carol, 'rooms/waiting-room/invites/waiting-invite-secret'), { joinedBy: 'carol' });
  batch.update(doc(carol, 'rooms/waiting-room'), { members: ['alice', 'carol'] });
  batch.set(doc(carol, 'rooms/waiting-room/scores/carol'), scoreData('carol', 'Carol', 0, 1));
  await assertSucceeds(batch.commit());
  await assertSucceeds(getDoc(doc(carol, 'rooms/waiting-room/scores/alice')));
});

test('a disabled invite cannot be used to join a room', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'rooms/closed-invite-room'), { members: ['alice'], inviteId: 'closed-invite', createdAt: now });
    await setDoc(doc(db, 'rooms/closed-invite-room/invites/closed-invite'), { joinedBy: null, active: false, createdAt: now });
    await setDoc(doc(db, 'rooms/closed-invite-room/scores/alice'), scoreData('alice', 'Alice', 1, 0));
  });
  const eve = env.authenticatedContext('eve').firestore();
  const batch = writeBatch(eve);
  batch.update(doc(eve, 'rooms/closed-invite-room/invites/closed-invite'), { joinedBy: 'eve' });
  batch.update(doc(eve, 'rooms/closed-invite-room'), { members: ['alice', 'eve'] });
  batch.set(doc(eve, 'rooms/closed-invite-room/scores/eve'), scoreData('eve', 'Eve', 0, 1));
  await assertFails(batch.commit());
});

test('an outsider cannot mark a room for deletion; an existing member can run teardown', async () => {
  const outsider = env.authenticatedContext('mallory').firestore();
  await assertFails(updateDoc(doc(outsider, 'rooms/room-one'), { deleting: true, deletingBy: 'mallory' }));
  const alice = env.authenticatedContext('alice').firestore();
  await assertSucceeds(updateDoc(doc(alice, 'rooms/room-one'), { deleting: true, deletingBy: 'alice' }));
  await assertFails(updateDoc(doc(alice, 'rooms/room-one/scores/alice'), { avatarBase64: null }));
  await assertSucceeds(deleteDoc(doc(alice, 'rooms/room-one/scores/alice')));
  await assertSucceeds(deleteDoc(doc(alice, 'rooms/room-one')));
});

test('a member cannot update another member score or make an unpaired score update', async () => {
  const bob = env.authenticatedContext('bob').firestore();
  await assertFails(updateDoc(doc(bob, 'rooms/room-one/scores/alice'), { score: 999 }));
  await assertFails(updateDoc(doc(bob, 'rooms/room-one/scores/bob'), { score: 999, updatedAt: now, scoreUpdatedAt: now }));
});

test('a member cannot fabricate history or recent-add rows without a score change', async () => {
  const alice = env.authenticatedContext('alice').firestore();
  const fakeId = 'fake-event-001';
  await assertFails(setDoc(doc(alice, `rooms/room-one/history/${fakeId}`), {
    actorUid: 'alice', displayName: 'Alice', action: 'increment', amount: 1,
    createdAt: now, serverCreatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(alice, `rooms/room-one/adds/${fakeId}`), {
    actorUid: 'alice', displayName: 'Alice', amount: 1,
    createdAt: now, serverCreatedAt: serverTimestamp()
  }));
});

test('a legitimate atomic increment can update own score and create one matching history/add event', async () => {
  const alice = env.authenticatedContext('alice').firestore();
  const eventId = 'evt-00000001';
  const batch = writeBatch(alice);
  batch.update(doc(alice, 'rooms/room-one/scores/alice'), {
    score: 5, updatedAt: now, scoreUpdatedAt: now, lastEventId: eventId, lastAction: 'increment'
  });
  batch.set(doc(alice, `rooms/room-one/history/${eventId}`), {
    actorUid: 'alice', displayName: 'Alice', action: 'increment', amount: 1,
    createdAt: now, serverCreatedAt: serverTimestamp()
  });
  batch.set(doc(alice, `rooms/room-one/adds/${eventId}`), {
    actorUid: 'alice', displayName: 'Alice', amount: 1,
    createdAt: now, serverCreatedAt: serverTimestamp()
  });
  await assertSucceeds(batch.commit());
});

test('an increment history event without its matching add record is rejected', async () => {
  const alice = env.authenticatedContext('alice').firestore();
  const eventId = 'evt-00000002';
  const batch = writeBatch(alice);
  batch.update(doc(alice, 'rooms/room-one/scores/alice'), {
    score: 5, updatedAt: now, scoreUpdatedAt: now, lastEventId: eventId, lastAction: 'increment'
  });
  batch.set(doc(alice, `rooms/room-one/history/${eventId}`), {
    actorUid: 'alice', displayName: 'Alice', action: 'increment', amount: 1,
    createdAt: now, serverCreatedAt: serverTimestamp()
  });
  await assertFails(batch.commit());
});

test('a legitimate manual-set event matches the exact before and after score', async () => {
  const bob = env.authenticatedContext('bob').firestore();
  const eventId = 'evt-00000003';
  const batch = writeBatch(bob);
  batch.update(doc(bob, 'rooms/room-one/scores/bob'), {
    score: 25, updatedAt: now, scoreUpdatedAt: now, lastEventId: eventId, lastAction: 'set'
  });
  batch.set(doc(bob, `rooms/room-one/history/${eventId}`), {
    actorUid: 'bob', displayName: 'Bob', action: 'set', oldScore: 8, newScore: 25,
    createdAt: now, serverCreatedAt: serverTimestamp()
  });
  await assertSucceeds(batch.commit());
});

test('oversized event names, non-JPEG avatars, and oversized FCM tokens are rejected', async () => {
  const alice = env.authenticatedContext('alice').firestore();
  await assertFails(setDoc(doc(alice, 'rooms/room-one/history/fake-long-name'), {
    actorUid: 'alice', displayName: 'x'.repeat(29), action: 'increment', amount: 1,
    createdAt: now, serverCreatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(alice, 'rooms/room-one/scores/alice'), { avatarBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB' }));
  await assertFails(setDoc(doc(alice, 'rooms/room-one/notificationPreferences/alice'), {
    uid: 'alice', enabled: true, token: 'x'.repeat(4097), updatedAt: now
  }));
});

test('a member can update their own JPEG avatar but cannot update the other member avatar', async () => {
  const alice = env.authenticatedContext('alice').firestore();
  const jpeg = '/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==';
  await assertSucceeds(updateDoc(doc(alice, 'rooms/room-one/scores/alice'), { avatarBase64: jpeg }));
  await assertFails(updateDoc(doc(alice, 'rooms/room-one/scores/bob'), { avatarBase64: jpeg }));
});
