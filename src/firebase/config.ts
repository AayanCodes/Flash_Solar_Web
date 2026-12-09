import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfigJson from '../../firebase-applet-config.json';

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

const rawAuthDomain = (viteEnv.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfigJson.authDomain || '').trim();
const normalizedAuthDomain = rawAuthDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');

export const firebaseConfig = {
  apiKey: (viteEnv.VITE_FIREBASE_API_KEY || firebaseConfigJson.apiKey || '').trim(),
  authDomain: normalizedAuthDomain,
  projectId: (viteEnv.VITE_FIREBASE_PROJECT_ID || firebaseConfigJson.projectId || '').trim(),
  storageBucket: (viteEnv.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfigJson.storageBucket || '').trim(),
  messagingSenderId: (viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfigJson.messagingSenderId || '').trim(),
  appId: (viteEnv.VITE_FIREBASE_APP_ID || firebaseConfigJson.appId || '').trim()
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const db = firebaseConfigJson.firestoreDatabaseId 
  ? getFirestore(app, firebaseConfigJson.firestoreDatabaseId)
  : getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getFirebaseStatus() {
  return {
    isConfigured: Boolean(firebaseConfig.projectId && firebaseConfig.apiKey),
    projectId: firebaseConfig.projectId,
    statusMessage: `Connected to Cloud Firestore & Firebase Auth (${firebaseConfig.projectId})`
  };
}

export function formatFirebaseAuthError(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code?: unknown }).code || '')
    : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
    const host = typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'this website domain';
    const project = firebaseConfig.projectId || 'your Firebase project';
    return `Domain "${host}" is not authorized for Firebase Google Sign-In. Add "${host}" in Firebase Console (${project}) → Authentication → Settings → Authorized domains, or sign in with your Manager Email & Password above.`;
  }
  if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed')) {
    return 'Google sign-in popup was closed before completion.';
  }
  if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
    return 'Google sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'A Google sign-in popup is already open. Please complete or close it first.';
  }
  return msg || 'Google sign-in was cancelled or failed.';
}

export async function testFirebaseConnection() {
  try {
    await Promise.race([
      getDocFromServer(doc(db, 'test', 'connection')),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Connection timeout')), 3000))
    ]);
    console.log("Firebase Firestore connection verified successfully.");
  } catch (error) {
    console.warn("Firebase client operating in offline mode or network unreachable.");
  }
}

