import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check } from 'lucide-react';
import { ChatMessage } from '../../services/gemini';
import { App } from 'obsidian';

interface MessageProps {
    message: ChatMessage;
}

const CodeBlock = ({ node, inline, className, children, ...props }: any) => {
    const [copied, setCopied] = useState(false);
    const match = /language-(\w+)/.exec(className || '');
    const language = match ? match[1] : '';
    const codeText = String(children).replace(/\n$/, '');

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(codeText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy!', err);
        }
    };

    if (inline) {
        return <code className={className} {...props}>{children}</code>;
    }

    return (
        <div className="gemini-codeBlockContainer">
            <div className="gemini-codeBlockHeader">
                <span>{language || 'code'}</span>
                <button className="gemini-copyButton" onClick={handleCopy} title="Copy code">
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied!' : 'Copy'}
                </button>
            </div>
            <div className="gemini-codeContent">
                <code className={className} {...props}>
                    {children}
                </code>
            </div>
        </div>
    );
};

export const Message: React.FC<MessageProps & { app: App }> = ({ message, app }) => {
    const isUser = message.role === 'user';
    const [copied, setCopied] = useState(false);

    let displayText = message.text;
    let attachedFiles: string[] = [];

    if (isUser) {
        const separator = '\n\n---\n**Referenced Files Context:**\n';
        if (message.text.includes(separator)) {
            const parts = message.text.split(separator);
            displayText = parts[0];
            const contextContent = parts[1];
            
            // Extract filenames: **File: path/to/file.md**
            const fileRegex = /\*\*File: (.*?)\*\*/g;
            const matches = [...contextContent.matchAll(fileRegex)];
            attachedFiles = matches.map(m => m[1].split('/').pop() || m[1]); // Just basename
        }
    }

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(message.text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy!', err);
        }
    };

    const handleOpenFile = (fileName: string) => {
        if (app) {
            // In a real scenario, we might need the full path or just resolving from root
            // getSiblingMarkdownFiles uses relative paths from active file usually.
            // For simplicity, we assume we can open by basename or path if we had it.
            // Since we parsed basename, let's try opening it. 
            // Ideally we'd store the full path in the context attachment metadata, but for now:
            app.workspace.openLinkText(fileName, ''); 
        }
    };

    return (
        <div className={`gemini-message ${isUser ? 'gemini-userMessage' : 'gemini-modelMessage'}`}>
            <button 
                className="gemini-messageCopyButton" 
                onClick={handleCopy} 
                title="Copy message"
            >
                {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
            {isUser ? (
                <div style={{ whiteSpace: 'pre-wrap' }}>
                    {displayText}
                    {attachedFiles.length > 0 && (
                        <div style={{ 
                            marginTop: '8px', 
                            paddingTop: '8px', 
                            borderTop: '1px solid rgba(255,255,255,0.2)',
                            fontSize: '0.9em',
                            opacity: 0.9
                        }}>
                            <div style={{ fontSize: '0.85em', opacity: 0.8, marginBottom: '4px' }}>Attached Context:</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {attachedFiles.map((file, i) => (
                                    <span 
                                        key={i} 
                                        onClick={() => handleOpenFile(file)}
                                        style={{ 
                                            backgroundColor: 'rgba(0,0,0,0.2)', 
                                            padding: '2px 8px', 
                                            borderRadius: '4px',
                                            fontSize: '0.85em',
                                            cursor: 'pointer',
                                            textDecoration: 'underline',
                                            textDecorationColor: 'rgba(255,255,255,0.4)'
                                        }}
                                        title={`Open ${file}`}
                                    >
                                        📄 {file}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                        code: CodeBlock
                    }}
                >
                    {message.text}
                </ReactMarkdown>
            )}
        </div>
    );
};
