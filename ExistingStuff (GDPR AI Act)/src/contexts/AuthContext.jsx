import React, { createContext, useContext, useState, useEffect } from 'react';
import {
    auth,
    googleProvider,
    appleProvider,
    signInWithPopup,
    firebaseSignOut,
    onAuthStateChanged
} from '../firebase';
import { getUserProfile, createUserProfile } from '../services/firestoreService';

const AuthContext = createContext();

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Listen for auth state changes
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            console.log('[AuthContext] Auth state changed, user:', user?.uid || 'null');
            setCurrentUser(user);

            if (user) {
                // Initialize profile before releasing loading state to prevent "insufficient permissions"
                // caused by race conditions where app tries to read data before user doc exists.
                try {
                    console.log('[AuthContext] Fetching user profile...');
                    let profile = await getUserProfile(user.uid);

                    if (!profile) {
                        console.log('[AuthContext] No profile found, creating...');
                        profile = await createUserProfile(user);
                    }
                    console.log('[AuthContext] Profile loaded:', profile?.displayName);
                    setUserProfile(profile);
                } catch (err) {
                    console.error('[AuthContext] Profile fetch failed:', err);
                    setUserProfile(null);
                }
            } else {
                setUserProfile(null);
            }
            // Set loading false ONLY after profile is ready (or verify failed)
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    // Sign in with Google
    const signInWithGoogle = async () => {
        setError(null);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            return result.user;
        } catch (err) {
            console.error('Google sign-in error:', err);
            setError(err.message);
            throw err;
        }
    };

    // Sign in with Apple
    const signInWithApple = async () => {
        setError(null);
        try {
            const result = await signInWithPopup(auth, appleProvider);
            return result.user;
        } catch (err) {
            console.error('Apple sign-in error:', err);
            setError(err.message);
            throw err;
        }
    };

    // Sign out
    const signOut = async () => {
        setError(null);
        try {
            await firebaseSignOut(auth);
            setCurrentUser(null);
            setUserProfile(null);
        } catch (err) {
            console.error('Sign out error:', err);
            setError(err.message);
            throw err;
        }
    };

    const value = {
        currentUser,
        userProfile,
        loading,
        error,
        signInWithGoogle,
        signInWithApple,
        signOut,
        clearError: () => setError(null)
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
