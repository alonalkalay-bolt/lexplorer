// MentionPicker - Dropdown UI for @ mention search
// Shows when user types @ in NotesEditor

import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { FileText, HelpCircle, Book, Highlighter, Layers } from 'lucide-react';

const MentionPicker = forwardRef(({ items, command }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const containerRef = useRef(null);

    // Group items by category
    const groupedItems = items.reduce((acc, item) => {
        const category = item.category || 'Other';
        if (!acc[category]) acc[category] = [];
        acc[category].push(item);
        return acc;
    }, {});

    const selectItem = (index) => {
        const item = items[index];
        if (item) {
            command(item);
        }
    };

    const upHandler = () => {
        setSelectedIndex((selectedIndex + items.length - 1) % items.length);
    };

    const downHandler = () => {
        setSelectedIndex((selectedIndex + 1) % items.length);
    };

    const enterHandler = () => {
        selectItem(selectedIndex);
    };

    useEffect(() => {
        setSelectedIndex(0);
    }, [items]);

    useImperativeHandle(ref, () => ({
        onKeyDown: ({ event }) => {
            if (event.key === 'ArrowUp') {
                upHandler();
                return true;
            }
            if (event.key === 'ArrowDown') {
                downHandler();
                return true;
            }
            if (event.key === 'Enter') {
                enterHandler();
                return true;
            }
            return false;
        },
    }));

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
            default: return null;
        }
    };

    if (items.length === 0) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-4 text-center text-sm text-slate-500 dark:text-slate-400 min-w-[280px]">
                No results found
            </div>
        );
    }

    let flatIndex = 0;

    return (
        <div
            ref={containerRef}
            className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden min-w-[320px] max-h-[400px] overflow-y-auto"
        >
            {Object.entries(groupedItems).map(([category, categoryItems]) => (
                <div key={category}>
                    {/* Category Header */}
                    <div className="sticky top-0 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 dark:border-slate-700">
                        {getCategoryIcon(category)}
                        {category}
                    </div>

                    {/* Items */}
                    {categoryItems.map((item) => {
                        const currentIndex = flatIndex++;
                        const isSelected = currentIndex === selectedIndex;

                        return (
                            <button
                                key={item.uri}
                                data-index={currentIndex}
                                onClick={() => selectItem(currentIndex)}
                                className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${isSelected
                                        ? 'bg-violet-50 dark:bg-violet-900/30'
                                        : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                    }`}
                            >
                                {/* Icon */}
                                <span
                                    className="text-lg flex-shrink-0"
                                    style={{ filter: 'grayscale(0)' }}
                                >
                                    {item.icon}
                                </span>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div
                                        className={`font-medium text-sm truncate ${isSelected
                                                ? 'text-violet-700 dark:text-violet-300'
                                                : 'text-slate-800 dark:text-slate-200'
                                            }`}
                                    >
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
});

MentionPicker.displayName = 'MentionPicker';

export default MentionPicker;
