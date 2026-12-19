import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import type { Storage } from "firebase-admin/storage";

export function isFirebaseAdminConfigured(): boolean {
  const hasEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
  const hasServiceAccount = Boolean(
    process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
  );
  return hasEmulator || hasServiceAccount;
}

export function shouldUseFirestoreDriver(): boolean {
  return process.env.EDUVAULT_STORAGE_DRIVER === "firestore" && isFirebaseAdminConfigured();
}

async function getAdminApp(): Promise<App | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  if (getApps().length > 0) {
    return getApps()[0]!;
  }

  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return initializeApp({
      projectId:
        process.env.FIREBASE_PROJECT_ID ||
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
        "eduvault-local",
      storageBucket:
        process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "eduvault-local.appspot.com",
    });
  }

  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  return initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID!,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
      privateKey: privateKey!,
    }),
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
}

export async function getAdminAuth(): Promise<Auth | null> {
  const app = await getAdminApp();
  if (!app) return null;
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth(app);
}

export async function getAdminFirestore(): Promise<Firestore | null> {
  const app = await getAdminApp();
  if (!app) return null;
  const { getFirestore } = await import("firebase-admin/firestore");
  return getFirestore(app);
}

export async function getAdminStorage(): Promise<Storage | null> {
  const app = await getAdminApp();
  if (!app) return null;
  const { getStorage } = await import("firebase-admin/storage");
  return getStorage(app);
}
