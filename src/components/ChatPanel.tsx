"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, ChevronDown, Bot, User, Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

const MODELS = [
    { id: 'openai/gpt-oss-120b', name: 'OpenAI GPT-OSS', provider: 'OpenAI' },
    { id: 'arcee-ai/trinity-large-preview:free', name: 'Arcee Trinity', provider: 'Arcee AI' },
    { id: 'qwen/qwen3-next-80b-a3b-instruct', name: 'Qwen3 Next', provider: 'Qwen' },
];

const ChatPanel: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [selectedModel, setSelectedModel] = useState(MODELS[0]);
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsModelMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage: Message = { role: 'user', content: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [...messages, userMessage],
                    model: selectedModel.id,
                }),
            });

            const data = await response.json();
            if (data.choices && data.choices[0]) {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: data.choices[0].message.content
                }]);
            } else {
                throw new Error('Invalid response from AI');
            }
        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "Error: Failed to connect to Deepchat AI. Please check your API keys."
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const copyToClipboard = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    return (
        <div className="w-[400px] h-full flex flex-col glass border-l border-white/5 overflow-hidden font-sans">
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                <div className="flex items-center gap-2">
                    <Sparkles size={18} className="text-accent" />
                    <h2 className="font-semibold text-sm">Deepchat AI</h2>
                </div>

                <div className="relative" ref={menuRef}>
                    <button
                        onClick={() => setIsModelMenuOpen(!isModelMenuOpen)}
                        className={cn(
                            "flex items-center gap-2 text-xs transition-all bg-white/5 px-3 py-1.5 rounded-md border border-white/5 hover:border-white/10 hover:bg-white/10",
                            isModelMenuOpen ? "text-white" : "text-white/60"
                        )}
                    >
                        {selectedModel.name}
                        <ChevronDown size={14} className={cn("transition-transform duration-200", isModelMenuOpen && "rotate-180")} />
                    </button>

                    <AnimatePresence>
                        {isModelMenuOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute right-0 top-full mt-2 w-52 glass-card border border-white/10 z-[100] overflow-hidden shadow-2xl rounded-xl bg-[#16161a]"
                            >
                                {MODELS.map(model => (
                                    <button
                                        key={model.id}
                                        onClick={() => {
                                            setSelectedModel(model);
                                            setIsModelMenuOpen(false);
                                        }}
                                        className={cn(
                                            "w-full text-left px-4 py-3 text-xs hover:bg-white/5 transition-all flex items-center justify-between group",
                                            selectedModel.id === model.id ? "text-accent bg-accent/5" : "text-white/60"
                                        )}
                                    >
                                        <div className="flex flex-col gap-0.5">
                                            <span className="font-medium">{model.name}</span>
                                            <span className="text-[10px] opacity-40 uppercase tracking-widest leading-none">{model.provider}</span>
                                        </div>
                                        {selectedModel.id === model.id && <Sparkles size={12} className="text-accent" />}
                                    </button>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth custom-scrollbar"
            >
                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 opacity-40">
                        <Bot size={48} strokeWidth={1} />
                        <p className="text-sm">Welcome to Deepchat IDE. I can help you write, debug, and optimize your code.</p>
                    </div>
                )}

                <AnimatePresence>
                    {messages.map((msg, i) => (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            key={i}
                            className={cn(
                                "flex flex-col max-w-[90%]",
                                msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                            )}
                        >
                            <div className={cn(
                                "p-4 rounded-2xl text-[13px] shadow-xl relative group-container",
                                msg.role === 'user'
                                    ? "bg-accent/15 border border-accent/25 text-white ml-4"
                                    : "bg-[#16161a] border border-white/5 text-white/80 mr-4"
                            )}>
                                <ReactMarkdown
                                    components={{
                                        p({ children }) {
                                            return <p className="mb-3 last:mb-0 leading-relaxed font-sans">{children}</p>;
                                        },
                                        code({ node, inline, className, children, ...props }: any) {
                                            const match = /language-(\w+)/.exec(className || '');
                                            const codeString = String(children).replace(/\n$/, '');
                                            const codeId = `code-${i}-${match?.[1] || 'text'}`;

                                            return !inline && match ? (
                                                <div className="my-4 rounded-xl overflow-hidden border border-white/5 bg-black/60 shadow-inner">
                                                    <div className="flex items-center justify-between px-4 py-2 bg-white/[0.03] border-b border-white/5">
                                                        <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-white/20">{match[1]}</span>
                                                        <button
                                                            onClick={() => copyToClipboard(codeString, codeId)}
                                                            className="text-white/20 hover:text-white transition-all p-1 hover:bg-white/5 rounded"
                                                        >
                                                            {copiedId === codeId ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                                                        </button>
                                                    </div>
                                                    <SyntaxHighlighter
                                                        style={vscDarkPlus}
                                                        language={match[1]}
                                                        PreTag="div"
                                                        customStyle={{
                                                            margin: 0,
                                                            padding: '1.25rem',
                                                            fontSize: '12px',
                                                            lineHeight: '1.6',
                                                            backgroundColor: 'transparent',
                                                        }}
                                                        {...props}
                                                    >
                                                        {codeString}
                                                    </SyntaxHighlighter>
                                                </div>
                                            ) : (
                                                <code className={cn("bg-white/10 px-1.5 py-0.5 rounded text-accent font-mono text-[11px]", className)} {...props}>
                                                    {children}
                                                </code>
                                            );
                                        }
                                    }}
                                >
                                    {msg.content}
                                </ReactMarkdown>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {isLoading && (
                    <div className="flex gap-2 p-3 bg-white/5 border border-white/10 rounded-2xl w-fit animate-pulse">
                        <div className="w-2 h-2 rounded-full bg-accent/40" />
                        <div className="w-2 h-2 rounded-full bg-accent/60" />
                        <div className="w-2 h-2 rounded-full bg-accent/40" />
                    </div>
                )}
            </div>

            <div className="p-4 bg-white/[0.02] border-t border-white/5">
                <div className="relative">
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        placeholder="Ask Deepchat AI..."
                        className="w-full bg-white/5 border border-white/10 rounded-xl p-3 pr-12 text-sm text-white focus:outline-none focus:border-accent/40 transition-colors resize-none h-20"
                    />
                    <button
                        onClick={handleSend}
                        disabled={!input.trim() || isLoading}
                        className="absolute right-3 bottom-3 p-2 bg-accent text-white rounded-lg disabled:opacity-30 disabled:grayscale transition-all hover:glow"
                    >
                        <Send size={16} />
                    </button>
                </div>
                <p className="mt-2 text-[10px] text-white/30 text-center">
                    Powered by Deepchat AI Orchestration
                </p>
            </div>
        </div>
    );
};

export default ChatPanel;
