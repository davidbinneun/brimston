import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Gamepad2, Skull, Eye, ShieldAlert, Radio, Video, Orbit, Map, Scale, Crosshair } from 'lucide-react';

const SETTING_CONFIG = [
    { key: 'hardCore', label: 'Hardcore', icon: Skull },
    { key: 'tdSpotting', label: '3D Spotting', icon: Eye },
    { key: 'friendlyFire', label: 'Friendly Fire', icon: ShieldAlert },
    { key: 'miniMapSpotting', label: 'Minimap Spotting', icon: Radio },
    { key: 'killCam', label: 'Killcam', icon: Video },
    { key: 'vehicleThirdPerson', label: '3rd Person Vehicle Cam', icon: Orbit },
    { key: 'miniMap', label: 'Minimap', icon: Map },
    { key: 'teamBalance', label: 'Team Balance', icon: Scale },
    { key: 'crossHair', label: 'Crosshair', icon: Crosshair },
];

export default function GameplaySettings({ settings, onSettingChange, isLoading }) {
    if (!settings) {
        return null;
    }

    return (
        <Card className="bg-texture-gray border border-gray-500">
            <CardHeader className="bg-black text-white">
                <CardTitle className="flex items-center">
                    <Gamepad2 className="mr-2" /> Gameplay Settings
                </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-1">
                {SETTING_CONFIG.map(({ key, label, icon: Icon }) => (
                    <div
                        key={key}
                        className="flex items-center p-2 justify-between bg-texture-light-gray border border-gray-400"
                    >
                        <Label htmlFor={key} className="flex items-center gap-3 text-black font-semibold cursor-pointer">
                            <Icon className="w-5 h-5 text-orange-600" />
                            {label}
                        </Label>
                        <Checkbox
                            id={key}
                            checked={settings[key] === true || settings[key] === 'true'}
                            onCheckedChange={(checked) => onSettingChange(key, checked)}
                            disabled={isLoading}
                            className="w-6 h-6 border-2 border-gray-600 data-[state=checked]:bg-orange-500 data-[state=checked]:text-white"
                        />
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}