import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Swords, Shield, Users, UserCheck } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const GAME_MODES = [
    { name: 'Conquest', icon: Swords },
    { name: 'Rush', icon: Shield },
    { name: 'Squad Deathmatch', icon: Users },
    { name: 'Squad Rush', icon: UserCheck }
];

export default function GameModeSwitcher({ currentGameMode, onGameModeChange, isLoading }) {
    return (
        <Card className="bg-texture-gray border border-gray-500">
            <CardHeader className="bg-black text-white">
                <CardTitle className="flex items-center">
                    <Swords className="mr-2" /> Game Mode
                </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <TooltipProvider>
                        {GAME_MODES.map(({ name, icon: Icon }) => {
                            const isCurrent = currentGameMode?.toLowerCase() === name.toLowerCase();
                            return (
                                <Tooltip key={name}>
                                    <TooltipTrigger asChild>
                                        <Button
                                            disabled={true}
                                            className={`flex flex-col h-20 items-center justify-center gap-2 transition-all duration-200 cursor-not-allowed ${
                                                isCurrent
                                                    ? 'btn-orange-textured'
                                                    : 'bg-texture-white border-gray-500 text-gray-400 opacity-60'
                                            }`}
                                        >
                                            <Icon className="w-6 h-6" />
                                            <span className="text-sm font-semibold text-center">{name}</span>
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent className="bg-gray-800 text-white border-gray-700">
                                        <p>{isCurrent ? `Current Mode: ${name}` : 'Switching game modes not available'}</p>
                                    </TooltipContent>
                                </Tooltip>
                            );
                        })}
                    </TooltipProvider>
                </div>
            </CardContent>
        </Card>
    );
}