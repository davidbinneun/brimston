
import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Server as ServerEntity } from '@/entities/Server';
import { User } from '@/entities/User';
import { rcon } from '@/functions/rcon';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Save, ServerCog, Image, FileText, Server } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import GameplaySettings from '../components/dashboard/GameplaySettings';

export default function ConfigurePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const serverId = new URLSearchParams(location.search).get('serverId');

  const [serverName, setServerName] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [description, setDescription] = useState('');
  const [gameplaySettings, setGameplaySettings] = useState(null);
  const [playerSettings, setPlayerSettings] = useState(null); // Added playerSettings state
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRequestPending, setIsRequestPending] = useState(false);
  const [message, setMessage] = useState(null);

  const loadCachedConfig = useCallback(() => {
    if (!serverId) return false;
    
    try {
      const cached = localStorage.getItem(`serverConfig_${serverId}`);
      if (cached) {
        const configData = JSON.parse(cached);
        const cacheAge = Date.now() - configData.timestamp;
        
        // Use cache if it's less than 5 minutes old
        if (cacheAge < 5 * 60 * 1000) {
          setServerName(configData.serverName || '');
          setBannerUrl(configData.bannerUrl || '');
          setDescription(configData.description || '');
          setGameplaySettings(configData.gameplaySettings || null);
          setPlayerSettings(configData.playerSettings || null); // Load player settings from cache
          return true;
        }
      }
    } catch (e) {
      console.error('Error loading cached config:', e);
    }
    return false;
  }, [serverId]);

  const fetchServerConfig = useCallback(async () => {
    if (!serverId) {
      navigate(createPageUrl('Servers'));
      return;
    }

    try {
      // Ensure server existence before proceeding with RCON
      await ServerEntity.get(serverId); 

      // Fetch current server configuration
      const nameResponse = await rcon({ serverId, command: 'vars.serverName' });
      const bannerResponse = await rcon({ serverId, command: 'vars.bannerUrl' });
      const descResponse = await rcon({ serverId, command: 'vars.serverDescription' });

      // Update state with fetched data, providing fallbacks for responses
      setServerName(nameResponse.data.response?.[0] === 'OK' ? nameResponse.data.response[1] || '' : '');
      setBannerUrl(bannerResponse.data.response?.[0] === 'OK' ? bannerResponse.data.response[1] || '' : '');
      setDescription(descResponse.data.response?.[0] === 'OK' ? descResponse.data.response[1] || '' : '');

      // Fetch gameplay settings using correct RCON variable names
      const friendlyFire = await rcon({ serverId, command: 'vars.friendlyFire' });
      const killCam = await rcon({ serverId, command: 'vars.killCam' });
      const miniMap = await rcon({ serverId, command: 'vars.miniMap' });
      const tdSpotting = await rcon({ serverId, command: 'vars.3dSpotting' });
      const miniMapSpotting = await rcon({ serverId, command: 'vars.miniMapSpotting' });
      const vehicleThirdPerson = await rcon({ serverId, command: 'vars.thirdPersonVehicleCameras' });
      const teamBalance = await rcon({ serverId, command: 'vars.teamBalance' });
      const crossHair = await rcon({ serverId, command: 'vars.crossHair' });
      const hardCore = await rcon({ serverId, command: 'vars.hardCore' });

      const settings = {};
      if (friendlyFire.data.response?.[0] === 'OK') settings.friendlyFire = friendlyFire.data.response[1] === 'true';
      if (killCam.data.response?.[0] === 'OK') settings.killCam = killCam.data.response[1] === 'true';
      if (miniMap.data.response?.[0] === 'OK') settings.miniMap = miniMap.data.response[1] === 'true';
      if (tdSpotting.data.response?.[0] === 'OK') settings.tdSpotting = tdSpotting.data.response[1] === 'true';
      if (miniMapSpotting.data.response?.[0] === 'OK') settings.miniMapSpotting = miniMapSpotting.data.response[1] === 'true';
      if (vehicleThirdPerson.data.response?.[0] === 'OK') settings.vehicleThirdPerson = vehicleThirdPerson.data.response[1] === 'true';
      if (teamBalance.data.response?.[0] === 'OK') settings.teamBalance = teamBalance.data.response[1] === 'true';
      if (crossHair.data.response?.[0] === 'OK') settings.crossHair = crossHair.data.response[1] === 'true';
      if (hardCore.data.response?.[0] === 'OK') settings.hardCore = hardCore.data.response[1] === 'true';

      setGameplaySettings(settings);
      
      // Fetch player and round settings
      const playerLimit = await rcon({ serverId, command: 'vars.playerLimit' });
      const maxPlayerLimit = await rcon({ serverId, command: 'vars.maxPlayerLimit' });
      const idleTimeout = await rcon({ serverId, command: 'vars.idleTimeout' });
      const rankLimit = await rcon({ serverId, command: 'vars.rankLimit' });
      const roundStartPlayerCount = await rcon({ serverId, command: 'vars.roundStartPlayerCount' });
      const roundRestartPlayerCount = await rcon({ serverId, command: 'vars.roundRestartPlayerCount' });
      const punkBuster = await rcon({ serverId, command: 'vars.punkBuster' });
      const ranked = await rcon({ serverId, command: 'vars.ranked' });

      const playerSettings = {};
      if (playerLimit.data.response?.[0] === 'OK') playerSettings.playerLimit = parseInt(playerLimit.data.response[1]) || 0;
      if (maxPlayerLimit.data.response?.[0] === 'OK') playerSettings.maxPlayerLimit = parseInt(maxPlayerLimit.data.response[1]) || 0;
      if (idleTimeout.data.response?.[0] === 'OK') playerSettings.idleTimeout = parseInt(idleTimeout.data.response[1]) || 0;
      if (rankLimit.data.response?.[0] === 'OK') playerSettings.rankLimit = parseInt(rankLimit.data.response[1]) || 0;
      if (roundStartPlayerCount.data.response?.[0] === 'OK') playerSettings.roundStartPlayerCount = parseInt(roundStartPlayerCount.data.response[1]) || 0;
      if (roundRestartPlayerCount.data.response?.[0] === 'OK') playerSettings.roundRestartPlayerCount = parseInt(roundRestartPlayerCount.data.response[1]) || 0;
      if (punkBuster.data.response?.[0] === 'OK') playerSettings.punkBuster = punkBuster.data.response[1] === 'true';
      if (ranked.data.response?.[0] === 'OK') playerSettings.ranked = ranked.data.response[1] === 'true';

      setPlayerSettings(playerSettings);
      
      // Update cache
      const configCache = {
        serverName: nameResponse.data.response?.[0] === 'OK' ? nameResponse.data.response[1] || '' : '',
        bannerUrl: bannerResponse.data.response?.[0] === 'OK' ? bannerResponse.data.response[1] || '' : '',
        description: descResponse.data.response?.[0] === 'OK' ? descResponse.data.response[1] || '' : '',
        gameplaySettings: settings,
        playerSettings: playerSettings, // Add player settings to cache
        timestamp: Date.now()
      };
      localStorage.setItem(`serverConfig_${serverId}`, JSON.stringify(configCache));
      
    } catch (error) {
      console.error('Failed to fetch server config:', error);
      setMessage({ type: 'error', title: 'Connection Failed', text: error.message });
    }
  }, [serverId, navigate]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        await User.me();
        
        // Try to load from cache first
        const cacheLoaded = loadCachedConfig();
        
        if (!cacheLoaded) {
          // No cache available, fetch fresh data
          setIsLoading(true);
          await fetchServerConfig();
          setIsLoading(false);
        }
      } catch (error) {
        navigate(createPageUrl('Index'));
      }
    };
    checkAuth();
  }, [fetchServerConfig, loadCachedConfig, navigate]);

  const handleGameplaySettingChange = useCallback(async (settingKey, value) => {
    // RCON variable name mapping - from help command output
    // Available vars: vars.teamBalance (NOT vars.autoBalance)
    const rconVar = {
      'tdSpotting': 'vars.3dSpotting',
      'friendlyFire': 'vars.friendlyFire',
      'miniMapSpotting': 'vars.miniMapSpotting',
      'killCam': 'vars.killCam',
      'vehicleThirdPerson': 'vars.thirdPersonVehicleCameras',
      'miniMap': 'vars.miniMap',
      'teamBalance': 'vars.teamBalance',
      'crossHair': 'vars.crossHair',
      'hardCore': 'vars.hardCore'
    }[settingKey];

    if (!rconVar) return;

    setIsRequestPending(true);

    // Optimistically update UI
    setGameplaySettings((prev) => ({ ...prev, [settingKey]: value }));

    const stringValue = value ? 'true' : 'false';

    try {
      const response = await rcon({ serverId, command: rconVar, params: [stringValue] });

      if (response.data.response?.[0] === 'OK') {
        setMessage({
          type: 'success',
          title: 'Setting Updated',
          text: `${settingKey} has been set to ${stringValue}.`
        });
        setTimeout(() => setMessage(null), 3000);
        
        // Update cache
        const cached = localStorage.getItem(`serverConfig_${serverId}`);
        if (cached) {
          const configData = JSON.parse(cached);
          if (configData.gameplaySettings) {
            configData.gameplaySettings[settingKey] = value;
          } else {
            configData.gameplaySettings = { [settingKey]: value };
          }
          configData.timestamp = Date.now();
          localStorage.setItem(`serverConfig_${serverId}`, JSON.stringify(configData));
        }
      } else {
        setMessage({
          type: 'warning',
          title: 'Warning',
          text: `Setting may not have been applied. Server response: ${response.data.response?.join(' ')}`
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        title: 'Failed to Update Setting',
        text: error.message
      });
      // Revert optimistic update on error
      setGameplaySettings((prev) => ({ ...prev, [settingKey]: !value }));
    } finally {
      setIsRequestPending(false);
    }
  }, [serverId]);

  const handlePlayerSettingChange = useCallback(async (settingKey, value) => {
    const rconVar = {
      'playerLimit': 'vars.playerLimit',
      'idleTimeout': 'vars.idleTimeout',
      'rankLimit': 'vars.rankLimit',
      'roundStartPlayerCount': 'vars.roundStartPlayerCount',
      'roundRestartPlayerCount': 'vars.roundRestartPlayerCount',
      'punkBuster': 'vars.punkBuster',
      'ranked': 'vars.ranked'
    }[settingKey];

    if (!rconVar) return;

    setIsRequestPending(true);
    setPlayerSettings((prev) => ({ ...prev, [settingKey]: value }));

    const stringValue = typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value);

    try {
      const response = await rcon({ serverId, command: rconVar, params: [stringValue] });

      if (response.data.response?.[0] === 'OK') {
        setMessage({
          type: 'success',
          title: 'Setting Updated',
          text: `${settingKey} has been set to ${stringValue}.`
        });
        setTimeout(() => setMessage(null), 3000);
        
        const cached = localStorage.getItem(`serverConfig_${serverId}`);
        if (cached) {
          const configData = JSON.parse(cached);
          if (configData.playerSettings) {
            configData.playerSettings[settingKey] = value;
          } else {
            configData.playerSettings = { [settingKey]: value };
          }
          configData.timestamp = Date.now();
          localStorage.setItem(`serverConfig_${serverId}`, JSON.stringify(configData));
        }
      } else {
        setMessage({
          type: 'warning',
          title: 'Warning',
          text: `Setting may not have been applied. Server response: ${response.data.response?.join(' ')}`
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        title: 'Failed to Update Setting',
        text: error.message
      });
      setPlayerSettings((prev) => ({ ...prev, [settingKey]: typeof value === 'boolean' ? !value : prev[settingKey] }));
    } finally {
      setIsRequestPending(false);
    }
  }, [serverId]);

  const handleSave = async () => {
    setIsSaving(true);
    setMessage(null);

    try {
      // Save server name
      const nameResponse = await rcon({
        serverId,
        command: 'vars.serverName',
        params: [serverName]
      });

      // Save banner URL
      const bannerResponse = await rcon({
        serverId,
        command: 'vars.bannerUrl',
        params: [bannerUrl]
      });

      // Save description
      const descResponse = await rcon({
        serverId,
        command: 'vars.serverDescription',
        params: [description]
      });

      const allSuccessful =
      nameResponse.data.response?.[0] === 'OK' &&
      bannerResponse.data.response?.[0] === 'OK' &&
      descResponse.data.response?.[0] === 'OK';

      if (allSuccessful) {
        setMessage({
          type: 'success',
          title: 'Configuration Saved',
          text: 'Server configuration has been updated successfully!'
        });
        
        // Update cache
        const configCache = {
          serverName,
          bannerUrl,
          description,
          gameplaySettings: gameplaySettings || {},
          playerSettings: playerSettings || {}, // Include player settings in the cache
          timestamp: Date.now()
        };
        localStorage.setItem(`serverConfig_${serverId}`, JSON.stringify(configCache));
      } else {
        setMessage({
          type: 'warning',
          title: 'Partial Success',
          text: 'Some settings may not have been applied. Check the server console.'
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        title: 'Save Failed',
        text: error.message
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>);
  }

  return (
    <div className="space-y-6">
      {message &&
      <Alert className={`${
      message.type === 'error' ? 'bg-red-100 border-red-400 text-red-800' :
      message.type === 'warning' ? 'bg-yellow-100 border-yellow-400 text-yellow-800' :
      'bg-green-100 border-green-400 text-green-800'}`
      }>
          <AlertTitle className="font-bold">{message.title}</AlertTitle>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      }

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6"> {/* Added space-y-6 for spacing between cards */}
          <Card className="bg-texture-gray border border-gray-500">
            <CardHeader className="bg-black text-white">
              <CardTitle className="flex items-center">
                <ServerCog className="mr-2" /> Server Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div>
                <Label htmlFor="serverName" className="flex items-center text-black mb-2">
                  <Server className="w-4 h-4 mr-2" />
                  Server Name
                </Label>
                <Input
                  id="serverName"
                  value={serverName}
                  onChange={(e) => setServerName(e.target.value)}
                  placeholder="Enter server name..."
                  className="input-textured border-gray-500" />

              </div>

              <div>
                <Label htmlFor="bannerUrl" className="flex items-center text-black mb-2">
                  <Image className="w-4 h-4 mr-2" />
                  Banner URL
                </Label>
                <Input
                  id="bannerUrl"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="https://example.com/banner.png"
                  className="input-textured border-gray-500" />

                <p className="text-xs text-gray-600 mt-1 mb-3">Use a direct image URL. Size should be 512x64 pixels</p>
                
                {bannerUrl ?
                <div className="mt-3">
                    <img
                    src={bannerUrl}
                    alt="Server Banner"
                    className="w-full border border-gray-500 bg-black"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }} />

                    <div
                    style={{ display: 'none' }}
                    className="w-full h-48 bg-gray-800 border border-gray-500 flex items-center justify-center text-gray-400">

                      <div className="text-center">
                        <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>Unable to load banner image</p>
                        <p className="text-xs mt-1">Check if the URL is valid and accessible</p>
                      </div>
                    </div>
                  </div> :

                <div className="w-full h-48 bg-gray-800 border border-gray-500 flex items-center justify-center text-gray-400 mt-3">
                    <div className="text-center">
                      <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No banner configured</p>
                      <p className="text-xs mt-1">Add a banner URL to display it here</p>
                    </div>
                  </div>
                }
              </div>

              <div>
                <Label htmlFor="description" className="flex items-center text-black mb-2">
                  <FileText className="w-4 h-4 mr-2" />
                  Server Description
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter server description..."
                  rows={4}
                  className="input-textured border-gray-500" />

              </div>

              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full btn-orange-textured">

                {isSaving ?
                <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </> :

                <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Configuration
                  </>
                }
              </Button>
            </CardContent>
          </Card>

          {/* New Player & Round Settings Card */}
          <Card className="bg-texture-gray border border-gray-500">
            <CardHeader className="bg-black text-white">
              <CardTitle className="flex items-center">
                <ServerCog className="mr-2" /> Player & Round Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="playerLimit" className="text-black mb-2 block">
                    Current Player Limit
                  </Label>
                  <Input
                    id="playerLimit"
                    type="number"
                    value={playerSettings?.playerLimit || 0}
                    onChange={(e) => handlePlayerSettingChange('playerLimit', parseInt(e.target.value) || 0)}
                    className="input-textured border-gray-500"
                    disabled={isRequestPending}
                  />
                  <p className="text-xs text-gray-600 mt-1">Max: {playerSettings?.maxPlayerLimit || 0}</p>
                </div>

                <div>
                  <Label htmlFor="idleTimeout" className="text-black mb-2 block">
                    Idle Timeout (seconds)
                  </Label>
                  <Input
                    id="idleTimeout"
                    type="number"
                    value={playerSettings?.idleTimeout || 0}
                    onChange={(e) => handlePlayerSettingChange('idleTimeout', parseInt(e.target.value) || 0)}
                    className="input-textured border-gray-500"
                    disabled={isRequestPending}
                  />
                  <p className="text-xs text-gray-600 mt-1">0 = disabled</p>
                </div>

                <div>
                  <Label htmlFor="rankLimit" className="text-black mb-2 block">
                    Rank Limit
                  </Label>
                  <Input
                    id="rankLimit"
                    type="number"
                    value={playerSettings?.rankLimit || 0}
                    onChange={(e) => handlePlayerSettingChange('rankLimit', parseInt(e.target.value) || 0)}
                    className="input-textured border-gray-500"
                    disabled={isRequestPending}
                  />
                  <p className="text-xs text-gray-600 mt-1">0 = no limit</p>
                </div>

                <div>
                  <Label htmlFor="roundStartPlayerCount" className="text-black mb-2 block">
                    Round Start Player Count
                  </Label>
                  <Input
                    id="roundStartPlayerCount"
                    type="number"
                    value={playerSettings?.roundStartPlayerCount || 0}
                    onChange={(e) => handlePlayerSettingChange('roundStartPlayerCount', parseInt(e.target.value) || 0)}
                    className="input-textured border-gray-500"
                    disabled={isRequestPending}
                  />
                </div>

                <div>
                  <Label htmlFor="roundRestartPlayerCount" className="text-black mb-2 block">
                    Round Restart Player Count
                  </Label>
                  <Input
                    id="roundRestartPlayerCount"
                    type="number"
                    value={playerSettings?.roundRestartPlayerCount || 0}
                    onChange={(e) => handlePlayerSettingChange('roundRestartPlayerCount', parseInt(e.target.value) || 0)}
                    className="input-textured border-gray-500"
                    disabled={isRequestPending}
                  />
                </div>
              </div>

              <div className="flex gap-6 pt-4 border-t border-gray-400">
                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="punkBuster"
                    checked={playerSettings?.punkBuster || false}
                    onChange={(e) => handlePlayerSettingChange('punkBuster', e.target.checked)}
                    disabled={isRequestPending}
                    className="w-5 h-5 cursor-pointer"
                  />
                  <Label htmlFor="punkBuster" className="text-black cursor-pointer">
                    PunkBuster Enabled
                  </Label>
                </div>

                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="ranked"
                    checked={playerSettings?.ranked || false}
                    onChange={(e) => handlePlayerSettingChange('ranked', e.target.checked)}
                    disabled={isRequestPending}
                    className="w-5 h-5 cursor-pointer"
                  />
                  <Label htmlFor="ranked" className="text-black cursor-pointer">
                    Ranked Server
                  </Label>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1 space-y-6"> {/* Added space-y-6 for spacing if more cards are added here later */}
          {gameplaySettings &&
          <GameplaySettings
            settings={gameplaySettings}
            onSettingChange={handleGameplaySettingChange}
            isLoading={isRequestPending} />

          }
        </div>
      </div>
    </div>);

}
