import React, { useEffect, useRef } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { io, Socket } from 'socket.io-client';
import 'xterm/css/xterm.css';

interface TerminalProps {
  socketId: string;
}

export const Terminal: React.FC<TerminalProps> = ({ socketId }) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!terminalRef.current) return;

    // Initialize Xterm.js
    const term = new XTerm({
      cursorBlinking: true,
      fontFamily: "'Fira Code', 'Courier New', monospace",
      fontSize: 13,
      theme: {
        background: '#09090b',
        foreground: '#e4e4e7',
        cursor: '#a1a1aa',
        black: '#09090b',
        red: '#ef4444',
        green: '#22c55e',
        yellow: '#eab308',
        blue: '#3b82f6',
        magenta: '#d946ef',
        cyan: '#06b6d4',
        white: '#f4f4f5',
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    term.writeln('\x1b[36m⚡ Cloud Exec Sandbox Terminal Initialized.\x1b[0m');
    term.writeln('\x1b[90mWaiting for code execution trigger...\x1b[0m\r\n');

    // Connect to Socket.io Server
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:4002');
    socketRef.current = socket;

    socket.on('connect', () => {
      term.writeln(`\x1b[32m✓ Socket tunnel established. Session ID: ${socketId}\x1b[0m`);
      // Join a socket room corresponding to the unique execution ID / socketId
      socket.emit('join-exec-room', socketId);
    });

    socket.on('exec-output', (payload: { data: string }) => {
      // Write incoming data from the Docker container output stream directly to the terminal
      term.write(payload.data);
    });

    socket.on('disconnect', () => {
      term.writeln('\r\n\x1b[31m✗ Socket tunnel disconnected from sandbox host.\x1b[0m');
    });

    // Handle window resize
    const handleResize = () => {
      try {
        fitAddon.fit();
      } catch (err) {
        console.error(err);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      socket.disconnect();
      term.dispose();
    };
  }, [socketId]);

  return (
    <div className="terminal-panel">
      <div className="terminal-header">
        <div className="terminal-dots">
          <span className="dot dot-red"></span>
          <span className="dot dot-yellow"></span>
          <span className="dot dot-green"></span>
        </div>
        <span className="terminal-title">bash (interactive-sandbox)</span>
      </div>
      <div ref={terminalRef} className="terminal-container" />
    </div>
  );
};
