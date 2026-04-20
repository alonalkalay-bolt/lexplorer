// InlineMentionPicker - Standalone @ mention picker for plain text inputs
// Works with any text input by detecting @ character and showing a popup picker

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FileText, HelpCircle, Book, Highlighter, Layers, Link2 } from 'lucide-react';
import { searchLinkableItems, getCrossLinkLabel, getLinkTypeInfo } from '../services/crossLinkService';

/**
 * CrossLinkPill - Inline display component for inserted cross-links
 */
export const CrossLinkPill = ({ uri, onClick }) => {
    const info = getLinkTypeInfo(uri);
    const label = getCrossLinkLabel(uri);

    if (!info) return <span className="text-slate-500">[invalid link]</span>;

    return (
        <button
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClick?.(uri);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-all hover:scale-105 cursor-pointer mx-0.5"
            style={{
                backgroundColor: `${info.color}20`,
                color: info.color,
                border: `1px solid ${info.color}40`,
            }}
            title={`Navigate to ${label}`}
        >
            <span>{info.icon}</span>
            <span>{label}</span>
        </button>
    );
};

/**
 * Parse text to find cross-link references and render them as pills
 */
export const renderTextWithPills = (text, onNavigate) => {
    if (!text) return null;

    // Match patterns like [[uri]] 
    const pattern = /\[\[(.*?)\]\]/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(text)) !== null) {
        // Add text before the match
        if (match.index > lastIndex) {
            parts.push(text.slice(lastIndex, match.index));
        }
        // Add the pill
        const uri = match[1];
        parts.push(
            <CrossLinkPill
                key={match.index}
                uri={uri}
                onClick={onNavigate}
            />
        );
        lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
        parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
};

/**
 * InlineMentionPicker - Shows when user types @ in a text input
 */
const InlineMentionPicker = ({
    query,
    position,
    onSelect,
    onClose,
    annotations = {}
}) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [items, setItems] = useState([]);
    const containerRef = useRef(null);

    // Search for matching items
    useEffect(() => {
        const results = searchLinkableItems(query, annotations);
        setItems(results);
        setSelectedIndex(0);
    }, [query, annotations]);

    // Group items by category
    const groupedItems = items.reduce((acc, item) => {
        const category = item.category || 'Other';
        if (!acc[category]) acc[category] = [];
        acc[category].push(item);
        return acc;
    }, {});

    // Handle keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((prev) => (prev + items.length - 1) % items.length);
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((prev) => (prev + 1) % items.length);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (items[selectedIndex]) {
                    onSelect(items[selectedIndex]);
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [items, selectedIndex, onSelect, onClose]);

    // Scroll selected item into view
    useEffect(() => {
        if (containerRef.current) {
            const selectedEl = containerRef.current.querySelector(`[data-index="${selectedIndex}"]`);
            if (selectedEl) {
                selectedEl.scrollIntoView({ block: 'nearest' });
            }
        }
    }, [selectedIndex]);

    const getCategoryIcon = (category) => {
        switch (category) {
            case 'EU AI Act': return <FileText size={12} className="text-violet-500" />;
            case 'GDPR': return <Book size={12} className="text-blue-500" />;
            case 'Quiz': return <HelpCircle size={12} className="text-emerald-500" />;
            case 'Flashcard': return <Layers size={12} className="text-pink-500" />;
            case 'Highlights': return <Highlighter size={12} className="text-amber-500" />;
            default: return <Link2 size={12} className="text-slate-400" />;
        }
    };

    if (items.length === 0) {
        return (
            <div
                className="fixed bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-4 text-center text-sm text-slate-500 dark:text-slate-400 min-w-[280px] z-[100]"
                style={{ top: position.top, left: position.left }}
            >
                No results found. Try "quiz:", "flashcard:", or "article:"
            </div>
        );
    }

    let flatIndex = 0;

    return (
        <div
            ref={containerRef}
            className="fixed bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden min-w-[320px] max-h-[350px] overflow-y-auto z-[100]"
            style={{ top: position.top, left: position.left }}
        >
            {/* Header with hint */}
            <div className="sticky top-0 bg-violet-50 dark:bg-violet-900/30 px-3 py-2 text-xs text-violet-600 dark:text-violet-300 border-b border-violet-100 dark:border-violet-800">
                <div className="flex items-center gap-2">
                    <Link2 size={14} />
                    <span className="font-medium">Insert Cross-Link</span>
                </div>
                <div className="mt-1 text-violet-500 dark:text-violet-400">
                    Type to search or use: quiz:, flashcard:, article:
                </div>
            </div>

            {Object.entries(groupedItems).map(([category, categoryItems]) => (
                <div key={category}>
                    {/* Category Header */}
                    <div className="sticky top-[52px] bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 dark:border-slate-700">
                        {getCategoryIcon(category)}
                        {category}
                        <span className="ml-auto text-slate-400">({categoryItems.length})</span>
                    </div>

                    {/* Items */}
                    {categoryItems.map((item) => {
                        const currentIndex = flatIndex++;
                        const isSelected = currentIndex === selectedIndex;

                        return (
                            <button
                                key={item.uri}
                                data-index={currentIndex}
                                onClick={() => onSelect(item)}
                                className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${isSelected
                                    ? 'bg-violet-50 dark:bg-violet-900/30'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                    }`}
                            >
                                {/* Icon */}
                                <span className="text-lg flex-shrink-0">{item.icon}</span>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className={`font-medium text-sm truncate ${isSelected
                                        ? 'text-violet-700 dark:text-violet-300'
                                        : 'text-slate-800 dark:text-slate-200'
                                        }`}>
                                        {item.label}
                                    </div>
                                    {item.subtitle && (
                                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                            {item.subtitle}
                                        </div>
                                    )}
                                </div>

                                {/* Color indicator */}
                                <div
                                    className="w-2 h-2 rounded-full flex-shrink-0"
                                    style={{ backgroundColor: item.color }}
                                />
                            </button>
                        );
                    })}
                </div>
            ))}
        </div>
    );
};

/**
 * useMentionPicker - Hook to add @ mention functionality to any text input
 * 
 * Usage:
 * const { mentionProps, MentionPickerPortal, handleInputChange } = useMentionPicker({
 *   onSelect: (item) => { insertLink(item.uri); },
 *   inputRef: myInputRef
 * });
 */
export const useMentionPicker = ({ onSelect, inputRef, onNavigate, annotations = {} }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const [mentionStart, setMentionStart] = useState(-1);

    const handleInputChange = useCallback((e, currentValue) => {
        const value = currentValue ?? e.target.value;
        const cursorPos = e.target.selectionStart;

        // Check if we should open the picker
        const textBeforeCursor = value.slice(0, cursorPos);
        const lastAtIndex = textBeforeCursor.lastIndexOf('@');

        if (lastAtIndex !== -1) {
            // Check if @ is at start or after a space
            const charBefore = lastAtIndex > 0 ? textBeforeCursor[lastAtIndex - 1] : ' ';
            if (charBefore === ' ' || charBefore === '\n' || lastAtIndex === 0) {
                const queryText = textBeforeCursor.slice(lastAtIndex + 1);
                // Don't open if there's a space after the query (mention complete)
                if (!queryText.includes(' ')) {
                    setIsOpen(true);
                    setQuery(queryText);
                    setMentionStart(lastAtIndex);

                    // Position the picker below the input
                    if (inputRef?.current) {
                        const rect = inputRef.current.getBoundingClientRect();
                        setPosition({
                            top: rect.bottom + 4,
                            left: rect.left
                        });
                    }
                    return;
                }
            }
        }

        // Close picker if no valid @ mention
        setIsOpen(false);
    }, [inputRef]);

    const handleSelect = useCallback((item) => {
        if (!inputRef?.current) return;

        const input = inputRef.current;
        const value = input.value;

        // Replace @query with [[uri]]
        const before = value.slice(0, mentionStart);
        const after = value.slice(input.selectionStart);
        const newValue = `${before}[[${item.uri}]]${after}`;

        // Update input value
        input.value = newValue;

        // Trigger change event
        const event = new Event('input', { bubbles: true });
        input.dispatchEvent(event);

        // Move cursor after the inserted link
        const newCursorPos = mentionStart + item.uri.length + 4;
        input.setSelectionRange(newCursorPos, newCursorPos);
        input.focus();

        setIsOpen(false);
        onSelect?.(item);
    }, [inputRef, mentionStart, onSelect]);

    const handleClose = useCallback(() => {
        setIsOpen(false);
    }, []);

    const MentionPickerPortal = isOpen ? (
        <InlineMentionPicker
            query={query}
            position={position}
            onSelect={handleSelect}
            onClose={handleClose}
            annotations={annotations}
        />
    ) : null;

    return {
        isOpen,
        handleInputChange,
        MentionPickerPortal,
        close: handleClose,
    };
};

export default InlineMentionPicker;
