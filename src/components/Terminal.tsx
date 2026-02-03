"use client";

import React, { useEffect, useRef } from 'react';
import { Terminal as XTerminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { io, Socket } from 'socket.io-client';
import 'xterm/css/xterm.css';

interface TerminalProps {
    socketRef: React.MutableRefObject<Socket | null>;
}

const Terminal: React.FC<TerminalProps> = ({ socketRef }) => {
    const terminalRef = useRef<HTMLDivElement>(null);
    const xtermRef = useRef<XTerminal | null>(null);

    useEffect(() => {
        if (!terminalRef.current) return;

        // Initialize xterm
        const term = new XTerminal({
            cursorBlink: true,
            fontFamily: "'Fira Code', monospace",
            fontSize: 14,
            theme: {
                background: '#09090b', // zinc-950
                foreground: '#f4f4f5', // zinc-100
                cursor: '#3b82f6',
                black: '#000000',
                red: '#ef4444',
                green: '#22c55e',
                yellow: '#eab308',
                blue: '#3b82f6',
                magenta: '#d946ef',
                cyan: '#06b6d4',
                white: '#ffffff',
            },
            allowTransparency: true,
        });

        const fitAddon = new FitAddon();
        term.loadAddon(fitAddon);
        term.open(terminalRef.current);
        xtermRef.current = term;

        // Use ResizeObserver to safely fit dimensions even during animations
        let resizeTimeout: NodeJS.Timeout;
        const resizeObserver = new ResizeObserver(() => {
            clearTimeout(resizeTimeout);
            // Check if element has significant dimensions to avoid xterm errors
            if (terminalRef.current && terminalRef.current.clientWidth > 10 && terminalRef.current.clientHeight > 10) {
                // Delay slightly to allow the DOM to fully settle (especially for animations)
                resizeTimeout = setTimeout(() => {
                    try {
                        if (xtermRef.current && xtermRef.current.element) {
                            fitAddon.fit();
                            if (socketRef.current?.connected) {
                                socketRef.current.emit('resize', {
                                    cols: xtermRef.current.cols,
                                    rows: xtermRef.current.rows
                                });
                            }
                        }
                    } catch (e) {
                        console.warn("Terminal fit failed:", e);
                        // Silent fail for expected layout races
                    }
                }, 100);
            }
        });

        resizeObserver.observe(terminalRef.current);

        // Determine socket URL
        // In unified deployment (production), we use the same origin.
        // In dev, if they are running separately, we might need localhost:3002.
        // However, with the new unified server strategy, we should default to relative path string if possible,
        // or just let socket.io client auto-discover.

        let socketUrl = '';
        if (process.env.NEXT_PUBLIC_SOCKET_URL) {
            socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
        } else if (typeof window !== 'undefined') {
            // If we are on the same port (unified), 'undefined' or empty string lets socket.io connect to window.location
            socketUrl = '';
        }

        // Connect to Socket.IO server
        const socket = io(socketUrl, {
            path: '/api/socket/io', // Custom path to avoid conflict with Next.js HMR if needed, but standard is /socket.io
            // standard /socket.io is fine for most custom servers unless we proxy.
            // Let's stick to standard default path first.
        });
        socketRef.current = socket;

        socket.on('connect', () => {
            term.writeln('\x1b[1;32mWelcome to Deepchat Terminal\x1b[0m');
            term.writeln('Connected to local shell environment.');
            term.writeln('');
        });

        socket.on('data', (data) => {
            term.write(data);
        });

        term.onData((data) => {
            socket.emit('data', data);
        });

        return () => {
            resizeObserver.disconnect();
            socket.disconnect();
            term.dispose();
        };
    }, []);

    return <div ref={terminalRef} className="w-full h-full" />;
};

export default Terminal;
