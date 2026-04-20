import React, { useState, useEffect } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import * as Popover from '@radix-ui/react-popover';
import * as Slider from '@radix-ui/react-slider';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import * as Tooltip from '@radix-ui/react-tooltip';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
    Palette,
    X,
    Check, // Ensure Check is imported
    Layout,
    Type,
    MousePointer2,
    Grid,
    AlignLeft,
    AlignCenter,
    AlignRight,
    Bold,
    Italic,
    Underline,
    Minus,
    Square,
    Circle,
    Hexagon,
    Diamond,
    Cloud,
    MoreHorizontal,
    ArrowRight,
    ChevronDown,
    Maximize2
} from 'lucide-react';

// Utility for merging tailwind classes
function cn(...inputs) {
    return twMerge(clsx(inputs));
}

// ------------------------------------------------------------------
// CONSTANTS & PRESETS
// ------------------------------------------------------------------

const PRESETS = [
    { id: 'default', label: 'Default', style: { shape: 'rounded', colorIndex: 0, borderWidth: 2, borderStyle: 'solid' } },
    { id: 'primary', label: 'Action', style: { shape: 'pill', colorIndex: 8, borderWidth: 0, textColorIndex: 11, fontWeight: 'bold' } }, // Cyan/Blue
    { id: 'success', label: 'Done', style: { shape: 'rounded', colorIndex: 6, borderWidth: 0, textColorIndex: 11 } }, // Green
    { id: 'danger', label: 'Risk', style: { shape: 'diamond', colorIndex: 0, borderWidth: 2, borderColorIndex: 0 } }, // Red outline
    { id: 'muted', label: 'Note', style: { shape: 'rectangle', colorIndex: 12, borderWidth: 1, borderStyle: 'dashed' } }, // Gray
];

const SHAPES = [
    { id: 'rounded', label: 'Rounded', icon: Square, className: 'rounded-xl' },
    { id: 'pill', label: 'Pill', icon: Circle, className: 'rounded-full scale-x-125' },
    { id: 'rectangle', label: 'Rectangle', icon: Square, className: 'rounded-sm' },
    { id: 'diamond', label: 'Diamond', icon: Diamond, className: 'scale-110' },
    { id: 'hexagon', label: 'Hexagon', icon: Hexagon, className: 'scale-110' },
    { id: 'cloud', label: 'Cloud', icon: Cloud, className: 'scale-110' },
    { id: 'line', label: 'Line', icon: Minus, className: '' },
];

const BORDER_STYLES = [
    { id: 'solid', label: 'Solid', preview: 'border-solid' },
    { id: 'dashed', label: 'Dashed', preview: 'border-dashed' },
    { id: 'dotted', label: 'Dotted', preview: 'border-dotted' },
    { id: 'double', label: 'Double', preview: 'border-double' },
];

const VARIANTS = [
    { id: 'filled', label: 'Filled', icon: <div className="w-3 h-3 bg-current rounded-sm" /> },
    { id: 'outlined', label: 'Outlined', icon: <div className="w-3 h-3 border-2 border-current rounded-sm" /> },
    { id: 'ghost', label: 'Ghost', icon: <div className="w-3 h-3 border border-dashed border-current rounded-sm" /> },
];

const CONNECTORS = [
    { id: 'bezier', label: 'Bezier', icon: '∿' },
    { id: 'straight', label: 'Straight', icon: '╱' },
    { id: 'step', label: 'Step', icon: '┕' },
];

// Unified Color Palette (Radix-like scalable colors)
// Using standard Tailwind colors for consistency with the rest of the app
const COLORS = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6',
    '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
    '#f43f5e', '#64748b', '#94a3b8', '#ffffff', '#000000'
];

// ------------------------------------------------------------------
// SUB-COMPONENTS
// ------------------------------------------------------------------

const Section = ({ title, children, className }) => (
    <div className={cn("space-y-3 py-2", className)}>
        {title && <h3 className="text-[10px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500 mb-1 px-1">{title}</h3>}
        {children}
    </div>
);

// Color Grid Picker
const ColorGrid = ({ selected, onSelect, colors = COLORS }) => (
    <div className="grid grid-cols-7 gap-1.5">
        {colors.map((color) => (
            <button
                key={color}
                onClick={() => onSelect(color)}
                className={cn(
                    "w-6 h-6 rounded-full border border-slate-200 dark:border-slate-700 transition-all hover:scale-110 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1",
                    selected === color && "ring-2 ring-slate-900 dark:ring-white ring-offset-1 dark:ring-offset-slate-900 scale-110 shadow-sm"
                )}
                style={{ backgroundColor: color }}
                title={color}
            />
        ))}
        {/* Custom Color Input Trigger (Simplification: uses native input for now) */}
        <div className="relative w-6 h-6 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-conic-gradient">
            <input
                type="color"
                value={selected && selected.startsWith('#') ? selected : '#000000'}
                onChange={(e) => onSelect(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 opacity-80 pointer-events-none" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-white font-bold text-[10px]">+</div>
        </div>
    </div>
);

// Visual Shape Selector
const ShapeSelector = ({ value, onChange }) => (
    <div className="grid grid-cols-4 gap-2">
        {SHAPES.map((shape) => {
            const Icon = shape.icon;
            return (
                <button
                    key={shape.id}
                    onClick={() => onChange(shape.id)}
                    className={cn(
                        "flex flex-col items-center justify-center p-2 rounded-lg border transition-all text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
                        value === shape.id
                            ? "border-violet-500 bg-violet-50/50 text-violet-600 dark:bg-violet-900/20 dark:text-violet-300 ring-1 ring-violet-500"
                            : "border-slate-200 dark:border-slate-700"
                    )}
                    title={shape.label}
                >
                    <Icon size={18} className={cn("mb-1", value === shape.id && "stroke-2")} />
                    <span className="text-[9px] font-medium">{shape.label}</span>
                </button>
            );
        })}
    </div>
);

// Styled Slider
const SliderControl = ({ value, onChange, min, max, step = 1, label, unit }) => (
    <div className="flex items-center gap-3">
        {label && <span className="text-xs text-slate-500 w-16">{label}</span>}
        <Slider.Root
            className="relative flex items-center select-none touch-none w-full h-5"
            value={[value]}
            onValueChange={([v]) => onChange(v)}
            min={min}
            max={max}
            step={step}
        >
            <Slider.Track className="bg-slate-200 dark:bg-slate-700 relative grow rounded-full h-[3px]">
                <Slider.Range className="absolute bg-violet-500 rounded-full h-full" />
            </Slider.Track>
            <Slider.Thumb
                className="block w-4 h-4 bg-white border border-slate-200 shadow-md rounded-full hover:scale-110 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:ring-offset-2 transition-transform"
                aria-label={label}
            />
        </Slider.Root>
        <div className="min-w-[32px] text-right text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
            {value}{unit}
        </div>
    </div>
);

// Toggle Group wrapper
const ToggleControl = ({ value, onChange, options, type = "single" }) => (
    <ToggleGroup.Root
        type={type}
        value={value}
        onValueChange={(val) => {
            if (val) onChange(val);
        }}
        className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
    >
        {options.map((option) => (
            <ToggleGroup.Item
                key={option.value}
                value={option.value}
                aria-label={option.label}
                className={cn(
                    "flex-1 flex items-center justify-center p-1.5 rounded-md transition-all text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-400",
                    (type === 'multiple' ? value.includes(option.value) : value === option.value)
                        ? "bg-white dark:bg-slate-600 text-violet-600 dark:text-violet-300 shadow-sm"
                        : "hover:bg-slate-200/50 dark:hover:bg-slate-700"
                )}
                title={option.label}
            >
                {option.icon}
            </ToggleGroup.Item>
        ))}
    </ToggleGroup.Root>
);

// ------------------------------------------------------------------
// MAIN COMPONENT
// ------------------------------------------------------------------

const FormatSidebar = ({
    isOpen,
    onToggle,
    selectedNodes = [],
    onUpdateNode,
    theme,
    themes,
    onThemeChange,
}) => {
    const [activeTab, setActiveTab] = useState('item');

    // Derived State
    const hasSelection = selectedNodes.length > 0;
    const firstNode = selectedNodes[0];
    const nodeStyle = firstNode?.data?.style || {};
    const edgeStyle = firstNode?.data?.edgeStyle || {};

    // Auto-switch tabs based on selection
    useEffect(() => {
        if (hasSelection) {
            setActiveTab('item');
        } else {
            setActiveTab('map');
        }
    }, [hasSelection]);

    // Helpers to apply styles
    const applyToSelection = (updates) => {
        selectedNodes.forEach(node => {
            const currentStyle = node.data?.style || {};
            const newStyle = { ...currentStyle, ...updates };

            // Special handling for presets which might reset other values
            if (updates._preset) {
                // If applying a preset, we might want to override rather than merge selectively
                // But for now, simple merge is safer. 
                // Note: 'colorIndex' vs 'customColor'. If preset uses colorIndex, clear customColor.
                if (updates.colorIndex !== undefined) newStyle.customColor = null;
                delete newStyle._preset;
            }

            onUpdateNode(node.id, { style: newStyle });
        });
    };

    const applyToEdges = (updates) => {
        selectedNodes.forEach(node => {
            onUpdateNode(node.id, {
                edgeStyle: { ...(node.data?.edgeStyle || {}), ...updates }
            });
        });
    };

    const applyPreset = (presetId) => {
        const preset = PRESETS.find(p => p.id === presetId);
        if (preset) {
            applyToSelection({ ...preset.style, _preset: true });
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0, x: 20, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20, scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="fixed right-4 top-24 bottom-4 w-80 z-50 flex flex-col pointer-events-none" // pointer-events-none wrapper to allow clicking through gaps if needed
                >
                    {/* The Panel Itself */}
                    <div className="flex flex-col h-full pointer-events-auto bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/50 dark:border-slate-700/50 rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5 dark:ring-white/10">

                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/50 dark:border-slate-700/50 bg-white/50 dark:bg-slate-900/50">
                            <div className="flex items-center gap-2">
                                <span className="p-1.5 bg-violet-100 dark:bg-violet-900/30 rounded-lg text-violet-600 dark:text-violet-300">
                                    <Palette size={16} />
                                </span>
                                <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">Design</span>
                            </div>
                            <button
                                onClick={onToggle}
                                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Quick Presets (Contextual) */}
                        {hasSelection && (
                            <div className="px-4 py-3 border-b border-slate-200/50 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/20">
                                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide mask-fade-right">
                                    {PRESETS.map(preset => (
                                        <button
                                            key={preset.id}
                                            onClick={() => applyPreset(preset.id)}
                                            className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full shadow-sm hover:border-violet-300 dark:hover:border-violet-600 hover:text-violet-600 dark:hover:text-violet-300 transition-all whitespace-nowrap"
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Tabs content */}
                        <Tabs.Root
                            value={activeTab}
                            onValueChange={setActiveTab}
                            className="flex-1 flex flex-col overflow-hidden"
                        >
                            <div className="px-4 pt-2">
                                <Tabs.List className="flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl">
                                    <Tabs.Trigger
                                        value="map"
                                        className="flex-1 flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-500 data-[state=active]:bg-white data-[state=active]:text-violet-600 data-[state=active]:shadow-sm transition-all"
                                    >
                                        <Grid size={12} /> Map
                                    </Tabs.Trigger>
                                    <Tabs.Trigger
                                        value="item"
                                        disabled={!hasSelection}
                                        className="flex-1 flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-500 data-[state=active]:bg-white data-[state=active]:text-violet-600 data-[state=active]:shadow-sm transition-all disabled:opacity-40"
                                    >
                                        <MousePointer2 size={12} /> Item
                                    </Tabs.Trigger>
                                    <Tabs.Trigger
                                        value="edge"
                                        disabled={!hasSelection}
                                        className="flex-1 flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-500 data-[state=active]:bg-white data-[state=active]:text-violet-600 data-[state=active]:shadow-sm transition-all disabled:opacity-40"
                                    >
                                        <MoreHorizontal size={12} /> Line
                                    </Tabs.Trigger>
                                </Tabs.List>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                                {/* MAP TAB */}
                                <Tabs.Content value="map" className="space-y-6 outline-none animate-in fade-in slide-in-from-right-4 duration-300">
                                    <Section title="Theme">
                                        <div className="grid grid-cols-2 gap-2">
                                            {Object.entries(themes).map(([key, t]) => (
                                                <button
                                                    key={key}
                                                    onClick={() => onThemeChange(key)}
                                                    className={cn(
                                                        "flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all",
                                                        theme === key
                                                            ? "border-violet-500 bg-violet-50/50 ring-1 ring-violet-500"
                                                            : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800"
                                                    )}
                                                >
                                                    <div className="w-4 h-4 rounded-full border border-black/10 shadow-sm" style={{ backgroundColor: t.edgeColor }} />
                                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{t.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </Section>

                                    <Section title="Layout">
                                        <ToggleControl
                                            value={'auto'}
                                            onChange={() => { }}
                                            options={[
                                                { value: 'auto', label: 'Auto Layout', icon: <Layout size={14} /> },
                                                { value: 'free', label: 'Free Form', icon: <Maximize2 size={14} /> },
                                            ]}
                                        />
                                        <p className="text-[10px] text-slate-400 px-1">
                                            Auto layout organizes nodes automatically. Free form allows manual positioning.
                                        </p>
                                    </Section>
                                </Tabs.Content>

                                {/* ITEM TAB */}
                                <Tabs.Content value="item" className="space-y-6 outline-none animate-in fade-in slide-in-from-right-4 duration-300">
                                    <Section title="Shape">
                                        <div className="space-y-3">
                                            <ToggleControl
                                                value={nodeStyle.variant || 'filled'}
                                                onChange={(val) => applyToSelection({ variant: val })}
                                                options={VARIANTS}
                                            />
                                            <ShapeSelector
                                                value={nodeStyle.shape || 'rounded'}
                                                onChange={(shape) => applyToSelection({ shape })}
                                            />
                                        </div>
                                    </Section>

                                    <Section title="Fill Color">
                                        <ColorGrid
                                            selected={nodeStyle.customColor ? nodeStyle.customColor : (themes[theme]?.palette[nodeStyle.colorIndex || 0])}
                                            onSelect={(color) => applyToSelection({ customColor: color, colorIndex: undefined })}
                                            colors={[...themes[theme]?.palette, ...COLORS.filter(c => !themes[theme]?.palette.includes(c))]}
                                        />
                                    </Section>

                                    <Section title="Typography">
                                        <ToggleControl
                                            type="multiple"
                                            value={[
                                                nodeStyle.fontWeight === 'bold' && 'bold',
                                                nodeStyle.fontStyle === 'italic' && 'italic',
                                                nodeStyle.textDecoration === 'underline' && 'underline'
                                            ].filter(Boolean)}
                                            onChange={(vals) => applyToSelection({
                                                fontWeight: vals.includes('bold') ? 'bold' : 'normal',
                                                fontStyle: vals.includes('italic') ? 'italic' : 'normal',
                                                textDecoration: vals.includes('underline') ? 'underline' : 'none'
                                            })}
                                            options={[
                                                { value: 'bold', label: 'Bold', icon: <Bold size={14} /> },
                                                { value: 'italic', label: 'Italic', icon: <Italic size={14} /> },
                                                { value: 'underline', label: 'Underline', icon: <Underline size={14} /> },
                                            ]}
                                        />
                                        <div className="pt-2">
                                            <ToggleControl
                                                value={nodeStyle.textAlign || 'left'}
                                                onChange={(align) => applyToSelection({ textAlign: align })}
                                                options={[
                                                    { value: 'left', label: 'Left', icon: <AlignLeft size={14} /> },
                                                    { value: 'center', label: 'Center', icon: <AlignCenter size={14} /> },
                                                    { value: 'right', label: 'Right', icon: <AlignRight size={14} /> },
                                                ]}
                                            />
                                        </div>
                                        <div className="pt-2">
                                            <SliderControl
                                                label="Size"
                                                value={nodeStyle.fontSize || 14}
                                                onChange={(val) => applyToSelection({ fontSize: val })}
                                                min={12}
                                                max={32}
                                                unit="px"
                                            />
                                        </div>
                                    </Section>

                                    <Section title="Border">
                                        <div className="flex gap-2 mb-3">
                                            {BORDER_STYLES.map(style => (
                                                <button
                                                    key={style.id}
                                                    onClick={() => applyToSelection({ borderStyle: style.id })}
                                                    className={cn(
                                                        "flex-1 h-8 rounded-lg border-2 border-slate-300 dark:border-slate-600 hover:border-violet-400 transition-colors bg-white dark:bg-slate-800",
                                                        style.id === (nodeStyle.borderStyle || 'solid') && "border-violet-500 bg-violet-50 dark:bg-violet-900/20",
                                                        style.preview
                                                    )}
                                                    title={style.label}
                                                />
                                            ))}
                                        </div>
                                        <SliderControl
                                            label="Width"
                                            value={nodeStyle.borderWidth !== undefined ? nodeStyle.borderWidth : 2}
                                            onChange={(val) => applyToSelection({ borderWidth: val })}
                                            min={0}
                                            max={8}
                                            unit="px"
                                        />
                                    </Section>
                                </Tabs.Content>

                                {/* EDGE TAB */}
                                <Tabs.Content value="edge" className="space-y-6 outline-none animate-in fade-in slide-in-from-right-4 duration-300">
                                    <Section title="Stroke">
                                        <ColorGrid
                                            selected={edgeStyle.customColor || themes[theme]?.edgeColor}
                                            onSelect={(color) => applyToEdges({ customColor: color })}
                                        />
                                        <div className="pt-4">
                                            <SliderControl
                                                label="Width"
                                                value={edgeStyle.strokeWidth || 2}
                                                onChange={(val) => applyToEdges({ strokeWidth: val })}
                                                min={1}
                                                max={10}
                                                unit="px"
                                            />
                                        </div>
                                    </Section>

                                    <Section title="Style">
                                        <ToggleControl
                                            value={edgeStyle.type || 'bezier'}
                                            onChange={(val) => applyToEdges({ type: val })}
                                            options={[
                                                { value: 'bezier', label: 'Curve', icon: <span className="text-lg leading-none">∿</span> },
                                                { value: 'straight', label: 'Straight', icon: <span className="text-lg leading-none">╱</span> },
                                                { value: 'step', label: 'Step', icon: <span className="text-lg leading-none">┕</span> },
                                            ]}
                                        />
                                        <div className="pt-2 flex gap-2">
                                            {BORDER_STYLES.slice(0, 3).map(style => (
                                                <button
                                                    key={style.id}
                                                    onClick={() => applyToEdges({ strokeStyle: style.id })}
                                                    className={cn(
                                                        "flex-1 h-8 rounded-lg border-2 border-slate-300 dark:border-slate-600 hover:border-violet-400 transition-colors bg-white dark:bg-slate-800 flex items-center justify-center",
                                                        style.id === (edgeStyle.strokeStyle || 'solid') && "border-violet-500 bg-violet-50 dark:bg-violet-900/20",
                                                    )}
                                                    title={style.label}
                                                >
                                                    <div className={cn("w-full border-t-2", style.preview === 'border-dashed' ? 'border-dashed' : style.preview === 'border-dotted' ? 'border-dotted' : 'border-solid')} />
                                                </button>
                                            ))}
                                        </div>
                                    </Section>

                                    <Section title="Markers">
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                className={cn("px-3 py-2 rounded-lg border text-xs font-medium bg-white dark:bg-slate-800 transition-colors", edgeStyle.markerEnd === 'arrow' ? "border-violet-500 text-violet-600" : "border-slate-200 dark:border-slate-700")}
                                                onClick={() => applyToEdges({ markerEnd: 'arrow' })}
                                            >
                                                Arrow <ArrowRight size={12} className="inline ml-1" />
                                            </button>
                                            <button
                                                className={cn("px-3 py-2 rounded-lg border text-xs font-medium bg-white dark:bg-slate-800 transition-colors", edgeStyle.markerEnd === 'none' ? "border-violet-500 text-violet-600" : "border-slate-200 dark:border-slate-700")}
                                                onClick={() => applyToEdges({ markerEnd: 'none' })}
                                            >
                                                None
                                            </button>
                                        </div>
                                    </Section>
                                </Tabs.Content>
                            </div>
                        </Tabs.Root>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default FormatSidebar;
