import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { User, BarChart, Wifi, Axe, Users } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const PlayerList = ({ players, onKickPlayer }) => {
  const attackers = players.filter(p => p.team === 1);
  const defenders = players.filter(p => p.team === 2);
  const other = players.filter(p => p.team !== 1 && p.team !== 2);

  const PlayerTable = ({ teamName, teamPlayers }) => (
    <div>
      <h3 className="text-lg font-bold text-yellow-300 mb-2">{teamName} ({teamPlayers.length})</h3>
      <div className="border border-gray-700/50 rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-gray-700/50 hover:bg-gray-800/20">
              <TableHead><User className="inline-block w-4 h-4 mr-1" /> Player</TableHead>
              <TableHead><BarChart className="inline-block w-4 h-4 mr-1" /> Score</TableHead>
              <TableHead><Wifi className="inline-block w-4 h-4 mr-1" /> Ping</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teamPlayers.map((player) => (
              <TableRow key={player.guid} className="border-gray-700/50 hover:bg-gray-800/50">
                <TableCell className="font-medium">{player.name}</TableCell>
                <TableCell>{player.score}</TableCell>
                <TableCell>{player.ping}ms</TableCell>
                <TableCell>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => onKickPlayer(player.name)}>
                            <Axe className="w-4 h-4 text-red-400 hover:text-red-500" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent className="bg-gray-800 text-white border-gray-700">
                        <p>Kick {player.name}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );

  return (
    <Card className="bg-gray-800/50 border-gray-700/50">
      <CardHeader>
        <CardTitle className="flex items-center text-yellow-300">
          <Users className="mr-2" /> Player List
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {players.length > 0 ? (
            <>
                <PlayerTable teamName="Attackers" teamPlayers={attackers} />
                <PlayerTable teamName="Defenders" teamPlayers={defenders} />
                {other.length > 0 && <PlayerTable teamName="Other" teamPlayers={other} />}
            </>
        ) : (
            <p className="text-gray-400 text-center py-8">No players currently on the server.</p>
        )}
      </CardContent>
    </Card>
  );
};

export default PlayerList;