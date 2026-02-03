"use client";

import React from 'react';
import { Files, Search, GitBranch, Play, Settings, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
    activeTab: string;
    setActiveTab: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
    const tabs = [
        { id: 'files', icon: Files, label: 'Explorer' },
        { id: 'search', icon: Search, label: 'Search' },
        { id: 'chat', icon: MessageSquare, label: 'Deepchat AI' },
        { id: 'git', icon: GitBranch, label: 'Source Control' },
        { id: 'run', icon: Play, label: 'Run & Debug' },
    ];

    return (
        <div className="w-16 h-full flex flex-col items-center py-4 glass border-r border-white/5 z-20">
            <div className="mb-8 p-2 bg-accent/20 rounded-lg glow">
                <div className="w-6 h-6 bg-accent rounded-sm rotate-45" />
            </div>

            <div className="flex-1 flex flex-col gap-4">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                            "p-3 rounded-xl transition-all duration-200 group relative",
                            activeTab === tab.id
                                ? "bg-white/10 text-accent shadow-lg"
                                : "text-white/40 hover:text-white/80 hover:bg-white/5"
                        )}
                        title={tab.label}
                    >
                        <tab.icon size={20} strokeWidth={1.5} />
                        {activeTab === tab.id && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-accent rounded-r-full" />
                        )}
                    </button>
                ))}
            </div>

            <div className="mt-auto">
                <button className="p-3 text-white/40 hover:text-white/80 transition-colors">
                    <Settings size={20} strokeWidth={1.5} />
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
