import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import HighlightsSidebar from './HighlightsSidebar';
import AISummaryPanel from './AISummaryPanel';
import {
    BookOpen,
    Box,
    BrainCircuit,
    ChevronDown,
    ChevronRight,
    ChevronLeft,
    Circle,
    Copy,
    ExternalLink,
    FileText,
    Highlighter,
    Home,
    Info,
    Layout,
    Link as LinkIcon,
    Link2,
    List,
    Menu,
    MessageSquare,
    MoreHorizontal,
    Palette,
    Search,
    Settings,
    Share2,
    Star,
    Trash2,
    X,
    ArrowLeft,
    ArrowRight,
    Play,
    CheckSquare,
    Hash,
    GraduationCap,
    Scale,
    Bookmark,
    Type,
    Minus,
    Plus,
    Eye,
    Check,
    Edit3,
    Tag,
    Sparkles
} from 'lucide-react';
import {
    chapters,
    euAIActMetadata,
    getRelatedRecitals,
    getAnnexRelatedRecitals,
    getChapterForArticle,
    getSectionForArticle
} from '../data/euAIActIndex';
import { iappGlossary } from '../data/iappGlossary';
import {
    fetchRegulationArticles,
    fetchRegulationRecitals,
    fetchRegulationAnnexes,
    getEuAIActAnnotations,
    saveEuAIActAnnotations,
    getLocalEuAIActAnnotations,
    saveLocalEuAIActAnnotations
} from '../services/firestoreService';
import { useAuth } from '../contexts/AuthContext';

// Recital Preview Modal Component
const RecitalModal = ({ recitalNumber, recitals, onClose, onOpenFull }) => {
    const recital = recitals.find(r => r.number === recitalNumber);
    if (!recital) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <div
                className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden border border-slate-200/50 dark:border-slate-700/50"
                onClick={e => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-200/50 dark:border-slate-700/50 bg-teal-50/50 dark:bg-teal-900/20">
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 text-xs font-semibold rounded-full">
                            <Hash size={12} />
                            Recital ({recital.number})
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => onOpenFull(recital.number)}
                            className="p-2 text-slate-500 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-teal-100/50 dark:hover:bg-teal-900/30 rounded-lg transition-colors"
                            title="Open full page"
                        >
                            <Eye size={16} />
                        </button>
                        <button
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Modal Content */}
                <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {recital.content}
                    </p>
                </div>
            </div>
        </div>
    );
};

const EUAIActBrowser = ({ onBack, onNavigateToMindmaps, initialView = null }) => {
    const { currentUser } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedItem, setSelectedItem] = useState(() => {
        // Priority: initialView prop > URL Hash > localStorage > null
        if (initialView) return initialView;

        // Check URL hash first (Source of Truth for specific items)
        if (typeof window !== 'undefined') {
            const hash = window.location.hash.replace('#', '');
            if (hash.startsWith('article-')) {
                const num = parseInt(hash.replace('article-', ''));
                if (num && !isNaN(num)) return { type: 'article', number: num };
            } else if (hash.startsWith('recital-')) {
                const num = parseInt(hash.replace('recital-', ''));
                if (num && !isNaN(num)) return { type: 'recital', number: num };
            } else if (hash.startsWith('annex-')) {
                const num = parseInt(hash.replace('annex-', ''));
                if (num && !isNaN(num)) return { type: 'annex', number: num };
            }
        }

        const saved = localStorage.getItem('euActExplorer_selectedItem');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error('[EUAIAct] Error parsing saved item:', e);
                return null;
            }
        }
        return null;
    });
    const [expandedChapters, setExpandedChapters] = useState(new Set([]));
    const [expandedSections, setExpandedSections] = useState(new Set([])); // Format: 'III-1' for chapter III section 1
    const [activeTab, setActiveTab] = useState(() => {
        const saved = localStorage.getItem('euActExplorer_activeTab');
        return saved || 'articles';
    });
    const [modalRecital, setModalRecital] = useState(null);
    const [semanticHighlight, setSemanticHighlight] = useState(true);
    const [pendingScrollHighlightId, setPendingScrollHighlightId] = useState(null);
    // State to track search highlight for scroll-to and glow effect
    const [activeSearchHighlight, setActiveSearchHighlight] = useState(null);

    // Sync initialView prop if it changes (for navigation from Global Search)
    useEffect(() => {
        if (initialView) {
            setSelectedItem(initialView);
        }
    }, [initialView]);

    // Annotations state
    const [annotations, setAnnotations] = useState({ bookmarks: [], notes: [], highlights: [] });
    const [annotationsLoaded, setAnnotationsLoaded] = useState(false);
    const [showBookmarksPanel, setShowBookmarksPanel] = useState(false);
    const [noteInput, setNoteInput] = useState('');
    const [editingNote, setEditingNote] = useState(null);
    const [labelInput, setLabelInput] = useState('');
    const [showAISummary, setShowAISummary] = useState(false);



    // Load annotations on mount
    useEffect(() => {
        const loadAnnotations = async () => {
            try {
                if (currentUser) {
                    const data = await getEuAIActAnnotations(currentUser.uid);
                    setAnnotations({
                        bookmarks: data.bookmarks || [],
                        notes: data.notes || [],
                        highlights: data.highlights || []
                    });
                } else {
                    const localData = getLocalEuAIActAnnotations();
                    setAnnotations(localData);
                }
            } catch (error) {
                console.error('Error loading annotations:', error);
            } finally {
                setAnnotationsLoaded(true);
            }
        };
        loadAnnotations();
    }, [currentUser]);

    // Save annotations when they change (debounced)
    const saveTimeoutRef = useRef(null);
    useEffect(() => {
        if (!annotationsLoaded) return;

        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(async () => {
            try {
                if (currentUser) {
                    await saveEuAIActAnnotations(currentUser.uid, annotations);
                } else {
                    saveLocalEuAIActAnnotations(annotations);
                }
            } catch (error) {
                console.error('Error saving annotations:', error);
            }
        }, 1000);
    }, [annotations, currentUser, annotationsLoaded]);



    // Articles, Recitals, Annexes loaded from Firestore
    const [articles, setArticles] = useState([]);
    const [recitals, setRecitals] = useState([]);
    const [annexes, setAnnexes] = useState([]);
    const [dataLoading, setDataLoading] = useState(true);

    // Text selection highlighter state
    const [selectionPopup, setSelectionPopup] = useState(null); // { x, y, text, type, number }
    const [showUserHighlights, setShowUserHighlights] = useState(true); // Toggle visibility of user highlights
    const [showIappTerms, setShowIappTerms] = useState(() => localStorage.getItem('euActExplorer_showIappTerms') !== 'false');
    const [iappDefinition, setIappDefinition] = useState(null); // { term, definition, x, y }

    // Persist showIappTerms
    useEffect(() => {
        localStorage.setItem('euActExplorer_showIappTerms', showIappTerms);
    }, [showIappTerms]);

    // Typography settings - with localStorage persistence
    const [fontFamily, setFontFamily] = useState(() => {
        const saved = localStorage.getItem('euActExplorer_fontFamily');
        return saved || 'system-ui, -apple-system, sans-serif';
    });
    const [textScale, setTextScale] = useState(() => {
        const saved = localStorage.getItem('euActExplorer_textScale');
        return saved ? parseFloat(saved) : 1;
    });
    const [showFontMenu, setShowFontMenu] = useState(false);

    // Save typography preferences to localStorage
    useEffect(() => {
        localStorage.setItem('euActExplorer_fontFamily', fontFamily);
    }, [fontFamily]);

    useEffect(() => {
        localStorage.setItem('euActExplorer_textScale', textScale.toString());
    }, [textScale]);

    const fontOptions = [
        { name: 'System Default', value: 'system-ui, -apple-system, sans-serif' },
        { name: 'Inter', value: "'Inter', sans-serif" },
        { name: 'Georgia', value: 'Georgia, serif' },
        { name: 'Times New Roman', value: "'Times New Roman', serif" },
        { name: 'Merriweather', value: "'Merriweather', serif" },
        { name: 'Open Sans', value: "'Open Sans', sans-serif" },
        { name: 'Roboto', value: "'Roboto', sans-serif" },
        { name: 'Lora', value: "'Lora', serif" },
    ];

    // Adjust text scale
    const increaseTextSize = useCallback(() => {
        setTextScale(prev => Math.min(prev + 0.1, 1.5));
    }, []);

    const decreaseTextSize = useCallback(() => {
        setTextScale(prev => Math.max(prev - 0.1, 0.7));
    }, []);

    const resetTextSize = useCallback(() => {
        setTextScale(1);
    }, []);

    // Sidebar resizing
    const [sidebarWidth, setSidebarWidth] = useState(() => {
        const saved = localStorage.getItem('euaiact_sidebar_width');
        return saved ? parseFloat(saved) : 288;
    });
    const [isResizing, setIsResizing] = useState(false);

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isResizing) return;
            const newWidth = Math.max(240, Math.min(800, e.clientX));
            setSidebarWidth(newWidth);
        };

        const handleMouseUp = () => {
            if (isResizing) {
                setIsResizing(false);
                localStorage.setItem('euaiact_sidebar_width', sidebarWidth.toString());
            }
        };

        if (isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
        } else {
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
    }, [isResizing, sidebarWidth]);

    // Reading mode and sidebar visibility
    const [readingMode, setReadingMode] = useState(() => {
        const saved = localStorage.getItem('euActExplorer_readingMode');
        return saved || 'normal'; // 'normal', 'dark', 'sepia', 'greyscale'
    });
    const [sidebarHidden, setSidebarHidden] = useState(false);
    const [showReadingModeMenu, setShowReadingModeMenu] = useState(false);

    // Save reading mode preference
    useEffect(() => {
        localStorage.setItem('euActExplorer_readingMode', readingMode);
    }, [readingMode]);

    const readingModes = [
        { id: 'normal', name: 'Normal', icon: '☀️', bg: '', text: '' },
        { id: 'dark', name: 'Dark', icon: '🌙', bg: 'bg-slate-900', text: 'text-slate-100' },
        { id: 'sepia', name: 'Sepia', icon: '📜', bg: 'bg-amber-50', text: 'text-amber-900' },
        { id: 'greyscale', name: 'Greyscale', icon: '🔲', bg: 'bg-gray-100', text: 'text-gray-800 grayscale' },
    ];

    // Get current reading mode styles
    const getReadingModeStyles = useCallback(() => {
        const mode = readingModes.find(m => m.id === readingMode);
        if (!mode || mode.id === 'normal') return {};

        const styles = {};
        if (mode.id === 'dark') {
            styles.backgroundColor = '#000000'; // True black
            styles.color = '#ffffff'; // White text
            // CSS custom properties for child elements
            styles['--heading-color'] = '#60a5fa'; // Bright blue for headings
            styles['--link-color'] = '#93c5fd'; // Light blue for links
            styles['--accent-color'] = '#a78bfa'; // Light purple for accents
            styles['--muted-color'] = '#9ca3af'; // Light gray for muted text
            styles['--highlight-bg'] = 'rgba(250, 204, 21, 0.3)'; // Dimmer yellow highlight
        } else if (mode.id === 'sepia') {
            styles.backgroundColor = '#f5e6c8'; // Warmer sepia
            styles.color = '#5c4033'; // Brown text
        } else if (mode.id === 'greyscale') {
            styles.backgroundColor = '#f0f0f0';
            styles.color = '#333333';
            styles.filter = 'grayscale(100%)';
        }
        return styles;
    }, [readingMode]);

    // Get reading mode CSS class name
    const getReadingModeClass = useCallback(() => {
        return readingMode !== 'normal' ? `reading-mode-${readingMode}` : '';
    }, [readingMode]);

    // Navigation history state
    const [history, setHistory] = useState([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const isNavigatingRef = useRef(false);
    const targetScrollPositionRef = useRef(null); // Scroll position to restore after navigation
    const lastScrollPositionRef = useRef(null); // Capture scroll position before state updates

    const contentRef = useRef(null);

    // Check if we can navigate back/forward
    const canGoBack = historyIndex > 0;
    const canGoForward = historyIndex < history.length - 1;

    // Navigate back in history
    const goBack = useCallback(() => {
        if (canGoBack) {
            // Save current scroll position to current history entry before navigating
            const currentScrollPosition = contentRef.current?.scrollTop || 0;
            setHistory(prev => prev.map((item, idx) =>
                idx === historyIndex ? { ...item, scrollPosition: currentScrollPosition } : item
            ));

            isNavigatingRef.current = true;
            const newIndex = historyIndex - 1;
            targetScrollPositionRef.current = history[newIndex]?.scrollPosition ?? 0;
            setHistoryIndex(newIndex);
            setSelectedItem({ type: history[newIndex].type, number: history[newIndex].number });
        }
    }, [canGoBack, historyIndex, history]);

    // Navigate forward in history
    const goForward = useCallback(() => {
        if (canGoForward) {
            // Save current scroll position to current history entry before navigating
            const currentScrollPosition = contentRef.current?.scrollTop || 0;
            setHistory(prev => prev.map((item, idx) =>
                idx === historyIndex ? { ...item, scrollPosition: currentScrollPosition } : item
            ));

            isNavigatingRef.current = true;
            const newIndex = historyIndex + 1;
            targetScrollPositionRef.current = history[newIndex]?.scrollPosition ?? 0;
            setHistoryIndex(newIndex);
            setSelectedItem({ type: history[newIndex].type, number: history[newIndex].number });
        }
    }, [canGoForward, historyIndex, history]);

    // Handle scroll to highlight after navigation
    useEffect(() => {
        if (pendingScrollHighlightId && !dataLoading && contentRef.current) {
            // Retry mechanism: poll for the element up to 3 seconds
            let attempts = 0;
            const maxAttempts = 15; // 15 * 200ms = 3 seconds
            const intervalId = setInterval(() => {
                attempts++;
                const element = document.querySelector(`[data-highlight-id="${pendingScrollHighlightId}"]`);
                if (element) {
                    clearInterval(intervalId);
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Flash effect
                    element.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2');
                    setTimeout(() => element.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2'), 2000);
                    setPendingScrollHighlightId(null);
                } else if (attempts >= maxAttempts) {
                    clearInterval(intervalId);
                    console.warn('[Highlight Scroll] Element not found after max attempts:', pendingScrollHighlightId);
                    setPendingScrollHighlightId(null);
                }
            }, 200);
            return () => clearInterval(intervalId);
        }
    }, [pendingScrollHighlightId, dataLoading, selectedItem]);

    // Add to history when selecting new item (not when using back/forward)
    useEffect(() => {
        if (selectedItem && !isNavigatingRef.current) {
            // Save current scroll position to current history entry before adding new item
            // Use captured value if available (to avoid race condition with scroll reset), otherwise read current
            const currentScrollPosition = lastScrollPositionRef.current ?? contentRef.current?.scrollTop ?? 0;
            // Reset the ref
            lastScrollPositionRef.current = null;

            setHistory(prev => {
                // Update scroll position on current item if it exists
                let updatedHistory = prev.map((item, idx) =>
                    idx === historyIndex ? { ...item, scrollPosition: currentScrollPosition } : item
                );
                // Remove any forward history when navigating to new item
                const newHistory = updatedHistory.slice(0, historyIndex + 1);
                // Don't add duplicate consecutive items
                const lastItem = newHistory[newHistory.length - 1];
                if (lastItem?.type === selectedItem.type && lastItem?.number === selectedItem.number) {
                    return newHistory;
                }
                // Add new item with scrollPosition: 0 (we'll start at top)
                return [...newHistory, { ...selectedItem, scrollPosition: 0 }];
            });
            setHistoryIndex(prev => prev + 1);
        }
        isNavigatingRef.current = false;
    }, [selectedItem]);

    // Keyboard shortcuts for navigation
    useEffect(() => {
        const handleKeyDown = (e) => {
            // Alt+Left for back, Alt+Right for forward (like browser)
            if (e.altKey && e.key === 'ArrowLeft') {
                e.preventDefault();
                goBack();
            } else if (e.altKey && e.key === 'ArrowRight') {
                e.preventDefault();
                goForward();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [goBack, goForward]);

    // Parse URL hash for deep-linking
    useEffect(() => {
        const handleHashChange = () => {
            // Capture scroll position before hash change processing might change view
            if (contentRef.current) {
                lastScrollPositionRef.current = contentRef.current.scrollTop;
            }

            const hash = window.location.hash.replace('#', '');
            if (hash.startsWith('article-')) {
                const num = parseInt(hash.replace('article-', ''));
                if (num) setSelectedItem({ type: 'article', number: num });
            } else if (hash.startsWith('recital-')) {
                const num = parseInt(hash.replace('recital-', ''));
                if (num) setSelectedItem({ type: 'recital', number: num });
            } else if (hash.startsWith('annex-')) {
                const num = parseInt(hash.replace('annex-', ''));
                if (num) setSelectedItem({ type: 'annex', number: num });
            }
        };
        handleHashChange();
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    // Update URL hash when selection changes
    useEffect(() => {
        if (selectedItem) {
            const hash = `${selectedItem.type}-${selectedItem.number}`;
            if (window.location.hash !== `#${hash}`) {
                window.history.pushState(null, '', `#${hash}`);
            }
            // Save to localStorage for persistence across refreshes
            localStorage.setItem('euActExplorer_selectedItem', JSON.stringify(selectedItem));
        }
    }, [selectedItem]);

    // Save active tab to localStorage
    useEffect(() => {
        localStorage.setItem('euActExplorer_activeTab', activeTab);
    }, [activeTab]);

    // Auto-expand sidebar to show current article location
    useEffect(() => {
        if (!selectedItem || selectedItem.type !== 'article' || !articles.length) return;

        const articleNumber = selectedItem.number;

        // Find the chapter that contains this article
        for (const chapter of chapters) {
            if (articleNumber >= chapter.articleRange[0] && articleNumber <= chapter.articleRange[1]) {
                // Expand ONLY this chapter (Accordion behavior)
                setExpandedChapters(new Set([chapter.romanNumeral]));

                // Find and expand the section if applicable
                if (chapter.sections) {
                    for (const section of chapter.sections) {
                        if (articleNumber >= section.articleRange[0] && articleNumber <= section.articleRange[1]) {
                            const sectionKey = `${chapter.romanNumeral}-${section.number}`;
                            // Expand ONLY this section
                            setExpandedSections(new Set([sectionKey]));
                            break;
                        }
                    }
                } else {
                    setExpandedSections(new Set());
                }
                break;
            }
        }
    }, [selectedItem, articles.length]);

    // Load articles, recitals, annexes from Firestore on mount
    useEffect(() => {
        const loadData = async () => {
            try {
                setDataLoading(true);
                const [articlesData, recitalsData, annexesData] = await Promise.all([
                    fetchRegulationArticles('eu-ai-act'),
                    fetchRegulationRecitals('eu-ai-act'),
                    fetchRegulationAnnexes('eu-ai-act')
                ]);
                setArticles(articlesData);
                setRecitals(recitalsData);
                setAnnexes(annexesData);
            } catch (error) {
                console.error('Error loading EU AI Act data:', error);
            } finally {
                setDataLoading(false);
            }
        };
        loadData();
    }, []);

    // Validate highlights against actual content and remove orphans
    useEffect(() => {
        if (dataLoading || !annotationsLoaded || annotations.highlights.length === 0) return;
        if (articles.length === 0 && recitals.length === 0 && annexes.length === 0) return;

        // Helper to get content for a highlight
        const getContentForHighlight = (type, number) => {
            if (type === 'article') {
                const article = articles.find(a => a.number === number || a.articleId === number);
                return article?.content || article?.text || '';
            } else if (type === 'recital') {
                const recital = recitals.find(r => r.number === number || r.recitalId === number);
                return recital?.content || recital?.text || '';
            } else if (type === 'annex') {
                const annex = annexes.find(a => a.number === number || a.annexId === number);
                return annex?.content || annex?.text || '';
            }
            return '';
        };

        // Helper to check if Nth occurrence of text exists in content
        const canFindNthOccurrence = (content, text, occurrenceIndex) => {
            let searchIndex = 0;
            for (let i = 0; i <= occurrenceIndex; i++) {
                const foundIndex = content.indexOf(text, searchIndex);
                if (foundIndex === -1) return false;
                if (i < occurrenceIndex) {
                    searchIndex = foundIndex + text.length;
                }
            }
            return true;
        };

        // Find orphaned highlights (Nth occurrence doesn't exist in content)
        const orphanedIds = annotations.highlights
            .filter(h => {
                const content = getContentForHighlight(h.type, h.number);
                return !content || !canFindNthOccurrence(content, h.text, h.occurrenceIndex || 0);
            })
            .map(h => h.id);

        if (orphanedIds.length > 0) {
            setAnnotations(prev => ({
                ...prev,
                highlights: prev.highlights.filter(h => !orphanedIds.includes(h.id))
            }));
        }
    }, [dataLoading, annotationsLoaded, articles, recitals, annexes]); // Only run on data load, not on every annotation change



    // Annotation helper functions
    const isBookmarked = useCallback((type, number) => {
        return annotations.bookmarks.some(b => b.type === type && b.number === number);
    }, [annotations.bookmarks]);

    const getBookmark = useCallback((type, number) => {
        return annotations.bookmarks.find(b => b.type === type && b.number === number);
    }, [annotations.bookmarks]);

    const toggleBookmark = useCallback((type, number, label = '') => {
        setAnnotations(prev => {
            const exists = prev.bookmarks.some(b => b.type === type && b.number === number);
            if (exists) {
                return { ...prev, bookmarks: prev.bookmarks.filter(b => !(b.type === type && b.number === number)) };
            } else {
                return {
                    ...prev,
                    bookmarks: [...prev.bookmarks, { type, number, label, labels: label ? [label] : [], addedAt: new Date().toISOString() }]
                };
            }
        });
    }, []);

    const updateBookmarkLabel = useCallback((type, number, label) => {
        setAnnotations(prev => ({
            ...prev,
            bookmarks: prev.bookmarks.map(b =>
                b.type === type && b.number === number ? { ...b, label, labels: [label] } : b
            )
        }));
    }, []);

    // Update item labels (Generic for Sidebar)
    const updateItemLabels = useCallback((itemId, newLabels, itemType) => {
        setAnnotations(prev => {
            // Bookmarks
            if (itemType === 'bookmark') {
                // Format: bookmark-type-number
                const parts = itemId.split('-');
                if (parts.length >= 3) {
                    const type = parts[1];
                    const number = parts.slice(2).join('-');

                    return {
                        ...prev,
                        bookmarks: prev.bookmarks.map(b =>
                            (b.type === type && String(b.number) === String(number))
                                ? { ...b, labels: newLabels, label: newLabels[0] || '' }
                                : b
                        )
                    };
                }
            }
            // Highlights
            else if (itemType === 'highlight') {
                return {
                    ...prev,
                    highlights: prev.highlights.map(h =>
                        h.id === itemId
                            ? { ...h, labels: newLabels }
                            : h
                    )
                };
            }
            return prev;
        });
    }, []);

    const getNote = useCallback((type, number) => {
        return annotations.notes.find(n => n.type === type && n.number === number);
    }, [annotations.notes]);

    const saveNote = useCallback((type, number, content) => {
        if (!content.trim()) {
            // Delete note if empty
            setAnnotations(prev => ({
                ...prev,
                notes: prev.notes.filter(n => !(n.type === type && n.number === number))
            }));
            return;
        }
        setAnnotations(prev => {
            const exists = prev.notes.find(n => n.type === type && n.number === number);
            if (exists) {
                return {
                    ...prev,
                    notes: prev.notes.map(n =>
                        n.type === type && n.number === number
                            ? { ...n, content, updatedAt: new Date().toISOString() }
                            : n
                    )
                };
            } else {
                return {
                    ...prev,
                    notes: [...prev.notes, {
                        id: `${type}-${number}-${Date.now()}`,
                        type,
                        number,
                        content,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    }]
                };
            }
        });
    }, []);

    const addHighlight = useCallback((type, number, text, color = 'yellow', occurrenceIndex = 0, comment = '', groupId = null) => {
        setAnnotations(prev => ({
            ...prev,
            highlights: [...prev.highlights, {
                id: `${type}-${number}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Ensure unique ID even for batch
                type,
                number,
                text,
                color,
                occurrenceIndex, // Store which occurrence of the text this is
                comment, // User comment for this highlight
                groupId, // Group ID for multi-segment highlights
                addedAt: new Date().toISOString()
            }]
        }));
    }, []);

    const removeHighlight = useCallback((highlightId) => {
        setAnnotations(prev => {
            const highlightToRemove = prev.highlights.find(h => h.id === highlightId);
            if (!highlightToRemove) return prev;

            // If it has a group ID, remove all highlights with that group ID
            if (highlightToRemove.groupId) {
                return {
                    ...prev,
                    highlights: prev.highlights.filter(h => h.groupId !== highlightToRemove.groupId)
                };
            }

            // Otherwise remove just this one
            return {
                ...prev,
                highlights: prev.highlights.filter(h => h.id !== highlightId)
            };
        });
    }, []);

    const updateHighlightComment = useCallback((highlightId, comment) => {
        setAnnotations(prev => ({
            ...prev,
            highlights: prev.highlights.map(h =>
                h.id === highlightId ? { ...h, comment, updatedAt: new Date().toISOString() } : h
            )
        }));
    }, []);

    const getHighlights = useCallback((type, number) => {
        return annotations.highlights.filter(h => h.type === type && h.number === number);
    }, [annotations.highlights]);


    // Calculate occurrence index of selected text within content
    const getOccurrenceIndex = useCallback((fullText, selectedText, selectionOffset) => {
        if (!fullText || !selectedText) return 0;
        const textBefore = fullText.substring(0, selectionOffset);
        const escapedText = selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escapedText, 'gi');
        let count = 0;
        let match;
        while ((match = regex.exec(textBefore)) !== null) {
            count++;
        }
        return count;
    }, []);

    // Manual highlight handler
    // Manual highlight handler
    const handleManualHighlight = useCallback((color = 'yellow', manualRange = null) => {
        const selection = window.getSelection();
        const selectedText = manualRange ? manualRange.toString() : selection?.toString();

        if (selectedText && selectedText.trim() && selectedItem) {
            // Split selection by newlines to handle multi-paragraph highlighting
            const segments = selectedText.split('\n').map(s => s.trim()).filter(s => s.length > 0);

            // Try to get selection offset within the content
            const range = manualRange || selection?.getRangeAt(0);
            let textBeforeStart = '';

            // Calculate text before selection start
            if (range && contentRef.current) {
                const preCaretRange = range.cloneRange();
                preCaretRange.selectNodeContents(contentRef.current);
                preCaretRange.setEnd(range.startContainer, range.startOffset);
                textBeforeStart = preCaretRange.toString();
            }

            let currentOffset = 0;
            // Generate a group ID if there are multiple segments
            const groupId = segments.length > 1 ? `group-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` : null;

            segments.forEach(segment => {
                // Find position of this segment in the original selection text
                const segmentIndex = selectedText.indexOf(segment, currentOffset);

                // Calculate occurrences of this segment in the text BEFORE this segment
                // This combines the text before selection start + text within selection up to this segment
                const textBeforeSegment = textBeforeStart + selectedText.substring(0, segmentIndex);

                const escapedText = segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp(escapedText, 'gi');
                let count = 0;
                while (regex.exec(textBeforeSegment) !== null) {
                    count++;
                }

                addHighlight(selectedItem.type, selectedItem.number, segment, color, count, '', groupId);
                currentOffset = segmentIndex + segment.length;
            });

            selection.removeAllRanges();
            setShowUserHighlights(true); // Ensure highlights are visible
        }
    }, [selectedItem, addHighlight]);

    // Handle text selection for highlighter popup
    const handleTextSelection = useCallback(() => {
        // Small delay to ensure selection is complete
        setTimeout(() => {
            const selection = window.getSelection();
            const selectedText = selection?.toString().trim();

            if (selectedText && selectedText.length > 2 && selectedItem) {
                const range = selection.getRangeAt(0);
                const rect = range.getBoundingClientRect();

                // Store selection info before React re-render
                const savedStartContainer = range.startContainer;
                const savedStartOffset = range.startOffset;
                const savedEndContainer = range.endContainer;
                const savedEndOffset = range.endOffset;

                setSelectionPopup({
                    x: rect.left + rect.width / 2,
                    y: rect.top - 10,
                    text: selectedText,
                    type: selectedItem.type,
                    number: selectedItem.number
                });

                // Use double requestAnimationFrame to wait for React's full render cycle
                // First rAF waits for the commit phase, second waits for paint
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        try {
                            // Check if the nodes still exist in the DOM
                            if (savedStartContainer.parentNode && savedEndContainer.parentNode) {
                                const newRange = document.createRange();
                                newRange.setStart(savedStartContainer, savedStartOffset);
                                newRange.setEnd(savedEndContainer, savedEndOffset);

                                const sel = window.getSelection();
                                sel.removeAllRanges();
                                sel.addRange(newRange);
                            }
                        } catch (e) {
                            // Selection restoration failed, user needs to re-select
                            console.debug('Selection restoration failed:', e);
                        }
                    });
                });
            }
        }, 10);
    }, [selectedItem]);

    // Handle saving a highlight


    // State for highlight delete popup
    // State for highlight action popup (delete / change color)
    const [highlightActionPopup, setHighlightActionPopup] = useState(null); // { x, y, highlightId }

    // Update highlight color
    const updateHighlightColor = (highlightId, newColor) => {
        setAnnotations(prev => {
            const updatedHighlights = prev.highlights.map(h =>
                h.id === highlightId ? { ...h, color: newColor } : h
            );
            return { ...prev, highlights: updatedHighlights };
        });
        setHighlightActionPopup(null);
    };

    // Handle clicking on an existing highlight to show action popup
    const handleHighlightClick = useCallback((e) => {
        // Allow link clicks to pass through - check for anchors AND navigation buttons
        // Note: Internal links like "Article 5" are rendered as buttons, not anchor tags
        const anchor = e.target.closest('a');
        const navButton = e.target.closest('button[class*="text-blue-600"], button[class*="text-purple-600"], button[class*="text-teal-600"]');

        if (anchor || navButton) {
            // If user clicked a link or navigation button inside a highlight, let it navigate
            // Don't show the highlight popup, just let the click continue
            return; // Event continues to propagate, handler on button handles navigation
        }

        // Handle user highlight click
        const mark = e.target.closest('[data-highlight-id]');
        if (mark) {
            e.stopPropagation();
            const rect = mark.getBoundingClientRect();

            // Determine if popup should go above or below based on position
            const viewportHeight = window.innerHeight;
            const spaceAbove = rect.top;
            const popupHeight = 400; // Approximate popup height
            const showBelow = spaceAbove < popupHeight + 50; // Show below if not enough space above

            setHighlightActionPopup({
                x: rect.left + rect.width / 2,
                y: showBelow ? rect.bottom + 8 : rect.top - 8,
                highlightId: mark.dataset.highlightId,
                element: mark,
                showBelow: showBelow
            });
            setSelectionPopup(null); // Close selection popup if open
            return;
        }

        // Handle IAPP term click (definition popup)
        const iappTerm = e.target.closest('.iapp-term');
        if (iappTerm) {
            e.stopPropagation();
            const term = iappTerm.dataset.term;
            // Case-insensitive lookup
            const originalKey = Object.keys(iappGlossary).find(k => k.toLowerCase() === term.toLowerCase());
            if (originalKey) {
                const rect = iappTerm.getBoundingClientRect();
                const viewportWidth = window.innerWidth;
                const popupWidth = 320; // Approx max width

                // Calculate position to keep it on screen
                let left = rect.left + (rect.width / 2);
                if (left < popupWidth / 2) left = popupWidth / 2 + 10;
                if (left > viewportWidth - popupWidth / 2) left = viewportWidth - popupWidth / 2 - 10;

                setIappDefinition({
                    term: originalKey,
                    definition: iappGlossary[originalKey],
                    x: left,
                    y: rect.bottom + 10
                });
                setSelectionPopup(null);
                setHighlightDeletePopup(null);
            }
        }
    }, []);

    // Delete highlight from popup


    // Close popups when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            // Close selection popup
            if (selectionPopup && !e.target.closest('.highlight-popup')) {
                setTimeout(() => {
                    const selection = window.getSelection();
                    const hasNewSelection = selection?.toString().trim().length > 2;
                    if (!hasNewSelection) {
                        setSelectionPopup(null);
                    }
                }, 50);
            }
            // Close action popup
            if (highlightActionPopup && !e.target.closest('.highlight-action-popup') && !e.target.closest('mark[data-highlight-id]')) {
                setHighlightActionPopup(null);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [selectionPopup, highlightActionPopup]);

    // Update popup position on scroll to follow highlight
    useEffect(() => {
        // Only track scroll if popup exists and hasn't been manually dragged
        if (!highlightActionPopup?.element || highlightActionPopup.dragX !== undefined) return;

        const updatePosition = () => {
            const element = highlightActionPopup.element;
            if (element && document.body.contains(element)) {
                const rect = element.getBoundingClientRect();
                const spaceAbove = rect.top;
                const popupHeight = 400;
                const showBelow = spaceAbove < popupHeight + 50;

                setHighlightActionPopup(prev => prev && !prev.dragX ? {
                    ...prev,
                    x: rect.left + rect.width / 2,
                    y: showBelow ? rect.bottom + 8 : rect.top - 8,
                    showBelow: showBelow
                } : prev);
            }
        };

        // Listen to scroll on the content panel
        const contentPanel = document.querySelector('.content-scroll-container') || window;
        contentPanel.addEventListener('scroll', updatePosition, { passive: true });
        window.addEventListener('resize', updatePosition);

        return () => {
            contentPanel.removeEventListener('scroll', updatePosition);
            window.removeEventListener('resize', updatePosition);
        };
    }, [highlightActionPopup?.highlightId, highlightActionPopup?.dragX]);

    // Filter content based on search query
    const filteredRecitals = useMemo(() => {
        if (!searchQuery.trim()) return recitals;
        const query = searchQuery.toLowerCase();
        return recitals.filter(r =>
            r.content.toLowerCase().includes(query) ||
            r.number.toString().includes(query)
        );
    }, [searchQuery, recitals]);

    const filteredArticles = useMemo(() => {
        if (!searchQuery.trim()) return articles;
        const query = searchQuery.toLowerCase();
        return articles.filter(a =>
            a.title.toLowerCase().includes(query) ||
            a.content.toLowerCase().includes(query) ||
            a.number.toString().includes(query)
        );
    }, [searchQuery, articles]);

    const filteredAnnexes = useMemo(() => {
        if (!searchQuery.trim()) return annexes;
        const query = searchQuery.toLowerCase();
        return annexes.filter(a =>
            a.title.toLowerCase().includes(query) ||
            a.content.toLowerCase().includes(query) ||
            a.shortTitle.toLowerCase().includes(query) ||
            a.number.toString().includes(query)
        );
    }, [searchQuery, annexes]);

    // Auto-expand chapters and sections when searching
    useEffect(() => {
        if (searchQuery.trim() && filteredArticles.length > 0) {
            const matchingChapters = new Set();
            const matchingSections = new Set();

            // Find which chapters and sections contain matching articles
            for (const article of filteredArticles) {
                for (const chapter of chapters) {
                    if (article.number >= chapter.articleRange[0] && article.number <= chapter.articleRange[1]) {
                        matchingChapters.add(chapter.romanNumeral);
                        // Also check sections within the chapter
                        if (chapter.sections) {
                            for (const section of chapter.sections) {
                                if (article.number >= section.articleRange[0] && article.number <= section.articleRange[1]) {
                                    matchingSections.add(`${chapter.romanNumeral}-${section.number}`);
                                }
                            }
                        }
                    }
                }
            }

            // Expand matching chapters and sections
            if (matchingChapters.size > 0) {
                setExpandedChapters(matchingChapters);
            }
            if (matchingSections.size > 0) {
                setExpandedSections(matchingSections);
            }
        } else if (!searchQuery.trim()) {
            // Collapse all when search is cleared (optional - could also preserve state)
            // Keeping this empty means chapters stay expanded after clearing search
        }
    }, [searchQuery, filteredArticles]);

    // Helper to get match snippet with highlighted text
    const getMatchSnippet = useCallback((text, query, maxLength = 120) => {
        if (!query.trim() || !text) return null;

        const lowerText = text.toLowerCase();
        const lowerQuery = query.toLowerCase();
        const matchIndex = lowerText.indexOf(lowerQuery);

        if (matchIndex === -1) return null;

        // Calculate start and end for snippet
        const snippetPadding = Math.floor((maxLength - query.length) / 2);
        let start = Math.max(0, matchIndex - snippetPadding);
        let end = Math.min(text.length, matchIndex + query.length + snippetPadding);

        // Adjust to word boundaries
        if (start > 0) {
            const spaceIndex = text.indexOf(' ', start);
            if (spaceIndex !== -1 && spaceIndex < matchIndex) start = spaceIndex + 1;
        }
        if (end < text.length) {
            const spaceIndex = text.lastIndexOf(' ', end);
            if (spaceIndex !== -1 && spaceIndex > matchIndex + query.length) end = spaceIndex;
        }

        let snippet = text.slice(start, end);
        if (start > 0) snippet = '...' + snippet;
        if (end < text.length) snippet = snippet + '...';

        return snippet;
    }, []);

    // Highlight search query in text
    const highlightMatch = useCallback((text, query) => {
        if (!query.trim() || !text) return text;

        const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        const parts = text.split(regex);

        return parts.map((part, i) =>
            part.toLowerCase() === query.toLowerCase()
                ? <mark key={i} className="bg-yellow-200 dark:bg-yellow-500/50 text-slate-900 dark:text-yellow-100 px-0.5 rounded">{part}</mark>
                : part
        );
    }, []);

    // Get current content
    const currentContent = useMemo(() => {
        if (!selectedItem) {
            console.log('[EUAIActBrowser] currentContent: No selectedItem');
            return null;
        }
        console.log('[EUAIActBrowser] Finding content for:', selectedItem);
        console.log(`[EUAIActBrowser] Available data: Articles=${articles.length}, Recitals=${recitals.length}, Annexes=${annexes.length}`);

        let result;
        if (selectedItem.type === 'recital') {
            result = recitals.find(r => r.number == selectedItem.number);
        } else if (selectedItem.type === 'annex') {
            result = annexes.find(a => a.number == selectedItem.number);
        } else {
            result = articles.find(a => a.number == selectedItem.number);
        }
        console.log('[EUAIActBrowser] Found result:', result ? 'YES' : 'NO');
        return result;
    }, [selectedItem, articles, recitals, annexes]);

    // Toggle chapter expansion
    const toggleChapter = (chapterNumber) => {
        setExpandedChapters(prev => {
            const newSet = new Set(prev);
            if (newSet.has(chapterNumber)) {
                newSet.delete(chapterNumber);
            } else {
                newSet.add(chapterNumber);
            }
            return newSet;
        });
    };

    // Toggle section expansion (format: 'III-1' for chapter III section 1)
    const toggleSection = (chapterRoman, sectionNumber) => {
        const key = `${chapterRoman}-${sectionNumber}`;
        setExpandedSections(prev => {
            const newSet = new Set(prev);
            if (newSet.has(key)) {
                newSet.delete(key);
            } else {
                newSet.add(key);
            }
            return newSet;
        });
    };

    // Handle scroll position when item changes
    useEffect(() => {
        if (contentRef.current) {
            // If we're navigating via back/forward, restore the saved scroll position
            if (targetScrollPositionRef.current !== null) {
                // Use requestAnimationFrame to ensure content is rendered before scrolling
                requestAnimationFrame(() => {
                    if (contentRef.current) {
                        contentRef.current.scrollTop = targetScrollPositionRef.current;
                    }
                    targetScrollPositionRef.current = null;
                });
            } else if (activeSearchHighlight) {
                // Navigating from search - scroll to the first search match
                // Use a small delay to ensure content is rendered
                setTimeout(() => {
                    if (contentRef.current) {
                        const searchHighlightEl = contentRef.current.querySelector('[data-search-highlight="true"]');
                        if (searchHighlightEl) {
                            searchHighlightEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }
                }, 100);
                // Clear the search highlight after animation completes
                setTimeout(() => {
                    setActiveSearchHighlight(null);
                }, 3000);
            } else {
                // New navigation - scroll to top
                contentRef.current.scrollTop = 0;
            }
        }
    }, [selectedItem, activeSearchHighlight]);

    // Navigate to internal reference
    const navigateTo = (type, number) => {
        // Capture scroll position immediately before navigation logic
        if (contentRef.current) {
            lastScrollPositionRef.current = contentRef.current.scrollTop;
        }
        setSelectedItem({ type, number });
        if (type === 'annex') setActiveTab('annexes');
        else if (type === 'recital') setActiveTab('recitals');
        else setActiveTab('articles');
    };

    // Open recital as modal (for Related Recitals)
    const openRecitalModal = (recitalNumber) => {
        setModalRecital(recitalNumber);
    };

    // Open recital as full page (from modal)
    const openRecitalFull = (recitalNumber) => {
        setModalRecital(null);
        navigateTo('recital', recitalNumber);
    };

    // Semantic highlighting patterns for legal language
    const highlightPatterns = useMemo(() => ({
        // Obligations - Blue (main verb "shall" patterns)
        obligations: [
            /\b(shall)\s+(?=\w)/gi,  // "shall" followed by verb
            /\b(shall be required to)\b/gi,
            /\b(is required to)\b/gi,
            /\b(must)\b/gi,
        ],
        // Conditions - Amber background
        conditions: [
            /\b(if it meets any of the following conditions)\b/gi,
            /\b(where both of the following conditions are fulfilled)\b/gi,
            /\b(where the following conditions are fulfilled)\b/gi,
            /\b(where all of the following conditions are met)\b/gi,
            /\b(provided that)\b/gi,
            /\b(in cases where)\b/gi,
            /\b(in the case of)\b/gi,
        ],
        // Exceptions - Orange
        exceptions: [
            /\b(shall not apply)\b/gi,
            /\b(shall not be considered)\b/gi,
            /\b(by derogation from)\b/gi,
            /\b(unless)\b/gi,
            /\b(except where)\b/gi,
            /\b(except for)\b/gi,
            /\b(shall only be required to comply)\b/gi,
        ],
        // Presumptions - Purple
        presumptions: [
            /\b(shall be presumed to)\b/gi,
            /\b(shall be considered to be)\b/gi,
        ],
        // Procedural - Gray italic
        procedural: [
            /\b(prior to)\b/gi,
            /\b(before)\s+(?=placing|making|deploying)/gi,
            /\b(within \d+ (?:days?|weeks?|months?|years?))\b/gi,
            /\b(at least)\b/gi,
            /\b(no later than)\b/gi,
            /\b(shall apply from)\b/gi,
            /\b(not later than)\b/gi,
        ],
    }), []);

    // Apply semantic highlighting to text
    const applySemanticHighlighting = useCallback((text) => {
        if (!semanticHighlight || !text) return text;

        let result = text;

        // Apply each category of highlighting
        const categories = [
            { patterns: highlightPatterns.obligations, className: 'font-semibold text-blue-600 dark:text-blue-400', title: 'Obligation' },
            { patterns: highlightPatterns.conditions, className: 'font-semibold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 px-1 rounded', title: 'Condition' },
            { patterns: highlightPatterns.exceptions, className: 'font-semibold text-orange-600 dark:text-orange-400', title: 'Exception' },
            { patterns: highlightPatterns.presumptions, className: 'font-semibold text-purple-600 dark:text-purple-400', title: 'Presumption' },
            { patterns: highlightPatterns.procedural, className: 'italic text-slate-500 dark:text-slate-400', title: 'Procedural' },
        ];

        categories.forEach(({ patterns, className, title }) => {
            patterns.forEach(pattern => {
                result = result.replace(pattern, (match) =>
                    `<span class="${className}" title="${title}">${match}</span>`
                );
            });
        });

        return result;
    }, [semanticHighlight, highlightPatterns]);

    // Apply user highlights to text
    const applyUserHighlights = useCallback((text, type, number) => {
        if (!showUserHighlights || !text) return text;

        const highlights = getHighlights(type, number);
        if (highlights.length === 0) return text;

        let result = text;

        // Color mapping for highlight backgrounds (red uses underline instead)
        const colorClasses = {
            yellow: 'bg-yellow-200 dark:bg-yellow-500/50',
            green: 'bg-green-200 dark:bg-green-500/50',
            blue: 'bg-blue-200 dark:bg-blue-500/50',
            pink: 'bg-pink-200 dark:bg-pink-500/50',
            orange: 'bg-orange-200 dark:bg-orange-500/50',
            purple: 'bg-purple-200 dark:bg-purple-500/50',
            cyan: 'bg-cyan-200 dark:bg-cyan-500/50',
            red: 'border-b-2 border-red-500 dark:border-red-400'
        };

        // Sort by text length (longest first) to avoid nested replacements
        const sortedHighlights = [...highlights].sort((a, b) => b.text.length - a.text.length);

        sortedHighlights.forEach(highlight => {
            const escapedText = highlight.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`(${escapedText})`, 'gi');
            const colorClass = colorClasses[highlight.color] || colorClasses.yellow;
            const targetOccurrence = highlight.occurrenceIndex || 0;
            const isUnderline = highlight.color === 'red';

            let currentOccurrence = 0;
            result = result.replace(regex, (match) => {
                if (currentOccurrence === targetOccurrence) {
                    currentOccurrence++;
                    // Use span for red underline, mark for other highlights
                    if (isUnderline) {
                        return `<span class="${colorClass} cursor-pointer" title="Your highlight" data-highlight-id="${highlight.id}">${match}</span>`;
                    }
                    return `<mark class="${colorClass} px-0.5 rounded cursor-pointer" title="Your highlight" data-highlight-id="${highlight.id}">${match}</mark>`;
                }
                currentOccurrence++;
                return match; // Don't highlight other occurrences
            });
        });

        return result;
    }, [showUserHighlights, getHighlights]);

    // Apply IAPP Glossary highlighting
    const applyIappHighlighting = useCallback((text) => {
        if (!text || !showIappTerms) return text;

        const terms = Object.keys(iappGlossary);
        // Create regex for whole words, case insensitive
        // NOTE: This simple regex replacements might affect HTML attributes if coincidentally matching. 
        // Ideally we process text nodes, but given the specific vocabulary and input, this is a reasonable trade-off.
        // We sort terms by length descending to match longest phrases first (e.g. "Artificial Intelligence" before "Intelligence")
        const sortedTerms = terms.sort((a, b) => b.length - a.length);
        const pattern = new RegExp(`\\b(${sortedTerms.join('|')})\\b(?![^<]*>)`, 'gi');

        return text.replace(pattern, (match) => {
            return `<span class="iapp-term cursor-help border-b-2 border-dotted border-violet-400 dark:border-violet-500 text-violet-700 dark:text-violet-300 transition-colors hover:bg-violet-100 dark:hover:bg-violet-900/30" data-term="${match}">${match}</span>`;
        });
    }, [showIappTerms]);


    // Helper to calculate absolute ranges for all highlights in the full text
    // This runs once per content render to resolve "Nth occurrence" to exact indices
    const getAbsoluteHighlightRanges = useCallback((fullText, type, number) => {
        const highlights = getHighlights(type, number);
        const results = highlights.map(h => {
            // Find the specific Nth occurrence of this text
            let searchIndex = 0;
            let foundIndex = -1;
            const targetOccurrence = h.occurrenceIndex ?? 0; // Default to 0 if undefined

            // Simple search for Nth occurrence
            // We use the same cleaning logic as creation if needed, but here exact string match should usually work
            // IF the highlighting creation text was strictly from DOM text.
            for (let i = 0; i <= targetOccurrence; i++) {
                foundIndex = fullText.indexOf(h.text, searchIndex);
                if (foundIndex === -1) break;
                // If this is the one we want (i equals occurrenceIndex), we stop.
                // Otherwise we advance searchIndex.
                if (i < targetOccurrence) {
                    searchIndex = foundIndex + h.text.length;
                }
            }

            if (foundIndex !== -1) {
                return { ...h, start: foundIndex, end: foundIndex + h.text.length };
            }
            return null;
        }).filter(Boolean);
        return results;
    }, [getHighlights]);

    // Function to render text segments with combined styles based on ranges
    const renderContentWithLinks = (text, type = null, number = null, globalOffset = 0, absoluteHighlights = []) => {
        if (!text) return null;

        const itemType = type || selectedItem?.type;
        const itemNumber = number || selectedItem?.number;

        // 1. Gather all ranges for this local text segment
        const ranges = [];

        // Links (Article X, Annex Y...)
        const linkPattern = /(Article \d+|Annex (?:I{1,3}|IV|V|VI{0,3}|X{0,3}I{0,3}|\d+)|Recital \d+|Chapter (?:I{1,3}|IV|V|VI{0,3}|X{0,3}I{0,3})|Section \d+)/gi;
        let match;
        while ((match = linkPattern.exec(text)) !== null) {
            ranges.push({
                start: match.index,
                end: match.index + match[0].length,
                type: 'link',
                data: match[0]
            });
        }

        // User Highlights (Projected from absolute to local)
        if (showUserHighlights) {
            absoluteHighlights.forEach(h => {
                // Check intersection: [h.start, h.end] vs [globalOffset, globalOffset + text.length]
                const localStartGlobal = Math.max(h.start, globalOffset);
                const localEndGlobal = Math.min(h.end, globalOffset + text.length);

                if (localStartGlobal < localEndGlobal) {
                    ranges.push({
                        start: localStartGlobal - globalOffset,
                        end: localEndGlobal - globalOffset,
                        type: 'highlight',
                        data: h
                    });
                }
            });
        }

        // IAPP Terms (Local search)
        if (showIappTerms) {
            // Re-use logic from applyIappHighlighting but just get ranges
            const iappTerms = Object.keys(iappGlossary);
            const pattern = new RegExp(`\\b(${iappTerms.join('|')})\\b`, 'gi');
            while ((match = pattern.exec(text)) !== null) {
                ranges.push({
                    start: match.index,
                    end: match.index + match[0].length,
                    type: 'iapp',
                    data: match[0]
                });
            }
        }

        // Semantic (Local search)
        if (semanticHighlight) {
            const semanticTerms = ['shall', 'must', 'required to', 'should', 'may'];
            // Simplified semantic logic from original function for range extraction
            // Note: Original applied different colors for different terms. We can recreate that mapping.
            const pattern = new RegExp(`\\b(${semanticTerms.join('|')})\\b`, 'gi');
            while ((match = pattern.exec(text)) !== null) {
                ranges.push({
                    start: match.index,
                    end: match.index + match[0].length,
                    type: 'semantic',
                    data: match[0]
                });
            }
        }

        // Search Highlight (for scroll-to and glow effect)
        if (activeSearchHighlight) {
            const searchPattern = new RegExp(activeSearchHighlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
            let isFirstMatch = !window._searchHighlightFound; // Track first match globally per render
            while ((match = searchPattern.exec(text)) !== null) {
                ranges.push({
                    start: match.index,
                    end: match.index + match[0].length,
                    type: 'searchHighlight',
                    data: { text: match[0], isFirst: isFirstMatch }
                });
                if (isFirstMatch) {
                    window._searchHighlightFound = true;
                    isFirstMatch = false;
                }
            }
        }

        // 2. Fragment the text based on ranges
        // Create points of interest
        const points = new Set([0, text.length]);
        ranges.forEach(r => { points.add(r.start); points.add(r.end); });
        const sortedPoints = Array.from(points).sort((a, b) => a - b);

        const segments = [];

        for (let i = 0; i < sortedPoints.length - 1; i++) {
            const start = sortedPoints[i];
            const end = sortedPoints[i + 1];
            if (start >= end) continue; // Should not happen with set

            const segmentText = text.slice(start, end);

            // Find active ranges for this segment
            const activeRanges = ranges.filter(r => r.start <= start && r.end >= end);

            // Determine styles and props
            let Wrapper = 'span';
            let props = {};
            let classes = [];

            // -- Processing Active Ranges --

            // 1. Link (Highest Priority for Tag Type)
            const linkRange = activeRanges.find(r => r.type === 'link');
            if (linkRange) {
                Wrapper = 'button';
                const part = linkRange.data;
                const articleMatch = part.match(/^Article (\d+)$/i);
                const annexMatch = part.match(/^Annex (I{1,3}|IV|V|VI{0,3}|X{0,3}I{0,3}|\d+)$/i);
                const recitalMatch = part.match(/^Recital (\d+)$/i);
                const sectionMatch = part.match(/^Section (\d+)$/i);

                if (articleMatch) {
                    props.onClick = () => navigateTo('article', parseInt(articleMatch[1]));
                    classes.push('text-blue-600 dark:text-blue-400 hover:underline font-medium');
                } else if (annexMatch) {
                    const romanMap = { 'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7, 'VIII': 8, 'IX': 9, 'X': 10, 'XI': 11, 'XII': 12, 'XIII': 13 };
                    const num = romanMap[annexMatch[1].toUpperCase()] || parseInt(annexMatch[1]);
                    props.onClick = () => navigateTo('annex', num);
                    classes.push('text-purple-600 dark:text-purple-400 hover:underline font-medium');
                } else if (recitalMatch) {
                    props.onClick = () => navigateTo('recital', parseInt(recitalMatch[1]));
                    classes.push('text-teal-600 dark:text-teal-400 hover:underline font-medium');
                } else if (sectionMatch) {
                    const sectionNum = parseInt(sectionMatch[1]);
                    // Simple navigation attempt (naive context-less, better than nothing)
                    // In real implementation we used current Chapter context. 
                    // Here we might lose that context unless passed. 
                    // For now just render as text if context not available, or attempt global nav.
                    classes.push('font-medium'); // Placeholder
                }
            } else {
                // If not a link, it's just text
                Wrapper = 'span';
            }

            // 2. Semantic
            const semanticRange = activeRanges.find(r => r.type === 'semantic');
            if (semanticRange) {
                const term = semanticRange.data.toLowerCase();
                const semanticColors = {
                    'shall': 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 border-b-2 border-emerald-500',
                    'must': 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 border-b-2 border-emerald-500',
                    'required to': 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 border-b-2 border-emerald-500',
                    'should': 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-b-2 border-dotted border-emerald-500',
                    'may': 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-b-2 border-dotted border-emerald-500'
                };
                classes.push(semanticColors[term] || '');
            }

            // 3. IAPP
            const iappRange = activeRanges.find(r => r.type === 'iapp');
            if (iappRange) {
                classes.push('iapp-term cursor-help border-b-2 border-dotted border-violet-400 dark:border-violet-500 text-violet-700 dark:text-violet-300 transition-colors hover:bg-violet-100 dark:hover:bg-violet-900/30');
                props['data-term'] = iappRange.data; // For tooltip logic
            }

            // 4. User Highlight
            // Can have multiple (nested?), usually one.
            const userHighlights = activeRanges.filter(r => r.type === 'highlight');
            if (userHighlights.length > 0) {
                // Use the last one applied or first? 
                const highlight = userHighlights[0].data;
                const colorClasses = {
                    yellow: 'bg-yellow-200 dark:bg-yellow-500/50',
                    green: 'bg-green-200 dark:bg-green-500/50',
                    blue: 'bg-blue-200 dark:bg-blue-500/50',
                    pink: 'bg-pink-200 dark:bg-pink-500/50',
                    orange: 'bg-orange-200 dark:bg-orange-500/50',
                    purple: 'bg-purple-200 dark:bg-purple-500/50',
                    cyan: 'bg-cyan-200 dark:bg-cyan-500/50',
                    red: 'border-b-2 border-red-500 dark:border-red-400'
                };
                const colorClass = colorClasses[highlight.color] || colorClasses.yellow;

                // If red (underline), it might stack with other border classes. 
                // Tailwind classes stack order depends on definition, but border-b-2 might conflict.
                // Assuming standard background highlights mainly.
                classes.push(colorClass);
                classes.push('cursor-pointer');
                props['title'] = highlight.comment ? `Comment: ${highlight.comment}` : "Your highlight";
                props['data-highlight-id'] = highlight.id;

                // Only set onClick for highlight if it's NOT a navigation button
                // For navigation buttons, preserve the navigation onClick - highlight management via sidebar
                if (Wrapper !== 'button') {
                    props.onClick = (e) => {
                        handleHighlightClick(e);
                    };
                }
                // If Wrapper === 'button', we keep the existing navigation onClick from linkRange handling
            }

            // 5. Search Highlight (glow effect for scroll-to)
            const searchHighlightRange = activeRanges.find(r => r.type === 'searchHighlight');
            if (searchHighlightRange) {
                classes.push('bg-yellow-300 dark:bg-yellow-500/70 text-slate-900 dark:text-yellow-100 px-0.5 rounded animate-pulse');
                // Mark the first occurrence for scroll-to targeting
                if (searchHighlightRange.data.isFirst) {
                    props['data-search-highlight'] = 'true';
                }
            }

            segments.push(
                <Wrapper
                    key={`${i}-${Wrapper}`}
                    className={classes.join(' ')}
                    {...props}
                >
                    {segmentText}
                </Wrapper>
            );
        }

        return segments;
    };
    // Related Recitals component with modal preview
    const RelatedRecitals = ({ recitalNumbers }) => {
        if (!recitalNumbers || recitalNumbers.length === 0) return null;
        return (
            <div className="mt-6 pt-6 border-t border-slate-200/50 dark:border-slate-700/50">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                    <BookOpen size={14} />
                    Related Recitals
                    <span className="text-xs font-normal text-slate-400">(click to preview)</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                    {recitalNumbers.map(num => (
                        <button
                            key={num}
                            onClick={() => openRecitalModal(num)}
                            className="px-3 py-1.5 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 text-xs font-medium rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors flex items-center gap-1.5"
                        >
                            <Eye size={12} className="opacity-60" />
                            ({num})
                        </button>
                    ))}
                </div>
            </div>
        );
    };

    // Bookmark Button component
    const BookmarkButton = ({ type, number }) => {
        const bookmarked = isBookmarked(type, number);
        const bookmark = getBookmark(type, number);
        const [showLabelInput, setShowLabelInput] = useState(false);
        const [newLabel, setNewLabel] = useState('');

        // Get existing labels (support both legacy single label and new labels array)
        const existingLabels = bookmark?.labels || (bookmark?.label ? [bookmark.label] : []);

        const handleAddLabel = () => {
            if (newLabel.trim()) {
                const updatedLabels = [...existingLabels, newLabel.trim()];
                updateItemLabels(`${type}-${number}`, updatedLabels, 'bookmark');
                setNewLabel('');
                setShowLabelInput(false);
            }
        };

        const handleRemoveLabel = (labelToRemove) => {
            const updatedLabels = existingLabels.filter(l => l !== labelToRemove);
            updateItemLabels(`${type}-${number}`, updatedLabels, 'bookmark');
        };

        const handleKeyDown = (e) => {
            if (e.key === 'Enter') {
                handleAddLabel();
            } else if (e.key === 'Escape') {
                setShowLabelInput(false);
                setNewLabel('');
            }
        };

        return (
            <div className="flex items-center gap-1 flex-wrap">
                <button
                    onClick={() => toggleBookmark(type, number)}
                    className={`p-1.5 rounded-lg transition-colors ${bookmarked
                        ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-500'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400'
                        }`}
                    title={bookmarked ? 'Remove bookmark' : 'Add bookmark'}
                >
                    <Star size={16} fill={bookmarked ? 'currentColor' : 'none'} />
                </button>
                {bookmarked && (
                    <div className="flex items-center gap-1 flex-wrap">
                        {/* Display existing labels as pills */}
                        {existingLabels.map((lbl, idx) => (
                            <span
                                key={idx}
                                className="inline-flex items-center gap-0.5 px-2 py-0.5 text-xs bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 rounded-full"
                            >
                                {lbl}
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleRemoveLabel(lbl); }}
                                    className="ml-0.5 hover:text-red-500"
                                    title="Remove label"
                                >
                                    <X size={10} />
                                </button>
                            </span>
                        ))}

                        {/* Add label input or button */}
                        {showLabelInput ? (
                            <div className="flex items-center gap-1">
                                <input
                                    type="text"
                                    value={newLabel}
                                    onChange={e => setNewLabel(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Label..."
                                    className="px-2 py-0.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:ring-1 focus:ring-amber-500 w-20"
                                    autoFocus
                                />
                                <button
                                    onClick={handleAddLabel}
                                    className="p-0.5 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded"
                                    title="Add label"
                                >
                                    <Check size={12} />
                                </button>
                                <button
                                    onClick={() => { setShowLabelInput(false); setNewLabel(''); }}
                                    className="p-0.5 text-slate-400 hover:text-slate-600 rounded"
                                    title="Cancel"
                                >
                                    <X size={12} />
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => setShowLabelInput(true)}
                                className="flex items-center gap-0.5 px-1.5 py-0.5 text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded border border-dashed border-amber-300 dark:border-amber-700"
                                title="Add label"
                            >
                                <Tag size={10} />
                                <Plus size={10} />
                            </button>
                        )}
                    </div>
                )}
            </div>
        );
    };

    // Inline Label Input component for highlights
    const HighlightLabelInput = ({ highlightId, existingLabels, onAddLabel }) => {
        const [showInput, setShowInput] = useState(false);
        const [newLabel, setNewLabel] = useState('');

        const handleAdd = () => {
            if (newLabel.trim() && !existingLabels.includes(newLabel.trim())) {
                onAddLabel(newLabel.trim());
                setNewLabel('');
                setShowInput(false);
            }
        };

        if (showInput) {
            return (
                <div className="flex items-center gap-0.5">
                    <input
                        type="text"
                        value={newLabel}
                        onChange={e => setNewLabel(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === 'Enter') handleAdd();
                            if (e.key === 'Escape') { setShowInput(false); setNewLabel(''); }
                        }}
                        placeholder="Label..."
                        className="px-1.5 py-0.5 text-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 w-16"
                        autoFocus
                    />
                    <button onClick={handleAdd} className="p-0.5 text-emerald-500 hover:bg-emerald-50 rounded" title="Add">
                        <Check size={10} />
                    </button>
                    <button onClick={() => { setShowInput(false); setNewLabel(''); }} className="p-0.5 text-slate-400 hover:text-slate-600 rounded" title="Cancel">
                        <X size={10} />
                    </button>
                </div>
            );
        }

        return (
            <button
                onClick={() => setShowInput(true)}
                className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded border border-dashed border-blue-300 dark:border-blue-700"
                title="Add label"
            >
                <Plus size={8} />
            </button>
        );
    };

    // Highlight Toggle Button component
    const HighlightToggle = ({ type, number }) => {
        const highlightCount = getHighlights(type, number).length;

        return (
            <button
                onClick={() => setShowUserHighlights(!showUserHighlights)}
                className={`p-1.5 rounded-lg transition-colors ${showUserHighlights && highlightCount > 0
                    ? 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-600 dark:text-yellow-400'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400'
                    }`}
                title={`${showUserHighlights ? 'Hide' : 'Show'} highlights${highlightCount > 0 ? ` (${highlightCount})` : ''}`}
            >
                <Eye size={16} />
                {highlightCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 text-white text-[10px] rounded-full flex items-center justify-center">
                        {highlightCount}
                    </span>
                )}
            </button>
        );
    };



    // Notes Section component
    const NotesSection = ({ type, number }) => {
        const existingNote = getNote(type, number);
        const [isEditing, setIsEditing] = useState(false);
        const [noteText, setNoteText] = useState(existingNote?.content || '');

        useEffect(() => {
            setNoteText(existingNote?.content || '');
        }, [existingNote]);

        const handleSave = () => {
            saveNote(type, number, noteText);
            setIsEditing(false);
        };

        return (
            <div className="mt-6 pt-6 border-t border-slate-200/50 dark:border-slate-700/50">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <MessageSquare size={14} />
                        My Notes
                    </h3>
                    {!isEditing && existingNote && (
                        <button
                            onClick={() => setIsEditing(true)}
                            className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:underline"
                        >
                            <Edit3 size={12} /> Edit
                        </button>
                    )}
                </div>

                {isEditing || !existingNote ? (
                    <div className="space-y-2">
                        <textarea
                            value={noteText}
                            onChange={e => setNoteText(e.target.value)}
                            placeholder="Add your notes here..."
                            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
                            rows={4}
                        />
                        <div className="flex gap-2 justify-end">
                            {existingNote && (
                                <button
                                    onClick={() => { setNoteText(existingNote.content); setIsEditing(false); }}
                                    className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                                >
                                    Cancel
                                </button>
                            )}
                            <button
                                onClick={handleSave}
                                className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1"
                            >
                                <Check size={12} /> Save Note
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                        <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{existingNote.content}</p>
                    </div>
                )}
            </div>
        );
    };


    // Typography Controls component for content area
    const TypographyControls = () => (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-40 flex items-center justify-center sm:justify-start gap-1 sm:gap-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-1.5 sm:p-2" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
            {/* Reading mode selector */}
            <div className="relative">
                <button
                    onClick={() => setShowReadingModeMenu(!showReadingModeMenu)}
                    className={`p-1.5 rounded-lg transition-colors ${readingMode !== 'normal'
                        ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                    title="Reading mode"
                >
                    <BookOpen size={14} />
                </button>
                {showReadingModeMenu && (
                    <div className="absolute bottom-full right-0 mb-2 w-36 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        {readingModes.map((mode) => (
                            <button
                                key={mode.id}
                                onClick={() => { setReadingMode(mode.id); setShowReadingModeMenu(false); }}
                                className={`w-full px-3 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-2 ${readingMode === mode.id ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-slate-300'
                                    }`}
                            >
                                <span>{mode.icon}</span>
                                <span>{mode.name}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700" />

            {/* Font selector */}
            <div className="relative">
                <button
                    onClick={() => setShowFontMenu(!showFontMenu)}
                    className="flex items-center gap-1.5 px-2 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                    title="Change font"
                >
                    <Type size={14} />
                    <span className="hidden sm:inline">Font</span>
                </button>
                {showFontMenu && (
                    <div className="absolute bottom-full right-0 mb-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        {fontOptions.map((font) => (
                            <button
                                key={font.name}
                                onClick={() => { setFontFamily(font.value); setShowFontMenu(false); }}
                                className={`w-full px-3 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors ${fontFamily === font.value ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                style={{ fontFamily: font.value }}
                            >
                                {font.name}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700" />

            {/* Text size controls */}
            <div className="flex items-center gap-1">
                <button
                    onClick={decreaseTextSize}
                    className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-30"
                    title="Decrease text size"
                    disabled={textScale <= 0.7}
                >
                    <Minus size={14} />
                </button>
                <button
                    onClick={resetTextSize}
                    className="px-2 py-1 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors font-medium"
                    title="Reset to default size"
                >
                    {Math.round(textScale * 100)}%
                </button>
                <button
                    onClick={increaseTextSize}
                    className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-30"
                    title="Increase text size"
                    disabled={textScale >= 1.5}
                >
                    <Plus size={14} />
                </button>
            </div>
        </div>
    );



    // Render navigation panel
    const renderNavigation = () => (
        <div className="relative h-full flex flex-col bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border-r border-slate-200/50 dark:border-slate-700/50">
            {/* Header */}
            <div className="p-3 sm:p-4 border-b border-slate-200/50 dark:border-slate-700/50 flex-shrink-0 electron-safe-area">
                <div className="flex items-center gap-1.5 sm:gap-2 mb-3 overflow-x-auto no-scrollbar sm:flex-wrap">
                    <button onClick={onBack} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors electron-no-drag" title="Back to Dashboard">
                        <Home size={18} className="text-slate-500" />
                    </button>

                    {/* Mindmaps Shortcut */}
                    {onNavigateToMindmaps && (
                        <button
                            onClick={onNavigateToMindmaps}
                            className="p-1.5 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-colors group electron-no-drag"
                            title="Go to Mindmaps"
                        >
                            <BrainCircuit size={18} className="text-slate-400 group-hover:text-violet-600 dark:group-hover:text-violet-400" />
                        </button>
                    )}

                    {/* Back/Forward Navigation */}
                    <div className="flex items-center gap-0.5 ml-1">
                        <button
                            onClick={goBack}
                            disabled={!canGoBack}
                            className={`p-1.5 rounded-lg transition-colors electron-no-drag ${canGoBack
                                ? 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                                : 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                }`}
                            title="Go back (Alt+←)"
                        >
                            <ArrowLeft size={16} />
                        </button>
                        <button
                            onClick={goForward}
                            disabled={!canGoForward}
                            className={`p-1.5 rounded-lg transition-colors electron-no-drag ${canGoForward
                                ? 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                                : 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                }`}
                            title="Go forward (Alt+→)"
                        >
                            <ArrowRight size={16} />
                        </button>
                    </div>



                    {/* Semantic Highlight Toggle */}
                    <button
                        onClick={() => setSemanticHighlight(!semanticHighlight)}
                        className={`p-1.5 rounded-lg transition-colors ml-1 ${semanticHighlight
                            ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400'
                            }`}
                        title={`Legal markup ${semanticHighlight ? 'ON' : 'OFF'} (system annotations)`}
                    >
                        <Palette size={16} />
                    </button>

                    {/* IAPP Glossary Toggle */}
                    <button
                        onClick={() => setShowIappTerms(!showIappTerms)}
                        className={`p-1.5 rounded-lg transition-colors ml-1 ${showIappTerms
                            ? 'bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-400'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400'
                            }`}
                        title={`IAPP Glossary terms ${showIappTerms ? 'ON' : 'OFF'} (dotted underline)`}
                    >
                        <GraduationCap size={16} />
                    </button>

                    <Scale size={18} className="text-blue-600 ml-auto" />
                    <h2 className="font-semibold text-slate-800 dark:text-white text-sm">EU AI Act</h2>
                </div>
                <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-8 py-2 text-sm bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 electron-no-drag"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded"
                            title="Clear search"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>

            {/* Tab buttons */}
            <div className="flex border-b border-slate-200/50 dark:border-slate-700/50 flex-shrink-0">
                {[
                    { id: 'articles', label: 'Articles', count: filteredArticles.length, icon: FileText },
                    { id: 'recitals', label: 'Recitals', count: filteredRecitals.length, icon: List },
                    { id: 'annexes', label: 'Annexes', count: filteredAnnexes.length, icon: BookOpen }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => { setActiveTab(tab.id); setShowBookmarksPanel(false); }}
                        className={`flex-1 px-2 py-3 text-base font-medium transition-colors ${activeTab === tab.id && !showBookmarksPanel
                            ? 'text-blue-600 border-b-2 border-blue-500 bg-blue-50/50 dark:bg-blue-900/20'
                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                            }`}
                    >
                        <tab.icon size={16} className="inline mr-1.5" />
                        {tab.count}
                    </button>
                ))}
                {/* Bookmarks Toggle */}
                <button
                    onClick={() => setShowBookmarksPanel(!showBookmarksPanel)}
                    className={`px-3 py-2.5 text-sm font-medium transition-colors flex items-center gap-1.5 ${showBookmarksPanel
                        ? 'text-amber-600 border-b-2 border-amber-500 bg-amber-50/50 dark:bg-amber-900/20'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    title="Favorites & Annotations"
                >
                    <BookOpen size={14} fill={annotations.bookmarks.length > 0 ? 'currentColor' : 'none'} />
                    {annotations.bookmarks.length > 0 && <span>{annotations.bookmarks.length}</span>}
                </button>
            </div>

            {/* Navigation content */}
            {
                showBookmarksPanel ? (
                    <HighlightsSidebar
                        isOpen={true}
                        onClose={() => setShowBookmarksPanel(false)}
                        annotations={annotations}
                        onNavigate={(type, number, id) => {
                            navigateTo(type, number);
                            if (id) {
                                // Small delay to ensure view switch happens
                                setTimeout(() => setPendingScrollHighlightId(id), 50);
                            }
                            // Also switch to the correct tab if needed (optional)
                            if (type === 'article') setActiveTab('articles');
                            else if (type === 'recital') setActiveTab('recitals');
                            else if (type === 'annex') setActiveTab('annexes');
                        }}
                        onRemoveHighlight={removeHighlight}
                        onToggleBookmark={toggleBookmark}
                        onUpdateLabels={updateItemLabels}
                        title="Favorites & Annotations"
                        articles={articles}
                        recitals={recitals}
                        annexes={annexes}
                    />
                ) : (
                    <div className="flex-1 overflow-y-auto p-2">
                        {activeTab === 'articles' && (
                            <div className="space-y-1">
                                {chapters.map(chapter => {
                                    const chapterArticles = filteredArticles.filter(a =>
                                        a.number >= chapter.articleRange[0] && a.number <= chapter.articleRange[1]
                                    );
                                    if (chapterArticles.length === 0) return null;
                                    const isExpanded = expandedChapters.has(chapter.romanNumeral);

                                    return (
                                        <div key={chapter.number}>
                                            <button
                                                onClick={() => toggleChapter(chapter.romanNumeral)}
                                                className="w-full flex items-center gap-2 px-2 py-3 text-left text-base font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 rounded-md"
                                            >
                                                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                <span className="text-blue-600 dark:text-blue-400">{chapter.romanNumeral}</span>
                                                <span className="flex-1 truncate opacity-70">{chapter.title}</span>
                                            </button>

                                            {isExpanded && (
                                                <div className="ml-4 space-y-0.5">
                                                    {/* If chapter has sections, group articles by section */}
                                                    {chapter.sections && chapter.sections.length > 0 ? (
                                                        chapter.sections.map(section => {
                                                            const sectionArticles = chapterArticles.filter(a =>
                                                                a.number >= section.articleRange[0] && a.number <= section.articleRange[1]
                                                            );
                                                            if (sectionArticles.length === 0) return null;
                                                            const sectionKey = `${chapter.romanNumeral}-${section.number}`;
                                                            const isSectionExpanded = expandedSections.has(sectionKey);

                                                            return (
                                                                <div key={sectionKey}>
                                                                    <button
                                                                        onClick={() => toggleSection(chapter.romanNumeral, section.number)}
                                                                        className="w-full flex items-center gap-2 px-2 py-2 text-left text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/30 rounded-md"
                                                                    >
                                                                        {isSectionExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                                                        <span className="text-indigo-500 dark:text-indigo-400">§{section.number}</span>
                                                                        <span className="flex-1 truncate opacity-80">{section.title}</span>
                                                                    </button>

                                                                    {isSectionExpanded && (
                                                                        <div className="ml-4 space-y-0.5">
                                                                            {sectionArticles.map(article => {
                                                                                const matchSnippet = searchQuery.trim() ? getMatchSnippet(article.content, searchQuery) : null;
                                                                                return (
                                                                                    <button
                                                                                        key={article.number}
                                                                                        onClick={() => { if (searchQuery.trim()) { window._searchHighlightFound = false; setActiveSearchHighlight(searchQuery.trim()); } setSelectedItem({ type: 'article', number: article.number }); }}
                                                                                        className={`w-full flex flex-col px-3 py-2 text-left text-sm rounded-md transition-colors ${selectedItem?.type === 'article' && selectedItem?.number === article.number
                                                                                            ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-medium'
                                                                                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50'
                                                                                            }`}
                                                                                    >
                                                                                        <div className="flex items-center gap-2 w-full">
                                                                                            <span className="font-medium min-w-[28px]">{article.number}</span>
                                                                                            <span className="truncate opacity-80 flex-1">{highlightMatch(article.title, searchQuery)}</span>
                                                                                            {isBookmarked('article', article.number) && (
                                                                                                <Star size={10} className="text-amber-500 flex-shrink-0" fill="currentColor" />
                                                                                            )}
                                                                                        </div>
                                                                                        {matchSnippet && (
                                                                                            <div className="ml-8 mt-1 text-xs text-slate-500 dark:text-slate-500 line-clamp-2">
                                                                                                {highlightMatch(matchSnippet, searchQuery)}
                                                                                            </div>
                                                                                        )}
                                                                                    </button>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            );
                                                        })
                                                    ) : (
                                                        /* No sections - render articles directly */
                                                        chapterArticles.map(article => {
                                                            const matchSnippet = searchQuery.trim() ? getMatchSnippet(article.content, searchQuery) : null;
                                                            return (
                                                                <button
                                                                    key={article.number}
                                                                    onClick={() => { if (searchQuery.trim()) { window._searchHighlightFound = false; setActiveSearchHighlight(searchQuery.trim()); } setSelectedItem({ type: 'article', number: article.number }); }}
                                                                    className={`w-full flex flex-col px-3 py-2 text-left text-base rounded-md transition-colors ${selectedItem?.type === 'article' && selectedItem?.number === article.number
                                                                        ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-medium'
                                                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50'
                                                                        }`}
                                                                >
                                                                    <div className="flex items-center gap-2 w-full">
                                                                        <span className="font-medium min-w-[32px]">{article.number}</span>
                                                                        <span className="truncate opacity-80 flex-1">{highlightMatch(article.title, searchQuery)}</span>
                                                                        {isBookmarked('article', article.number) && (
                                                                            <Star size={10} className="text-amber-500 flex-shrink-0" fill="currentColor" />
                                                                        )}
                                                                    </div>
                                                                    {matchSnippet && (
                                                                        <div className="ml-8 mt-1 text-xs text-slate-500 dark:text-slate-500 line-clamp-2">
                                                                            {highlightMatch(matchSnippet, searchQuery)}
                                                                        </div>
                                                                    )}
                                                                </button>
                                                            );
                                                        })
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {activeTab === 'recitals' && (
                            <div className="space-y-0.5">
                                {filteredRecitals.map(recital => {
                                    const matchSnippet = searchQuery.trim() ? getMatchSnippet(recital.content, searchQuery) : null;
                                    const displayText = matchSnippet || recital.content.slice(0, 80) + '...';
                                    return (
                                        <button
                                            key={recital.number}
                                            onClick={() => { if (searchQuery.trim()) { window._searchHighlightFound = false; setActiveSearchHighlight(searchQuery.trim()); } setSelectedItem({ type: 'recital', number: recital.number }); }}
                                            className={`w-full flex flex-col px-3 py-2.5 text-left text-base rounded-md transition-colors ${selectedItem?.type === 'recital' && selectedItem?.number === recital.number
                                                ? 'bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 font-medium'
                                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50'
                                                }`}
                                        >
                                            <div className="flex items-start gap-2 w-full">
                                                <span className="font-medium min-w-[28px]">({recital.number})</span>
                                                <span className="line-clamp-2 opacity-80 flex-1">{highlightMatch(displayText, searchQuery)}</span>
                                                {isBookmarked('recital', recital.number) && (
                                                    <Star size={10} className="text-amber-500 flex-shrink-0 mt-1" fill="currentColor" />
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {activeTab === 'annexes' && (
                            <div className="space-y-0.5">
                                {filteredAnnexes.map(annex => {
                                    const matchSnippet = searchQuery.trim() ? getMatchSnippet(annex.content, searchQuery) : null;
                                    return (
                                        <button
                                            key={annex.number}
                                            onClick={() => { if (searchQuery.trim()) { window._searchHighlightFound = false; setActiveSearchHighlight(searchQuery.trim()); } setSelectedItem({ type: 'annex', number: annex.number }); }}
                                            className={`w-full flex flex-col px-3 py-2.5 text-left text-base rounded-md transition-colors ${selectedItem?.type === 'annex' && selectedItem?.number === annex.number
                                                ? 'bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 font-medium'
                                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50'
                                                }`}
                                        >
                                            <div className="flex items-start gap-2 w-full">
                                                <span className="font-medium min-w-[24px]">{annex.number}</span>
                                                <span className="truncate opacity-80 flex-1">{highlightMatch(annex.shortTitle, searchQuery)}</span>
                                                {isBookmarked('annex', annex.number) && (
                                                    <Star size={10} className="text-amber-500 flex-shrink-0" fill="currentColor" />
                                                )}
                                            </div>
                                            {matchSnippet && (
                                                <div className="ml-6 mt-1 text-[10px] text-slate-500 dark:text-slate-500 line-clamp-2">
                                                    {highlightMatch(matchSnippet, searchQuery)}
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )
            }

            {/* Footer */}
            <div className="p-3 border-t border-slate-200/50 dark:border-slate-700/50 text-center flex-shrink-0">
                <a
                    href={euAIActMetadata.eurLexUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:underline"
                >
                    <ExternalLink size={12} />
                    View on EUR-Lex
                </a>
            </div>
            {/* Resize Handle - hidden on mobile */}
            <div
                className="hidden md:flex absolute right-0 top-0 bottom-0 w-1.5 hover:w-2 cursor-col-resize hover:bg-violet-500/50 transition-all z-50 flex-col justify-center items-center group/handle touch-none"
                onMouseDown={(e) => {
                    e.preventDefault();
                    setIsResizing(true);
                }}
            >
                <div className="w-0.5 h-8 bg-slate-300 dark:bg-slate-600 rounded-full group-hover/handle:bg-violet-400 transition-colors" />
            </div>
        </div>
    );

    // Render content panel
    const renderContent = () => {
        if (!selectedItem || !currentContent) {
            return (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl p-8 text-center">
                    <Scale size={48} className="mb-4 text-blue-500 opacity-50" />
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-white mb-2">EU AI Act Explorer</h2>
                    <p className="max-w-md text-sm leading-relaxed mb-4 opacity-80">{euAIActMetadata.title}</p>
                    <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                        <p>📜 {euAIActMetadata.totalRecitals} Recitals | 📋 {euAIActMetadata.totalArticles} Articles | 📑 {euAIActMetadata.totalAnnexes} Annexes</p>
                        <p>Adopted: {euAIActMetadata.dateOfAdoption} | Entry: {euAIActMetadata.dateOfEntry}</p>
                    </div>
                </div>
            );
        }

        // Recital content
        if (selectedItem.type === 'recital') {
            const recital = currentContent;
            const absoluteHighlights = getAbsoluteHighlightRanges(recital.content, 'recital', recital.number);

            return (
                <div className="h-full overflow-y-auto bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl">
                    {/* Sticky Header */}
                    <div className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200/50 dark:border-slate-700/50 shadow-sm electron-safe-area">
                        {/* iOS Safe Area Spacer */}
                        <div className="ios-safe-h-spacer" />

                        <div className="w-full px-4 sm:px-6 md:px-8 py-3 sm:py-4 flex gap-4 items-center justify-between">
                            <div className="flex-1 min-w-0 flex items-center gap-3">
                                <button onClick={() => setSelectedItem(null)} className="md:hidden text-sm text-slate-500 flex items-center gap-1 hover:text-slate-700 electron-no-drag">
                                    <ArrowLeft size={16} />
                                </button>
                                <span className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 text-[10px] sm:text-xs font-semibold rounded-full">
                                    <Hash size={10} className="sm:w-3 sm:h-3" />Recital ({recital.number})
                                </span>
                            </div>
                            <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                                <button
                                    onClick={() => navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#recital-${recital.number}`)}
                                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hidden sm:block rounded-lg transition-colors electron-no-drag"
                                    title="Copy link"
                                >
                                    <Link2 size={14} />
                                </button>
                                <div className="electron-no-drag"><ManualHighlightButton onHighlight={handleManualHighlight} /></div>
                                <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
                                    <button
                                        onClick={() => setShowAISummary(true)}
                                        className="p-1.5 text-violet-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/30 rounded-lg transition-colors electron-no-drag"
                                        title="AI Summarise"
                                    >
                                        <Sparkles size={16} />
                                    </button>
                                    <div className="relative electron-no-drag"><HighlightToggle type="recital" number={recital.number} /></div>
                                    <div className="electron-no-drag"><BookmarkButton type="recital" number={recital.number} /></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Content */}
                    <div ref={contentRef} className="max-w-3xl mx-auto p-4 sm:p-6 md:p-10 pt-4">
                        <div className="prose prose-sm max-w-none text-slate-700 dark:text-slate-300 leading-relaxed">
                            <p className="whitespace-pre-wrap">{renderContentWithLinks(recital.content, 'recital', recital.number, 0, absoluteHighlights)}</p>
                        </div>
                        <NotesSection type="recital" number={recital.number} />
                    </div>
                </div>
            );
        }

        // Annex content  
        if (selectedItem.type === 'annex') {
            const annex = currentContent;
            const relatedRecitals = getAnnexRelatedRecitals(annex.number);
            const absoluteHighlights = getAbsoluteHighlightRanges(annex.content, 'annex', annex.number);
            let currentOffset = 0;

            return (
                <div className="h-full overflow-y-auto bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl">
                    {/* Sticky Header */}
                    <div className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200/50 dark:border-slate-700/50 shadow-sm electron-safe-area">
                        {/* iOS Safe Area Spacer */}
                        <div className="ios-safe-h-spacer" />

                        <div className="max-w-3xl mx-auto px-4 sm:px-6 md:px-10 py-3 sm:py-4">
                            <button onClick={() => setSelectedItem(null)} className="md:hidden mb-2 text-sm text-slate-500 flex items-center gap-1 hover:text-slate-700">
                                <ArrowLeft size={16} /> Back
                            </button>
                            <span className="text-[10px] sm:text-xs text-purple-600 dark:text-purple-400 font-medium uppercase tracking-wider mb-2 block truncate">{annex.relatedArticle}</span>
                            <div className="flex items-start gap-2 sm:gap-3 flex-wrap">
                                <span className="inline-block px-2 sm:px-3 py-1 bg-purple-600 text-white text-xs sm:text-sm font-bold rounded-lg">Annex {annex.number}</span>
                                <h1 className="text-base sm:text-lg md:text-xl font-bold text-slate-800 dark:text-white flex-1 min-w-0">{annex.title}</h1>
                                <div className="flex items-center gap-0.5 sm:gap-1 flex-shrink-0">
                                    <button onClick={() => navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#annex-${annex.number}`)}
                                        className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hidden sm:block electron-no-drag" title="Copy link">
                                        <Link2 size={14} />
                                    </button>
                                    <div className="electron-no-drag"><ManualHighlightButton onHighlight={handleManualHighlight} /></div>
                                    <button
                                        onClick={() => setShowAISummary(true)}
                                        className="p-1.5 text-violet-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/30 rounded-lg transition-colors electron-no-drag"
                                        title="AI Summarise"
                                    >
                                        <Sparkles size={16} />
                                    </button>
                                    <div className="relative electron-no-drag"><HighlightToggle type="annex" number={annex.number} /></div>
                                    <div className="electron-no-drag"><BookmarkButton type="annex" number={annex.number} /></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Content */}
                    <div ref={contentRef} className="max-w-3xl mx-auto p-4 sm:p-6 md:p-10 pt-4">
                        {annex.summary && (
                            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-purple-50/50 dark:bg-purple-900/20 rounded-xl border border-purple-100 dark:border-purple-800/30">
                                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 italic">{annex.summary}</p>
                            </div>
                        )}
                        <div className="prose prose-sm max-w-none text-slate-700 dark:text-slate-300 leading-relaxed">
                            {annex.content.split('\n\n').map((para, i) => {
                                const segment = (
                                    <p key={i} className="mb-4 whitespace-pre-wrap">{renderContentWithLinks(para, 'annex', annex.number, currentOffset, absoluteHighlights)}</p>
                                );
                                currentOffset += para.length + 2;
                                return segment;
                            })}
                        </div>
                        <RelatedRecitals recitalNumbers={relatedRecitals} />
                        <NotesSection type="annex" number={annex.number} />
                    </div>
                </div>
            );
        }

        // Article content
        const article = currentContent;
        const chapter = getChapterForArticle(article.number);
        const sectionInfo = getSectionForArticle(article.number); // Get section if article belongs to one
        const relatedRecitals = getRelatedRecitals(article.number);
        const absoluteHighlights = getAbsoluteHighlightRanges(article.content, 'article', article.number);

        return (
            <div className="h-full overflow-y-auto bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl">
                {/* Sticky Header */}
                <div className="sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200/50 dark:border-slate-700/50 shadow-sm electron-safe-area">
                    {/* iOS Safe Area Spacer */}
                    <div className="ios-safe-h-spacer" />

                    <div className="w-full px-4 sm:px-6 md:px-8 py-3 sm:py-4 flex gap-4 items-start justify-between">
                        <div className="flex-1 min-w-0">
                            <button onClick={() => setSelectedItem(null)} className="md:hidden mb-2 text-sm text-slate-500 flex items-center gap-1 hover:text-slate-700 electron-no-drag">
                                <ArrowLeft size={16} /> Back
                            </button>
                            {chapter && (
                                <span className="text-[10px] sm:text-xs text-blue-600 dark:text-blue-400 font-medium uppercase tracking-wider mb-1 block truncate">
                                    Chapter {chapter.romanNumeral} — {chapter.title}
                                </span>
                            )}
                            {sectionInfo && (
                                <span className="text-[10px] sm:text-xs text-indigo-600 dark:text-indigo-400 font-medium uppercase tracking-wider mb-2 block truncate">
                                    Section {sectionInfo.section.number} — {sectionInfo.section.title}
                                </span>
                            )}
                            <div className="flex items-start gap-2 sm:gap-3 flex-wrap">
                                <span className="inline-block px-2 sm:px-3 py-1 bg-blue-600 text-white text-xs sm:text-sm font-bold rounded-lg">Article {article.number}</span>
                                <h1 className="text-base sm:text-lg md:text-xl font-bold text-slate-800 dark:text-white flex-1 min-w-0">{article.title}</h1>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 pt-1">
                            <button onClick={() => navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#article-${article.number}`)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hidden sm:block rounded-lg transition-colors electron-no-drag" title="Copy link">
                                <Link2 size={14} />
                            </button>
                            <div className="electron-no-drag"><ManualHighlightButton onHighlight={handleManualHighlight} /></div>
                            <button
                                onClick={() => setShowAISummary(true)}
                                className="p-1.5 text-violet-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/30 rounded-lg transition-colors electron-no-drag"
                                title="AI Summarise"
                            >
                                <Sparkles size={16} />
                            </button>
                            <div className="relative electron-no-drag"><HighlightToggle type="article" number={article.number} /></div>
                            <div className="electron-no-drag"><BookmarkButton type="article" number={article.number} /></div>
                        </div>
                    </div>
                </div>
                {/* Content */}
                <div ref={contentRef} className="max-w-3xl mx-auto p-6 sm:p-10 pt-4">
                    <div className="prose prose-sm max-w-none text-slate-700 dark:text-slate-300 leading-relaxed">
                        {(() => {
                            const lines = article.content.split('\n');
                            let lastAlphaItem = null;
                            let currentOffset = 0;

                            return lines.map((line, i) => {
                                const lineLength = line.length + 1;
                                const startOffset = currentOffset;
                                currentOffset += lineLength;

                                // Numbered paragraphs (1., 2., etc.) - reset context
                                if (line.match(/^\d+\./)) {
                                    lastAlphaItem = null;
                                    const match = line.match(/^(\d+\.)/);
                                    const prefix = match?.[1] || '';
                                    return (
                                        <div key={i} className="mb-4">
                                            <span className="font-semibold text-slate-800 dark:text-white">{prefix}</span>
                                            <span>{renderContentWithLinks(line.slice(prefix.length), 'article', article.number, startOffset + prefix.length, absoluteHighlights)}</span>
                                        </div>
                                    );
                                }

                                // Alphabetical items (a)-(h) - these are always main items
                                if (line.match(/^\([a-h]\)/)) {
                                    const match = line.match(/^\(([a-h])\)/);
                                    lastAlphaItem = match?.[1];
                                    const prefix = line.slice(0, 3);
                                    return (
                                        <div key={i} className="ml-4 mb-2">
                                            <span className="font-medium text-blue-600 dark:text-blue-400">{prefix}</span>
                                            <span>{renderContentWithLinks(line.slice(3), 'article', article.number, startOffset + 3, absoluteHighlights)}</span>
                                        </div>
                                    );
                                }

                                // Check for (i) - special handling needed
                                if (line.match(/^\(i\)\s/i)) {
                                    if (lastAlphaItem === null) {
                                        // No parent context - treat as main item
                                        return (
                                            <div key={i} className="ml-4 mb-2">
                                                <span className="font-medium text-blue-600 dark:text-blue-400">(i)</span>
                                                <span>{renderContentWithLinks(line.slice(3), 'article', article.number, startOffset + 3, absoluteHighlights)}</span>
                                            </div>
                                        );
                                    } else if (lastAlphaItem === 'h') {
                                        // After (h), look ahead for (ii) to determine if sub-list
                                        let hasFollowingII = false;
                                        for (let j = i + 1; j < lines.length && j < i + 10; j++) {
                                            if (/^\(ii\)\s/i.test(lines[j].trim())) {
                                                hasFollowingII = true;
                                                break;
                                            }
                                            if (/^\([a-z]\)\s/i.test(lines[j].trim()) || /^\d+\.\s/.test(lines[j].trim())) {
                                                break;
                                            }
                                        }

                                        if (hasFollowingII) {
                                            // It's a Roman numeral sub-item
                                            return <div key={i} className="ml-8 mb-1 text-slate-600 dark:text-slate-400">{renderContentWithLinks(line, 'article', article.number, startOffset, absoluteHighlights)}</div>;
                                        } else {
                                            // It's alphabetical (i) after (h)
                                            lastAlphaItem = 'i';
                                            return (
                                                <div key={i} className="ml-4 mb-2">
                                                    <span className="font-medium text-blue-600 dark:text-blue-400">(i)</span>
                                                    <span>{renderContentWithLinks(line.slice(3), 'article', article.number, startOffset + 3, absoluteHighlights)}</span>
                                                </div>
                                            );
                                        }
                                    } else {
                                        // After (a)-(g), (i) is ALWAYS a Roman numeral sub-item
                                        return <div key={i} className="ml-8 mb-1 text-slate-600 dark:text-slate-400">{renderContentWithLinks(line, 'article', article.number, startOffset, absoluteHighlights)}</div>;
                                    }
                                }

                                // Other Roman numerals (ii)-(x) - always sub-items if we have parent
                                if (line.match(/^\([ivx]+\)/i) && lastAlphaItem) {
                                    return <div key={i} className="ml-8 mb-1 text-slate-600 dark:text-slate-400">{renderContentWithLinks(line, 'article', article.number, startOffset, absoluteHighlights)}</div>;
                                }

                                // Alphabetical items (i)-(z) - main items (fallback for (i) without proper parent)
                                if (line.match(/^\([i-z]\)/)) {
                                    const match = line.match(/^\(([i-z])\)/);
                                    lastAlphaItem = match?.[1];
                                    const prefix = line.slice(0, 3);
                                    return (
                                        <div key={i} className="ml-4 mb-2">
                                            <span className="font-medium text-blue-600 dark:text-blue-400">{prefix}</span>
                                            <span>{renderContentWithLinks(line.slice(3), 'article', article.number, startOffset + 3, absoluteHighlights)}</span>
                                        </div>
                                    );
                                }

                                // Regular text paragraphs
                                if (line.trim()) {
                                    return <p key={i} className="mb-3">{renderContentWithLinks(line, 'article', article.number, startOffset, absoluteHighlights)}</p>;
                                }
                                return null;
                            });
                        })()}
                    </div>
                    <RelatedRecitals recitalNumbers={relatedRecitals} />
                    <NotesSection type="article" number={article.number} />
                </div>
            </div >
        );
    };


    return (
        <>
            <div className="flex h-full w-full overflow-hidden transition-all duration-300">
                {/* Sidebar edge toggle - hidden on mobile, visible on md+ for double-click */}
                <div
                    className={`
                        hidden md:flex
                        w-4 flex-shrink-0 cursor-pointer
                        bg-gradient-to-r from-slate-200 to-slate-100 dark:from-slate-700 dark:to-slate-800
                        hover:from-blue-200 hover:to-blue-100 dark:hover:from-blue-700 dark:hover:to-blue-800
                        transition-all duration-200 items-center justify-center
                        border-r border-slate-300 dark:border-slate-600
                        ${sidebarHidden ? 'from-blue-300 to-blue-200 dark:from-blue-600 dark:to-blue-700' : ''}
                    `}
                    onDoubleClick={() => setSidebarHidden(!sidebarHidden)}
                    title="Double-click to toggle sidebar"
                >
                    <div className="flex flex-col items-center gap-1">
                        <div className="w-1 h-1 bg-slate-400 dark:bg-slate-500 rounded-full" />
                        <div className="w-1 h-1 bg-slate-400 dark:bg-slate-500 rounded-full" />
                        <div className="w-1 h-1 bg-slate-400 dark:bg-slate-500 rounded-full" />
                    </div>
                </div>

                {/* Navigation sidebar */}
                {/* Navigation sidebar */}
                <div
                    style={window.innerWidth >= 768 ? { '--sidebar-width': `${sidebarWidth}px` } : {}}
                    className={`
                    overflow-hidden flex-shrink-0
                    ${!isResizing ? 'transition-all duration-300' : ''}
                    ${sidebarHidden ? 'w-0' : 'md:w-[var(--sidebar-width)]'}
                    ${selectedItem && !sidebarHidden ? 'hidden md:block' : ''}
                    ${!selectedItem ? 'block w-full md:w-[var(--sidebar-width)]' : ''}
                `}>
                    {!sidebarHidden && renderNavigation()}
                </div>

                {/* Content area with reading mode styles */}
                <div
                    className={`flex-1 min-w-0 ${selectedItem ? 'block' : 'hidden md:block'} transition-all duration-300 ${getReadingModeClass()}`}
                    onMouseUp={() => { }}
                    onClick={handleHighlightClick}
                    style={{
                        fontFamily: fontFamily,
                        fontSize: `${textScale}rem`,
                        ...getReadingModeStyles()
                    }}
                >
                    {renderContent()}
                </div>
            </div>

            {/* Typography Controls - only show when content is selected */}
            {selectedItem && <TypographyControls />}

            {/* Recital Preview Modal */}
            {modalRecital && (
                <RecitalModal
                    recitalNumber={modalRecital}
                    recitals={recitals}
                    onClose={() => setModalRecital(null)}
                    onOpenFull={openRecitalFull}
                />
            )}



            {/* IAPP Definition Popup */}
            {iappDefinition && (
                <div
                    className="fixed z-50 w-80 p-4 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-violet-200 dark:border-violet-800 animate-in fade-in zoom-in-95 duration-200"
                    style={{
                        left: Math.min(Math.max(iappDefinition.x, 160), window.innerWidth - 160), // Clamp to screen
                        top: iappDefinition.y,
                        transform: 'translateX(-50%)' // Center horizontally
                    }}
                    onClick={e => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="font-bold text-violet-700 dark:text-violet-400 flex items-center gap-2">
                            <GraduationCap size={16} />
                            {iappDefinition.term}
                        </h4>
                        <button
                            onClick={() => setIappDefinition(null)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                            <X size={14} />
                        </button>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-h-60 overflow-y-auto custom-scrollbar">
                        {iappDefinition.definition.replace(/\[cite:.*?\]/g, '').replace(/\[cite_start\]/g, '')}
                    </p>
                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 flex items-center gap-1">
                        Source: IAPP Glossary
                    </div>
                </div>
            )}

            {/* Click outside to close IAPP popup */}
            {iappDefinition && (
                <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIappDefinition(null)}
                />
            )}

            {/* Highlight Action Popup */}
            {highlightActionPopup && (() => {
                // Get the current highlight data
                const currentHighlight = annotations.highlights.find(h => h.id === highlightActionPopup.highlightId);
                if (!currentHighlight) return null;

                const highlightLabels = currentHighlight.labels || [];

                // Draggable popup position (use custom position if dragged, otherwise follow highlight)
                const popupX = highlightActionPopup.dragX ?? highlightActionPopup.x;
                const popupY = highlightActionPopup.dragY ?? highlightActionPopup.y;
                const isDragged = highlightActionPopup.dragX !== undefined;

                // Ref for the popup element to enable direct DOM manipulation during drag
                let popupRef = null;

                const handleDragStart = (e) => {
                    e.preventDefault();
                    e.stopPropagation();

                    const popup = e.target.closest('.highlight-action-popup');
                    if (!popup) return;

                    popupRef = popup;
                    const rect = popup.getBoundingClientRect();
                    const offsetX = e.clientX - rect.left;
                    const offsetY = e.clientY - rect.top;

                    // Remove transform for direct positioning
                    popup.style.transform = 'none';

                    const handleDrag = (moveEvent) => {
                        if (!popupRef) return;
                        const newLeft = moveEvent.clientX - offsetX;
                        const newTop = moveEvent.clientY - offsetY;
                        popupRef.style.left = `${newLeft}px`;
                        popupRef.style.top = `${newTop}px`;
                    };

                    const handleDragEnd = (upEvent) => {
                        document.removeEventListener('mousemove', handleDrag);
                        document.removeEventListener('mouseup', handleDragEnd);

                        if (popupRef) {
                            // Save final position to state
                            const finalRect = popupRef.getBoundingClientRect();
                            setHighlightActionPopup(prev => prev ? {
                                ...prev,
                                dragX: finalRect.left,
                                dragY: finalRect.top
                            } : prev);
                        }
                        popupRef = null;
                    };

                    document.addEventListener('mousemove', handleDrag);
                    document.addEventListener('mouseup', handleDragEnd);
                };

                return (
                    <div
                        className="highlight-action-popup fixed z-50 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col gap-3 w-80"
                        style={{
                            top: popupY,
                            left: popupX,
                            transform: isDragged ? 'none' : (highlightActionPopup.showBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)'),
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header with drag handle and close button */}
                        <div
                            className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700/50 cursor-move select-none"
                            onMouseDown={handleDragStart}
                        >
                            <div className="flex items-center gap-2">
                                <div className="text-slate-300 dark:text-slate-600">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="9" cy="5" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="9" cy="19" r="1" />
                                        <circle cx="15" cy="5" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="19" r="1" />
                                    </svg>
                                </div>
                                <span className="text-sm font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Highlight</span>
                            </div>
                            <button
                                onClick={() => setHighlightActionPopup(null)}
                                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                onMouseDown={(e) => e.stopPropagation()}
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Color Options */}
                        <div className="flex gap-2 justify-center py-2">
                            {[
                                { id: 'yellow', class: 'bg-yellow-300 hover:bg-yellow-400' },
                                { id: 'green', class: 'bg-green-300 hover:bg-green-400' },
                                { id: 'blue', class: 'bg-blue-300 hover:bg-blue-400' },
                                { id: 'pink', class: 'bg-pink-300 hover:bg-pink-400' },
                                { id: 'orange', class: 'bg-orange-300 hover:bg-orange-400' },
                                { id: 'purple', class: 'bg-purple-300 hover:bg-purple-400' },
                                { id: 'cyan', class: 'bg-cyan-300 hover:bg-cyan-400' },
                                { id: 'red', class: 'bg-transparent border-2 border-red-500 hover:border-red-600' }
                            ].map(c => (
                                <button
                                    key={c.id}
                                    onClick={() => updateHighlightColor(highlightActionPopup.highlightId, c.id)}
                                    className={`w-6 h-6 rounded-full ${c.class} ring-1 ring-black/5 dark:ring-white/10 transition-transform hover:scale-110 ${currentHighlight.color === c.id ? 'ring-2 ring-slate-600 dark:ring-slate-300 scale-110' : ''}`}
                                    title={`Change to ${c.id}`}
                                />
                            ))}
                        </div>

                        <div className="h-px bg-slate-100 dark:bg-slate-700" />

                        {/* Note/Comment Section */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                <MessageSquare size={12} />
                                Note
                            </label>
                            <textarea
                                defaultValue={currentHighlight.comment || ''}
                                placeholder="Add a note..."
                                onBlur={(e) => {
                                    if (e.target.value !== (currentHighlight.comment || '')) {
                                        updateHighlightComment(highlightActionPopup.highlightId, e.target.value);
                                    }
                                }}
                                className="w-full text-sm p-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                rows={3}
                            />
                        </div>

                        <div className="h-px bg-slate-100 dark:bg-slate-700" />

                        {showAISummary && selectedItem && currentContent && (
                            <AISummaryPanel
                                isOpen={showAISummary}
                                onClose={() => setShowAISummary(false)}
                                content={currentContent.content}
                                contentType={selectedItem.type}
                                contentTitle={
                                    selectedItem.type === 'article' ? `Article ${currentContent.number} - ${currentContent.title}` :
                                        selectedItem.type === 'recital' ? `Recital ${currentContent.number}` :
                                            selectedItem.type === 'annex' ? `Annex ${currentContent.number} - ${currentContent.title}` : ''
                                }
                            />
                        )}


                        {/* Labels Section */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                <Tag size={12} />
                                Labels
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                                {highlightLabels.map((lbl, idx) => (
                                    <span
                                        key={idx}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-full font-medium"
                                    >
                                        {lbl}
                                        <button
                                            onClick={() => {
                                                const updatedLabels = highlightLabels.filter(l => l !== lbl);
                                                updateItemLabels(highlightActionPopup.highlightId, updatedLabels, 'highlight');
                                            }}
                                            className="ml-0.5 hover:text-red-500 transition-colors"
                                            title="Remove label"
                                        >
                                            <X size={12} />
                                        </button>
                                    </span>
                                ))}
                                <HighlightLabelInput
                                    highlightId={highlightActionPopup.highlightId}
                                    existingLabels={highlightLabels}
                                    onAddLabel={(newLabel) => {
                                        const updatedLabels = [...highlightLabels, newLabel];
                                        updateItemLabels(highlightActionPopup.highlightId, updatedLabels, 'highlight');
                                    }}
                                />
                            </div>
                        </div>

                        <div className="h-px bg-slate-100 dark:bg-slate-700" />

                        {/* Delete Option */}
                        <button
                            onClick={() => {
                                removeHighlight(highlightActionPopup.highlightId);
                                setHighlightActionPopup(null);
                            }}
                            className="flex items-center gap-2 px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded transition-colors w-full"
                        >
                            <Trash2 size={12} />
                            Remove Highlight
                        </button>
                    </div>
                );
            })()}

            {/* AI Summary Panel */}
            {selectedItem && currentContent && (
                <AISummaryPanel
                    isOpen={showAISummary}
                    onClose={() => setShowAISummary(false)}
                    content={currentContent.content}
                    contentType={selectedItem.type}
                    contentTitle={
                        selectedItem.type === 'article' ? `Article ${currentContent.number}: ${currentContent.title}` :
                            selectedItem.type === 'recital' ? `Recital (${currentContent.number})` :
                                `Annex ${currentContent.number}: ${currentContent.title}`
                    }
                    regulationType="eu-ai-act"
                />
            )}
        </>
    );

};

const ManualHighlightButton = ({ onHighlight }) => {
    const savedRange = useRef(null);
    const [showColors, setShowColors] = useState(false);
    const colors = [
        { id: 'yellow', class: 'bg-yellow-300 hover:bg-yellow-400' },
        { id: 'green', class: 'bg-green-300 hover:bg-green-400' },
        { id: 'blue', class: 'bg-blue-300 hover:bg-blue-400' },
        { id: 'pink', class: 'bg-pink-300 hover:bg-pink-400' },
        { id: 'orange', class: 'bg-orange-300 hover:bg-orange-400' },
        { id: 'purple', class: 'bg-purple-300 hover:bg-purple-400' },
        { id: 'cyan', class: 'bg-cyan-300 hover:bg-cyan-400' },
        { id: 'red', class: 'bg-transparent border-2 border-red-500 hover:border-red-600', isUnderline: true }
    ];

    return (
        <div className="relative inline-block">
            <button
                onClick={() => setShowColors(!showColors)}
                onMouseDown={(e) => {
                    e.preventDefault();
                    const sel = window.getSelection();
                    if (sel && sel.rangeCount > 0 && sel.toString().length > 0) {
                        savedRange.current = sel.getRangeAt(0).cloneRange();
                    }
                }}
                className={`p-1 transition-colors ${showColors ? 'text-yellow-500' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                title="Highlight selected text"
            >
                <Highlighter size={14} />
            </button>

            {showColors && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 p-1.5 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 flex items-center gap-1 z-50 animate-in fade-in zoom-in-95 duration-200 electron-no-drag">
                    {colors.map(c => (
                        <button
                            key={c.id}
                            onClick={(e) => {
                                e.stopPropagation();
                                onHighlight(c.id, savedRange.current);
                                setShowColors(false);
                            }}
                            onMouseDown={(e) => e.preventDefault()}
                            className={`w-5 h-5 rounded-full ${c.class} ring-1 ring-black/5 dark:ring-white/10 transition-transform hover:scale-110 electron-no-drag`}
                            title={c.id.charAt(0).toUpperCase() + c.id.slice(1)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default EUAIActBrowser;
