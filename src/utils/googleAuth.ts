import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_TASKS_SCOPES = [
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/tasks.readonly',
] as const;

let cachedAccessToken: string | null = null;
let firebaseApp: FirebaseApp | null = null;
let authInstance: Auth | null = null;

function getFirebaseAuth(): Auth {
  if (!firebaseApp) {
    firebaseApp =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({
            apiKey: firebaseConfig.apiKey,
            authDomain: firebaseConfig.authDomain,
            projectId: firebaseConfig.projectId,
            storageBucket: firebaseConfig.storageBucket,
            messagingSenderId: firebaseConfig.messagingSenderId,
            appId: firebaseConfig.appId,
          });
  }
  if (!authInstance) {
    authInstance = getAuth(firebaseApp);
  }
  return authInstance;
}

function buildGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_TASKS_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: 'select_account',
  });
  return provider;
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearAccessToken(): void {
  cachedAccessToken = null;
}

export function subscribeToAuth(
  onChange: (user: User | null) => void
): () => void {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
    }
    onChange(user);
  });
}

export interface GoogleSignInResult {
  user: User;
  accessToken: string;
}

export async function signInWithGoogleForTasks(): Promise<GoogleSignInResult> {
  const auth = getFirebaseAuth();
  const provider = buildGoogleProvider();
  const credential = await signInWithPopup(auth, provider);
  const oauthCredential = GoogleAuthProvider.credentialFromResult(credential);
  const accessToken = oauthCredential?.accessToken;
  if (!accessToken) {
    throw new Error(
      'Google Sign-In completed, but no Tasks access token was returned. Please try signing in again.'
    );
  }
  cachedAccessToken = accessToken;
  return { user: credential.user, accessToken };
}

export async function signOutGoogle(): Promise<void> {
  const auth = getFirebaseAuth();
  cachedAccessToken = null;
  await signOut(auth);
}

export function getCurrentAuthUser(): User | null {
  return getFirebaseAuth().currentUser;
}
