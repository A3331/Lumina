import React, { useState, useEffect } from 'react';

const SystemLogs = () => {
    const [logs, setLogs] = useState([]);

    // Simulate real-time logs from a websocket or polling
    useEffect(() => {
        const socket = new WebSocket('ws://localhost:8000/ws/logs');
        socket.onmessage = (event) => {
            const newLog = JSON.parse(event.data);
            setLogs(prev => [newLog, ...prev].slice(0, 50)); // Keep last 50
        };
        return () => socket.close();
    }, []);

    return (
        <div className="bg-slate-900 text-green-400 p-6 rounded-3xl font-mono text-xs h-64 overflow-y-auto shadow-2xl border-4 border-slate-800">
            <div className="flex items-center gap-2 mb-4 text-slate-400 border-b border-slate-800 pb-2">
                <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                <span>LIVE SYSTEM ENGINE LOGS</span>
            </div>
            {logs.map((log, i) => (
                <div key={i} className="mb-1">
                    <span className="opacity-50">[{log.time}]</span> 
                    <span className={log.type === 'ERROR' ? 'text-red-400' : 'text-blue-400'}> {log.module}</span>: 
                    <span className="text-gray-100"> {log.message}</span>
                </div>
            ))}
            {logs.length === 0 && <div className="text-slate-600 italic">Waiting for scraper activity...</div>}
        </div>
    );
};

export default SystemLogs;