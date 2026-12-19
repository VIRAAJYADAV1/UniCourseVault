import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, Firestore, connectFirestoreEmulator } from "firebase/firestore";
import { getStorage, FirebaseStorage, connectStorageEmulator } from "firebase/storage";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export function isFirebaseClientConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

let cachedApp: FirebaseApp | null = null;
let appCheckInitialized = false;
let emulatorsConnected = false;

export function getFirebaseClientApp(): FirebaseApp | null {
  if (!isFirebaseClientConfigured()) return null;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (
    typeof window !== "undefined" &&
    !appCheckInitialized &&
    process.env.NEXT_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY
  ) {
    initializeAppCheck(cachedApp, {
      provider: new ReCaptchaV3Provider(process.env.NEXT_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
    appCheckInitialized = true;
  }
  return cachedApp;
}

export function getFirebaseClientAuth(): Auth | null {
  const app = getFirebaseClientApp();
  if (!app) return null;
  const auth = getAuth(app);
  if (!emulatorsConnected && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return auth;
}

export function getFirebaseClientFirestore(): Firestore | null {
  const app = getFirebaseClientApp();
  if (!app) return null;
  const db = getFirestore(app);
  if (!emulatorsConnected && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") {
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  return db;
}

export function getFirebaseClientStorage(): FirebaseStorage | null {
  const app = getFirebaseClientApp();
  if (!app) return null;
  const storage = getStorage(app);
  if (!emulatorsConnected && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") {
    connectStorageEmulator(storage, "127.0.0.1", 9199);
    emulatorsConnected = true;
  }
  return storage;
}
