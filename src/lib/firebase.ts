/**
 * Firebase client SDK initialization.
 * Reads configuration from Vite environment variables (`VITE_FIREBASE_*`) in `.env.local`.
 */
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

/** Shared Firebase Auth instance used by both admin and customer flows. */
export const auth = getAuth(app);

/** Shared Firestore database instance used across all queries and mutations. */
export const db = getFirestore(app);
