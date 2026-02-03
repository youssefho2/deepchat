"use client";

import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '@/components/Sidebar';
import MonacoEditor from '@/components/Editor';
import ChatPanel from '@/components/ChatPanel';
import dynamic from 'next/dynamic';

const Terminal = dynamic(() => import('@/components/Terminal'), {
  ssr: false,
});

import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, FileText, FileCode, Play, Terminal as TerminalIcon, Lock, ShieldCheck, ArrowRight } from 'lucide-react';
import { Socket } from 'socket.io-client';

const DEEPCHAT_ACCESS_KEY = process.env.NEXT_PUBLIC_DEEPCHAT_ACCESS_KEY || 'youssef-2026';

const AccessKeyGate = ({ onAuthorize }: { onAuthorize: () => void }) => {
  const [inputKey, setInputKey] = useState('');
  const [error, setError] = useState(false);

  const handleAuth = () => {
    if (inputKey === DEEPCHAT_ACCESS_KEY) {
      onAuthorize();
    } else {
      setError(true);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen w-screen bg-gradient-to-br from-gray-900 to-black text-white p-4">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-gray-800/50 backdrop-blur-lg border border-gray-700 rounded-xl shadow-2xl p-8 max-w-md w-full text-center"
      >
        <ShieldCheck className="w-16 h-16 text-accent mx-auto mb-6" />
        <h1 className="text-3xl font-bold mb-3 text-white">Deepchat IDE Access</h1>
        <p className="text-gray-400 mb-6">
          Enter your access key to unlock the full Deepchat IDE experience.
        </p>

        <div className="relative mb-4">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
          <input
            type="password"
            placeholder="Enter Access Key"
            className={cn(
              "w-full pl-12 pr-4 py-3 rounded-lg bg-gray-700 border focus:outline-none focus:ring-2 transition-all text-white",
              error ? "border-red-500 focus:border-red-500 focus:ring-red-500" : "border-gray-600 focus:border-accent focus:ring-accent"
            )}
            value={inputKey}
            onChange={(e) => {
              setInputKey(e.target.value);
              setError(false);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleAuth()}
          />
        </div>

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-red-400 text-sm mb-4"
          >
            Invalid access key. Please try again.
          </motion.p>
        )}

        <button
          onClick={handleAuth}
          className="w-full bg-accent hover:bg-accent/90 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center transition-all duration-200 group"
        >
          Unlock IDE
          <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      </motion.div>
    </div>
  );
};

interface FileItem {
  id: string;
  name: string;
  content: string;
  language: string;
}

const DEFAULT_FILES: FileItem[] = [
  {
    id: '1',
    name: 'index.ts',
    content: '// Welcome to Deepchat IDE\n// Start coding here!\n\nconsole.log("Hello Deepchat!");',
    language: 'typescript'
  }
];

export default function Home() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [activeTab, setActiveTab] = useState('files');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [activeFileId, setActiveFileId] = useState<string>('');
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [showTerminal, setShowTerminal] = useState(true);

  const socketRef = useRef<Socket | null>(null);

  // Check authorization on mount
  useEffect(() => {
    const auth = sessionStorage.getItem('deepchat_auth');
    if (auth === 'true' || DEEPCHAT_ACCESS_KEY === 'public') {
      setIsAuthorized(true);
    }
  }, []);

  const handleAuthorize = () => {
    sessionStorage.setItem('deepchat_auth', 'true');
    setIsAuthorized(true);
  };

  // Load from localStorage
  useEffect(() => {
    const savedFiles = localStorage.getItem('deepchat-files');
    const savedActiveId = localStorage.getItem('deepchat-active-id');

    if (savedFiles) {
      try {
        const parsed = JSON.parse(savedFiles);
        setFiles(parsed);
        if (savedActiveId && parsed.find((f: FileItem) => f.id === savedActiveId)) {
          setActiveFileId(savedActiveId);
        } else if (parsed.length > 0) {
          setActiveFileId(parsed[0].id);
        }
      } catch (e) {
        setFiles(DEFAULT_FILES);
        setActiveFileId(DEFAULT_FILES[0].id);
      }
    } else {
      setFiles(DEFAULT_FILES);
      setActiveFileId(DEFAULT_FILES[0].id);
    }
    setIsLoaded(true);
  }, []);

  // Auto-save and persistence
  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem('deepchat-files', JSON.stringify(files));
    localStorage.setItem('deepchat-active-id', activeFileId);
  }, [files, activeFileId, isLoaded]);

  const activeFile = files.find(f => f.id === activeFileId) || files[0];

  const handleCreateFile = () => {
    if (!newFileName.trim()) return;

    const ext = newFileName.split('.').pop()?.toLowerCase();
    let lang = 'plaintext';

    if (ext === 'py') lang = 'python';
    else if (ext === 'cpp' || ext === 'cc' || ext === 'h') lang = 'cpp';
    else if (ext === 'cs') lang = 'csharp';
    else if (ext === 'html') lang = 'html';
    else if (ext === 'js' || ext === 'jsx') lang = 'javascript';
    else if (ext === 'ts' || ext === 'tsx') lang = 'typescript';
    else if (ext === 'css') lang = 'css';
    else if (ext === 'json') lang = 'json';
    else if (ext === 'java') lang = 'java';

    const newFile: FileItem = {
      id: Date.now().toString(),
      name: newFileName,
      content: '',
      language: lang
    };

    setFiles([...files, newFile]);
    setActiveFileId(newFile.id);
    setNewFileName('');
    setIsCreatingFile(false);
  };

  const updateActiveFileContent = (newContent: string | undefined) => {
    if (newContent === undefined) return;
    setFiles(prev => prev.map(f => f.id === activeFileId ? { ...f, content: newContent } : f));
  };

  const deleteFile = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (files.length <= 1) return;

    const newFiles = files.filter(f => f.id !== id);
    setFiles(newFiles);
    if (activeFileId === id) {
      setActiveFileId(newFiles[0].id);
    }
  };

  const handleRun = () => {
    if (!activeFile || !socketRef.current) return;

    // 1. Sync file to backend
    socketRef.current.emit('saveFile', {
      filename: activeFile.name,
      content: activeFile.content
    });

    // 2. Open terminal if closed
    setShowTerminal(true);

    // 3. Defer execution slightly to ensure file write
    setTimeout(() => {
      socketRef.current?.emit('runFile', {
        filename: activeFile.name
      });
    }, 200);
  };

  if (!isLoaded) return <div className="h-screen w-screen bg-background flex items-center justify-center text-white/20">Loading Deepchat...</div>;
  if (!isAuthorized) return <AccessKeyGate onAuthorize={handleAuthorize} />;

  return (
    <main className="flex h-screen w-screen bg-background text-foreground overflow-hidden">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Explorer */}
      <div className={cn(
        "h-full glass border-r border-white/5 transition-all duration-300 relative z-10",
        activeTab === 'chat' ? "w-0 opacity-0 overflow-hidden" : "w-64 opacity-100"
      )}>
        <div className="p-4 h-full flex flex-col font-sans">
          <div className="flex items-center justify-between mb-6 px-2">
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Explorer</h3>
            <button
              onClick={() => setIsCreatingFile(true)}
              className="p-1 hover:bg-white/5 rounded text-white/40 hover:text-accent transition-colors"
            >
              <Plus size={16} />
            </button>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto custom-scrollbar">
            <AnimatePresence>
              {isCreatingFile && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="px-2 mb-2"
                >
                  <input
                    autoFocus
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateFile();
                      if (e.key === 'Escape') setIsCreatingFile(false);
                    }}
                    placeholder="filename.ext"
                    className="w-full bg-white/5 border border-accent/30 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent transition-all"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {files.map((file) => (
              <div
                key={file.id}
                onClick={() => setActiveFileId(file.id)}
                className={cn(
                  "group flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] cursor-pointer transition-all duration-200",
                  activeFileId === file.id
                    ? "bg-accent/10 text-white shadow-[inset_0_0_0_1px_rgba(59,130,246,0.2)]"
                    : "text-white/40 hover:text-white/80 hover:bg-white/[0.02]"
                )}
              >
                <div className="flex items-center gap-2 truncate">
                  {file.language === 'html' ? <FileCode size={14} className="text-orange-400" /> : <FileText size={14} />}
                  <span className="truncate">{file.name}</span>
                </div>
                {files.length > 1 && (
                  <button
                    onClick={(e) => deleteFile(e, file.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-white/40 hover:text-red-400"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-background/50">
        <header className="h-12 glass border-b border-white/5 flex items-center px-6 justify-between shrink-0 font-sans">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-[11px] text-white/30">
              <span>project</span>
              <span>/</span>
            </div>
            <span className="text-[11px] font-medium text-white/90 tracking-wide">{activeFile?.name}</span>
            <div className="px-2 py-0.5 rounded-full bg-white/5 border border-white/5 text-[9px] uppercase tracking-wider text-white/40">
              {activeFile?.language}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRun}
              className="flex items-center gap-2 px-3 py-1 bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/20 rounded-md transition-all text-[10px] font-bold uppercase tracking-wider hover:shadow-lg hover:shadow-green-500/10 active:scale-95"
            >
              <Play size={10} fill="currentColor" />
              Run
            </button>

            <button
              onClick={() => setShowTerminal(!showTerminal)}
              className={cn(
                "p-1.5 rounded-md transition-all",
                showTerminal ? "text-white bg-white/10" : "text-white/40 hover:text-white"
              )}
            >
              <TerminalIcon size={14} />
            </button>
          </div>
        </header>

        <div className="flex-1 flex flex-col relative overflow-hidden">
          <div className={cn("flex-1 relative transition-all duration-300", showTerminal ? "h-[60%]" : "h-full")}>
            {activeFile && (
              <MonacoEditor
                key={activeFile.id}
                code={activeFile.content}
                language={activeFile.language}
                onChange={updateActiveFileContent}
              />
            )}
          </div>

          <AnimatePresence>
            {showTerminal && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "40%", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="border-t border-white/5 bg-black/40 backdrop-blur-md flex flex-col z-20"
              >
                <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/5">
                  <div className="flex items-center gap-2 text-xs text-white/60">
                    <TerminalIcon size={12} />
                    <span>Terminal</span>
                  </div>
                  <button onClick={() => setShowTerminal(false)} className="text-white/40 hover:text-white">
                    <X size={12} />
                  </button>
                </div>
                <div className="flex-1 p-2 overflow-hidden bg-[#09090b]">
                  <Terminal socketRef={socketRef} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* AI Chat Sidebar */}
      <motion.div
        initial={false}
        animate={{ width: activeTab === 'chat' ? 400 : 0 }}
        className="overflow-hidden bg-background shrink-0"
      >
        <ChatPanel />
      </motion.div>

      {/* Aesthetic Background Elements */}
      <div className="fixed -top-48 -left-48 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[160px] pointer-events-none z-0" />
      <div className="fixed -bottom-48 -right-48 w-[500px] h-[500px] bg-blue-900/5 rounded-full blur-[160px] pointer-events-none z-0" />
    </main>
  );
}
