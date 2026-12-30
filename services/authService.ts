/**
 * Firebase Authentication Service
 * Handles all authentication operations.
 * On native (Capacitor) platforms, Google Sign-In uses the native SDK
 * via @codetrix-studio/capacitor-google-auth, then signs into Firebase
 * with the returned credential.
 */

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInWithPopup,
    signInWithCredential,
    GoogleAuthProvider,
    signOut,
    sendPasswordResetEmail,
    onAuthStateChanged,
    User as FirebaseUser,
    updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../src/firebase';
import { User } from '../types';
import { Capacitor } from '@capacitor/core';

/**
 * Sign up with email and password
 */
export const signUpWithEmail = async (
    email: string,
    password: string,
    name: string
): Promise<User> => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    // Update Firebase Auth profile
    await updateProfile(firebaseUser, {
        displayName: name,
        photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
    });

    // Import recommended sources for new user
    const { RECOMMENDED_SOURCES_BY_CURRENCY } = await import('../constants');
    const defaultSources = RECOMMENDED_SOURCES_BY_CURRENCY['INR'] || [];

    // Create user document in Firestore
    const userData: User = {
        id: firebaseUser.uid,
        email: firebaseUser.email || email,
        name: name,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
        country: 'IN',
        currency: 'INR',
        sources: defaultSources
    };

    await setDoc(doc(db, 'users', firebaseUser.uid), {
        ...userData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    });

    return userData;
};

/**
 * Sign in with email and password
 */
export const signInWithEmail = async (
    email: string,
    password: string
): Promise<User> => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    // Fetch user data from Firestore
    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));

    if (userDoc.exists()) {
        const data = userDoc.data();
        return {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: data.name || firebaseUser.displayName || '',
            avatar: data.avatar || firebaseUser.photoURL || '',
            country: data.country,
            currency: data.currency,
            sources: data.sources || []
        };
    }

    // Fallback if Firestore doc doesn't exist
    return {
        id: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: firebaseUser.displayName || '',
        avatar: firebaseUser.photoURL || ''
    };
};

/**
 * Sign in with Google — platform-aware.
 * - Web: Uses Firebase's signInWithPopup (standard browser flow)
 * - Native (Android/iOS): Uses native Google Sign-In via Capacitor plugin,
 *   then exchanges the idToken for a Firebase credential.
 */
export const signInWithGoogle = async (): Promise<User> => {
    let firebaseUser: FirebaseUser;

    if (Capacitor.isNativePlatform()) {
        // --- NATIVE: Use Capacitor Google Auth plugin ---
        const { GoogleAuth } = await import('@codetrix-studio/capacitor-google-auth');

        // Initialize the plugin (safe to call multiple times)
        GoogleAuth.initialize({
            clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
            scopes: ['profile', 'email'],
            grantOfflineAccess: true,
        });

        const googleUser = await GoogleAuth.signIn();

        // Get the ID token from the native sign-in result
        const idToken = googleUser.authentication.idToken;
        if (!idToken) {
            throw new Error('No ID token returned from Google Sign-In');
        }

        // Create a Firebase credential with the Google ID token
        const credential = GoogleAuthProvider.credential(idToken);
        const userCredential = await signInWithCredential(auth, credential);
        firebaseUser = userCredential.user;
    } else {
        // --- WEB: Use Firebase popup (existing behavior) ---
        const result = await signInWithPopup(auth, googleProvider);
        firebaseUser = result.user;
    }

    // --- Common: Sync user with Firestore ---
    return await syncGoogleUserWithFirestore(firebaseUser);
};

/**
 * After Google sign-in (native or web), sync the Firebase user with Firestore.
 * Creates a new user document if this is the first sign-in.
 */
async function syncGoogleUserWithFirestore(firebaseUser: FirebaseUser): Promise<User> {
    const userDocRef = doc(db, 'users', firebaseUser.uid);
    const userDoc = await getDoc(userDocRef);

    if (userDoc.exists()) {
        // Return existing user data
        const data = userDoc.data();
        return {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: data.name || firebaseUser.displayName || '',
            avatar: data.avatar || firebaseUser.photoURL || '',
            country: data.country,
            currency: data.currency,
            sources: data.sources || []
        };
    }

    // Import recommended sources for new Google user
    const { RECOMMENDED_SOURCES_BY_CURRENCY } = await import('../constants');
    const defaultSources = RECOMMENDED_SOURCES_BY_CURRENCY['INR'] || [];

    // Create new user document for first-time Google sign-in
    const userData: User = {
        id: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: firebaseUser.displayName || '',
        avatar: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.email}`,
        country: 'IN',
        currency: 'INR',
        sources: defaultSources
    };

    await setDoc(userDocRef, {
        ...userData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    });

    return userData;
}

/**
 * Sign out the current user.
 * On native, also signs out of the Google Auth plugin to clear the session.
 */
export const logOut = async (): Promise<void> => {
    // Sign out of native Google Auth if on a native platform
    if (Capacitor.isNativePlatform()) {
        try {
            const { GoogleAuth } = await import('@codetrix-studio/capacitor-google-auth');
            await GoogleAuth.signOut();
        } catch (e) {
            console.warn('GoogleAuth signOut failed (non-critical):', e);
        }
    }

    await signOut(auth);
};

/**
 * Send password reset email
 */
export const resetPassword = async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, email);
};

/**
 * Update user profile in Firestore
 */
export const updateUserProfile = async (
    userId: string,
    updates: Partial<User>
): Promise<User> => {
    const userDocRef = doc(db, 'users', userId);

    await setDoc(userDocRef, {
        ...updates,
        updatedAt: serverTimestamp()
    }, { merge: true });

    // Fetch and return updated user data
    const updatedDoc = await getDoc(userDocRef);
    const data = updatedDoc.data();

    return {
        id: userId,
        email: data?.email || '',
        name: data?.name || '',
        avatar: data?.avatar || '',
        country: data?.country,
        currency: data?.currency,
        sources: data?.sources || []
    };
};

/**
 * Get current user data from Firestore
 */
export const getCurrentUserData = async (userId: string): Promise<User | null> => {
    const userDoc = await getDoc(doc(db, 'users', userId));

    if (userDoc.exists()) {
        const data = userDoc.data();
        return {
            id: userId,
            email: data.email || '',
            name: data.name || '',
            avatar: data.avatar || '',
            country: data.country,
            currency: data.currency,
            sources: data.sources || []
        };
    }

    return null;
};

/**
 * Subscribe to auth state changes
 */
export const onAuthChange = (callback: (user: FirebaseUser | null) => void) => {
    return onAuthStateChanged(auth, callback);
};

/**
 * Get current Firebase user
 */
export const getCurrentFirebaseUser = (): FirebaseUser | null => {
    return auth.currentUser;
};
