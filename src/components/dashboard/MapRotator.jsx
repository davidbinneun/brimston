import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Map, RefreshCw } from 'lucide-react';

const MapRotator = ({ maps, currentMap, onChangeMap }) => {
  return (
    <Card className="bg-gray-800/50 border-gray-700/50">
      <CardHeader>
        <CardTitle className="flex items-center text-yellow-300">
          <Map className="mr-2" /> Map Rotation
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {maps.map((map) => (
            <li key={map} className="flex items-center justify-between">
              <span className={currentMap === map ? 'text-yellow-300 font-bold' : ''}>
                {map}
              </span>
              {currentMap !== map && (
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-transparent border-yellow-400/50 text-yellow-300 hover:bg-yellow-400/10 hover:text-yellow-200"
                  onClick={() => onChangeMap(map)}
                >
                  <RefreshCw className="w-3 h-3 mr-2" />
                  Switch
                </Button>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};

export default MapRotator;