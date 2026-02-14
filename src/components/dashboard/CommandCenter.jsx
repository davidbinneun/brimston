
import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const CommandCenter = ({ lastCommand }) => {
  const [textCommand, setTextCommand] = useState('');

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (textCommand.trim()) {
      window.dispatchEvent(new CustomEvent('execute-voice-command', { detail: textCommand.trim() }));
      setTextCommand('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleTextSubmit(e);
    }
  };

  return (
    <Card className="bg-texture-gray border border-gray-500">
      <CardHeader className="bg-black text-white">
        <CardTitle className="flex items-center">
          <Send className="mr-2" /> Command Center
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <form onSubmit={handleTextSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            <Input
              value={textCommand}
              onChange={(e) => setTextCommand(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter text command (e.g., kick player John)..."
              className="flex-1 border border-gray-500 text-black placeholder-gray-500 input-textured"
            />
            <Button
              type="submit"
              size="icon"
              className="btn-orange-textured"
              disabled={!textCommand.trim()}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-700">Use text input or the floating mic button on mobile.</span>
          </div>
          
          {lastCommand && (
            <div className="p-2 bg-texture-light-gray text-xs border border-gray-500">
              <span className="font-bold text-black">Last Command: </span>
              <span className="text-gray-700">{lastCommand}</span>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
};

export default CommandCenter;
