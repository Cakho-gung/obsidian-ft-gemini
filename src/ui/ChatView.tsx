import React, { useState, useRef, useEffect, useCallback } from 'react';
import { App, MarkdownView } from 'obsidian';
import { geminiService, ChatMessage } from '../services/gemini';
import { Message } from './components/Message';
import { geminiEvents } from '../services/eventBus';
import { Trash2, Eye } from 'lucide-react';
import { getSiblingMarkdownFiles, searchMarkdownFiles } from '../utils/file-suggestion';

interface ChatViewProps {
    app: App;
}

export const ChatView: React.FC<ChatViewProps> = ({ app }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [suggestions, setSuggestions] = useState<any[]>([]); 
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isSearching, setIsSearching] = useState(false);

    
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleClear = () => {
        setMessages([]);
    };

    const adjustTextareaHeight = () => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    useEffect(() => {
        adjustTextareaHeight();
    }, [input]);

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = e.target.value;
        setInput(value);

        const lastAtIndex = value.lastIndexOf('@');
        
        if (lastAtIndex !== -1) {
            const query = value.substring(lastAtIndex + 1);
            
            // Check if there's a space after @, meaning user moved past the mention
            // But checking ' ' might fail if filename has space. 
            // Simple rule: if we are typing after @, we search. 
            // If newline, we probably stopped.
            if (query.includes('\n') || query.includes(' ')) {
                 if (query.endsWith(' ')) {
                    setShowSuggestions(false);
                    return;
                 }
            }

            if (query.length === 0) {
                // Mode A: Just @ -> Show siblings immediately
                const files = getSiblingMarkdownFiles(app);
                setSuggestions(files);
                setSelectedIndex(0);
                setShowSuggestions(files.length > 0);
            } else {
                // Mode B: @query -> Global Search with Debounce
                if (debounceTimeout.current) {
                    clearTimeout(debounceTimeout.current);
                }
                
                setIsSearching(true);
                setShowSuggestions(true); 

                debounceTimeout.current = setTimeout(() => {
                    const files = searchMarkdownFiles(app, query);
                    setSuggestions(files);
                    setSelectedIndex(0);
                    setIsSearching(false);
                }, 300);
            }
        } else {
             setShowSuggestions(false);
        }
    };

    const selectSuggestion = (file: any) => {
        const lastAtIndex = input.lastIndexOf('@');
        if (lastAtIndex !== -1) {
             const prefix = input.substring(0, lastAtIndex);
             const newValue = prefix + `[[${file.basename}]] `;
             setInput(newValue);
             setShowSuggestions(false);
             if (textareaRef.current) {
                 textareaRef.current.focus();
             }
        }
    };

    const handleSend = async (manualPrompt?: string) => {
        let promptText = manualPrompt || input;
        if (!promptText.trim() || isLoading) return;

        // 1. Context Injection from Linked Files [[filename]]
        const linkRegex = /\[\[(.*?)\]\]/g;
        const matches = [...promptText.matchAll(linkRegex)];
        
        let linkedFileContext = '';
        if (matches.length > 0) {
            linkedFileContext = '\n\n---\n**Referenced Files Context:**\n';
            for (const match of matches) {
                const linkpath = match[1];
                // Resolve file
                const sourcePath = app.workspace.getActiveFile()?.path || '';
                const file = app.metadataCache.getFirstLinkpathDest(linkpath, sourcePath);
                
                if (file && 'extension' in file && file.extension === 'md') {
                     try {
                         const content = await app.vault.read(file as any); // Type cast for Obsidian API compat
                         linkedFileContext += `\n**File: ${file.path}**\n${content}\n`;
                     } catch (err) {
                         console.error(`Failed to read file ${file.path}`, err);
                     }
                }
            }
        }

        if (!manualPrompt) {
            const view = app.workspace.getActiveViewOfType(MarkdownView);
            const selection = view?.editor.getSelection();
            
            // 2. Background Context (Active File)
            // Only add if NO selection is made. If selection exists, user likely only wants that context.
            // AND if there are NO linked files. If user links files, strict context might be preferred.
            // (Adjust logic based on preference: Here we always append linked context, and optionally active file context)
            
            if (!selection && view) {
                const fileContent = view.editor.getValue();
                if (fileContent) {
                   // Only add active file context if we haven't already linked files? 
                   // Or just append it as "Current File Context"?
                   // Let's keep it simple: Append generic background context if it's not too long.
                   promptText = `User Question: ${promptText}${linkedFileContext}\n\nBackground Context (Active File):\n${fileContent}`;
                } else {
                    promptText += linkedFileContext;
                }
            } else {
                // If there is a selection or just a manual prompt with links
                 promptText += linkedFileContext;
            }
        } else {
             // Manual prompt (e.g. from command palette)
             promptText += linkedFileContext;
        }

        const userMsg: ChatMessage = {
            id: Date.now().toString(),
            role: 'user',
            text: manualPrompt || input // Display original input to user, sending promptText to model? 
            // Actually, we usually want to show the user what was sent. 
            // But showing the full giant context is bad UI. 
            // Let's store the "display" text as the input, but the "actual" text sent to Gemini as the modified one.
            // However, ChatMessage structure currently only has 'text'.
            // For now, we will update 'text' to be the full prompt so debugging is easier, 
            // OR we accept that the UI shows the full context.
            // User requested: "not sent along". 
            // Let's stick to updating the text for now, maybe in future separate display vs payload.
        };
        // Override the text to include the context
        userMsg.text = promptText; 


        const currentHistory = [...messages];

        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setShowSuggestions(false); // Ensure closed on send
        setIsLoading(true);
        
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
        }

        try {
             const modelMsgId = (Date.now() + 1).toString();
             const modelMsg: ChatMessage = {
                 id: modelMsgId,
                 role: 'model',
                 text: '' 
             };
             setMessages(prev => [...prev, modelMsg]);
 
             let fullText = '';
             for await (const chunk of geminiService.streamGenerateContent(userMsg.text, currentHistory)) {
                 fullText += chunk;
                 setMessages(prev => prev.map(msg => 
                     msg.id === modelMsgId ? { ...msg, text: fullText } : msg
                 ));
             }
         } catch (error) {
             console.error(error);
             setMessages(prev => [...prev, {
                 id: Date.now().toString(),
                 role: 'model',
                 text: 'Error generating response: ' + (error as any).message
             }]);
         } finally {
             setIsLoading(false);
         }
    };

    useEffect(() => {
        const unsubscribe = geminiEvents.subscribe(async (event) => {
            if (event.type === 'new_prompt' && event.payload) {
                await handleSend(event.payload);
            }
        });
        return () => unsubscribe();
    }, [isLoading]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (showSuggestions) {
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
                return;
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(prev => (prev + 1) % suggestions.length);
                return;
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (suggestions.length > 0) {
                    selectSuggestion(suggestions[selectedIndex]);
                }
                return;
            } else if (e.key === 'Escape') {
                e.preventDefault();
                setShowSuggestions(false);
                return;
            }
        }

        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="gemini-container">
            <div className="gemini-header">
                <h3 className="gemini-title">Gemini Assistant</h3>
                <button 
                    className="gemini-clearButton" 
                    onClick={handleClear} 
                    title="Clear chat"
                    disabled={messages.length === 0}
                    style={{ opacity: messages.length === 0 ? 0.5 : 1, cursor: messages.length === 0 ? 'default' : 'pointer' }}
                >
                    <Trash2 size={18} />
                </button>
            </div>
            <div className="gemini-messagesList">
                {messages.map(msg => (
                    <Message key={msg.id} message={msg} app={app} />
                ))}
                {isLoading && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
                    <div className="gemini-message gemini-modelMessage">
                        <div className="gemini-loadingIndicator">
                            <div className="gemini-dot"></div>
                            <div className="gemini-dot"></div>
                            <div className="gemini-dot"></div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="gemini-inputArea" style={{ position: 'relative' }}>
                {showSuggestions && (
                    <div className="gemini-suggestions">
                        {isSearching && (
                            <div className="gemini-suggestion-item" style={{ fontStyle: 'italic', opacity: 0.7, cursor: 'default' }}>
                                Searching...
                            </div>
                        )}
                        {!isSearching && suggestions.map((file, index) => (
                            <div 
                                key={file.path} 
                                className={`gemini-suggestion-item ${index === selectedIndex ? 'is-selected' : ''}`}
                                onClick={() => selectSuggestion(file)}
                                onMouseEnter={() => setSelectedIndex(index)}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                            >
                                <span>{file.basename}</span>
                                {app.workspace.getActiveFile()?.path === file.path && (
                                    <span title="Current Active File" style={{ opacity: 0.5, display: 'flex', alignItems: 'center' }}>
                                        <Eye size={14} />
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
                <textarea
                    ref={textareaRef}
                    className="gemini-input"
                    value={input}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask Gemini... (@ to link file)"
                    disabled={isLoading}
                    rows={1}
                />
                <button 
                    className="gemini-sendButton" 
                    onClick={() => handleSend()}
                    disabled={isLoading || !input.trim()}
                >
                    Send
                </button>
            </div>
        </div>
    );
};
