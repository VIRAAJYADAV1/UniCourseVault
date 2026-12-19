import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * Automatically enqueues every newly created community submission into moderation_queue
 * and prevents unmoderated direct publishing.
 */
export const onSubmissionCreated = onDocumentCreated("submissions/{submissionId}", async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;
  const data = snapshot.data();

  await db.collection("moderation_queue").doc(snapshot.id).set({
    id: snapshot.id,
    submissionId: snapshot.id,
    targetType: "submission",
    title: data.title ?? "Untitled Submission",
    submittedByUserId: data.submittedByUserId ?? "",
    submittedByName: data.submittedByName ?? "Contributor",
    priority: "normal",
    status: "pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
});

/**
 * Syncs custom Firebase Auth claims whenever an admin updates a user's role in user_profiles
 * so Firestore & Storage Security Rules enforce RBAC immediately.
 */
export const onUserRoleUpdated = onDocumentUpdated("user_profiles/{userId}", async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!before || !after) return;

  if (before.role !== after.role || before.isDisabled !== after.isDisabled) {
    await admin.auth().setCustomUserClaims(event.params.userId, {
      role: after.role ?? "student",
    });
    if (typeof after.isDisabled === "boolean") {
      await admin.auth().updateUser(event.params.userId, { disabled: after.isDisabled });
    }
  }
});

/**
 * Awards contributor badges strictly on approved, verified contributions (never rejected/copyrighted ones).
 */
export const onSubmissionApproved = onDocumentUpdated("submissions/{submissionId}", async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!before || !after) return;

  if (before.status !== "approved" && after.status === "approved" && after.submittedByUserId) {
    const contributorRef = db.collection("contributors").doc(after.submittedByUserId);
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(contributorRef);
      const currentCount = snap.exists ? Number(snap.data()?.approvedSubmissionsCount ?? 0) : 0;
      const nextCount = currentCount + 1;
      const badges = new Set<string>(snap.exists ? (snap.data()?.badges ?? []) : []);
      if (nextCount >= 1) badges.add("Verified Contributor");
      if (nextCount >= 5) badges.add("Campus Scholar");
      if (nextCount >= 15) badges.add("OER Champion");

      tx.set(
        contributorRef,
        {
          id: after.submittedByUserId,
          userId: after.submittedByUserId,
          displayName: after.submittedByName ?? "Contributor",
          approvedSubmissionsCount: nextCount,
          badges: Array.from(badges),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    });
  }
});
