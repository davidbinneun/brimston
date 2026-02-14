import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Loader2, Check, X } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function FloatingMic({ variant = "mobile" }) {
    const [isListening, setIsListening] = useState(false);
    const [commandStatus, setCommandStatus] = useState('idle'); // 'idle', 'processing', 'success', 'error'
    const [status, setStatus] = useState('Ready');
    const [position, setPosition] = useState({ x: window.innerWidth - 80, y: window.innerHeight - 80 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [longPressTimer, setLongPressTimer] = useState(null);
    const [canDrag, setCanDrag] = useState(false);
    const [touchMoved, setTouchMoved] = useState(false);
    const recognitionRef = useRef(null);

    const isDesktop = variant === 'desktop';

    useEffect(() => {
        if (!('webkitSpeechRecognition' in window)) {
            setStatus('Voice recognition not supported by your browser.');
            return;
        }

        const recognition = new window.webkitSpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            setStatus('Listening...');
            setIsListening(true);
            setCommandStatus('idle');
        };

        recognition.onresult = (event) => {
            const finalTranscript = event.results[0][0].transcript.trim();
            if (finalTranscript) {
                window.dispatchEvent(new CustomEvent('execute-voice-command', { detail: finalTranscript }));
            }
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            setStatus(event.error === 'no-speech' ? 'No speech detected.' : 'Voice recognition error.');
        };

        recognition.onend = () => {
            setStatus('Ready');
            setIsListening(false);
        };

        recognitionRef.current = recognition;

        const handleCommandStatus = (event) => {
            setCommandStatus(event.detail);
            if (event.detail === 'success' || event.detail === 'error') {
                setTimeout(() => setCommandStatus('idle'), 2000);
            }
        };

        window.addEventListener('command-status', handleCommandStatus);
        return () => window.removeEventListener('command-status', handleCommandStatus);
    }, []);

    const toggleListening = () => {
        if (!recognitionRef.current) return alert(status);
        if (isListening) recognitionRef.current.stop();
        else recognitionRef.current.start();
    };

    const handleMouseDown = (e) => {
        if (isDesktop) return;
        
        const timer = setTimeout(() => {
            setCanDrag(true);
            setIsDragging(true);
            setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
        }, 500);
        setLongPressTimer(timer);
    };

    const handleTouchStart = (e) => {
        if (isDesktop) return;
        
        const touch = e.touches[0];
        setTouchMoved(false);
        
        const timer = setTimeout(() => {
            if (!touchMoved) {
                setCanDrag(true);
                setIsDragging(true);
                setDragStart({ x: touch.clientX - position.x, y: touch.clientY - position.y });
            }
        }, 500);
        setLongPressTimer(timer);
    };

    const handleMouseUp = (e) => {
        if (isDesktop) {
            toggleListening();
            return;
        }
        
        if (longPressTimer) {
            clearTimeout(longPressTimer);
            setLongPressTimer(null);
        }
        
        if (!canDrag && !touchMoved) {
            // This was a tap, not a drag
            toggleListening();
        }
        
        setIsDragging(false);
        setCanDrag(false);
        setTouchMoved(false);
    };

    const handleTouchEnd = (e) => {
        if (isDesktop) return;
        
        if (longPressTimer) {
            clearTimeout(longPressTimer);
            setLongPressTimer(null);
        }
        
        if (!canDrag && !touchMoved) {
            // This was a tap, not a drag
            e.preventDefault();
            toggleListening();
        }
        
        setIsDragging(false);
        setCanDrag(false);
        setTouchMoved(false);
    };

    const handleMouseMove = (e) => {
        if (isDesktop || !isDragging || !canDrag) return;
        
        const newX = Math.max(0, Math.min(window.innerWidth - 64, e.clientX - dragStart.x));
        const newY = Math.max(0, Math.min(window.innerHeight - 64, e.clientY - dragStart.y));
        setPosition({ x: newX, y: newY });
    };

    const handleTouchMove = (e) => {
        if (isDesktop) return;
        
        setTouchMoved(true);
        
        if (isDragging && canDrag) {
            e.preventDefault();
            const touch = e.touches[0];
            const newX = Math.max(0, Math.min(window.innerWidth - 64, touch.clientX - dragStart.x));
            const newY = Math.max(0, Math.min(window.innerHeight - 64, touch.clientY - dragStart.y));
            setPosition({ x: newX, y: newY });
        }
    };

    useEffect(() => {
        if (isDragging && !isDesktop) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
            document.addEventListener('touchmove', handleTouchMove, { passive: false });
            document.addEventListener('touchend', handleTouchEnd);
        }
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.removeEventListener('touchmove', handleTouchMove);
            document.removeEventListener('touchend', handleTouchEnd);
        };
    }, [isDragging, dragStart, canDrag, isDesktop, touchMoved]);

    const getButtonIcon = () => {
        const iconSize = isDesktop ? "w-5 h-5" : "w-8 h-8";
        if (isListening) return <MicOff className={iconSize} />;
        switch (commandStatus) {
            case 'processing': return <Loader2 className={`${iconSize} animate-spin`} />;
            case 'success': return <Check className={iconSize} />;
            case 'error': return <X className={iconSize} />;
            default: return <Mic className={iconSize} />;
        }
    };

    const getBaseClass = () => {
        if (isListening) return 'bg-red-600 hover:bg-red-700 text-white animate-pulse';
        switch (commandStatus) {
            case 'processing': return 'bg-yellow-500 hover:bg-yellow-600 text-white';
            case 'success': return 'bg-green-500 text-white';
            case 'error': return 'bg-red-600 text-white';
            default: return 'btn-orange-textured hover:brightness-110';
        }
    };

    const getButtonClass = () => {
        const sizeClass = isDesktop ? "w-10 h-10" : "w-16 h-16";
        let baseClasses = `${sizeClass} shadow-xl transition-all duration-300 flex items-center justify-center select-none`;
        let stateClasses = getBaseClass();
        if (isDragging && !isDesktop) {
            return `${baseClasses} ${stateClasses} opacity-60 scale-110`;
        }
        return `${baseClasses} ${stateClasses}`;
    };

    if (isDesktop) {
        return (
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button
                            onClick={toggleListening}
                            className={getButtonClass()}
                            style={{ 
                                borderRadius: '50%',
                                border: '2px solid rgba(0,0,0,0.2)', 
                                boxShadow: '0 4px 16px rgba(0,0,0,0.2)' 
                            }}
                        >
                            {getButtonIcon()}
                        </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="bg-black text-white border-gray-700">
                        <p>{isListening ? 'Stop Listening' : 'Voice Command'}</p>
                        <p className="text-xs text-gray-400">Status: {status}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        );
    }
    
    // Mobile variant
    return (
        <div
            className="md:hidden"
            style={{ position: 'fixed', left: `${position.x}px`, top: `${position.y}px`, zIndex: 999999, touchAction: 'none' }}
        >
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button
                            onMouseDown={handleMouseDown}
                            onMouseUp={handleMouseUp}
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                            className={`floating-mic ${getButtonClass()}`}
                            style={{ 
                                borderRadius: '50%',
                                border: '2px solid rgba(0,0,0,0.2)', 
                                boxShadow: '0 8px 32px rgba(0,0,0,0.3)', 
                                cursor: isDragging ? 'grabbing' : 'grab' 
                            }}
                        >
                            {getButtonIcon()}
                        </button>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="bg-black text-white border-gray-700">
                        <p>{isDragging ? 'Dragging...' : isListening ? 'Stop Listening' : 'Tap: Voice Command'}</p>
                        <p className="text-xs text-gray-400">{isDragging ? 'Release to place' : 'Hold to drag'}</p>
                        <p className="text-xs text-gray-400">Status: {status}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
    );
}