// src/services/authService.ts
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  signInWithCredential,
  PhoneAuthProvider,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { auth, db } from './firebase';
import { User } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants';

// Configure Google Sign-In
GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  offlineAccess: true,
});

export const authService = {
  // --- Email/Password Auth ---
  async signUp(email: string, password: string, displayName: string): Promise<User> {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName });

    const userData: Omit<User, 'uid'> = {
      email,
      displayName,
      isVerified: false,
      isHost: false,
      rating: 0,
      reviewCount: 0,
      createdAt: serverTimestamp() as any,
      updatedAt: serverTimestamp() as any,
    };

    await setDoc(doc(db, FIRESTORE_COLLECTIONS.USERS, cred.user.uid), userData);

    return { uid: cred.user.uid, ...userData };
  },

  async signIn(email: string, password: string): Promise<FirebaseUser> {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  },

  async signOut(): Promise<void> {
    try {
      await GoogleSignin.signOut();
    } catch (_) {
      // Not signed in with Google, ignore
    }
    await signOut(auth);
  },

  async resetPassword(email: string): Promise<void> {
    await sendPasswordResetEmail(auth, email);
  },

  // --- Google Sign-In ---
  async signInWithGoogle(): Promise<User> {
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();
    const { idToken } = await GoogleSignin.getTokens();

    const credential = GoogleAuthProvider.credential(idToken);
    const cred = await signInWithCredential(auth, credential);

    // Check if user document exists
    const userRef = doc(db, FIRESTORE_COLLECTIONS.USERS, cred.user.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      const userData: Omit<User, 'uid'> = {
        email: cred.user.email!,
        displayName: cred.user.displayName || 'User',
        photoURL: cred.user.photoURL || undefined,
        isVerified: false,
        isHost: false,
        rating: 0,
        reviewCount: 0,
        createdAt: serverTimestamp() as any,
        updatedAt: serverTimestamp() as any,
      };
      await setDoc(userRef, userData);
      return { uid: cred.user.uid, ...userData };
    }

    return { uid: cred.user.uid, ...userDoc.data() } as User;
  },

  // --- Get User Profile ---
  async getUserProfile(uid: string): Promise<User | null> {
    const userDoc = await getDoc(doc(db, FIRESTORE_COLLECTIONS.USERS, uid));
    if (!userDoc.exists()) return null;
    return { uid, ...userDoc.data() } as User;
  },

  // --- Update User Profile ---
  async updateProfile(uid: string, updates: Partial<User>): Promise<void> {
    const userRef = doc(db, FIRESTORE_COLLECTIONS.USERS, uid);
    await updateDoc(userRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });

    if (updates.displayName || updates.photoURL) {
      const currentUser = auth.currentUser;
      if (currentUser) {
        await updateProfile(currentUser, {
          displayName: updates.displayName,
          photoURL: updates.photoURL,
        });
      }
    }
  },

  // --- Save Push Token ---
  async savePushToken(uid: string, token: string): Promise<void> {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.USERS, uid), {
      pushToken: token,
      updatedAt: serverTimestamp(),
    });
  },

  getCurrentUser(): FirebaseUser | null {
    return auth.currentUser;
  },
};
