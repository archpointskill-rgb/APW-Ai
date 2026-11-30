import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/calendar.events',
];

let appInstance: FirebaseApp | null = null;
// Strictly in-memory OAuth access token (never persisted to localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

function getFirebaseApp(): FirebaseApp {
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return appInstance;
}

export function getWorkspaceAuth() {
  return getAuth(getFirebaseApp());
}

export function getCachedWorkspaceToken(): string | null {
  return cachedAccessToken;
}

export function subscribeWorkspaceAuth(callback: (user: User | null) => void): () => void {
  const auth = getWorkspaceAuth();
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
    }
    callback(user);
  });
}

export async function signInWithGoogleWorkspace(): Promise<{ user: User; accessToken: string }> {
  const auth = getWorkspaceAuth();
  const provider = new GoogleAuthProvider();
  for (const scope of WORKSPACE_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'consent select_account' });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;
  if (!token) {
    throw new Error('Google OAuth completed, but no access token was returned.');
  }
  cachedAccessToken = token;
  return { user: result.user, accessToken: token };
}

export async function ensureWorkspaceAccessToken(): Promise<string> {
  if (cachedAccessToken) return cachedAccessToken;
  const { accessToken } = await signInWithGoogleWorkspace();
  return accessToken;
}

export async function signOutWorkspace(): Promise<void> {
  cachedAccessToken = null;
  await signOut(getWorkspaceAuth());
}
