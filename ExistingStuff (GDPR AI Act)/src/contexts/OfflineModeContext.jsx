import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useOfflineStatus } from '../hooks/useOfflineStatus';
import {
    initOfflineStorage,
    downloadAllUserData,
    syncPendingChanges,
    clearOfflineStorage,
    getPendingChangesCount,
    getOfflineMeta,
    saveOfflineMeta,
    getStorageUsage,
    isOfflineModeEnabled
} from '../services/offlineService';
import * as firestoreService from '../services/firestoreService';

const OfflineModeContext = createContext();

export function useOfflineMode() {
    const context = useContext(OfflineModeContext);
    if (!context) {
        throw new Error('useOfflineMode must be used within an OfflineModeProvider');
    }
    return context;
}

export function OfflineModeProvider({ children }) {
    const { currentUser } = useAuth();
    const { isOnline, wasOffline, clearWasOffline } = useOfflineStatus();

    // State
    const [offlineModeEnabled, setOfflineModeEnabled] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const [syncProgress, setSyncProgress] = useState(0);
    const [pendingChangesCount, setPendingChangesCount] = useState(0);
    const [lastSyncTime, setLastSyncTime] = useState(null);
    const [lastDownloadTime, setLastDownloadTime] = useState(null);
    const [storageInfo, setStorageInfo] = useState({ usedFormatted: 'Calculating...', percentUsed: 0 });
    const [error, setError] = useState(null);

    // Initialize offline storage and check status
    useEffect(() => {
        async function init() {
            try {
                await initOfflineStorage();
                const enabled = await isOfflineModeEnabled();
                setOfflineModeEnabled(enabled);

                if (enabled) {
                    const meta = await getOfflineMeta();
                    setLastSyncTime(meta.lastSync ? new Date(meta.lastSync) : null);
                    setLastDownloadTime(meta.lastDownload ? new Date(meta.lastDownload) : null);

                    const count = await getPendingChangesCount();
                    setPendingChangesCount(count);
                }

                const storage = await getStorageUsage();
                setStorageInfo(storage);

                setIsInitialized(true);
                console.log('[OfflineModeContext] Initialized, offline mode enabled:', enabled);
            } catch (err) {
                console.error('[OfflineModeContext] Initialization error:', err);
                setError(err.message);
                setIsInitialized(true);
            }
        }
        init();
    }, []);

    // Auto-sync when coming back online
    useEffect(() => {
        if (wasOffline && isOnline && offlineModeEnabled && pendingChangesCount > 0 && currentUser) {
            console.log('[OfflineModeContext] Back online with pending changes, starting sync...');
            syncNow();
            clearWasOffline();
        }
    }, [wasOffline, isOnline, offlineModeEnabled, pendingChangesCount, currentUser, clearWasOffline]);

    // Update pending changes count periodically when offline mode is enabled
    useEffect(() => {
        if (!offlineModeEnabled) return;

        const interval = setInterval(async () => {
            const count = await getPendingChangesCount();
            setPendingChangesCount(count);
        }, 5000);

        return () => clearInterval(interval);
    }, [offlineModeEnabled]);

    /**
     * Enable offline mode and download all user data
     */
    const enableOfflineMode = useCallback(async () => {
        if (!currentUser) {
            setError('Must be logged in to enable offline mode');
            return false;
        }

        setIsDownloading(true);
        setDownloadProgress(0);
        setError(null);

        try {
            // Prepare firestore functions for download
            const firestoreFunctions = {
                getUserData: firestoreService.getUserData,
                getFlashcards: firestoreService.getFlashcards,
                getMnemonics: firestoreService.getMnemonics,
                getQuizProgress: firestoreService.getQuizProgress,
                getQuizHistory: firestoreService.getQuizHistory,
                getUserSettings: firestoreService.getUserSettings,
                getUserThemes: firestoreService.getUserThemes,
                getEuAIActAnnotations: firestoreService.getEuAIActAnnotations,
                getGdprAnnotations: firestoreService.getGdprAnnotations,
                getLifecycleNotes: firestoreService.getLifecycleNotes,
                getFlaggedQuestions: firestoreService.getFlaggedQuestions,
                getUserReminders: firestoreService.getUserReminders
            };

            await downloadAllUserData(currentUser.uid, firestoreFunctions, setDownloadProgress);

            setOfflineModeEnabled(true);
            setLastDownloadTime(new Date());

            const storage = await getStorageUsage();
            setStorageInfo(storage);

            console.log('[OfflineModeContext] Offline mode enabled successfully');
            return true;
        } catch (err) {
            console.error('[OfflineModeContext] Error enabling offline mode:', err);
            setError(err.message);
            return false;
        } finally {
            setIsDownloading(false);
        }
    }, [currentUser]);

    /**
     * Disable offline mode (keeps data for quick re-enable)
     */
    const disableOfflineMode = useCallback(async () => {
        try {
            const meta = await getOfflineMeta();
            await saveOfflineMeta({ ...meta, enabled: false });
            setOfflineModeEnabled(false);
            console.log('[OfflineModeContext] Offline mode disabled (data preserved)');
            return true;
        } catch (err) {
            console.error('[OfflineModeContext] Error disabling offline mode:', err);
            setError(err.message);
            return false;
        }
    }, []);

    /**
     * Sync pending changes to Firestore
     */
    const syncNow = useCallback(async () => {
        if (!currentUser || !isOnline) {
            setError('Must be online and logged in to sync');
            return { success: 0, failed: 0 };
        }

        setIsSyncing(true);
        setSyncProgress(0);
        setError(null);

        try {
            const firestoreFunctions = {
                saveUserData: firestoreService.saveUserData,
                saveFlashcards: firestoreService.saveFlashcards,
                saveMnemonics: firestoreService.saveMnemonics,
                saveQuizProgress: firestoreService.saveQuizProgress,
                saveUserSettings: firestoreService.saveUserSettings,
                saveUserThemes: firestoreService.saveUserThemes,
                saveEuAIActAnnotations: firestoreService.saveEuAIActAnnotations,
                saveGdprAnnotations: firestoreService.saveGdprAnnotations,
                saveLifecycleNote: firestoreService.saveLifecycleNote,
                toggleQuestionFlag: firestoreService.toggleQuestionFlag,
                saveUserReminders: firestoreService.saveUserReminders
            };

            const results = await syncPendingChanges(currentUser.uid, firestoreFunctions, setSyncProgress);

            setLastSyncTime(new Date());
            setPendingChangesCount(0);

            console.log('[OfflineModeContext] Sync complete:', results);
            return results;
        } catch (err) {
            console.error('[OfflineModeContext] Sync error:', err);
            setError(err.message);
            return { success: 0, failed: 0, error: err.message };
        } finally {
            setIsSyncing(false);
        }
    }, [currentUser, isOnline]);

    /**
     * Update offline data (re-download from server)
     */
    const updateOfflineData = useCallback(async () => {
        if (!currentUser || !isOnline) {
            setError('Must be online and logged in to update offline data');
            return false;
        }

        // First sync any pending changes
        if (pendingChangesCount > 0) {
            await syncNow();
        }

        // Then re-download
        return enableOfflineMode();
    }, [currentUser, isOnline, pendingChangesCount, syncNow, enableOfflineMode]);

    /**
     * Remove all offline data (only if synced)
     */
    const removeOfflineData = useCallback(async () => {
        if (pendingChangesCount > 0) {
            setError('Cannot remove offline data with pending changes. Sync first.');
            return false;
        }

        try {
            await clearOfflineStorage();
            setOfflineModeEnabled(false);
            setLastSyncTime(null);
            setLastDownloadTime(null);
            setPendingChangesCount(0);

            const storage = await getStorageUsage();
            setStorageInfo(storage);

            console.log('[OfflineModeContext] Offline data removed');
            return true;
        } catch (err) {
            console.error('[OfflineModeContext] Error removing offline data:', err);
            setError(err.message);
            return false;
        }
    }, [pendingChangesCount]);

    /**
     * Manually refresh pending changes count
     */
    const refreshPendingCount = useCallback(async () => {
        const count = await getPendingChangesCount();
        setPendingChangesCount(count);
        return count;
    }, []);

    const value = {
        // State
        isInitialized,
        offlineModeEnabled,
        isOnline,
        isDownloading,
        isSyncing,
        downloadProgress,
        syncProgress,
        pendingChangesCount,
        lastSyncTime,
        lastDownloadTime,
        storageInfo,
        error,

        // Actions
        enableOfflineMode,
        disableOfflineMode,
        syncNow,
        updateOfflineData,
        removeOfflineData,
        refreshPendingCount,
        clearError: () => setError(null)
    };

    return (
        <OfflineModeContext.Provider value={value}>
            {children}
        </OfflineModeContext.Provider>
    );
}
