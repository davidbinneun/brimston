import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { HardDrive, Circle, Send } from 'lucide-react';

export default function Console({ log, status, onSendCommand }) {
  const consoleEndRef = useRef(null);
  const [rawCommand, setRawCommand] = useState('');
  const [isSending, setIsSending] = useState(false);

  const scrollToBottom = () => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollTop = consoleEndRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [log]);

  const statusColors = {
    idle: 'text-gray-600',
    connecting: 'text-orange-500 animate-pulse',
    live: 'text-green-600 animate-pulse',
    error: 'text-red-600',
    disconnected: 'text-gray-600',
  };

  const handleSendCommand = async (e) => {
    e.preventDefault();
    if (!rawCommand.trim() || isSending) return;

    setIsSending(true);
    try {
      await onSendCommand(rawCommand.trim());
      setRawCommand('');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card className="bg-texture-gray border border-gray-500">
      <CardHeader className="bg-black text-white flex flex-row items-center justify-between">
        <CardTitle className="flex items-center">
          <HardDrive className="mr-2" /> RCON Console
        </CardTitle>
        <div className="flex items-center gap-2 text-sm">
            <Circle className={`w-3 h-3 ${statusColors[status.state] || 'text-gray-600'}`} />
            <span className="text-gray-200">{status.message}</span>
        </div>
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <div 
          ref={consoleEndRef} 
          className="bg-black p-4 h-64 overflow-y-auto font-mono text-sm text-gray-300 whitespace-pre-wrap break-words border border-gray-500"
        >
          {log.map((entry, index) => {
            const time = new Date(entry.timestamp).toLocaleTimeString();
            let color = 'text-lime-400';
            if (entry.content.startsWith('>')) color = 'text-cyan-400';
            if (entry.type === 'error') color = 'text-red-400';
            if (entry.type === 'status') color = 'text-orange-400';
            
            return (
              <div key={index} className="flex">
                <span className="text-gray-500 mr-2 flex-shrink-0">[{time}]</span>
                <span className={color}>
                  {entry.content}
                </span>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSendCommand} className="flex gap-2">
          <Input
            value={rawCommand}
            onChange={(e) => setRawCommand(e.target.value)}
            placeholder="Send raw RCON command (e.g., admin.say Hello all)"
            className="flex-1 font-mono text-sm bg-black text-white border-gray-500 placeholder-gray-500"
            disabled={isSending}
          />
          <Button
            type="submit"
            size="sm"
            disabled={!rawCommand.trim() || isSending}
            className="btn-orange-textured"
          >
            <Send className="w-4 h-4 mr-1" />
            Send
          </Button>
        </form>
        <p className="text-xs text-gray-600">
          Advanced: Send raw RCON commands directly to the server. Commands are sent exactly as typed.
        </p>
      </CardContent>
    </Card>
  );
}