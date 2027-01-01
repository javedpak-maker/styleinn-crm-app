import { initializeApp, deleteApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  type Auth
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

// Public Firebase Web App config for Style Inn (styleinn-97062).
// Env vars override these defaults if supplied in .env or Vercel Project Settings.
const firebaseConfig = {
  apiKey:
    (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() ||
    'AIzaSyCK4LQIkC03kgGKV8xUugE_eBFp9tOCvWs',
  authDomain:
    (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() ||
    'styleinn-97062.firebaseapp.com',
  projectId:
    (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() ||
    'styleinn-97062',
  storageBucket:
    (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() ||
    'styleinn-97062.firebasestorage.app',
  messagingSenderId:
    (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() ||
    '139061119102',
  appId:
    (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() ||
    '1:139061119102:web:8008a965546ab7d24d302f'
};

export const SUPER_ADMIN_EMAIL =
  ((import.meta.env.VITE_SUPER_ADMIN_EMAIL as string | undefined)?.trim() || 'javedpak@gmail.com').toLowerCase();

export const STYLEINN_WHATSAPP =
  (import.meta.env.VITE_STYLEINN_WHATSAPP as string | undefined)?.trim() || '923001234567';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.includes('your-firebase-api-key')
);

let primaryApp: FirebaseApp | null = null;
let primaryAuth: Auth | null = null;
let primaryDb: Firestore | null = null;

if (isFirebaseConfigured) {
  primaryApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  primaryAuth = getAuth(primaryApp);
  primaryDb = getFirestore(primaryApp);
}

export const auth = primaryAuth;
export const db = primaryDb;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

/**
 * Namespaced Firestore collections inside styleinn-97062
 * so StyleInn CRM never collides with other Style Inn apps.
 */
export const CRM_COLLECTIONS = {
  companies: 'crm_companies',
  sales_reps: 'crm_sales_reps',
  leads: 'crm_leads',
  whatsapp_templates: 'crm_whatsapp_templates'
} as const;

/**
 * Zero-Logout Client Provisioning via a secondary ephemeral Firebase App instance.
 * Creates the new client Firebase Auth account without signing out the active Super Admin!
 */
export async function provisionClientAuthZeroLogout(
  email: string,
  password: string
): Promise<{ uid: string }> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured.');
  }
  const secondaryName = `provision-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    const credential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    const uid = credential.user.uid;
    await firebaseSignOut(secondaryAuth);
    return { uid };
  } finally {
    await deleteApp(secondaryApp);
  }
}
