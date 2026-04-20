// CrossLinkExtension - Custom TipTap extension for @ mentions
// Renders cross-links as styled inline pills

import { mergeAttributes, Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import Mention from '@tiptap/extension-mention';
import { PluginKey } from '@tiptap/pm/state';
import { searchLinkableItems, getCrossLinkLabel, getLinkTypeInfo } from '../services/crossLinkService';
import MentionPicker from './MentionPicker';
import React from 'react';
import ReactDOM from 'react-dom/client';

// Suggestion configuration for @ mentions
export function createSuggestion(onNavigate, annotations = {}) {
    return {
        char: '@',
        allowSpaces: true,
        pluginKey: new PluginKey('crossLinkSuggestion'),

        items: ({ query }) => {
            const currentAnnotations = typeof annotations === 'function' ? annotations() : annotations;
            return searchLinkableItems(query, currentAnnotations);
        },

        render: () => {
            let component;
            let popup;
            let root;

            return {
                onStart: (props) => {
                    popup = document.createElement('div');
                    popup.className = 'mention-picker-popup';
                    document.body.appendChild(popup);

                    root = ReactDOM.createRoot(popup);

                    component = React.createRef();

                    root.render(
                        <MentionPicker
                            ref={component}
                            items={props.items}
                            command={props.command}
                        />
                    );

                    // Position popup near cursor
                    const { clientRect } = props;
                    if (clientRect) {
                        const rect = clientRect();
                        console.log('[MentionPicker] clientRect:', rect);
                        if (rect) {
                            // Dimensions
                            const PICKER_HEIGHT = 350; // Max height preference
                            const spaceBelow = window.innerHeight - rect.bottom;
                            const spaceAbove = rect.top;

                            console.log('[MentionPicker] Space above:', spaceAbove, 'Space below:', spaceBelow, 'Window height:', window.innerHeight);

                            // Decide placement: Below if space permits, otherwise Above (if more space)
                            // We prefer below unless it's tight (<PICKER_HEIGHT) AND above has more room
                            const placeAbove = spaceBelow < PICKER_HEIGHT && spaceAbove > spaceBelow;

                            // Set popup position to FIXED for viewport-relative positioning
                            popup.style.position = 'fixed';

                            if (placeAbove) {
                                // Place Above
                                popup.style.bottom = `${window.innerHeight - rect.top + 8}px`;
                                popup.style.top = 'auto';
                                // Limit height to available space above (minus padding)
                                popup.style.maxHeight = `${Math.min(PICKER_HEIGHT, spaceAbove - 20)}px`;
                                console.log('[MentionPicker] Placing ABOVE at bottom:', popup.style.bottom);
                            } else {
                                // Place Below
                                popup.style.top = `${rect.bottom + 8}px`;
                                popup.style.bottom = 'auto';
                                // Limit height to available space below
                                popup.style.maxHeight = `${Math.min(PICKER_HEIGHT, spaceBelow - 20)}px`;
                                console.log('[MentionPicker] Placing BELOW at top:', popup.style.top);
                            }

                            popup.style.left = `${rect.left}px`;
                            popup.style.zIndex = '9999';
                            popup.style.display = 'flex';
                            popup.style.flexDirection = 'column';
                            popup.style.overflowY = 'auto';
                            popup.style.overflowX = 'hidden';
                            popup.style.background = 'transparent';
                            console.log('[MentionPicker] Final position - Left:', popup.style.left, 'Top:', popup.style.top, 'Bottom:', popup.style.bottom);
                        }
                    } else {
                        console.warn('[MentionPicker] clientRect is not available!');
                    }
                },

                onUpdate: (props) => {
                    if (root) {
                        root.render(
                            <MentionPicker
                                ref={component}
                                items={props.items}
                                command={props.command}
                            />
                        );
                    }

                    // Update position
                    const { clientRect } = props;
                    if (clientRect && popup) {
                        const rect = clientRect();
                        if (rect) {
                            const PICKER_HEIGHT = 350;
                            const spaceBelow = window.innerHeight - rect.bottom;
                            const spaceAbove = rect.top;
                            const placeAbove = spaceBelow < PICKER_HEIGHT && spaceAbove > spaceBelow;

                            if (placeAbove) {
                                popup.style.bottom = `${window.innerHeight - rect.top + 8}px`;
                                popup.style.top = 'auto';
                                popup.style.maxHeight = `${Math.min(PICKER_HEIGHT, spaceAbove - 20)}px`;
                            } else {
                                popup.style.top = `${rect.bottom + 8}px`;
                                popup.style.bottom = 'auto';
                                popup.style.maxHeight = `${Math.min(PICKER_HEIGHT, spaceBelow - 20)}px`;
                            }

                            popup.style.left = `${rect.left}px`;
                        }
                    }
                },

                onKeyDown: (props) => {
                    if (props.event.key === 'Escape') {
                        if (popup) {
                            popup.remove();
                            popup = null;
                        }
                        return true;
                    }

                    return component.current?.onKeyDown?.(props) || false;
                },

                onExit: () => {
                    if (root) {
                        root.unmount();
                        root = null;
                    }
                    if (popup) {
                        popup.remove();
                        popup = null;
                    }
                },
            };
        },
    };
}

// Custom CrossLink node that renders as a pill
export const CrossLink = Mention.extend({
    name: 'crossLink',

    addAttributes() {
        return {
            ...this.parent?.(),
            uri: {
                default: null,
                parseHTML: element => element.getAttribute('data-uri'),
                renderHTML: attributes => ({
                    'data-uri': attributes.uri,
                }),
            },
            label: {
                default: null,
                parseHTML: element => element.getAttribute('data-label'),
                renderHTML: attributes => ({
                    'data-label': attributes.label,
                }),
            },
            icon: {
                default: null,
                parseHTML: element => element.getAttribute('data-icon'),
                renderHTML: attributes => ({
                    'data-icon': attributes.icon,
                }),
            },
            color: {
                default: null,
                parseHTML: element => element.getAttribute('data-color'),
                renderHTML: attributes => ({
                    'data-color': attributes.color,
                }),
            },
        };
    },

    parseHTML() {
        return [
            {
                tag: `span[data-type="${this.name}"]`,
            },
        ];
    },

    renderHTML({ node, HTMLAttributes }) {
        const attrs = mergeAttributes(
            { 'data-type': this.name },
            this.options.HTMLAttributes,
            HTMLAttributes
        );

        return [
            'span',
            attrs,
            [
                'span',
                { class: 'cross-link-icon' },
                node.attrs.icon || '🔗'
            ],
            [
                'span',
                { class: 'cross-link-label' },
                node.attrs.label || node.attrs.id
            ]
        ];
    },

    addNodeView() {
        return ({ node, getPos, editor }) => {
            const dom = document.createElement('span');
            dom.className = 'cross-link-pill';
            dom.setAttribute('data-type', 'crossLink');
            dom.setAttribute('data-uri', node.attrs.uri || '');
            dom.contentEditable = 'false';

            // Apply color styling
            if (node.attrs.color) {
                dom.style.backgroundColor = `${node.attrs.color}15`;
                dom.style.borderColor = `${node.attrs.color}40`;
                dom.style.color = node.attrs.color;
            }

            // Icon
            const iconSpan = document.createElement('span');
            iconSpan.className = 'cross-link-icon';
            iconSpan.textContent = node.attrs.icon || '🔗';
            dom.appendChild(iconSpan);

            // Label
            const labelSpan = document.createElement('span');
            labelSpan.className = 'cross-link-label';
            labelSpan.textContent = node.attrs.label || node.attrs.id;
            dom.appendChild(labelSpan);

            // Click handler
            dom.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const uri = node.attrs.uri;
                if (uri && this.options.onNavigate) {
                    this.options.onNavigate(uri);
                }
            });

            // Hover effect
            dom.style.cursor = 'pointer';

            return {
                dom,
                update: (updatedNode) => {
                    if (updatedNode.type.name !== this.name) return false;
                    labelSpan.textContent = updatedNode.attrs.label || updatedNode.attrs.id;
                    iconSpan.textContent = updatedNode.attrs.icon || '🔗';
                    return true;
                },
            };
        };
    },
});

// Create configured extension
export function createCrossLinkExtension(onNavigate, annotations) {
    return CrossLink.configure({
        HTMLAttributes: {
            class: 'cross-link-pill',
        },
        suggestion: createSuggestion(onNavigate, annotations),
        onNavigate,
        renderLabel({ node }) {
            return node.attrs.label || node.attrs.id;
        },
    });
}

export default CrossLink;
