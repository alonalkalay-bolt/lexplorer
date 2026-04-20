/**
 * Offline Service - IndexedDB-based offline storage for AIGP Study Tool
 * 
 * Provides complete offline capability with:
 * - Local data storage in IndexedDB
 * - Pending changes queue for sync
 * - Download/upload sync with Firestore
 */

const DB_NAME = 'aigp-offline-db';
const DB_VERSION = 2;

// Store names
const STORES = {
    USER_DATA: 'userData',
    QUIZ_PROGRESS: 'quizProgress',
    QUIZ_HISTORY: 'quizHistory',
    FLASHCARDS: 'flashcards',
    MNEMONICS: 'mnemonics',
    SETTINGS: 'settings',
    THEMES: 'themes',
    EU_AI_ACT_ANNOTATIONS: 'euAiActAnnotations',
    GDPR_ANNOTATIONS: 'gdprAnnotations',
    LIFECYCLE_NOTES: 'lifecycleNotes',
    QUIZ_FLAGS: 'quizFlags',
    REMINDERS: 'reminders',
    PENDING_CHANGES: 'pendingChanges',
    OFFLINE_META: 'offlineMeta',
    AI_CHATS: 'saved_ai_chats',
    AI_SUMMARIES: 'ai_summaries'
};

let dbInstance = null;

/**
 * Initialize the IndexedDB database
 * @returns {Promise<IDBDatabase>}
 */
export async function initOfflineStorage() {
    if (dbInstance) return dbInstance;

    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.error('[OfflineService] Failed to open IndexedDB:', request.error);
            reject(request.error);
        };

        request.onsuccess = () => {
            dbInstance = request.result;
            console.log('[OfflineService] IndexedDB initialized successfully');
            resolve(dbInstance);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            console.log('[OfflineService] Creating/upgrading IndexedDB schema');

            // Create object stores if they don't exist
            Object.values(STORES).forEach(storeName => {
                if (!db.objectStoreNames.contains(storeName)) {
                    if (storeName === STORES.PENDING_CHANGES) {
                        // Pending changes store with auto-increment key
                        db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
                    } else {
                        // Other stores with 'key' as primary key
                        db.createObjectStore(storeName, { keyPath: 'key' });
                    }
                }
            });

            // Version 2 additions
            if (event.oldVersion < 2) {
                if (!db.objectStoreNames.contains(STORES.AI_CHATS)) {
                    db.createObjectStore(STORES.AI_CHATS, { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(STORES.AI_SUMMARIES)) {
                    db.createObjectStore(STORES.AI_SUMMARIES, { keyPath: 'id' });
                }
            }
        };
    });
}

/**
 * Get the database instance, initializing if needed
 * @returns {Promise<IDBDatabase>}
 */
async function getDB() {
    if (!dbInstance) {
        await initOfflineStorage();
    }
    return dbInstance;
}

/**
 * Generic function to get data from a store
 * @param {string} storeName 
 * @param {string} key 
 * @returns {Promise<any>}
 */
export async function getOfflineData(storeName, key = 'main') {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.get(key);

        request.onsuccess = () => {
            resolve(request.result?.data ?? null);
        };
        request.onerror = () => {
            console.error(`[OfflineService] Error reading from ${storeName}:`, request.error);
            reject(request.error);
        };
    });
}

/**
 * Generic function to save data to a store
 * @param {string} storeName 
 * @param {any} data 
 * @param {string} key 
 * @returns {Promise<void>}
 */
export async function saveOfflineData(storeName, data, key = 'main') {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.put({
            key,
            data,
            lastModified: new Date().toISOString()
        });

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error(`[OfflineService] Error writing to ${storeName}:`, request.error);
            reject(request.error);
        };
    });
}

/**
 * Add a pending change to the queue
 * @param {string} storeName - Which store was modified
 * @param {string} operation - 'create', 'update', 'delete'
 * @param {any} data - The data that was changed
 * @param {string} docPath - Firestore document path for sync
 * @returns {Promise<number>} - ID of the pending change
 */
export async function addPendingChange(storeName, operation, data, docPath) {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORES.PENDING_CHANGES, 'readwrite');
        const store = transaction.objectStore(STORES.PENDING_CHANGES);
        const request = store.add({
            storeName,
            operation,
            data,
            docPath,
            timestamp: new Date().toISOString(),
            synced: false
        });

        request.onsuccess = () => {
            console.log(`[OfflineService] Added pending change: ${operation} on ${storeName}`);
            resolve(request.result);
        };
        request.onerror = () => {
            console.error('[OfflineService] Error adding pending change:', request.error);
            reject(request.error);
        };
    });
}

/**
 * Get all pending changes
 * @returns {Promise<Array>}
 */
export async function getPendingChanges() {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORES.PENDING_CHANGES, 'readonly');
        const store = transaction.objectStore(STORES.PENDING_CHANGES);
        const request = store.getAll();

        request.onsuccess = () => {
            const changes = request.result.filter(c => !c.synced);
            resolve(changes);
        };
        request.onerror = () => {
            console.error('[OfflineService] Error getting pending changes:', request.error);
            reject(request.error);
        };
    });
}

/**
 * Get count of pending changes
 * @returns {Promise<number>}
 */
export async function getPendingChangesCount() {
    const changes = await getPendingChanges();
    return changes.length;
}

/**
 * Mark a pending change as synced
 * @param {number} changeId 
 * @returns {Promise<void>}
 */
export async function markChangeSynced(changeId) {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORES.PENDING_CHANGES, 'readwrite');
        const store = transaction.objectStore(STORES.PENDING_CHANGES);
        const request = store.delete(changeId);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

/**
 * Clear all pending changes (after successful full sync)
 * @returns {Promise<void>}
 */
export async function clearPendingChanges() {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORES.PENDING_CHANGES, 'readwrite');
        const store = transaction.objectStore(STORES.PENDING_CHANGES);
        const request = store.clear();

        request.onsuccess = () => {
            console.log('[OfflineService] Cleared all pending changes');
            resolve();
        };
        request.onerror = () => reject(request.error);
    });
}

/**
 * Get offline mode metadata
 * @returns {Promise<Object>}
 */
export async function getOfflineMeta() {
    const meta = await getOfflineData(STORES.OFFLINE_META, 'meta');
    return meta || {
        enabled: false,
        lastDownload: null,
        lastSync: null
    };
}

/**
 * Save offline mode metadata
 * @param {Object} meta 
 * @returns {Promise<void>}
 */
export async function saveOfflineMeta(meta) {
    return saveOfflineData(STORES.OFFLINE_META, meta, 'meta');
}

/**
 * Check if offline mode is enabled
 * @returns {Promise<boolean>}
 */
export async function isOfflineModeEnabled() {
    const meta = await getOfflineMeta();
    return meta.enabled === true;
}

/**
 * Download all user data from Firestore to IndexedDB
 * @param {string} userId 
 * @param {Object} firestoreFunctions - Object containing all firestore fetch functions
 * @param {Function} onProgress - Progress callback (0-100)
 * @returns {Promise<void>}
 */
export async function downloadAllUserData(userId, firestoreFunctions, onProgress = () => { }) {
    console.log('[OfflineService] Starting full data download for user:', userId);

    const {
        getUserData,
        getFlashcards,
        getMnemonics,
        getQuizProgress,
        getQuizHistory,
        getUserSettings,
        getUserThemes,
        getEuAIActAnnotations,
        getGdprAnnotations,
        getLifecycleNotes,
        getFlaggedQuestions,
        getUserReminders,
        getSavedAIChats,
        getAIChatSummaries
    } = firestoreFunctions;

    const tasks = [
        { name: 'User Data', fn: () => getUserData(userId), store: STORES.USER_DATA },
        { name: 'Flashcards', fn: () => getFlashcards(userId), store: STORES.FLASHCARDS },
        { name: 'Mnemonics', fn: () => getMnemonics(userId), store: STORES.MNEMONICS },
        { name: 'Quiz Progress', fn: () => getQuizProgress(userId), store: STORES.QUIZ_PROGRESS },
        { name: 'Quiz History', fn: () => getQuizHistory(userId), store: STORES.QUIZ_HISTORY },
        { name: 'Settings', fn: () => getUserSettings(userId), store: STORES.SETTINGS },
        { name: 'Themes', fn: () => getUserThemes(userId), store: STORES.THEMES },
        { name: 'EU AI Act Annotations', fn: () => getEuAIActAnnotations(userId), store: STORES.EU_AI_ACT_ANNOTATIONS },
        { name: 'GDPR Annotations', fn: () => getGdprAnnotations(userId), store: STORES.GDPR_ANNOTATIONS },
        { name: 'Lifecycle Notes', fn: () => getLifecycleNotes(userId), store: STORES.LIFECYCLE_NOTES },
        { name: 'Quiz Flags', fn: () => getFlaggedQuestions(userId), store: STORES.QUIZ_FLAGS },
        { name: 'Reminders', fn: () => getUserReminders(userId), store: STORES.REMINDERS },
        { name: 'Saved AI Chats', fn: () => getSavedAIChats(userId), store: STORES.AI_CHATS },
        { name: 'AI Summaries', fn: () => getAIChatSummaries(userId), store: STORES.AI_SUMMARIES }
    ];

    for (let i = 0; i < tasks.length; i++) {
        const task = tasks[i];
        try {
            console.log(`[OfflineService] Downloading: ${task.name}`);
            const data = await task.fn();
            await saveOfflineData(task.store, data);
            onProgress(Math.round(((i + 1) / tasks.length) * 100));
        } catch (error) {
            console.error(`[OfflineService] Error downloading ${task.name}:`, error);
            // Continue with other downloads
        }
    }

    // Save metadata
    await saveOfflineMeta({
        enabled: true,
        lastDownload: new Date().toISOString(),
        lastSync: new Date().toISOString()
    });

    console.log('[OfflineService] Full data download complete');
}

/**
 * Sync pending changes back to Firestore
 * @param {string} userId 
 * @param {Object} firestoreFunctions - Object containing all firestore save functions
 * @param {Function} onProgress - Progress callback (0-100)
 * @returns {Promise<{success: number, failed: number, conflicts: Array}>}
 */
export async function syncPendingChanges(userId, firestoreFunctions, onProgress = () => { }) {
    console.log('[OfflineService] Starting sync of pending changes');

    const pendingChanges = await getPendingChanges();
    if (pendingChanges.length === 0) {
        console.log('[OfflineService] No pending changes to sync');
        return { success: 0, failed: 0, conflicts: [] };
    }

    const results = { success: 0, failed: 0, conflicts: [] };

    // Map store names to Firestore save functions
    const saveFunctionMap = {
        [STORES.USER_DATA]: firestoreFunctions.saveUserData,
        [STORES.FLASHCARDS]: firestoreFunctions.saveFlashcards,
        [STORES.MNEMONICS]: firestoreFunctions.saveMnemonics,
        [STORES.QUIZ_PROGRESS]: firestoreFunctions.saveQuizProgress,
        [STORES.SETTINGS]: firestoreFunctions.saveUserSettings,
        [STORES.THEMES]: firestoreFunctions.saveUserThemes,
        [STORES.EU_AI_ACT_ANNOTATIONS]: firestoreFunctions.saveEuAIActAnnotations,
        [STORES.GDPR_ANNOTATIONS]: firestoreFunctions.saveGdprAnnotations,
        [STORES.LIFECYCLE_NOTES]: firestoreFunctions.saveLifecycleNote,
        [STORES.QUIZ_FLAGS]: firestoreFunctions.toggleQuestionFlag,
        [STORES.REMINDERS]: firestoreFunctions.saveUserReminders,
        [STORES.AI_CHATS]: firestoreFunctions.saveAIChat,
        [STORES.AI_SUMMARIES]: firestoreFunctions.saveAIChatSummary
    };

    for (let i = 0; i < pendingChanges.length; i++) {
        const change = pendingChanges[i];
        try {
            const saveFunction = saveFunctionMap[change.storeName];
            if (saveFunction) {
                // Apply the change - using "last write wins" strategy
                await saveFunction(userId, change.data);
                await markChangeSynced(change.id);
                results.success++;
            } else {
                console.warn(`[OfflineService] No save function for store: ${change.storeName}`);
                results.failed++;
            }
            onProgress(Math.round(((i + 1) / pendingChanges.length) * 100));
        } catch (error) {
            console.error(`[OfflineService] Error syncing change ${change.id}:`, error);
            results.failed++;
        }
    }

    // Update last sync time
    const meta = await getOfflineMeta();
    await saveOfflineMeta({
        ...meta,
        lastSync: new Date().toISOString()
    });

    console.log(`[OfflineService] Sync complete. Success: ${results.success}, Failed: ${results.failed}`);
    return results;
}

/**
 * Clear all offline storage
 * @returns {Promise<void>}
 */
export async function clearOfflineStorage() {
    console.log('[OfflineService] Clearing all offline storage');
    const db = await getDB();

    return new Promise((resolve, reject) => {
        const storeNames = Object.values(STORES);
        const transaction = db.transaction(storeNames, 'readwrite');

        let completed = 0;
        storeNames.forEach(storeName => {
            const store = transaction.objectStore(storeName);
            const request = store.clear();
            request.onsuccess = () => {
                completed++;
                if (completed === storeNames.length) {
                    console.log('[OfflineService] All stores cleared');
                    resolve();
                }
            };
            request.onerror = () => reject(request.error);
        });
    });
}

/**
 * Get storage usage estimate
 * @returns {Promise<{used: number, usedFormatted: string}>}
 */
export async function getStorageUsage() {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        const used = estimate.usage || 0;
        const quota = estimate.quota || 0;

        return {
            used,
            quota,
            usedFormatted: formatBytes(used),
            quotaFormatted: formatBytes(quota),
            percentUsed: quota > 0 ? Math.round((used / quota) * 100) : 0
        };
    }
    return { used: 0, usedFormatted: 'Unknown', quota: 0, quotaFormatted: 'Unknown', percentUsed: 0 };
}

/**
 * Format bytes to human readable string
 * @param {number} bytes 
 * @returns {string}
 */
function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Export store names for use in other modules
export { STORES };
