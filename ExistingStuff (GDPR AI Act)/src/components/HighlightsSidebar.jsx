import React, { useState, useMemo } from 'react';
import {
    BookOpen,
    ArrowLeft,
    Star,
    Highlighter,
    Trash2,
    X,
    Filter,
    ChevronRight,
    Search,
    FileText,
    Scroll,
    Paperclip,
    Clock,
    Tag,
    MoreHorizontal
} from 'lucide-react';

const HighlightsSidebar = ({
    isOpen,
    onClose,
    annotations = { bookmarks: [], highlights: [], notes: [] },
    onNavigate,
    onRemoveHighlight,
    onToggleBookmark,
    onUpdateLabels,
    title = "Favorites & Annotations",
    articles = [],
    recitals = [],
    annexes = []
}) => {
    const [primaryFilter, setPrimaryFilter] = useState('bookmarks');
    const [subFilter, setSubFilter] = useState('all');
    const [labelFilter, setLabelFilter] = useState('all');
    const [timeFilter, setTimeFilter] = useState('all'); // 'all' or 'recent' (last 12 hours)
    const [searchQuery, setSearchQuery] = useState('');
    const [editingLabels, setEditingLabels] = useState(null); // { id, type, currentLabels: [] }

    // --- Helpers ---
    const getItemTitle = (type, number) => {
        if (type === 'article') {
            const article = articles.find(a => a.number === number || a.articleId === number);
            return { title: `Article ${number}`, subtitle: article?.title || article?.heading || '' };
        } else if (type === 'recital') {
            return { title: `Recital ${number}`, subtitle: '' };
        } else if (type === 'annex') {
            const annex = annexes.find(a => a.number === number || a.annexId === number);
            return { title: `Annex ${number}`, subtitle: annex?.title || annex?.shortTitle || '' };
        }
        return { title: `${type} ${number}`, subtitle: '' };
    };

    const getIconForType = (type) => {
        switch (type) {
            case 'article': return FileText;
            case 'recital': return Scroll;
            case 'annex': return Paperclip;
            default: return FileText;
        }
    };

    // --- Data Processing ---
    const { processedItems, uniqueLabels } = useMemo(() => {
        const items = [];
        const labelSet = new Set();

        // First, collect ALL labels from ALL items (regardless of filter)
        // This ensures the Labels tab always shows all available labels
        annotations.bookmarks.forEach(b => {
            const bLabels = b.labels || (b.label ? [b.label] : []);
            bLabels.forEach(l => labelSet.add(l));
        });
        annotations.highlights.forEach(h => {
            const hLabels = h.labels || [];
            hLabels.forEach(l => labelSet.add(l));
        });

        // Helper to check sub-filter
        const matchesSubFilter = (type) => {
            if (subFilter === 'all') return true;
            return type === subFilter;
        };

        // 1. Process Bookmarks (Only if Primary Filter is 'bookmarks')
        if (primaryFilter === 'bookmarks') {
            annotations.bookmarks.forEach(b => {
                // Check Sub-Filter
                if (!matchesSubFilter(b.type)) return;

                const info = getItemTitle(b.type, b.number);
                // Ensure labels are array
                const bLabels = b.labels || (b.label ? [b.label] : []);
                bLabels.forEach(l => labelSet.add(l)); // Collect unique labels
                const fullText = `${info.title} ${info.subtitle} ${bLabels.join(' ')}`.toLowerCase();

                if (searchQuery && !fullText.includes(searchQuery.toLowerCase())) return;

                // Find associated note
                const note = annotations.notes.find(n => n.type === b.type && n.number === b.number);

                items.push({
                    id: `bookmark-${b.type}-${b.number}`,
                    type: 'bookmark',
                    targetType: b.type,
                    targetNumber: b.number,
                    title: info.title,
                    subtitle: info.subtitle,
                    labels: bLabels,
                    label: b.label, // Legacy support
                    note: note?.content,
                    date: b.addedAt || 0
                });
            });
        }

        // 2. Process Highlights (If Primary is 'highlights' OR 'notes')
        if (primaryFilter === 'highlights' || primaryFilter === 'notes') {
            annotations.highlights.forEach(h => {
                // Check Sub-Filter
                if (!matchesSubFilter(h.type)) return;

                // For 'notes' filter, strictly require a comment
                if (primaryFilter === 'notes' && !h.comment) return;

                if (searchQuery && !h.text.toLowerCase().includes(searchQuery.toLowerCase())) return;

                const hLabels = h.labels || [];
                hLabels.forEach(l => labelSet.add(l)); // Collect unique labels

                items.push({
                    id: h.id,
                    type: 'highlight',
                    targetType: h.type,
                    targetNumber: h.number,
                    text: h.text,
                    color: h.color,
                    labels: hLabels,
                    comment: h.comment,
                    date: h.addedAt
                });
            });
        }

        // 3. Process Labels View (If Primary is 'labels' AND filtering by specific label)
        if (primaryFilter === 'labels' && labelFilter !== 'all') {
            // Include Bookmarks
            annotations.bookmarks.forEach(b => {
                const bLabels = b.labels || (b.label ? [b.label] : []);
                if (bLabels.includes(labelFilter)) {
                    if (searchQuery) {
                        const info = getItemTitle(b.type, b.number);
                        const fullText = `${info.title} ${info.subtitle} ${bLabels.join(' ')}`.toLowerCase();
                        if (!fullText.includes(searchQuery.toLowerCase())) return;
                    }

                    const info = getItemTitle(b.type, b.number);
                    const note = annotations.notes.find(n => n.type === b.type && n.number === b.number);

                    items.push({
                        id: `bookmark-${b.type}-${b.number}`,
                        type: 'bookmark',
                        targetType: b.type,
                        targetNumber: b.number,
                        title: info.title,
                        subtitle: info.subtitle,
                        labels: bLabels,
                        note: note?.content,
                        date: b.addedAt || 0
                    });
                }
            });

            // Include Highlights
            annotations.highlights.forEach(h => {
                const hLabels = h.labels || [];
                if (hLabels.includes(labelFilter)) {
                    if (searchQuery && !h.text.toLowerCase().includes(searchQuery.toLowerCase())) return;

                    items.push({
                        id: h.id,
                        type: 'highlight',
                        targetType: h.type,
                        targetNumber: h.number,
                        text: h.text,
                        color: h.color,
                        labels: hLabels,
                        comment: h.comment,
                        date: h.addedAt
                    });
                }
            });
        }

        // Sort by date descending (newest first)
        const sortedItems = items.sort((a, b) => {
            const dateA = new Date(a.date || 0);
            const dateB = new Date(b.date || 0);
            return dateB - dateA;
        });

        // Apply time filter (Most Recent = last 12 hours)
        const twelveHoursAgo = Date.now() - (12 * 60 * 60 * 1000);
        const filteredByTime = timeFilter === 'recent'
            ? sortedItems.filter(item => {
                const itemDate = new Date(item.date || 0).getTime();
                return itemDate >= twelveHoursAgo;
            })
            : sortedItems;

        return { processedItems: filteredByTime, uniqueLabels: Array.from(labelSet).sort() };

    }, [annotations, primaryFilter, subFilter, timeFilter, labelFilter, searchQuery, articles, recitals, annexes]);


    if (!isOpen) return null;

    return (
        <div className="h-full w-full flex flex-col bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex-shrink-0">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                        <BookOpen size={20} className="text-violet-600 dark:text-violet-400" />
                        {title}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Search */}
                <div className="relative mb-3">
                    <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 text-base bg-slate-100 dark:bg-slate-900 border-none rounded-md focus:ring-1 focus:ring-violet-500 text-slate-700 dark:text-slate-200 placeholder-slate-400"
                    />
                </div>

                <div className="flex flex-col gap-2 pb-1">
                    {/* Primary Filters */}
                    <div className="flex gap-1 overflow-x-auto no-scrollbar -mx-4 px-4">
                        {[
                            { id: 'bookmarks', label: 'Bookmarks', icon: Star },
                            { id: 'notes', label: 'Notes', icon: FileText },
                            { id: 'highlights', label: 'Highlights', icon: Highlighter },
                            { id: 'labels', label: 'Labels', icon: Tag }
                        ].map(f => {
                            const Icon = f.icon;
                            return (
                                <button
                                    key={f.id}
                                    onClick={() => setPrimaryFilter(f.id)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors border ${primaryFilter === f.id
                                        ? 'bg-violet-100 border-violet-200 text-violet-700 dark:bg-violet-900/40 dark:border-violet-700 dark:text-violet-300'
                                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 dark:text-slate-400'
                                        }`}
                                >
                                    <Icon size={12} />
                                    {f.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Sub Filters - Only show when not in Labels view */}
                    {primaryFilter !== 'labels' && (
                        <div className="flex gap-1 overflow-x-auto no-scrollbar -mx-4 px-4">
                            {[
                                { id: 'all', label: 'All Types' },
                                { id: 'article', label: 'Articles' },
                                { id: 'recital', label: 'Recitals' },
                                { id: 'annex', label: 'Annexes' }
                            ].map(f => (
                                <button
                                    key={f.id}
                                    onClick={() => setSubFilter(f.id)}
                                    className={`px-2.5 py-1 text-xs font-medium rounded-full whitespace-nowrap transition-colors ${subFilter === f.id
                                        ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                                        : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-500'
                                        }`}
                                >
                                    {f.label}
                                </button>
                            ))}

                            {/* Most Recent Toggle */}
                            <button
                                onClick={() => setTimeFilter(timeFilter === 'recent' ? 'all' : 'recent')}
                                className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full whitespace-nowrap transition-colors ${timeFilter === 'recent'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                                    : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-500'
                                    }`}
                            >
                                <Clock size={10} />
                                Recent
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* List Content */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {/* Active Label Header */}
                {primaryFilter === 'labels' && labelFilter !== 'all' && (
                    <div className="flex items-center gap-2 px-2 py-2 mb-2 bg-indigo-50/50 dark:bg-slate-800/50 rounded-lg border border-indigo-100 dark:border-slate-700">
                        <button
                            onClick={() => setLabelFilter('all')}
                            className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded-md text-slate-500 hover:text-indigo-600 transition-colors"
                            title="Back to all labels"
                        >
                            <ArrowLeft size={16} />
                        </button>
                        <Tag size={14} className="text-indigo-500" />
                        <span className="text-base font-semibold text-indigo-700 dark:text-indigo-300">{labelFilter}</span>
                        <span className="text-sm text-slate-400 ml-auto">
                            {processedItems.length} items
                        </span>
                    </div>
                )}

                {/* Labels Cloud View */}
                {primaryFilter === 'labels' && labelFilter === 'all' ? (
                    <div className="space-y-2 p-2">
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                            Click a label to filter items
                        </p>
                        {uniqueLabels.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 p-8 text-center">
                                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                                    <Tag className="opacity-50" />
                                </div>
                                <p className="text-base">No labels yet</p>
                                <p className="text-sm opacity-70 mt-1">Add labels to your bookmarks or highlights</p>
                            </div>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {uniqueLabels.map(label => {
                                    // Count items with this label
                                    const count = [...annotations.bookmarks, ...annotations.highlights].filter(item => {
                                        const itemLabels = item.labels || (item.label ? [item.label] : []);
                                        return itemLabels.includes(label);
                                    }).length;

                                    return (
                                        <button
                                            key={label}
                                            onClick={() => {
                                                setLabelFilter(labelFilter === label ? 'all' : label);
                                            }}
                                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${labelFilter === label
                                                ? 'bg-indigo-100 border-indigo-200 text-indigo-700 dark:bg-indigo-900/40 dark:border-indigo-700 dark:text-indigo-300'
                                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-200 dark:hover:border-indigo-700'
                                                }`}
                                        >
                                            <Tag size={14} />
                                            <span className="text-base font-medium">{label}</span>
                                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                                                {count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ) : processedItems.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 p-8 text-center">
                        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                            {primaryFilter === 'highlights' ? <Highlighter className="opacity-50" /> : <Star className="opacity-50" />}
                        </div>
                        <p className="text-base">No items found</p>
                        <p className="text-sm opacity-70 mt-1">
                            {timeFilter === 'recent' ? 'No items from the last 12 hours. Try removing the Recent filter.' : 'Try adjusting filters or adding some content.'}
                        </p>
                    </div>
                ) : (
                    processedItems.map(item => (
                        <div
                            key={item.id}
                            onClick={() => onNavigate(item.targetType, item.targetNumber, item.type === 'highlight' ? item.id : null)}
                            className="group flex gap-3 p-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-100 dark:hover:border-slate-700 cursor-pointer transition-all"
                        >
                            {/* Icon Column */}
                            <div className="flex-shrink-0 pt-0.5">
                                {item.type === 'bookmark' ? (
                                    <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                                        {React.createElement(getIconForType(item.targetType), { size: 16 })}
                                    </div>
                                ) : (
                                    <div
                                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                                        style={{ backgroundColor: `${item.color || 'yellow'}20` }}
                                    >
                                        <Highlighter size={16} style={{ color: item.color || '#eab308' }} />
                                    </div>
                                )}
                            </div>

                            {/* Content Column */}
                            <div className="flex-1 min-w-0">
                                {/* Header Row */}
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                        {item.type === 'bookmark' ? (
                                            <>
                                                <h4 className="text-base font-semibold text-slate-800 dark:text-slate-200 truncate">
                                                    {item.title}
                                                </h4>
                                                {item.subtitle && (
                                                    <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                                        {item.subtitle}
                                                    </p>
                                                )}
                                            </>
                                        ) : (
                                            <div className="text-sm text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed" style={{ wordBreak: 'break-word' }}>
                                                <span className="font-semibold text-slate-400 text-xs uppercase tracking-wider mr-1.5 align-middle">
                                                    {item.targetType === 'article' ? 'ART' : item.targetType.substr(0, 3).toUpperCase()} {item.targetNumber}
                                                </span>
                                                {item.text}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Metadata / Notes Row */}
                                <div className="mt-1.5 flex items-center gap-2 text-sm text-slate-400">
                                    {/* Date */}
                                    {item.date && (
                                        <span className="flex items-center gap-1 opacity-70">
                                            <Clock size={10} />
                                            {new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                        </span>
                                    )}

                                    {/* Additional info pills */}
                                    {item.labels && item.labels.length > 0 && (
                                        <div className="flex gap-1 overflow-x-auto scrollbar-hide">
                                            {item.labels.map(l => (
                                                <span key={l} className="px-1.5 py-0.5 rounded text-xs bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300 whitespace-nowrap">
                                                    {l}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Comment/Note Preview */}
                                {(item.note || item.comment) && (
                                    <div className="mt-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 text-sm text-slate-600 dark:text-slate-400 italic border border-slate-100 dark:border-slate-800">
                                        "{item.note || item.comment}"
                                    </div>
                                )}
                            </div>

                            {/* Hover Actions */}
                            <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingLabels({ id: item.id, type: item.type, currentLabels: item.labels || [] });
                                    }}
                                    className="p-1.5 rounded hover:bg-indigo-100 hover:text-indigo-600 text-slate-300 transition-colors"
                                    title="Edit Labels"
                                >
                                    <Tag size={14} />
                                </button>
                                {item.type === 'highlight' && (
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onRemoveHighlight(item.id); }}
                                        className="p-1.5 rounded hover:bg-rose-100 hover:text-rose-600 text-slate-300 transition-colors"
                                        title="Delete Highlight"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                )}
                                {item.type === 'bookmark' && (
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onToggleBookmark(item.targetType, item.targetNumber); }}
                                        className="p-1.5 rounded hover:bg-rose-100 hover:text-rose-600 text-slate-300 transition-colors"
                                        title="Remove Bookmark"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Label Editor Popup */}
            {editingLabels && (
                <div
                    className="absolute inset-0 z-50 bg-black/5 backdrop-blur-[1px] flex items-center justify-center p-4"
                    onClick={() => setEditingLabels(null)}
                >
                    <div
                        className="w-full max-w-xs bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 p-4 animate-in fade-in zoom-in-95 duration-200"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Manage Labels</h4>
                            <button onClick={() => setEditingLabels(null)} className="text-slate-400 hover:text-slate-600"><X size={14} /></button>
                        </div>

                        {/* Input */}
                        <div className="relative mb-3">
                            <div className="flex items-center gap-1 p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
                                <Tag size={14} className="text-slate-400 ml-1" />
                                <input
                                    type="text"
                                    placeholder="Add a label..."
                                    className="flex-1 bg-transparent border-none text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none min-w-0"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            const val = e.target.value.trim();
                                            if (val && !editingLabels.currentLabels.includes(val)) {
                                                const newLabels = [...editingLabels.currentLabels, val];
                                                onUpdateLabels(editingLabels.id, newLabels, editingLabels.type);
                                                // Optimistic update
                                                setEditingLabels(prev => ({ ...prev, currentLabels: newLabels }));
                                                e.target.value = '';
                                            }
                                        }
                                    }}
                                />
                            </div>
                        </div>

                        {/* Active Labels */}
                        <div className="flex flex-wrap gap-1.5 mb-4 max-h-24 overflow-y-auto custom-scrollbar">
                            {editingLabels.currentLabels.length === 0 && (
                                <p className="w-full text-center text-[10px] text-slate-400 italic py-2">No labels yet</p>
                            )}
                            {editingLabels.currentLabels.map(l => (
                                <span key={l} className="flex items-center gap-1 px-2 py-1 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 text-[10px] border border-indigo-100 dark:border-indigo-800">
                                    {l}
                                    <button
                                        onClick={() => {
                                            const newLabels = editingLabels.currentLabels.filter(x => x !== l);
                                            onUpdateLabels(editingLabels.id, newLabels, editingLabels.type);
                                            setEditingLabels(prev => ({ ...prev, currentLabels: newLabels }));
                                        }}
                                        className="hover:text-indigo-900 dark:hover:text-white"
                                    >
                                        <X size={10} />
                                    </button>
                                </span>
                            ))}
                        </div>

                        {/* Existing Suggestions */}
                        {uniqueLabels.length > 0 && (
                            <div>
                                <p className="text-[10px] font-medium text-slate-400 mb-2 uppercase tracking-wider">Suggestions</p>
                                <div className="flex flex-wrap gap-1">
                                    {uniqueLabels.filter(l => !editingLabels.currentLabels.includes(l)).map(l => (
                                        <button
                                            key={l}
                                            onClick={() => {
                                                const newLabels = [...editingLabels.currentLabels, l];
                                                onUpdateLabels(editingLabels.id, newLabels, editingLabels.type);
                                                setEditingLabels(prev => ({ ...prev, currentLabels: newLabels }));
                                            }}
                                            className="px-2 py-1 rounded border border-slate-100 dark:border-slate-700 text-slate-500 hover:border-indigo-200 hover:text-indigo-600 dark:hover:border-indigo-800 dark:hover:text-indigo-300 text-[10px] transition-colors"
                                        >
                                            {l}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )
            }
        </div >
    );
};

export default HighlightsSidebar;
