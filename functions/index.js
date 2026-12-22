const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const { getFunctions } = require("firebase-admin/functions");
const { onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { onTaskDispatched } = require("firebase-functions/tasks");
const { logger } = require("firebase-functions");
const { mergeDigest, formatDigest } = require("./digestLogic");

initializeApp();
const db = getFirestore();
const REGION = "europe-west1";
const DIGEST_DELAY_SECONDS = 10;

exports.scoreChanged = onDocumentUpdated(
  { document: "rooms/{roomId}/scores/{uid}", region: REGION, retry: true },
  async (event) => {
    const before = event.data.before.data();
    const after = event.data.after.data();
    if (!before || !after || before.score === after.score) return;

    const roomId = event.params.roomId;
    const actorUid = event.params.uid;
    const roomRef = db.collection("rooms").doc(roomId);
    const roomSnapshot = await roomRef.get();
    if (!roomSnapshot.exists) return;

    const members = roomSnapshot.get("members") || [];
    const recipientUid = members.find((memberUid) => memberUid !== actorUid);
    if (!recipientUid) return;

    const preferenceRef = roomRef.collection("notificationPreferences").doc(recipientUid);
    const preference = await preferenceRef.get();
    const preferenceData = preference.data();
    if (!preference.exists || preferenceData.enabled !== true || !preferenceData.token) return;

    const batchRef = roomRef.collection("notificationBatches").doc(actorUid);
    const digest = await db.runTransaction(async (transaction) => {
      const existingSnapshot = await transaction.get(batchRef);
      const existing = existingSnapshot.exists ? existingSnapshot.data() : null;
      const nextRevision = (existing && Number.isInteger(existing.revision) ? existing.revision : 0) + 1;
      const next = mergeDigest(existing, before.score, after.score, after.name || "Someone", nextRevision);
      transaction.set(batchRef, {
        actorUid,
        recipientUid,
        actorName: next.actorName,
        fromScore: next.fromScore,
        toScore: next.toScore,
        revision: next.revision,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return next;
    });

    const queue = getFunctions().taskQueue("locations/" + REGION + "/functions/flushScoreDigest");
    await queue.enqueue(
      { roomId, actorUid, recipientUid, revision: digest.revision },
      { scheduleDelaySeconds: DIGEST_DELAY_SECONDS, dispatchDeadlineSeconds: 60 }
    );
  }
);

exports.flushScoreDigest = onTaskDispatched(
  {
    region: REGION,
    retryConfig: { maxAttempts: 5, minBackoffSeconds: 5, maxBackoffSeconds: 60 },
    rateLimits: { maxConcurrentDispatches: 20 },
  },
  async (request) => {
    const { roomId, actorUid, recipientUid, revision } = request.data || {};
    if (
      typeof roomId !== "string" ||
      typeof actorUid !== "string" ||
      typeof recipientUid !== "string" ||
      !Number.isInteger(revision)
    ) {
      logger.warn("Skipping malformed score digest task");
      return;
    }

    const roomRef = db.collection("rooms").doc(roomId);
    const batchRef = roomRef.collection("notificationBatches").doc(actorUid);
    const preferenceRef = roomRef.collection("notificationPreferences").doc(recipientUid);

    const prepared = await db.runTransaction(async (transaction) => {
      const batchSnapshot = await transaction.get(batchRef);
      if (!batchSnapshot.exists || batchSnapshot.get("revision") !== revision) return null;

      const preferenceSnapshot = await transaction.get(preferenceRef);
      const preference = preferenceSnapshot.data();
      if (!preferenceSnapshot.exists || preference.enabled !== true || !preference.token) {
        transaction.delete(batchRef);
        return null;
      }

      const batch = batchSnapshot.data();
      return {
        token: preference.token,
        actorName: batch.actorName || "Someone",
        fromScore: batch.fromScore,
        toScore: batch.toScore,
      };
    });

    if (!prepared) return;

    try {
      await getMessaging().send({
        token: prepared.token,
        data: {
          title: "Quiet Counter",
          body: formatDigest(prepared),
          roomId,
          revision: String(revision),
        },
        android: { priority: "high", ttl: 60 * 1000 },
      });
    } catch (error) {
      if (
        error.code === "messaging/registration-token-not-registered" ||
        error.code === "messaging/invalid-registration-token"
      ) {
        await preferenceRef.set(
          { enabled: false, token: null, updatedAt: FieldValue.serverTimestamp() },
          { merge: true }
        );
        logger.info("Disabled an expired notification token", { roomId, recipientUid });
      } else {
        throw error;
      }
    }

    await db.runTransaction(async (transaction) => {
      const current = await transaction.get(batchRef);
      if (current.exists && current.get("revision") === revision) transaction.delete(batchRef);
    });
  }
);
