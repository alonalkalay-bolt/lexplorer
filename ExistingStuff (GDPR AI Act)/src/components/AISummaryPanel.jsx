import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Sparkles, Send, Loader2, X, Bot, User, ChevronRight, Scale, Shield, Save, Check, History } from 'lucide-react';
import { chatAboutDocument } from '../services/geminiService';
import { db } from '../firebase';
import { saveAIChat, getSavedAIChats, getSavedAIChat, getAIChatSummary, saveAIChatSummary } from '../services/firestoreService';
import { useAuth } from '../contexts/AuthContext';

const AISummaryPanel = ({
    isOpen,
    onClose,
    content,
    contentType,
    contentTitle,
    regulationType = 'eu-ai-act' // 'eu-ai-act' or 'gdpr'
}) => {
    const { currentUser } = useAuth();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [hasSummarized, setHasSummarized] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [savedChats, setSavedChats] = useState([]);
    const [showSavedChats, setShowSavedChats] = useState(false);
    const [loadingSavedChats, setLoadingSavedChats] = useState(false);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // Canned follow-up suggestions
    const cannedFollowUps = [
        { label: 'Key Obligations', prompt: 'What specific obligations does this create? Who must comply and what must they do?' },
        { label: 'Practical Implications', prompt: 'What are the practical implications for legal teams and their clients?' },
        { label: 'Thresholds & Conditions', prompt: 'What specific criteria, timelines, exceptions, or conditions should I note?' },
        { label: 'Related Provisions', prompt: 'What other articles or recitals should I read alongside this one?' }
    ];

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Auto-generate summary when panel opens with new content
    useEffect(() => {
        if (isOpen && content && !hasSummarized) {
            generateSummary();
        }
    }, [isOpen, content]);

    // Reset when content changes
    useEffect(() => {
        setMessages([]);
        setHasSummarized(false);
        setIsSaved(false);
    }, [content, contentTitle]);

    // Focus input when panel opens
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [isOpen]);

    // Check for saved chats when panel opens
    useEffect(() => {
        if (isOpen && currentUser && contentTitle) {
            checkForSavedChats();
        }
    }, [isOpen, currentUser, contentTitle]);

    const checkForSavedChats = async () => {
        if (!currentUser) return;
        try {
            const chats = await getSavedAIChats(currentUser.uid, regulationType);
            // Filter to chats matching this content
            const matchingChats = chats.filter(c => c.contentTitle === contentTitle);
            setSavedChats(matchingChats);
        } catch (error) {
            console.error('Error checking for saved chats:', error);
        }
    };

    const loadSavedChat = async (chatId) => {
        if (!currentUser) return;
        setLoadingSavedChats(true);
        try {
            const chat = await getSavedAIChat(currentUser.uid, chatId);
            if (chat && chat.messages) {
                setMessages(chat.messages);
                setHasSummarized(true);
                setIsSaved(true);
                setShowSavedChats(false);
                console.log('✅ [AISummary] Loaded saved chat');
            }
        } catch (error) {
            console.error('Error loading saved chat:', error);
        } finally {
            setLoadingSavedChats(false);
        }
    };

    const getSystemPrompt = () => {
        const regName = regulationType === 'gdpr' ? 'GDPR' : 'EU AI Act';
        return `You are a legal AI assistant helping lawyers understand ${regName} provisions. Provide a concise, plain-language summary of this ${contentType}.

**Guidelines:**
- 3-5 sentences maximum
- Explain what this provision does in simple terms
- Maintain legal accuracy while avoiding jargon
- Focus on the "so what" for practitioners`;
    };

    const sanitizeId = (str) => {
        if (!str) return 'unknown';
        return str.toString().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    };

    const getContentId = () => {
        return `${sanitizeId(regulationType)}_${sanitizeId(contentType)}_${sanitizeId(contentTitle)}`;
    };

    const generateSummary = async () => {
        setIsLoading(true);
        try {
            // Check cache ONLY if user is authenticated
            const baseId = getContentId();
            const docId = `${baseId}_summary`;
            let docRef = null;

            if (currentUser) {
                console.log(`🔍 [AISummary] Authentication check passed. Checking Firestore cache (User Scope). ID: ${docId}`);

                const data = await getAIChatSummary(currentUser.uid, docId);

                if (data) {
                    console.log(`✅ [AISummary] Cache HIT. Loading summary from Firestore.`, { docId });
                    setMessages([
                        { role: 'user', content: `Summarize: ${contentTitle}`, hidden: true },
                        { role: 'assistant', content: data.content }
                    ]);
                    setHasSummarized(true);
                    setIsLoading(false);
                    return;
                }
                console.log(`❌ [AISummary] Cache MISS. Calling API for new summary...`);
            } else {
                console.log(`👤 [AISummary] Guest user. Skipping Firestore cache check. Generating live...`);
            }

            const systemPrompt = getSystemPrompt();
            const userMessage = `Please summarize this ${contentType}:\n\n**${contentTitle}**\n\n${content}`;

            const response = await chatAboutDocument(content, userMessage, [], systemPrompt);

            // Cache the response ONLY if user is authenticated
            // Cache the response ONLY if user is authenticated
            if (currentUser) {
                console.log(`💾 [AISummary] Saving new summary to Firestore (User Scope). ID: ${docId}`);
                await saveAIChatSummary(currentUser.uid, docId, {
                    content: response,
                    regulationType,
                    contentType,
                    contentTitle,
                    type: 'summary'
                });
            }

            setMessages([
                { role: 'user', content: `Summarize: ${contentTitle}`, hidden: true },
                { role: 'assistant', content: response }
            ]);
            setHasSummarized(true);
        } catch (error) {
            console.error('Summary generation error:', error);
            setMessages([{
                role: 'assistant',
                content: `Unable to generate summary: ${error.message}`,
                isError: true
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSend = async (messageText = input) => {
        if (!messageText.trim() || isLoading) return;

        console.log(`💬 [AISummary] Processing custom message/chat locally (No Cache Save).`);

        const userMessage = { role: 'user', content: messageText };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            // Build history for context (exclude hidden messages)
            const history = messages
                .filter(m => !m.hidden)
                .map(m => ({ role: m.role, content: m.content }));

            const response = await chatAboutDocument(
                content,
                messageText,
                history,
                `You are a legal AI assistant. The user is asking about this ${contentType}: "${contentTitle}". Answer based on the content provided. Be concise and practical.`
            );

            setMessages(prev => [...prev, { role: 'assistant', content: response }]);
        } catch (error) {
            console.error('Chat error:', error);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: `Error: ${error.message}`,
                isError: true
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Save chat handler - only enabled when there are follow-up messages beyond initial summary
    const handleSaveChat = async () => {
        if (!currentUser || isSaving || isSaved) return;

        // Check if there are more than just the initial summary (2 messages: hidden user prompt + assistant summary)
        const visibleMessages = messages.filter(m => !m.hidden);
        if (visibleMessages.length <= 1) return; // Only initial summary, nothing to save

        setIsSaving(true);
        try {
            await saveAIChat(currentUser.uid, {
                messages,
                contentTitle,
                contentType,
                regulationType
            });
            setIsSaved(true);
            console.log('✅ [AISummary] Chat saved successfully');
        } catch (error) {
            console.error('❌ [AISummary] Error saving chat:', error);
        } finally {
            setIsSaving(false);
        }
    };

    // Determine if save button should be visible
    const canSaveChat = currentUser && hasSummarized && messages.filter(m => !m.hidden).length > 1;

    const handleCannedFollowUp = async (prompt, label) => {
        if (isLoading) return;

        const userMessage = { role: 'user', content: prompt };
        setMessages(prev => [...prev, userMessage]);
        setIsLoading(true);

        try {
            // Check cache ONLY if user is authenticated
            const baseId = getContentId();
            const cannedType = sanitizeId(label);
            const docId = `${baseId}_canned_${cannedType}`;
            let docRef = null;

            if (currentUser) {
                console.log(`🔍 [AISummary] Authentication check passed. Checking Firestore cache (User Scope). ID: ${docId}`);

                const data = await getAIChatSummary(currentUser.uid, docId);

                if (data) {
                    console.log(`✅ [AISummary] Cache HIT. Loading canned answer from Firestore.`);
                    setMessages(prev => [...prev, { role: 'assistant', content: data.content }]);
                    setIsLoading(false);
                    return;
                }
                console.log(`❌ [AISummary] Cache MISS. Generating canned answer via API...`);
            } else {
                console.log(`👤 [AISummary] Guest user. Skipping Firestore cache check. Generating live...`);
            }

            // Not cached, generate
            const history = messages
                .filter(m => !m.hidden)
                .map(m => ({ role: m.role, content: m.content }));

            const response = await chatAboutDocument(
                content,
                prompt,
                history,
                `You are a legal AI assistant. The user is asking about this ${contentType}: "${contentTitle}". Answer based on the content provided. Be concise and practical.`
            );

            // Cache the response ONLY if user is authenticated
            // Cache the response ONLY if user is authenticated
            if (currentUser) {
                console.log(`💾 [AISummary] Saving new canned answer to Firestore (User Scope). ID: ${docId}`);
                await saveAIChatSummary(currentUser.uid, docId, {
                    content: response,
                    regulationType,
                    contentType,
                    contentTitle,
                    type: 'canned',
                    cannedType
                });
            }

            setMessages(prev => [...prev, { role: 'assistant', content: response }]);
        } catch (error) {
            console.error('Canned follow-up error:', error);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: `Error: ${error.message}`,
                isError: true
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    const IconComponent = regulationType === 'gdpr' ? Shield : Scale;
    const accentColor = regulationType === 'gdpr' ? 'emerald' : 'violet';

    return (
        <>
            {/* Backdrop for click-outside to close */}
            <div
                className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 animate-in fade-in duration-300"
                onClick={onClose}
            />

            {/* Panel */}
            <div className="fixed inset-y-0 right-0 w-full sm:w-[420px] md:w-[480px] bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col border-l border-slate-200 dark:border-slate-700 animate-in slide-in-from-right duration-300">
                {/* Header */}
                <div className={`flex items-center gap-3 p-4 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-${accentColor}-50 to-${accentColor}-100/50 dark:from-${accentColor}-900/20 dark:to-${accentColor}-800/10`}>
                    <div className={`p-2 rounded-xl bg-${accentColor}-100 dark:bg-${accentColor}-900/50`}>
                        <Sparkles className={`text-${accentColor}-600 dark:text-${accentColor}-400`} size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-800 dark:text-white text-sm">AI Summary</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{contentTitle}</p>
                    </div>
                    {/* Save Chat Button - only shown when there are follow-up messages */}
                    {canSaveChat && (
                        <button
                            onClick={handleSaveChat}
                            disabled={isSaving || isSaved}
                            className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium ${isSaved
                                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 cursor-default'
                                : isSaving
                                    ? 'text-slate-400 cursor-wait'
                                    : `text-${accentColor}-600 dark:text-${accentColor}-400 hover:bg-${accentColor}-50 dark:hover:bg-${accentColor}-900/30`
                                }`}
                            title={isSaved ? 'Chat saved' : 'Save this conversation'}
                        >
                            {isSaved ? (
                                <>
                                    <Check size={16} />
                                    <span>Saved</span>
                                </>
                            ) : isSaving ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <>
                                    <Save size={16} />
                                    <span>Save</span>
                                </>
                            )}
                        </button>
                    )}
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {/* Saved Chats Banner */}
                    {savedChats.length > 0 && !isSaved && (
                        <div className={`p-3 rounded-xl bg-${accentColor}-50 dark:bg-${accentColor}-900/20 border border-${accentColor}-200 dark:border-${accentColor}-800`}>
                            <div className="flex items-center gap-2 mb-2">
                                <History size={16} className={`text-${accentColor}-600 dark:text-${accentColor}-400`} />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {savedChats.length} saved conversation{savedChats.length > 1 ? 's' : ''} found
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {savedChats.slice(0, 3).map((chat) => (
                                    <button
                                        key={chat.id}
                                        onClick={() => loadSavedChat(chat.id)}
                                        disabled={loadingSavedChats}
                                        className={`px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-slate-800 border border-${accentColor}-200 dark:border-${accentColor}-700 text-${accentColor}-700 dark:text-${accentColor}-300 hover:bg-${accentColor}-50 dark:hover:bg-${accentColor}-900/40 transition-colors disabled:opacity-50`}
                                    >
                                        {loadingSavedChats ? (
                                            <Loader2 size={12} className="animate-spin" />
                                        ) : (
                                            <>Load ({chat.messageCount} messages)</>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {isLoading && messages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                            <div className={`p-4 rounded-full bg-${accentColor}-100 dark:bg-${accentColor}-900/30 mb-4`}>
                                <Loader2 className={`text-${accentColor}-500 animate-spin`} size={28} />
                            </div>
                            <p className="text-sm font-medium">Generating summary...</p>
                            <p className="text-xs mt-1">Analyzing {contentType}</p>
                        </div>
                    ) : (
                        messages.filter(m => !m.hidden).map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                {msg.role === 'assistant' && (
                                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${msg.isError
                                        ? 'bg-rose-100 dark:bg-rose-900/30'
                                        : `bg-${accentColor}-100 dark:bg-${accentColor}-900/30`
                                        }`}>
                                        <Bot size={16} className={msg.isError ? 'text-rose-500' : `text-${accentColor}-600 dark:text-${accentColor}-400`} />
                                    </div>
                                )}

                                <div
                                    className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm ${msg.role === 'user'
                                        ? `bg-${accentColor}-600 text-white`
                                        : msg.isError
                                            ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                        }`}
                                >
                                    <div className="prose prose-sm max-w-none dark:prose-invert">
                                        <ReactMarkdown
                                            components={{
                                                p: ({ ...props }) => <p className="mb-2 last:mb-0 leading-relaxed" {...props} />,
                                                ul: ({ ...props }) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                                                ol: ({ ...props }) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                                                li: ({ ...props }) => <li className="pl-1" {...props} />,
                                                strong: ({ ...props }) => <strong className="font-semibold" {...props} />,
                                            }}
                                        >
                                            {msg.content}
                                        </ReactMarkdown>
                                    </div>
                                </div>

                                {msg.role === 'user' && (
                                    <div className={`flex-shrink-0 w-8 h-8 rounded-full bg-${accentColor}-100 dark:bg-${accentColor}-900/30 flex items-center justify-center`}>
                                        <User size={16} className={`text-${accentColor}-600 dark:text-${accentColor}-400`} />
                                    </div>
                                )}
                            </div>
                        ))
                    )}

                    {isLoading && messages.length > 0 && (
                        <div className="flex gap-3">
                            <div className={`w-8 h-8 rounded-full bg-${accentColor}-100 dark:bg-${accentColor}-900/30 flex items-center justify-center`}>
                                <Loader2 size={16} className={`text-${accentColor}-500 animate-spin`} />
                            </div>
                            <div className="bg-slate-100 dark:bg-slate-800 px-4 py-3 rounded-2xl">
                                <div className="flex gap-1">
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Canned Follow-ups */}
                {hasSummarized && !isLoading && (
                    <div className="px-4 pb-2">
                        <p className="text-xs text-slate-400 mb-2 font-medium">Quick follow-ups:</p>
                        <div className="flex flex-wrap gap-2">
                            {cannedFollowUps.map((item, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => handleCannedFollowUp(item.prompt, item.label)}
                                    className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-full border border-${accentColor}-200 dark:border-${accentColor}-800 text-${accentColor}-700 dark:text-${accentColor}-300 hover:bg-${accentColor}-50 dark:hover:bg-${accentColor}-900/30 transition-colors`}
                                >
                                    <ChevronRight size={12} />
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Input */}
                <div className="border-t border-slate-200 dark:border-slate-700 p-4 bg-slate-50/50 dark:bg-slate-800/50">
                    <div className="flex gap-2">
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask a follow-up question..."
                            disabled={isLoading}
                            className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-300 dark:focus:ring-violet-600 disabled:opacity-50 bg-white dark:bg-slate-900 text-slate-800 dark:text-white"
                        />
                        <button
                            onClick={() => handleSend()}
                            disabled={!input.trim() || isLoading}
                            className={`p-2.5 bg-${accentColor}-600 text-white rounded-xl hover:bg-${accentColor}-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
                        >
                            <Send size={18} />
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default AISummaryPanel;
