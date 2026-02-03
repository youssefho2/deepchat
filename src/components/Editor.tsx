"use client";

import React, { useEffect, useState } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';

interface EditorProps {
    code: string;
    language: string;
    onChange: (value: string | undefined) => void;
}

const MonacoEditor: React.FC<EditorProps> = ({ code, language, onChange }) => {
    const handleEditorDidMount: OnMount = (editor, monaco) => {
        // Define a custom theme for a premium feel
        monaco.editor.defineTheme('deepchat-dark', {
            base: 'vs-dark',
            inherit: true,
            rules: [],
            colors: {
                'editor.background': '#050505',
                'editor.lineHighlightBackground': '#111111',
                'editorCursor.foreground': '#3b82f6',
                'editor.selectionBackground': '#3b82f633',
                'editorBracketMatch.background': '#3b82f644',
                'editorBracketMatch.border': '#3b82f6',
            },
        });
        monaco.editor.setTheme('deepchat-dark');
    };

    return (
        <div className="w-full h-full overflow-hidden border-r border-white/5">
            <Editor
                height="100%"
                language={language}
                value={code}
                theme="vs-dark"
                onMount={handleEditorDidMount}
                onChange={onChange}
                options={{
                    fontSize: 14,
                    fontFamily: "'Fira Code', 'Monaco', 'Cascadia Code', monospace",
                    minimap: { enabled: false },
                    scrollbar: {
                        vertical: 'hidden',
                        horizontal: 'hidden',
                    },
                    lineNumbers: 'on',
                    roundedSelection: true,
                    scrollBeyondLastLine: false,
                    readOnly: false,
                    automaticLayout: true,
                    padding: { top: 20 },
                }}
            />
        </div>
    );
};

export default MonacoEditor;
