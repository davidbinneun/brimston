
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Gamepad2, Map } from 'lucide-react';

const MAP_IMAGES = {
  "Arica Harbor": "https://images.bf-games.net/maps/bc2/arica_harbor_2.png",
  "Port Valdez": "https://images.bf-games.net/maps/bc2/port_valdez.png",
  "Isla Inocentes": "https://images.bf-games.net/maps/bc2/isla_inocentes.png",
  "Laguna Presa": "https://images.bf-games.net/maps/bc2/laguna_presa.png",
  "Atacama Desert": "https://images.bf-games.net/maps/bc2/atacama_desert_2.png",
  "White Pass": "https://images.bf-games.net/maps/bc2/white_pass.png",
  "Valparaiso": "https://images.bf-games.net/maps/bc2/valparaiso.png",
  "Nelson Bay": "https://images.bf-games.net/maps/bc2/nelson_bay.png",
  "Laguna Alta": "https://images.bf-games.net/maps/bc2/laguna_alta.png",
  "Panama Canal": "https://images.bf-games.net/maps/bc2/panama_canal.png",
  "Cold War": "https://images.bf-games.net/maps/bc2/cold_war.png",
  "Heavy Metal": "https://images.bf-games.net/maps/bc2/heavy_metal.png",
};

const ServerStatus = ({ serverInfo }) => {
  const { name, ip, players, maxPlayers, currentMap, gameMode } = serverInfo;
  const playerPercentage = (players / maxPlayers) * 100;

  return (
    <Card className="bg-gray-800/50 border-gray-700/50 overflow-hidden">
      <div className="relative">
        <img src={MAP_IMAGES[currentMap] || 'https://via.placeholder.com/800x200'} alt={currentMap} className="w-full h-32 object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-800/90 to-transparent" />
        <CardHeader className="absolute bottom-0 left-0 text-white p-4">
            <CardTitle className="text-2xl font-bold">{name}</CardTitle>
            <p className="text-gray-400">{ip}</p>
        </CardHeader>
      </div>
      <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="flex items-center space-x-3">
          <Users className="w-8 h-8 text-yellow-400" />
          <div>
            <p className="text-gray-400 text-sm">Players</p>
            <p className="text-xl font-bold">{players} / {maxPlayers}</p>
          </div>
        </div>
        <div className="col-span-2 md:col-span-1 flex items-center">
            <div className="w-full bg-gray-700 rounded-full h-2.5">
                <div className="bg-yellow-400 h-2.5 rounded-full" style={{ width: `${playerPercentage}%` }}></div>
            </div>
        </div>
        <div className="flex items-center space-x-3">
          <Map className="w-8 h-8 text-yellow-400" />
          <div>
            <p className="text-gray-400 text-sm">Map</p>
            <p className="text-xl font-bold">{currentMap}</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <Gamepad2 className="w-8 h-8 text-yellow-400" />
          <div>
            <p className="text-gray-400 text-sm">Mode</p>
            <p className="text-xl font-bold">{gameMode}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ServerStatus;
