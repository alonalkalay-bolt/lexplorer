// Firestore service for user data operations
import {
    db,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    collection,
    getDocs,
    deleteDoc,
    serverTimestamp,
    query,
    where,
    deleteField,
    onSnapshot
} from '../firebase';

import {
    isOfflineModeEnabled,
    getOfflineData,
    saveOfflineData,
    addPendingChange,
    STORES
} from './offlineService';

const STORAGE_KEY = 'aigp_bok_data';
const THEMES_KEY = 'aigp_bok_themes';
const API_KEY_KEY = 'aigp_gemini_key';

/**
 * Check if we should use offline storage
 * @returns {Promise<boolean>}
 */
async function shouldUseOfflineStorage() {
    // Use offline storage if:
    // 1. Offline mode is enabled AND
    // 2. We're currently offline
    const offlineModeActive = await isOfflineModeEnabled();
    return offlineModeActive && !navigator.onLine;
}

// ============ Regulation Content ============

// Cache for regulation content to avoid excessive reads
const contentCache = {
    metadata: {},
    articles: {},
    chapters: {}
};

export async function fetchRegulationMetadata(regulationId) {
    if (contentCache.metadata[regulationId]) {
        return contentCache.metadata[regulationId];
    }

    try {
        const docRef = doc(db, 'regulations', regulationId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            contentCache.metadata[regulationId] = data;
            return data;
        }
        return null;
    } catch (error) {
        console.error(`Error fetching metadata for ${regulationId}:`, error);
        throw error;
    }
}

export async function fetchRegulationArticles(regulationId) {
    // If we have cached articles, return them
    if (contentCache.articles[regulationId]) {
        return contentCache.articles[regulationId];
    }

    try {
        const articlesRef = collection(db, 'articles');
        // Simple query without orderBy to avoid needing composite index
        const q = query(
            articlesRef,
            where('regulationId', '==', regulationId)
        );

        const querySnapshot = await getDocs(q);
        // Sort client-side by articleId
        const articles = querySnapshot.docs
            .map(doc => doc.data())
            .sort((a, b) => (a.articleId || a.number) - (b.articleId || b.number));

        // Cache the result
        contentCache.articles[regulationId] = articles;
        console.log(`[Firestore] Fetched ${articles.length} articles for ${regulationId}`);
        return articles;
    } catch (error) {
        console.error(`Error fetching articles for ${regulationId}:`, error);
        throw error;
    }
}

export async function fetchRegulationRecitals(regulationId) {
    const cacheKey = `recitals_${regulationId}`;
    if (contentCache[cacheKey]) {
        return contentCache[cacheKey];
    }

    try {
        const recitalsRef = collection(db, 'recitals');
        const q = query(
            recitalsRef,
            where('regulationId', '==', regulationId)
        );

        const querySnapshot = await getDocs(q);
        const recitals = querySnapshot.docs
            .map(doc => doc.data())
            .sort((a, b) => (a.recitalId || a.number) - (b.recitalId || b.number));

        contentCache[cacheKey] = recitals;
        console.log(`[Firestore] Fetched ${recitals.length} recitals for ${regulationId}`);
        return recitals;
    } catch (error) {
        console.error(`Error fetching recitals for ${regulationId}:`, error);
        throw error;
    }
}

export async function fetchRegulationAnnexes(regulationId) {
    const cacheKey = `annexes_${regulationId}`;
    if (contentCache[cacheKey]) {
        return contentCache[cacheKey];
    }

    try {
        const annexesRef = collection(db, 'annexes');
        const q = query(
            annexesRef,
            where('regulationId', '==', regulationId)
        );

        const querySnapshot = await getDocs(q);
        const annexes = querySnapshot.docs
            .map(doc => doc.data())
            .sort((a, b) => (a.annexId || a.number) - (b.annexId || b.number));

        contentCache[cacheKey] = annexes;
        console.log(`[Firestore] Fetched ${annexes.length} annexes for ${regulationId}`);
        return annexes;
    } catch (error) {
        console.error(`Error fetching annexes for ${regulationId}:`, error);
        throw error;
    }
}

// ============ Quiz Content ============

// Cache for quiz content
const quizCache = {
    quizzes: null,
    questions: {}
};

export async function fetchQuizzes() {
    // Return cached quizzes if available
    if (quizCache.quizzes) {
        return quizCache.quizzes;
    }

    try {
        const quizzesRef = collection(db, 'quizzes');
        const querySnapshot = await getDocs(quizzesRef);
        const quizzes = querySnapshot.docs
            .map(doc => doc.data())
            .sort((a, b) => {
                // Sort by domain first (I, II, III, IV), then by difficulty (Easy, Medium, Hard)
                const domainA = a.domain || '';
                const domainB = b.domain || '';
                if (domainA !== domainB) {
                    return domainA.localeCompare(domainB);
                }
                const difficultyOrder = { 'Easy': 1, 'Medium': 2, 'Hard': 3 };
                return (difficultyOrder[a.difficulty] || 0) - (difficultyOrder[b.difficulty] || 0);
            });

        quizCache.quizzes = quizzes;
        console.log(`[Firestore] Fetched ${quizzes.length} quizzes`);
        return quizzes;
    } catch (error) {
        console.error('Error fetching quizzes:', error);
        throw error;
    }
}

export async function fetchQuizQuestions(quizId) {
    // Return cached questions if available
    if (quizCache.questions[quizId]) {
        return quizCache.questions[quizId];
    }

    try {
        const questionsRef = collection(db, 'questions');
        const q = query(
            questionsRef,
            where('quizId', '==', quizId)
        );

        const querySnapshot = await getDocs(q);
        const questions = querySnapshot.docs
            .map(doc => doc.data())
            .sort((a, b) => (a.questionIndex || a.id) - (b.questionIndex || b.id));

        quizCache.questions[quizId] = questions;
        console.log(`[Firestore] Fetched ${questions.length} questions for quiz ${quizId}`);
        return questions;
    } catch (error) {
        console.error(`Error fetching questions for quiz ${quizId}:`, error);
        throw error;
    }
}

// ============ User Profile ============

export async function getUserProfile(userId) {
    console.log('[Firestore] getUserProfile: Starting for user', userId);
    try {
        const docRef = doc(db, 'users', userId);
        console.log('[Firestore] getUserProfile: Getting doc...');
        const docSnap = await getDoc(docRef);
        console.log('[Firestore] getUserProfile: Doc retrieved, exists:', docSnap.exists());
        return docSnap.exists() ? docSnap.data() : null;
    } catch (error) {
        console.error('[Firestore] getUserProfile: Error:', error);
        throw error;
    }
}

export async function createUserProfile(user) {
    try {
        const profile = {
            displayName: user.displayName || 'User',
            email: user.email,
            photoURL: user.photoURL,
            signInMethod: user.providerData[0]?.providerId || 'unknown',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp()
        };

        await setDoc(doc(db, 'users', user.uid), profile);
        return profile;
    } catch (error) {
        console.error('Error creating user profile:', error);
        throw error;
    }
}

export async function updateUserProfile(userId, updates) {
    try {
        const docRef = doc(db, 'users', userId);
        await updateDoc(docRef, {
            ...updates,
            lastLogin: serverTimestamp()
        });
    } catch (error) {
        console.error('Error updating user profile:', error);
        throw error;
    }
}

// ============ User Data (Mindmaps, Notes, Focus Areas) ============

export async function getUserData(userId) {
    console.log('[Firestore] getUserData: Starting for user', userId);

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] getUserData: Using OFFLINE storage');
        try {
            const offlineData = await getOfflineData(STORES.USER_DATA);
            return {
                content: offlineData || {},
                updatedAt: null,
                fromOffline: true
            };
        } catch (error) {
            console.error('[Firestore] getUserData: Offline read error:', error);
            // Fall through to Firestore attempt (will likely fail if truly offline)
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'mindmaps');
        console.log('[Firestore] getUserData: Getting doc...');
        const docSnap = await getDoc(docRef);
        console.log('[Firestore] getUserData: Doc retrieved, exists:', docSnap.exists());
        if (docSnap.exists()) {
            const data = docSnap.data();
            // Return both content and timestamp for comparison
            return {
                content: data.content || {},
                updatedAt: data.updatedAt
            };
        }
        return { content: {}, updatedAt: null };
    } catch (error) {
        console.error('[Firestore] getUserData: Error:', error);
        throw error;
    }
}

/**
 * Safely stringify data, handling circular references and non-serializable values.
 * This prevents "Converting circular structure to JSON" errors.
 */
function safeStringify(obj) {
    const seen = new WeakSet();
    return JSON.stringify(obj, (key, value) => {
        // Skip functions and undefined (Firestore rejects these anyway)
        if (typeof value === 'function' || typeof value === 'undefined') {
            return undefined;
        }
        // Handle DOM nodes (e.g., accidentally stored element refs)
        if (value instanceof Node) {
            console.warn(`[Firestore] Stripping DOM node from data at key "${key}"`);
            return undefined;
        }
        // Handle circular references
        if (typeof value === 'object' && value !== null) {
            if (seen.has(value)) {
                console.warn(`[Firestore] Detected circular reference at key "${key}", skipping`);
                return undefined; // Skip circular reference
            }
            seen.add(value);
        }
        return value;
    });
}

export async function saveUserData(userId, data) {
    console.log('[Firestore] saveUserData: Starting for user', userId, 'with', Object.keys(data).length, 'items');

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] saveUserData: Using OFFLINE storage (queuing for sync)');
        try {
            const cleanData = JSON.parse(safeStringify(data));
            // Save to IndexedDB
            await saveOfflineData(STORES.USER_DATA, cleanData);
            // Add to pending changes queue
            await addPendingChange(STORES.USER_DATA, 'update', cleanData, `users/${userId}/data/mindmaps`);
            console.log('[Firestore] saveUserData: Saved to offline storage');
            return;
        } catch (error) {
            console.error('[Firestore] saveUserData: Offline save error:', error);
            throw error;
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'mindmaps');
        // IMPORTANT: Do NOT use { merge: true } here!
        // We want the provided data to be the Single Source of Truth.
        // If we use merge: true, deleted keys (mindmaps) will stick around in Firestore
        // because the new object simply lacks them, causing a merge union.
        // Sanitize data to remove undefined values and handle circular references
        const cleanData = JSON.parse(safeStringify(data));
        await setDoc(docRef, {
            content: cleanData,
            updatedAt: serverTimestamp()
        });
        console.log('[Firestore] saveUserData: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] saveUserData: Error:', error);
        throw error;
    }
}

// ============ Themes ============

export async function getUserThemes(userId) {
    console.log('[Firestore] getUserThemes: Starting for user', userId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'themes');
        console.log('[Firestore] getUserThemes: Getting doc...');
        const docSnap = await getDoc(docRef);
        console.log('[Firestore] getUserThemes: Doc retrieved, exists:', docSnap.exists());
        return docSnap.exists() ? docSnap.data().content : {};
    } catch (error) {
        console.error('[Firestore] getUserThemes: Error:', error);
        throw error;
    }
}

export async function saveUserThemes(userId, themes) {
    console.log('[Firestore] saveUserThemes: Starting for user', userId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'themes');
        // Do NOT use { merge: true } - see saveUserData above
        const cleanThemes = JSON.parse(JSON.stringify(themes));
        await setDoc(docRef, {
            content: cleanThemes,
            updatedAt: serverTimestamp()
        });
        console.log('[Firestore] saveUserThemes: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] saveUserThemes: Error:', error);
        throw error;
    }
}

// ============ Settings (API Key, etc.) ============

export async function getUserSettings(userId) {
    console.log('[Firestore] getUserSettings: Starting for user', userId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'settings');
        console.log('[Firestore] getUserSettings: Getting doc...');
        const docSnap = await getDoc(docRef);
        console.log('[Firestore] getUserSettings: Doc retrieved, exists:', docSnap.exists());
        return docSnap.exists() ? docSnap.data() : { apiKey: '' };
    } catch (error) {
        console.error('[Firestore] getUserSettings: Error:', error);
        throw error;
    }
}

export async function saveUserSettings(userId, settings) {
    console.log('[Firestore] saveUserSettings: Starting for user', userId, settings);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'settings');
        await setDoc(docRef, {
            ...settings,
            updatedAt: serverTimestamp()
        }, { merge: true });
        console.log('[Firestore] saveUserSettings: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] saveUserSettings: Error:', error);
        throw error;
    }
}

// ============ Reminders ============

export async function getUserReminders(userId) {
    try {
        const docRef = doc(db, 'users', userId, 'data', 'reminders');
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? docSnap.data().items : [];
    } catch (error) {
        console.error('Error getting reminders:', error);
        throw error;
    }
}

export async function saveUserReminders(userId, reminders) {
    try {
        const docRef = doc(db, 'users', userId, 'data', 'reminders');
        await setDoc(docRef, {
            items: reminders,
            updatedAt: serverTimestamp()
        }, { merge: true });
    } catch (error) {
        console.error('Error saving reminders:', error);
        throw error;
    }
}

// ============ Migration from localStorage ============

export async function migrateFromLocalStorage(userId) {
    console.log('[Firestore] migrateFromLocalStorage: Starting for user', userId);
    try {
        // Check if already migrated
        console.log('[Firestore] migrateFromLocalStorage: Checking existing data...');
        const existingData = await getUserData(userId);
        if (Object.keys(existingData).length > 0) {
            console.log('[Firestore] migrateFromLocalStorage: User already has data, skipping');
            return { migrated: false, reason: 'data_exists' };
        }

        // Get localStorage data
        const localData = localStorage.getItem(STORAGE_KEY);
        const localThemes = localStorage.getItem(THEMES_KEY);
        const localApiKey = localStorage.getItem(API_KEY_KEY);

        let migratedItems = [];

        // Migrate user data
        if (localData) {
            const data = JSON.parse(localData);
            await saveUserData(userId, data);
            migratedItems.push('mindmaps');
        }

        // Migrate themes
        if (localThemes) {
            const themes = JSON.parse(localThemes);
            await saveUserThemes(userId, themes);
            migratedItems.push('themes');
        }

        // Migrate API key
        if (localApiKey) {
            await saveUserSettings(userId, { apiKey: localApiKey });
            migratedItems.push('settings');
        }

        // Clear localStorage after successful migration
        if (migratedItems.length > 0) {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(THEMES_KEY);
            localStorage.removeItem(API_KEY_KEY);
            console.log('Migration complete, cleared localStorage');
        }

        return { migrated: true, items: migratedItems };
    } catch (error) {
        console.error('Error during migration:', error);
        throw error;
    }
}

// ============ EU AI Act Annotations ============

const EU_AI_ACT_ANNOTATIONS_KEY = 'aigp_euaiact_annotations';

export async function getEuAIActAnnotations(userId) {
    console.log('[Firestore] getEuAIActAnnotations: Starting for user', userId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'euAIActAnnotations');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data();
        }
        return { bookmarks: [], notes: [], highlights: [], updatedAt: null };
    } catch (error) {
        console.error('[Firestore] getEuAIActAnnotations: Error:', error);
        const localData = localStorage.getItem(EU_AI_ACT_ANNOTATIONS_KEY);
        return localData ? JSON.parse(localData) : { bookmarks: [], notes: [], highlights: [] };
    }
}

// ============ Flagged Questions ============

const FLAGS_STORAGE_KEY = 'aigp_quiz_flags';

export async function getFlaggedQuestions(userId) {
    console.log(`[Firestore] Getting flagged questions for user ${userId}`);
    let flags = {};

    // Try localStorage first as backup/cache
    try {
        const local = localStorage.getItem(FLAGS_STORAGE_KEY);
        if (local) {
            flags = JSON.parse(local);
        }
    } catch (e) {
        console.error('Local storage read error:', e);
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'quizFlags');
        const docSnap = await getDoc(docRef);
        console.log('[Firestore] Flagged questions result exists:', docSnap.exists());
        if (docSnap.exists()) {
            const serverFlags = docSnap.data().flags || {};
            console.log('[Firestore] Flags keys:', Object.keys(serverFlags));
            // Merge server with local (prefer server)
            flags = { ...flags, ...serverFlags };
            // Update local storage
            localStorage.setItem(FLAGS_STORAGE_KEY, JSON.stringify(flags));
            return flags;
        }
    } catch (error) {
        console.error('Error getting flagged questions:', error);
    }
    return flags;
}

export async function toggleQuestionFlag(userId, quizId, questionIndex, isFlagged) {
    console.log(`[Firestore] Toggling flag for ${quizId}_${questionIndex}: ${isFlagged}`);

    // Update localStorage immediately
    try {
        const flagKey = `${quizId}_${questionIndex}`;
        const local = localStorage.getItem(FLAGS_STORAGE_KEY);
        let flags = local ? JSON.parse(local) : {};

        if (isFlagged) {
            flags[flagKey] = {
                quizId,
                questionIndex,
                flaggedAt: new Date().toISOString()
            };
        } else {
            delete flags[flagKey];
        }
        localStorage.setItem(FLAGS_STORAGE_KEY, JSON.stringify(flags));
    } catch (e) {
        console.error('Local storage write error:', e);
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'quizFlags');
        const flagKey = `${quizId}_${questionIndex}`;

        if (isFlagged) {
            console.log(`[Firestore] Setting flag ${flagKey}`);
            await setDoc(docRef, {
                flags: {
                    [flagKey]: {
                        quizId,
                        questionIndex,
                        flaggedAt: new Date().toISOString()
                    }
                }
            }, { merge: true });
        } else {
            console.log(`[Firestore] Removing flag ${flagKey}`);
            // Use setDoc with deleteField (merge: true) to safely remove
            // safe even if document doesn't exist (though weird edge case)
            await setDoc(docRef, {
                flags: {
                    [flagKey]: deleteField()
                }
            }, { merge: true });
        }
        console.log('[Firestore] Flag toggle success');
    } catch (error) {
        console.error('Error toggling flag:', error);
    }
}

export async function saveEuAIActAnnotations(userId, annotations) {
    console.log('[Firestore] saveEuAIActAnnotations: Starting for user', userId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'euAIActAnnotations');
        await setDoc(docRef, {
            ...annotations,
            updatedAt: serverTimestamp()
        }, { merge: true });
        // Also save to localStorage as backup
        localStorage.setItem(EU_AI_ACT_ANNOTATIONS_KEY, JSON.stringify(annotations));
        console.log('[Firestore] saveEuAIActAnnotations: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] saveEuAIActAnnotations: Error:', error);
        // Fallback: save to localStorage
        localStorage.setItem(EU_AI_ACT_ANNOTATIONS_KEY, JSON.stringify(annotations));
    }
}

// Helper to get annotations from localStorage (for non-authenticated users)
export function getLocalEuAIActAnnotations() {
    const localData = localStorage.getItem(EU_AI_ACT_ANNOTATIONS_KEY);
    return localData ? JSON.parse(localData) : { bookmarks: [], notes: [], highlights: [] };
}

export function saveLocalEuAIActAnnotations(annotations) {
    localStorage.setItem(EU_AI_ACT_ANNOTATIONS_KEY, JSON.stringify(annotations));
}

// ============ GDPR Annotations ============

const GDPR_ANNOTATIONS_KEY = 'aigp_gdpr_annotations';

export const getGdprAnnotations = async (userId) => {
    try {
        const docRef = doc(db, 'users', userId, 'annotations', 'gdpr');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data();
        }
        return { bookmarks: [], notes: [], highlights: [] }; // Default empty
    } catch (error) {
        console.error('Error fetching GDPR annotations:', error);
        return { bookmarks: [], notes: [], highlights: [] };
    }
};

export const saveGdprAnnotations = async (userId, annotations) => {
    try {
        const docRef = doc(db, 'users', userId, 'annotations', 'gdpr');
        await setDoc(docRef, {
            ...annotations,
            updatedAt: serverTimestamp()
        }, { merge: true });
        return true;
    } catch (error) {
        console.error('Error saving GDPR annotations:', error);
        throw error;
    }
};

export const getLocalGdprAnnotations = () => {
    try {
        const saved = localStorage.getItem(GDPR_ANNOTATIONS_KEY);
        return saved ? JSON.parse(saved) : { bookmarks: [], notes: [], highlights: [] };
    } catch (e) {
        return { bookmarks: [], notes: [], highlights: [] };
    }
};

export const saveLocalGdprAnnotations = (annotations) => {
    localStorage.setItem(GDPR_ANNOTATIONS_KEY, JSON.stringify(annotations));
};

// ============ Quiz Progress ============

const QUIZ_PROGRESS_KEY = 'aigp_quiz_progress';
const QUIZ_HISTORY_KEY = 'aigp_quiz_history';

export async function getQuizProgress(userId) {
    console.log('[Firestore] getQuizProgress: Starting for user', userId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'quizProgress');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data().progress || {};
        }
        return {};
    } catch (error) {
        console.error('[Firestore] getQuizProgress: Error:', error);
        // Fallback to localStorage
        const localData = localStorage.getItem(QUIZ_PROGRESS_KEY);
        return localData ? JSON.parse(localData) : {};
    }
}

export async function saveQuizProgress(userId, quizId, progress) {
    console.log('[Firestore] saveQuizProgress: Starting for user', userId, 'quiz', quizId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'quizProgress');
        const existing = await getQuizProgress(userId);
        const updated = {
            ...existing,
            [quizId]: {
                ...progress,
                savedAt: new Date().toISOString()
            }
        };
        await setDoc(docRef, {
            progress: updated,
            updatedAt: serverTimestamp()
        }, { merge: true });
        // Also save to localStorage as backup
        localStorage.setItem(QUIZ_PROGRESS_KEY, JSON.stringify(updated));
        console.log('[Firestore] saveQuizProgress: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] saveQuizProgress: Error:', error);
        // Fallback: save to localStorage
        const localData = localStorage.getItem(QUIZ_PROGRESS_KEY);
        const existing = localData ? JSON.parse(localData) : {};
        existing[quizId] = { ...progress, savedAt: new Date().toISOString() };
        localStorage.setItem(QUIZ_PROGRESS_KEY, JSON.stringify(existing));
    }
}

export async function clearQuizProgress(userId, quizId) {
    console.log('[Firestore] clearQuizProgress: Starting for user', userId, 'quiz', quizId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'quizProgress');
        const existing = await getQuizProgress(userId);
        delete existing[quizId];
        await setDoc(docRef, {
            progress: existing,
            updatedAt: serverTimestamp()
        }, { merge: true });
        localStorage.setItem(QUIZ_PROGRESS_KEY, JSON.stringify(existing));
        console.log('[Firestore] clearQuizProgress: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] clearQuizProgress: Error:', error);
        const localData = localStorage.getItem(QUIZ_PROGRESS_KEY);
        if (localData) {
            const existing = JSON.parse(localData);
            delete existing[quizId];
            localStorage.setItem(QUIZ_PROGRESS_KEY, JSON.stringify(existing));
        }
    }
}

export async function getQuizHistory(userId) {
    console.log('[Firestore] getQuizHistory: Starting for user', userId);

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] getQuizHistory: Using OFFLINE storage');
        try {
            const offlineData = await getOfflineData(STORES.QUIZ_HISTORY);
            return offlineData || [];
        } catch (error) {
            console.error('[Firestore] getQuizHistory: Offline read error:', error);
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'quizHistory');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data().history || [];
        }
        return [];
    } catch (error) {
        console.error('[Firestore] getQuizHistory: Error:', error);
        const localData = localStorage.getItem(QUIZ_HISTORY_KEY);
        return localData ? JSON.parse(localData) : [];
    }
}

export async function saveQuizHistory(userId, result) {
    console.log('[Firestore] saveQuizHistory: Starting for user', userId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'quizHistory');
        const existing = await getQuizHistory(userId);
        const updated = [...existing, {
            ...result,
            completedAt: new Date().toISOString()
        }];
        // Keep only last 50 results to avoid bloat
        const trimmed = updated.slice(-50);
        await setDoc(docRef, {
            history: trimmed,
            updatedAt: serverTimestamp()
        }, { merge: true });
        localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(trimmed));
        console.log('[Firestore] saveQuizHistory: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] saveQuizHistory: Error:', error);
        const localData = localStorage.getItem(QUIZ_HISTORY_KEY);
        const existing = localData ? JSON.parse(localData) : [];
        existing.push({ ...result, completedAt: new Date().toISOString() });
        localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(existing.slice(-50)));
    }
}

// Helper to get quiz progress from localStorage (for non-authenticated users)
export function getLocalQuizProgress() {
    const localData = localStorage.getItem(QUIZ_PROGRESS_KEY);
    return localData ? JSON.parse(localData) : {};
}

export function saveLocalQuizProgress(quizId, progress) {
    const existing = getLocalQuizProgress();
    existing[quizId] = { ...progress, savedAt: new Date().toISOString() };
    localStorage.setItem(QUIZ_PROGRESS_KEY, JSON.stringify(existing));
}

export function clearLocalQuizProgress(quizId) {
    const existing = getLocalQuizProgress();
    delete existing[quizId];
    localStorage.setItem(QUIZ_PROGRESS_KEY, JSON.stringify(existing));
}

export function getLocalQuizHistory() {
    const localData = localStorage.getItem(QUIZ_HISTORY_KEY);
    return localData ? JSON.parse(localData) : [];
}

export function saveLocalQuizHistory(result) {
    const existing = getLocalQuizHistory();
    existing.push({ ...result, completedAt: new Date().toISOString() });
    localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(existing.slice(-50)));
}

// ============ Mnemonics ============

const MNEMONICS_KEY = 'mnemonics_user_cards';
const MNEMONICS_FLAGS_KEY = 'mnemonics_flagged';
const MNEMONICS_CATEGORIES_KEY = 'mnemonics_categories';

export async function getMnemonics(userId) {
    console.log('[Firestore] getMnemonics: Starting for user', userId);

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] getMnemonics: Using OFFLINE storage');
        try {
            const offlineData = await getOfflineData(STORES.MNEMONICS);
            return offlineData || { cards: [], flagged: [], categories: [] };
        } catch (error) {
            console.error('[Firestore] getMnemonics: Offline read error:', error);
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'mnemonics');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                cards: data.cards || [],
                flagged: data.flagged || [],
                categories: data.categories || []
            };
        }
        return { cards: [], flagged: [], categories: [] };
    } catch (error) {
        console.error('[Firestore] getMnemonics: Error:', error);
        // Fallback to localStorage
        const localCards = localStorage.getItem(MNEMONICS_KEY);
        const localFlagged = localStorage.getItem(MNEMONICS_FLAGS_KEY);
        const localCategories = localStorage.getItem(MNEMONICS_CATEGORIES_KEY);
        return {
            cards: localCards ? JSON.parse(localCards) : [],
            flagged: localFlagged ? JSON.parse(localFlagged) : [],
            categories: localCategories ? JSON.parse(localCategories) : []
        };
    }
}

export async function saveMnemonics(userId, cards, flagged, categories = [], allowEmpty = false) {
    console.log('[Firestore] saveMnemonics: Starting for user', userId, 'with', cards.length, 'cards');

    const cleanCards = JSON.parse(JSON.stringify(cards));
    const data = { cards: cleanCards, flagged: flagged, categories: categories };

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] saveMnemonics: Using OFFLINE storage (queuing for sync)');
        try {
            // Save to IndexedDB immediately
            await saveOfflineData(STORES.MNEMONICS, data);
            // Add to pending changes queue
            await addPendingChange(STORES.MNEMONICS, 'update', data, `users/${userId}/data/mnemonics`);
            // Backup to localStorage
            localStorage.setItem(MNEMONICS_KEY, JSON.stringify(cleanCards));
            localStorage.setItem(MNEMONICS_FLAGS_KEY, JSON.stringify(flagged));
            localStorage.setItem(MNEMONICS_CATEGORIES_KEY, JSON.stringify(categories));
            console.log('[Firestore] saveMnemonics: Saved to offline storage');
            return;
        } catch (error) {
            console.error('[Firestore] saveMnemonics: Offline save error:', error);
            throw error;
        }
    }

    // SAFETY: Don't overwrite existing data with empty arrays (race condition guard)
    if (cards.length === 0 && !allowEmpty) {
        try {
            const docRef = doc(db, 'users', userId, 'data', 'mnemonics');
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const existing = docSnap.data();
                if (existing.cards && existing.cards.length > 0) {
                    console.warn('[Firestore] saveMnemonics: BLOCKED - refusing to overwrite', existing.cards.length, 'cards with empty array');
                    return; // Abort save to prevent data loss
                }
            }
        } catch (checkError) {
            console.error('[Firestore] saveMnemonics: Error checking existing data:', checkError);
            // If we can't verify, abort to be safe
            return;
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'mnemonics');
        await setDoc(docRef, {
            cards: cleanCards,
            flagged: flagged,
            categories: categories,
            updatedAt: serverTimestamp()
        });
        // Also save to localStorage as backup
        localStorage.setItem(MNEMONICS_KEY, JSON.stringify(cleanCards));
        localStorage.setItem(MNEMONICS_FLAGS_KEY, JSON.stringify(flagged));
        localStorage.setItem(MNEMONICS_CATEGORIES_KEY, JSON.stringify(categories));
        console.log('[Firestore] saveMnemonics: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] saveMnemonics: Error:', error);
        // Fallback: save to localStorage
        localStorage.setItem(MNEMONICS_KEY, JSON.stringify(cards));
        localStorage.setItem(MNEMONICS_FLAGS_KEY, JSON.stringify(flagged));
        localStorage.setItem(MNEMONICS_CATEGORIES_KEY, JSON.stringify(categories));
    }
}

// Helper to get mnemonics from localStorage (for non-authenticated users)
export function getLocalMnemonics() {
    const localCards = localStorage.getItem(MNEMONICS_KEY);
    const localFlagged = localStorage.getItem(MNEMONICS_FLAGS_KEY);
    const localCategories = localStorage.getItem(MNEMONICS_CATEGORIES_KEY);
    return {
        cards: localCards ? JSON.parse(localCards) : [],
        flagged: localFlagged ? JSON.parse(localFlagged) : [],
        categories: localCategories ? JSON.parse(localCategories) : []
    };
}

export function saveLocalMnemonics(cards, flagged, categories = []) {
    localStorage.setItem(MNEMONICS_KEY, JSON.stringify(cards));
    localStorage.setItem(MNEMONICS_FLAGS_KEY, JSON.stringify(flagged));
    localStorage.setItem(MNEMONICS_CATEGORIES_KEY, JSON.stringify(categories));
}

// ============ Flashcards ============

const FLASHCARDS_KEY = 'flashcards_user_cards';
const FLASHCARDS_FLAGS_KEY = 'flashcards_flagged';

export async function getFlashcards(userId) {
    console.log('[Firestore] getFlashcards: Starting for user', userId);

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] getFlashcards: Using OFFLINE storage');
        try {
            const offlineData = await getOfflineData(STORES.FLASHCARDS);
            return offlineData || { cards: [], flagged: [] };
        } catch (error) {
            console.error('[Firestore] getFlashcards: Offline read error:', error);
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'flashcards');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                cards: data.cards || [],
                flagged: data.flagged || []
            };
        }
        return { cards: [], flagged: [] };
    } catch (error) {
        console.error('[Firestore] getFlashcards: Error:', error);
        return getLocalFlashcards();
    }
}

export function subscribeToFlashcards(userId, onUpdate) {
    const docRef = doc(db, 'users', userId, 'data', 'flashcards');
    return onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            onUpdate({
                cards: data.cards || [],
                flagged: data.flagged || []
            });
        } else {
            // Document doesn't exist yet
            onUpdate({ cards: [], flagged: [] });
        }
    }, (error) => {
        console.error("Error subscribing to flashcards:", error);
    });
}

export async function saveFlashcards(userId, cards, flagged) {
    console.log('[Firestore] saveFlashcards: Starting for user', userId);

    // Clean cards to remove any potential undefined values
    const cleanCards = JSON.parse(JSON.stringify(cards));
    const data = { cards: cleanCards, flagged: flagged };

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] saveFlashcards: Using OFFLINE storage (queuing for sync)');
        try {
            // Save to IndexedDB immediately
            await saveOfflineData(STORES.FLASHCARDS, data);
            // Add to pending changes queue
            await addPendingChange(STORES.FLASHCARDS, 'update', data, `users/${userId}/data/flashcards`);
            // Backup to localStorage
            saveLocalFlashcards(cleanCards, flagged);
            console.log('[Firestore] saveFlashcards: Saved to offline storage');
            return;
        } catch (error) {
            console.error('[Firestore] saveFlashcards: Offline save error:', error);
            throw error;
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'flashcards');
        await setDoc(docRef, {
            cards: cleanCards,
            flagged: flagged,
            updatedAt: serverTimestamp()
        });
        // Backup to local storage
        saveLocalFlashcards(cleanCards, flagged);
        console.log('[Firestore] saveFlashcards: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] saveFlashcards: Error:', error);
        saveLocalFlashcards(cards, flagged);
        throw error; // Re-throw so UI can handle it (alert user)
    }
}

export function getLocalFlashcards() {
    const localCards = localStorage.getItem(FLASHCARDS_KEY);
    const localFlagged = localStorage.getItem(FLASHCARDS_FLAGS_KEY);
    return {
        cards: localCards ? JSON.parse(localCards) : [],
        flagged: localFlagged ? JSON.parse(localFlagged) : []
    };
}

export function saveLocalFlashcards(cards, flagged) {
    localStorage.setItem(FLASHCARDS_KEY, JSON.stringify(cards));
    localStorage.setItem(FLASHCARDS_FLAGS_KEY, JSON.stringify(flagged));
}

// ============ AI Lifecycle Notes ============

const LIFECYCLE_NOTES_KEY = 'aigp_lifecycle_notes';

/**
 * Get all lifecycle notes for a user
 * @param {string} userId - The user ID
 * @returns {Object} - Notes object keyed by noteId
 */
export async function getLifecycleNotes(userId) {
    console.log('[Firestore] getLifecycleNotes: Starting for user', userId);

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] getLifecycleNotes: Using OFFLINE storage');
        try {
            const offlineData = await getOfflineData(STORES.LIFECYCLE_NOTES);
            return offlineData || {};
        } catch (error) {
            console.error('[Firestore] getLifecycleNotes: Offline read error:', error);
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'lifecycleNotes');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data().notes || {};
        }
        return {};
    } catch (error) {
        console.error('[Firestore] getLifecycleNotes: Error:', error);
        // Fallback to localStorage
        return getLocalLifecycleNotes();
    }
}

/**
 * Save or update a lifecycle note
 * @param {string} userId - The user ID
 * @param {Object} note - The note object with id, stageId, sectionId, itemIndex, itemTerm, content
 */
export async function saveLifecycleNote(userId, note) {
    console.log('[Firestore] saveLifecycleNote: Starting for user', userId, 'note', note.id);

    const updatedNote = {
        ...note,
        updatedAt: new Date().toISOString(),
        createdAt: note.createdAt || new Date().toISOString()
    };

    // Check if we should use offline storage
    if (await shouldUseOfflineStorage()) {
        console.log('[Firestore] saveLifecycleNote: Using OFFLINE storage (queuing for sync)');
        try {
            // Get existing notes from IndexedDB
            const existing = await getOfflineData(STORES.LIFECYCLE_NOTES) || {};
            const updated = {
                ...existing,
                [note.id]: updatedNote
            };
            // Save to IndexedDB immediately
            await saveOfflineData(STORES.LIFECYCLE_NOTES, updated);
            // Add to pending changes queue for later sync
            await addPendingChange(STORES.LIFECYCLE_NOTES, 'update', updatedNote, `users/${userId}/data/lifecycleNotes`);
            console.log('[Firestore] saveLifecycleNote: Saved to offline storage');
            // Also save to localStorage as backup
            saveLocalLifecycleNotes(updated);
            return updatedNote;
        } catch (error) {
            console.error('[Firestore] saveLifecycleNote: Offline save error:', error);
            throw error;
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'data', 'lifecycleNotes');
        const existing = await getLifecycleNotes(userId);

        const updated = {
            ...existing,
            [note.id]: updatedNote
        };

        await setDoc(docRef, {
            notes: updated,
            updatedAt: serverTimestamp()
        });

        // Backup to localStorage
        saveLocalLifecycleNotes(updated);
        console.log('[Firestore] saveLifecycleNote: SUCCESS!');
        return updatedNote;
    } catch (error) {
        console.error('[Firestore] saveLifecycleNote: Error:', error);
        // Fallback: save to localStorage
        const existing = getLocalLifecycleNotes();
        existing[note.id] = updatedNote;
        saveLocalLifecycleNotes(existing);
        return updatedNote;
    }
}

/**
 * Delete a lifecycle note
 * @param {string} userId - The user ID
 * @param {string} noteId - The note ID to delete
 */
export async function deleteLifecycleNote(userId, noteId) {
    console.log('[Firestore] deleteLifecycleNote: Starting for user', userId, 'noteId', noteId);
    try {
        const docRef = doc(db, 'users', userId, 'data', 'lifecycleNotes');
        const existing = await getLifecycleNotes(userId);

        delete existing[noteId];

        await setDoc(docRef, {
            notes: existing,
            updatedAt: serverTimestamp()
        });

        // Update localStorage
        saveLocalLifecycleNotes(existing);
        console.log('[Firestore] deleteLifecycleNote: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] deleteLifecycleNote: Error:', error);
        // Fallback: delete from localStorage
        const existing = getLocalLifecycleNotes();
        delete existing[noteId];
        saveLocalLifecycleNotes(existing);
    }
}

/**
 * Get lifecycle notes from localStorage (for non-authenticated users)
 */
export function getLocalLifecycleNotes() {
    try {
        const localData = localStorage.getItem(LIFECYCLE_NOTES_KEY);
        return localData ? JSON.parse(localData) : {};
    } catch (e) {
        return {};
    }
}

/**
 * Save lifecycle notes to localStorage
 */
export function saveLocalLifecycleNotes(notes) {
    localStorage.setItem(LIFECYCLE_NOTES_KEY, JSON.stringify(notes));
}

// ============ AI Chat Persistence ============

/**
 * Save an AI chat conversation
 * @param {string} userId - The user ID
 * @param {object} chatData - The chat data to save
 * @returns {string} The saved chat ID
 */
export async function saveAIChat(userId, chatData) {
    console.log('[Firestore] saveAIChat: Starting for user', userId);

    try {
        // Generate a unique ID based on content and timestamp
        const chatId = `${chatData.regulationType}_${chatData.contentType}_${sanitizeForDocId(chatData.contentTitle)}_${Date.now()}`;

        const dataToSave = {
            ...chatData,
            id: chatId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };

        if (shouldUseOfflineStorage()) {
            console.log('[Firestore] saveAIChat: Saving to offline storage');
            // For offline, we need real dates, not serverTimestamp placeholders
            const offlineData = {
                ...dataToSave,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            await saveOfflineData(STORES.AI_CHATS, offlineData);
            await addPendingChange(STORES.AI_CHATS, offlineData, chatId);
            return chatId;
        }

        const docRef = doc(db, 'users', userId, 'saved_ai_chats', chatId);
        await setDoc(docRef, dataToSave);
        console.log('[Firestore] saveAIChat: SUCCESS! ID:', chatId);
        return chatId;
    } catch (error) {
        console.error('[Firestore] saveAIChat: Error:', error);
        throw error;
    }
}

/**
 * Get list of saved AI chats for a user
 * @param {string} userId - The user ID
 * @param {string} regulationType - Optional filter by regulation type ('eu-ai-act' or 'gdpr')
 * @returns {Array} List of saved chat metadata
 */
export async function getSavedAIChats(userId, regulationType = null) {
    console.log('[Firestore] getSavedAIChats: Starting for user', userId);

    if (shouldUseOfflineStorage()) {
        try {
            console.log('[Firestore] getSavedAIChats: Reading from offline storage');
            const allChats = await getOfflineData(STORES.AI_CHATS);
            // Filter and sort manually
            let filteredChats = allChats;
            if (regulationType) {
                filteredChats = allChats.filter(chat => chat.regulationType === regulationType);
            }
            // Sort by createdAt desc
            filteredChats.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            return filteredChats;
        } catch (error) {
            console.error('[Firestore] getSavedAIChats: Offline read failed:', error);
            // Fallback to online if possible, or return empty
        }
    }

    try {
        const chatsRef = collection(db, 'users', userId, 'saved_ai_chats');
        let q = query(chatsRef, orderBy('createdAt', 'desc'));

        if (regulationType) {
            q = query(chatsRef, where('regulationType', '==', regulationType), orderBy('createdAt', 'desc'));
        }

        const querySnapshot = await getDocs(q);
        const chats = [];
        querySnapshot.forEach((doc) => {
            chats.push(doc.data());
        });
        console.log('[Firestore] getSavedAIChats: Fetched', chats.length, 'chats');
        return chats;
    } catch (error) {
        console.error('[Firestore] getSavedAIChats: Error:', error);
        return [];
    }
}

// ============ Flashcard Chat Persistence ============

/**
 * Save chat history for a specific flashcard term
 * @param {string} userId
 * @param {string} term - The flashcard term (used as ID)
 * @param {Array} messages - The chat history
 */
export async function saveFlashcardChat(userId, term, messages) {
    if (!userId || !term) return;
    // Sanitize term for use as doc ID (remove special chars)
    const chatId = sanitizeForDocId(term);
    const logPrefix = `[Firestore Chat ${chatId}]`;

    try {
        const docRef = doc(db, 'users', userId, 'flashcard_chats', chatId);
        await setDoc(docRef, {
            term: term,
            messages: messages,
            updatedAt: serverTimestamp()
        });
        console.log(`${logPrefix} Saved ${messages.length} messages`);
    } catch (error) {
        console.error(`${logPrefix} Save Failed:`, error);
        throw error;
    }
}

/**
 * Get chat history for a specific flashcard term
 * @param {string} userId
 * @param {string} term
 * @returns {Promise<Array>} List of messages or empty array
 */
export async function getFlashcardChat(userId, term) {
    if (!userId || !term) return [];
    const chatId = sanitizeForDocId(term);

    try {
        const docRef = doc(db, 'users', userId, 'flashcard_chats', chatId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return docSnap.data().messages || [];
        }
        return [];
    } catch (error) {
        console.error(`[Firestore Chat ${chatId}] Load Failed:`, error);
        return [];
    }
}

/**
 * Get a specific saved AI chat with full messages
 * @param {string} userId - The user ID
 * @param {string} chatId - The chat ID
 * @returns {object|null} The full chat data including messages
 */
export async function getSavedAIChat(userId, chatId) {
    console.log('[Firestore] getSavedAIChat: Starting for user', userId, 'chatId', chatId);

    if (shouldUseOfflineStorage()) {
        try {
            console.log('[Firestore] getSavedAIChat: Reading from offline storage');
            // getOfflineData returns array, but here we probably want getById if we had it.
            // But getOfflineData gets ALL, so we find.
            const allChats = await getOfflineData(STORES.AI_CHATS);
            const chat = allChats.find(c => c.id === chatId);
            if (chat) return chat;
            console.log('[Firestore] getSavedAIChat: Chat not found in offline storage');
            return null;
        } catch (error) {
            console.error('[Firestore] getSavedAIChat: Offline read failed:', error);
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'saved_ai_chats', chatId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            console.log('[Firestore] getSavedAIChat: Found chat');
            return { id: docSnap.id, ...docSnap.data() };
        }

        console.log('[Firestore] getSavedAIChat: Chat not found');
        return null;
    } catch (error) {
        console.error('[Firestore] getSavedAIChat: Error:', error);
        return null;
    }
}

/**
 * Delete a saved AI chat
 * @param {string} userId - The user ID
 * @param {string} chatId - The chat ID to delete
 */
export async function deleteAIChat(userId, chatId) {
    console.log('[Firestore] deleteAIChat: Starting for user', userId, 'chatId', chatId);
    try {
        const docRef = doc(db, 'users', userId, 'saved_ai_chats', chatId);
        await deleteDoc(docRef);
        console.log('[Firestore] deleteAIChat: SUCCESS!');
    } catch (error) {
        console.error('[Firestore] deleteAIChat: Error:', error);
        throw error;
    }
}

/**
 * Helper function to sanitize strings for use in Firestore document IDs
 */
function sanitizeForDocId(str) {
    if (!str) return 'unknown';
    return str.toString().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').substring(0, 50);
}

/**
 * Save chat history for a specific lifecycle item
 */
export async function saveLifecycleChat(userId, itemId, chatData) {
    if (!userId || !itemId) return;
    try {
        // Using setDoc with merge: true to update or create
        const chatRef = doc(db, 'users', userId, 'lifecycle_chats', itemId);
        await setDoc(chatRef, {
            ...chatData,
            updatedAt: serverTimestamp()
        }, { merge: true });
        console.log('[Firestore] Saved lifecycle chat for', itemId);
    } catch (error) {
        console.error('Error saving lifecycle chat:', error);
        // Fallback to local storage
        try {
            localStorage.setItem(`lifecycle_chat_${itemId}`, JSON.stringify({
                ...chatData,
                updatedAt: new Date().toISOString()
            }));
        } catch (lsError) {
            console.error('LocalStorage fallback failed:', lsError);
        }
    }
}

/**
 * Get chat history for a specific lifecycle item
 */
export async function getLifecycleChat(userId, itemId) {
    if (!userId || !itemId) return null;
    try {
        const chatRef = doc(db, 'users', userId, 'lifecycle_chats', itemId);
        const docSnap = await getDoc(chatRef);

        if (docSnap.exists()) {
            return docSnap.data();
        }

        // Fallback to local storage check
        const localData = localStorage.getItem(`lifecycle_chat_${itemId}`);
        if (localData) {
            return JSON.parse(localData);
        }

        return null;
    } catch (error) {
        console.error('Error getting lifecycle chat:', error);
        return null;
    }
}

/**
 * Delete lifecycle chat for a specific item
 * @param {string} userId - User ID
 * @param {string} itemId - Lifecycle item ID
 * @returns {Promise<boolean>} - True if deleted successfully
 */
export async function deleteLifecycleChat(userId, itemId) {
    if (!userId || !itemId) return false;
    try {
        const chatRef = doc(db, 'users', userId, 'lifecycle_chats', itemId);
        await deleteDoc(chatRef);

        // Also clear from localStorage
        localStorage.removeItem(`lifecycle_chat_${itemId}`);

        console.log(`✅ Lifecycle chat deleted for item: ${itemId}`);
        return true;
    } catch (error) {
        console.error('Error deleting lifecycle chat:', error);
        return false;
    }
}

// ============ AI Summary Persistence ============

/**
 * Save an AI summary for a document
 * @param {string} userId
 * @param {string} docId - The document ID (e.g. recital_5)
 * @param {object} summaryData - The summary data
 */
export async function saveAIChatSummary(userId, docId, summaryData) {
    if (!userId || !docId) return;

    if (shouldUseOfflineStorage()) {
        console.log('[Firestore] saveAIChatSummary: Saving to offline storage');
        const offlineData = { ...summaryData, id: docId, updatedAt: new Date().toISOString() };
        await saveOfflineData(STORES.AI_SUMMARIES, offlineData);
        // We generally don't sync cached summaries BACK to server if they are just cache, 
        // but if we want to persist them across devices, we should queue it.
        await addPendingChange(STORES.AI_SUMMARIES, offlineData, docId);
        return;
    }

    try {
        const docRef = doc(db, 'users', userId, 'ai_summaries', docId);
        await setDoc(docRef, { ...summaryData, updatedAt: serverTimestamp() });
        console.log('[Firestore] saveAIChatSummary: Saved summary for', docId);
    } catch (error) {
        console.error('[Firestore] saveAIChatSummary: Error:', error);
        // Don't throw, just log
    }
}

/**
 * Get a cached AI summary for a document
 * @param {string} userId
 * @param {string} docId
 * @returns {object|null}
 */
export async function getAIChatSummary(userId, docId) {
    if (!userId || !docId) return null;

    if (shouldUseOfflineStorage()) {
        try {
            const allSummaries = await getOfflineData(STORES.AI_SUMMARIES);
            const summary = allSummaries.find(s => s.id === docId);
            return summary || null;
        } catch (error) {
            console.error('[Firestore] getAIChatSummary: Offline error', error);
            return null;
        }
    }

    try {
        const docRef = doc(db, 'users', userId, 'ai_summaries', docId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) return docSnap.data();
        return null;
    } catch (error) {
        console.error('[Firestore] getAIChatSummary: Error:', error);
        return null;
    }
}

/**
 * Get all AI summaries (internal use for download)
 */
export async function getAIChatSummaries(userId) {
    if (!userId) return [];
    try {
        const colRef = collection(db, 'users', userId, 'ai_summaries');
        const snap = await getDocs(colRef);
        const summaries = [];
        snap.forEach(doc => summaries.push({ id: doc.id, ...doc.data() }));
        return summaries;
    } catch (error) {
        console.error('Error fetching all summaries:', error);
        return [];
    }
}
