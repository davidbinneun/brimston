
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Server as ServerEntity } from "@/entities/Server";
import { User } from "@/entities/User";
import { rcon } from "@/functions/rcon";
import { useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import CommandCenter from "../components/dashboard/CommandCenter";
import Console from '../components/dashboard/Console';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Terminal, ShieldAlert, ArrowLeft, Loader2, ServerCrash, RefreshCw, Server, Users, Map, User as UserIcon, BarChart, Wifi, Axe, Circle, Repeat, Skull, UserCog } from "lucide-react";
import GameModeSwitcher from "../components/dashboard/GameModeSwitcher";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Dashboard() {
  const [serverData, setServerData] = useState(null);
  const [lastCommand, setLastCommand] = useState(null);
  const [commandResponse, setCommandResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isResolvingServer, setIsResolvingServer] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [consoleLog, setConsoleLog] = useState([]);
  const [consoleStatus, setConsoleStatus] = useState({ state: 'idle', message: 'Not Connected' });
  const refreshIntervalRef = useRef(null);
  const lastRefreshTimeRef = useRef(0);
  const requestInProgressRef = useRef(false);
  const [isRequestPending, setIsRequestPending] = useState(false);
  const [isRateLimited, setIsRateLimited] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const serverId = new URLSearchParams(location.search).get('serverId');

  useEffect(() => {
    const resolveServer = async () => {
        // If we have a serverId in URL, we're good to go
        if (serverId) {
            setIsResolvingServer(false);
            return;
        }

        // Check if user is trying to access another page - don't redirect them
        const currentPath = location.pathname;
        if (currentPath.includes('Servers') || currentPath.includes('servers')) {
            // User is trying to access servers page, don't interfere
            setIsLoading(false); // Make sure loading state is cleared if not resolving server
            setIsResolvingServer(false);
            return;
        }

        const lastServerId = localStorage.getItem('lastServerId');
        if (lastServerId) {
            navigate(createPageUrl(`Dashboard?serverId=${lastServerId}`), { replace: true });
            return;
        }

        try {
            const user = await User.me();
            const userServers = await ServerEntity.filter({ created_by: user.email });

            if (userServers.length === 1) {
                const singleServerId = userServers[0].id;
                localStorage.setItem('lastServerId', singleServerId);
                navigate(createPageUrl(`Dashboard?serverId=${singleServerId}`), { replace: true });
            } else {
                // If no servers or multiple servers, go to servers page to choose/add
                navigate(createPageUrl('Servers'), { replace: true });
            }
        } catch (e) {
            console.error("Error resolving server or user not logged in:", e);
            navigate(createPageUrl('Index'), { replace: true });
        }
    };

    // Only run resolution if we're actually on the Dashboard page or root ('/')
    if (location.pathname.includes('Dashboard') || location.pathname === '/') {
        resolveServer();
    }
  }, [serverId, navigate, location.pathname]);

  const MAP_NAMES = {
    // Vietnam Maps - Conquest
    "levels/nam_mp_002cq": "Vantage Point",
    "levels/nam_mp_003cq": "Hill 137",
    "levels/nam_mp_005cq": "Cao Son Temple",
    "levels/nam_mp_006cq": "Phu Bai Valley",
    "levels/nam_mp_007cq": "Operation Hastings",

    // Vietnam Maps - Rush
    "levels/nam_mp_002r": "Vantage Point",
    "levels/nam_mp_003r": "Hill 137",
    "levels/nam_mp_005r": "Cao Son Temple",
    "levels/nam_mp_006r": "Phu Bai Valley",
    "levels/nam_mp_007r": "Operation Hastings",

    // Vietnam Maps - Squad Rush
    "levels/nam_mp_002sr": "Vantage Point",
    "levels/nam_mp_003sr": "Hill 137",
    "levels/nam_mp_005sr": "Cao Son Temple",
    "levels/nam_mp_006sr": "Phu Bai Valley",
    "levels/nam_mp_007sr": "Operation Hastings",

    // Vietnam Maps - Squad Deathmatch
    "levels/nam_mp_002sdm": "Vantage Point",
    "levels/nam_mp_003sdm": "Hill 137",
    "levels/nam_mp_005sdm": "Cao Son Temple",
    "levels/nam_mp_006sdm": "Phu Bai Valley",
    "levels/nam_mp_007sdm": "Operation Hastings",

    // Base Game - Conquest
    "levels/mp_001": "Panama Canal",
    "levels/mp_003": "Laguna Alta",
    "levels/mp_005": "Atacama Desert",
    "levels/mp_006cq": "Arica Harbor",
    "levels/mp_007": "White Pass",
    "levels/mp_008cq": "Nelson Bay",
    "levels/mp_009cq": "Laguna Presa",
    "levels/mp_012cq": "Port Valdez",
    "levels/bc1_oasis_cq": "Oasis",
    "levels/bc1_harvest_day_cq": "Harvest Day",
    "levels/mp_sp_005cq": "Heavy Metal",

    // Base Game - Rush
    "levels/mp_002": "Valparaiso",
    "levels/mp_004": "Isla Inocentes",
    "levels/mp_005gr": "Atacama Desert",
    "levels/mp_006": "Arica Harbor",
    "levels/mp_007gr": "White Pass",
    "levels/mp_008": "Nelson Bay",
    "levels/mp_009gr": "Laguna Presa",
    "levels/mp_012gr": "Port Valdez",
    "levels/mp_sp_002gr": "Cold War",
    "levels/bc1_harvest_day_gr": "Harvest Day",
    "levels/bc1_oasis_gr": "Oasis",

    // Base Game - Squad Rush
    "levels/mp_sp_002sr": "Cold War",
    "levels/bc1_harvest_day_sr": "Harvest Day",
    "levels/mp_003sr": "Laguna Alta",
    "levels/mp_009sr": "Laguna Presa",
    "levels/bc1_oasis_sr": "Oasis",
    "levels/mp_001sr": "Panama Canal",
    "levels/mp_012sr": "Port Valdez",
    "levels/mp_002sr": "Valparaiso",

    // Base Game - Squad Deathmatch
    "levels/mp_006sdm": "Arica Harbor",
    "levels/bc1_harvest_day_sdm": "Harvest Day",
    "levels/mp_sp_005sdm": "Heavy Metal",
    "levels/mp_004sdm": "Isla Inocentes",
    "levels/mp_009sdm": "Laguna Presa",
    "levels/mp_008sdm": "Nelson Bay",
    "levels/bc1_oasis_sdm": "Oasis",
    "levels/mp_001sdm": "Panama Canal",
    "levels/mp_sp_002sdm": "Cold War",
    "levels/mp_007sdm": "White Pass"
  };

  const SQUAD_NAME_TO_ID = {
    'alpha': 1, 'bravo': 2, 'charlie': 3, 'delta': 4, 'echo': 5, 'foxtrot': 6, 'golf': 7, 'hotel': 8,
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8,
    '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
    'none': 0, 'unassigned': 0, 'zero': 0, '0': 0
  };

  const findMapByNameAndMode = (mapName, gameMode = null) => {
    const normalizeString = (str) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
    const normalizedMapName = normalizeString(mapName);
    const normalizedGameMode = gameMode ? normalizeString(gameMode) : null;

    let bestMatchCode = null;
    let bestMatchDisplayName = null;
    let bestScore = Infinity;

    for (const [code, displayName] of Object.entries(MAP_NAMES)) {
        const normalizedDisplayName = normalizeString(displayName);

        const matrix = [];
        for (let i = 0; i <= normalizedDisplayName.length; i++) {
            matrix[i] = [i];
        }
        for (let j = 1; j <= normalizedMapName.length; j++) {
            matrix[0][j] = j;
        }

        for (let i = 1; i <= normalizedDisplayName.length; i++) {
            for (let j = 1; j <= normalizedMapName.length; j++) {
                if (normalizedDisplayName.charAt(i - 1) === normalizedMapName.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }

        let score = matrix[normalizedDisplayName.length][normalizedMapName.length];

        if (normalizedDisplayName.includes(normalizedMapName) || normalizedMapName.includes(normalizedDisplayName)) {
            score = Math.min(score, Math.abs(normalizedDisplayName.length - normalizedMapName.length));
        }

        const mapWords = normalizedMapName.split(/\s+/);
        const displayWords = normalizedDisplayName.split(/\s+/);
        let wordMatches = 0;
        for (const mapWord of mapWords) {
            for (const displayWord of displayWords) {
                if (displayWord.includes(mapWord) || mapWord.includes(displayWord)) {
                    wordMatches++;
                    break;
                }
            }
        }
        if (wordMatches > 0) {
            score -= wordMatches * 2;
        }

        if (score < bestScore) {
            bestScore = score;
            bestMatchCode = code;
            bestMatchDisplayName = displayName;
        }
    }

    if (!bestMatchCode) {
        return null;
    }

    if (normalizedGameMode) {
        const potentialMatches = Object.entries(MAP_NAMES).filter(([code, name]) =>
            normalizeString(name) === normalizeString(bestMatchDisplayName)
        );

        let foundSpecificModeMatch = null;
        for (const [code, name] of potentialMatches) {
            const lowerCaseCode = code.toLowerCase();

            if ((normalizedGameMode.includes('conquest') || normalizedGameMode.includes('cq')) && lowerCaseCode.includes('cq')) {
                foundSpecificModeMatch = { code, name };
                break;
            }
            if ((normalizedGameMode.includes('rush') && !normalizedGameMode.includes('squad'))) {
                if (lowerCaseCode.includes('gr') ||
                    (!lowerCaseCode.includes('cq') && !lowerCaseCode.includes('sr') && !lowerCaseCode.includes('sdm') &&
                     (lowerCaseCode.includes('mp_002') || lowerCaseCode.includes('mp_004') || lowerCaseCode.includes('mp_006') ||
                      lowerCaseCode.includes('mp_008') || lowerCaseCode.includes('mp_012') ||
                      (lowerCaseCode.includes('mp_sp_002') && !lowerCaseCode.includes('sdm')) || // Exclude SDM for Cold War
                      (lowerCaseCode.includes('nam_mp') && lowerCaseCode.includes('r') && !lowerCaseCode.includes('sr'))
                      ))) {
                    foundSpecificModeMatch = { code, name };
                    break;
                }
            }
            if (normalizedGameMode.includes('squad') && normalizedGameMode.includes('rush') && lowerCaseCode.includes('sr')) {
                foundSpecificModeMatch = { code, name };
                break;
            }
            if (normalizedGameMode.includes('squad') && normalizedGameMode.includes('death') && lowerCaseCode.includes('sdm')) {
                foundSpecificModeMatch = { code, name };
                break;
            }
        }

        if (foundSpecificModeMatch) {
            return foundSpecificModeMatch;
        }
    }

    return { code: bestMatchCode, name: bestMatchDisplayName };
  };

  const fetchServerData = useCallback(async (isBackgroundRefresh = false) => {
    if (!serverId) {
      setIsLoading(false);
      return;
    }

    const now = Date.now();
    const minInterval = isBackgroundRefresh ? 10000 : 5000;

    if (now - lastRefreshTimeRef.current < minInterval) {
      console.log(`Rate limiting: Skipping request, too soon since last refresh (${now - lastRefreshTimeRef.current}ms < ${minInterval}ms)`);
      setIsRateLimited(true);
      setTimeout(() => setIsRateLimited(false), 3000);
      return;
    }

    if (requestInProgressRef.current) {
      console.log("Skipping request: another request is already in progress");
      return;
    }

    if (!isBackgroundRefresh) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    requestInProgressRef.current = true;
    setIsRequestPending(true);
    setError(null);
    setIsRateLimited(false);

    try {
      const serverDetails = await ServerEntity.get(serverId);
      const responses = await Promise.all([
        rcon({ serverId, command: 'getDashboardData' }),
        // rcon({ serverId, command: 'listRconCommands' }) // Removed as availableCommands state is removed
      ]);

      const data = responses[0].data;
      // const commandsData = responses[1].data; // Removed as availableCommands state is removed

      lastRefreshTimeRef.current = now;

      // Extract available commands if provided - Removed as availableCommands state is removed
      // if (commandsData.commands && Array.isArray(commandsData.commands)) {
      //   setAvailableCommands(commandsData.commands);
      // } else if (commandsData.response && Array.isArray(commandsData.response) && commandsData.response[0] === 'OK') {
      //   setAvailableCommands(commandsData.response.slice(1));
      // } else if (commandsData.error) {
      //   console.error("Error fetching RCON commands:", commandsData.error);
      // }

      if (data.log) {
         setConsoleLog(data.log);
         setConsoleStatus({ state: 'live', message: `Live - Last update: ${new Date().toLocaleTimeString()}` });
      }
      if (data.error) throw new Error(data.error);

      const serverResponse = data.response ? (Array.isArray(data.response) ? data.response.join(' ') : data.response) : 'No response from server.';

      if (serverResponse.toLowerCase().includes('ok') || serverResponse.toLowerCase().includes('success')) {
        // Handle server info parsing
      } else {
        // Handle server info parsing failure
      }

      const serverInfo = data.serverInfo || [];
      const mapList = data.mapList || [];
      const players = data.players || [];
      const gamePortResponse = data.gamePort || [];
      const rawServerInfo = serverInfo[0] === 'OK' ? serverInfo.slice(1) : serverInfo;
      const mapInfoIndex = rawServerInfo.findIndex(item =>
        item && typeof item === 'string' && item.toLowerCase().startsWith('levels/')
      );

      let serverName, currentPlayers, maxPlayers, gameMode, currentMap, currentMapCode;

      if (mapInfoIndex > 2) {
        serverName = rawServerInfo.slice(0, mapInfoIndex - 3).join(' ');
        currentPlayers = parseInt(rawServerInfo[mapInfoIndex - 3]) || 0;
        maxPlayers = parseInt(rawServerInfo[mapInfoIndex - 2]) || 0;
        gameMode = rawServerInfo[mapInfoIndex - 1] || 'Unknown';
        currentMapCode = rawServerInfo[mapInfoIndex].toLowerCase();

        currentMap = MAP_NAMES[currentMapCode] || currentMapCode;

      } else {
        console.warn("Could not parse serverInfo based on map code. Using fallback parsing.");
        serverName = serverDetails.name;
        currentPlayers = parseInt(rawServerInfo[1]) || 0;
        maxPlayers = parseInt(rawServerInfo[2]) || 0;
        gameMode = rawServerInfo[3] || 'Unknown';

        const foundMapCode = rawServerInfo.find(item =>
          item && typeof item === 'string' && item.toLowerCase().startsWith('levels/')
        );

        if (foundMapCode) {
          currentMapCode = foundMapCode.toLowerCase();
          currentMap = MAP_NAMES[foundMapCode.toLowerCase()] || foundMapCode;
        } else {
          currentMapCode = '';
          currentMap = 'Unknown';
        }
      }

      // Parse game port with improved logic
      let gamePort = 'N/A';
      if (gamePortResponse && gamePortResponse.length > 0) {
        if (gamePortResponse[0] === 'OK' && gamePortResponse.length > 1) {
          gamePort = gamePortResponse[1];
        } else if (gamePortResponse[0] !== 'OK' && !isNaN(parseInt(gamePortResponse[0]))) {
          // Sometimes the port is returned directly without 'OK' prefix
          gamePort = gamePortResponse[0];
        }
      }

      // If we still don't have a valid port, use BFBC2 default
      if (gamePort === 'N/A' || !gamePort) {
        gamePort = '19567'; // Default BFBC2 game port
        console.log("Using default BFBC2 game port:", gamePort);
      }

      const parsedPlayers = [];
      let playerData = players[0] === 'OK' ? players.slice(1) : players;

      if (playerData.length > 1) {
          const columnCount = parseInt(playerData[0], 10);
          if (!isNaN(columnCount) && playerData.length > columnCount + 1) {
              const numPlayers = parseInt(playerData[columnCount + 1], 10);
              const dataStartIndex = columnCount + 2;
              const columns = playerData.slice(1, columnCount + 1);
              const colMap = columns.reduce((acc, col, i) => ({ ...acc, [col]: i }), {});

              for (let i = 0; i < numPlayers; i++) {
                  const playerStartIndex = dataStartIndex + (i * columnCount);
                  if (playerStartIndex + columnCount <= playerData.length) {
                      const p_info = playerData.slice(playerStartIndex, playerStartIndex + columnCount);

                      const teamId = parseInt(p_info[colMap['teamId']]) || 0;
                      let teamName = `Team ${teamId}`;
                      if (teamId === 1) teamName = "Americans";
                      else if (teamId === 2) teamName = "Russians";

                      parsedPlayers.push({
                          name: p_info[colMap['name']] || 'N/A',
                          guid: p_info[colMap['guid']] || '',
                          team: teamId,
                          teamName: teamName,
                          squad: parseInt(p_info[colMap['squadId']]) || 0,
                          kills: parseInt(p_info[colMap['kills']]) || 0,
                          deaths: parseInt(p_info[colMap['deaths']]) || 0,
                          score: parseInt(p_info[colMap['score']]) || 0,
                          ping: parseInt(p_info[colMap['ping']]) || 0,
                      });
                  }
              }
          }
      }

      let mapDataResponse = mapList[0] === 'OK' ? mapList.slice(1) : mapList;
      let mapCodes = [];
      if (mapDataResponse.length > 0) {
          // Parse map codes from response with rounds parameter
          // Format: mapcode1 rounds1 mapcode2 rounds2 ...
          for (let i = 0; i < mapDataResponse.length; i += 2) {
              if (mapDataResponse[i] && mapDataResponse[i].toLowerCase().startsWith('levels/')) {
                  mapCodes.push(mapDataResponse[i]);
              }
          }
      }

      const mapRotation = [];
      for (const mapCodeItem of mapCodes) {
        const mapName = MAP_NAMES[mapCodeItem.toLowerCase()] || mapCodeItem;
        mapRotation.push({ code: mapCodeItem, name: mapName });
      }

      setServerData({
        serverName,
        ip: serverDetails.ip,
        gamePort: gamePort,
        currentPlayers,
        maxPlayers,
        gameMode,
        currentMap,
        currentMapCode,
        players: parsedPlayers,
        mapRotation
      });

      // Cache server configuration for Configure page
      if (serverId) {
        const configCache = {
          serverName: serverName,
          bannerUrl: '', // Will be fetched from serverInfo if available
          description: '', // Will be fetched from serverInfo if available
          gameplaySettings: data.gameplaySettings || {},
          timestamp: Date.now()
        };
        
        // Try to extract banner and description from serverInfo if available
        try {
          const nameResponse = await rcon({ serverId, command: 'vars.serverName' });
          const bannerResponse = await rcon({ serverId, command: 'vars.bannerUrl' });
          const descResponse = await rcon({ serverId, command: 'vars.serverDescription' });
          
          if (nameResponse.data.response?.[0] === 'OK') configCache.serverName = nameResponse.data.response[1] || serverName;
          if (bannerResponse.data.response?.[0] === 'OK') configCache.bannerUrl = bannerResponse.data.response[1] || '';
          if (descResponse.data.response?.[0] === 'OK') configCache.description = descResponse.data.response[1] || '';
        } catch (e) {
          console.log('Could not fetch additional config data for cache:', e.message);
        }
        
        localStorage.setItem(`serverConfig_${serverId}`, JSON.stringify(configCache));
      }

    } catch (e) {
      console.error("Dashboard refresh error:", e);
      const errorMessage = e.message || "Failed to connect to server.";
      setConsoleStatus({ state: 'error', message: 'Connection Failed' }); // Added status update
      if (errorMessage.includes('Rate limit') || errorMessage.includes('429')) {
        setError("Rate limit exceeded. Please wait before refreshing.");
        setIsRateLimited(true);
        setTimeout(() => setIsRateLimited(false), 15000); // Re-enable after 15 seconds
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
      requestInProgressRef.current = false;
      setIsRequestPending(false);
    }
  }, [
    serverId,
    setIsLoading,
    setIsRefreshing,
    setIsRequestPending,
    setError,
    setIsRateLimited,
    setConsoleLog,
    setConsoleStatus,
    setServerData
  ]);

  const executeCommand = useCallback(async (command, params = [], successMessage) => {
    if (isRequestPending) {
      setCommandResponse({ title: "Please Wait", description: "Another request is in progress. Please wait." });
      return;
    }

    window.dispatchEvent(new CustomEvent('command-status', { detail: 'processing' }));
    setIsRequestPending(true);
    setCommandResponse(null);
    setLastCommand(`${command} ${Array.isArray(params) ? params.join(' ') : JSON.stringify(params)}`);

    try {
      const response = await rcon({ serverId, command, params });
      const data = response.data;

      if(data.log) {
        setConsoleLog(prev => [...prev, ...data.log]);
      }
      if (data.error) throw new Error(data.error);

      const serverResponse = data.response ? (Array.isArray(data.response) ? data.response.join(' ') : data.response) : 'No response from server.';

      if (serverResponse.toLowerCase().includes('ok') || serverResponse.toLowerCase().includes('success')) {
        setCommandResponse({ title: "Success", description: `${successMessage || 'Command successful.'} Server response: ${serverResponse}` });
        window.dispatchEvent(new CustomEvent('command-status', { detail: 'success' }));
      } else {
        setCommandResponse({ title: "Warning", variant: "destructive", description: `Command sent, but server did not confirm success. Response: ${serverResponse}` });
        window.dispatchEvent(new CustomEvent('command-status', { detail: 'success' })); // Treat warning as success for button color
      }

      // Delay the refresh to prevent rate limiting
      setTimeout(() => fetchServerData(true), 2000);
    } catch (e) {
      window.dispatchEvent(new CustomEvent('command-status', { detail: 'error' }));
      if (e.message.includes('429') || e.message.includes('Rate limit')) {
        setCommandResponse({ title: "Rate Limited", description: "Too many requests. Please wait before trying again." });
        setIsRateLimited(true);
        setTimeout(() => setIsRateLimited(false), 15000);
      } else {
        setCommandResponse({ title: "Error", description: e.message });
      }
    } finally {
        setIsRequestPending(false);
    }
  }, [
    serverId,
    fetchServerData,
    setIsRequestPending,
    setCommandResponse,
    setLastCommand,
    setConsoleLog,
    setIsRateLimited
  ]);

  const handleRawCommand = useCallback(async (rawCommandString) => {
    // Parse the raw command string into command and params
    // e.g., "admin.say Hello World all" -> command: "admin.say", params: ["Hello", "World", "all"]
    const parts = rawCommandString.split(' ');
    const command = parts[0];
    const params = parts.slice(1);

    // Add to console log immediately
    const timestamp = new Date().toISOString();
    setConsoleLog(prev => [...prev, {
      type: 'send',
      content: `> ${rawCommandString}`,
      timestamp
    }]);

    try {
      const response = await rcon({ serverId, command, params });
      const data = response.data;

      // Add response to console log
      if (data.log) {
        setConsoleLog(prev => [...prev, ...data.log]);
      } else {
        const serverResponse = data.response ? (Array.isArray(data.response) ? data.response.join(' ') : data.response) : 'No response from server.';
        setConsoleLog(prev => [...prev, {
          type: 'receive',
          content: `< ${serverResponse}`,
          timestamp: new Date().toISOString()
        }]);
      }

      if (data.error) {
        setConsoleLog(prev => [...prev, {
          type: 'error',
          content: `Error: ${data.error}`,
          timestamp: new Date().toISOString()
        }]);
      }
    } catch (error) {
      setConsoleLog(prev => [...prev, {
        type: 'error',
        content: `Error: ${error.message}`,
        timestamp: new Date().toISOString()
      }]);
    }
  }, [serverId, setConsoleLog]);

  // Uses Levenshtein distance to find the most likely player from a spoken name
  const findClosestPlayer = useCallback((spokenName, players) => {
    if (!spokenName || players.length === 0) return null;

    const normalizeString = (str) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
    const normalizedSpoken = normalizeString(spokenName);

    let bestMatch = null;
    let bestScore = Infinity;

    players.forEach(player => {
      const normalizedPlayerName = normalizeString(player.name);

      let score = 0;
      const maxLen = Math.max(normalizedSpoken.length, normalizedPlayerName.length);

      if (maxLen === 0) return;

      const matrix = [];
      for (let i = 0; i <= normalizedPlayerName.length; i++) {
        matrix[i] = [i];
      }
      for (let j = 1; j <= normalizedSpoken.length; j++) {
        matrix[0][j] = j;
      }

      for (let i = 1; i <= normalizedPlayerName.length; i++) {
        for (let j = 1; j <= normalizedSpoken.length; j++) {
          if (normalizedPlayerName.charAt(i - 1) === normalizedSpoken.charAt(j - 1)) {
            matrix[i][j] = matrix[i - 1][j - 1];
          } else {
            matrix[i][j] = Math.min(
              matrix[i - 1][j - 1] + 1,
              matrix[i][j - 1] + 1,
              matrix[i - 1][j] + 1
            );
          }
        }
      }

      score = matrix[normalizedPlayerName.length][normalizedSpoken.length];

      if (normalizedPlayerName.includes(normalizedSpoken) || normalizedSpoken.includes(normalizedPlayerName)) {
        score = Math.min(score, Math.abs(normalizedPlayerName.length - normalizedSpoken.length));
      }

      const lengthDifference = Math.abs(normalizedPlayerName.length - normalizedSpoken.length);
      const adjustedScore = score + (lengthDifference * 0.1);

      if (adjustedScore < bestScore) {
        bestScore = adjustedScore;
        bestMatch = player;
      }
    });

    const longerLength = Math.max(normalizedSpoken.length, bestMatch ? normalizeString(bestMatch.name).length : 0);
    const maxAllowedDistance = longerLength * 0.5;

    return (bestMatch && bestScore <= maxAllowedDistance) ? bestMatch : null;
  }, []);

  const findClosestMatch = useCallback((spokenWord, candidates) => {
    if (!spokenWord || candidates.length === 0) return null;
    const normalizeString = (str) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
    const normalizedSpoken = normalizeString(spokenWord);
    let bestMatch = null;
    let bestScore = Infinity;

    candidates.forEach(candidate => {
        const normalizedCandidate = normalizeString(candidate);
        const maxLen = Math.max(normalizedSpoken.length, normalizedCandidate.length);
        if (maxLen === 0) return;

        const matrix = [];
        for (let i = 0; i <= normalizedCandidate.length; i++) { matrix[i] = [i]; }
        for (let j = 1; j <= normalizedSpoken.length; j++) { matrix[0][j] = j; }
        for (let i = 1; i <= normalizedCandidate.length; i++) {
            for (let j = 1; j <= normalizedSpoken.length; j++) {
                if (normalizedCandidate.charAt(i - 1) === normalizedSpoken.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
                }
            }
        }
        const score = matrix[normalizedCandidate.length][normalizedSpoken.length];
        
        if (score < bestScore) {
            bestScore = score;
            bestMatch = candidate;
        }
    });
    
    const longerLength = Math.max(normalizedSpoken.length, bestMatch ? normalizeString(bestMatch).length : 0);
    const maxAllowedDistance = longerLength * 0.4;
    return (bestMatch && bestScore <= maxAllowedDistance) ? bestMatch : null;
  }, []);

  const getAvailableMapsForCurrentMode = useCallback(() => {
    // Return the actual server map rotation instead of predefined lists
    if (!serverData || !serverData.mapRotation) {
        return [];
    }
    return serverData.mapRotation.sort((a, b) => a.name.localeCompare(b.name));
  }, [serverData]);

  const handleVoiceCommand = useCallback((command) => {
    let lowerCaseCommand = command.toLowerCase();
    
    const commandVerbs = ['change', 'kick', 'switch', 'move', 'set', 'turn', 'say', 'broadcast', 'restart', 'next'];
    const words = lowerCaseCommand.split(' ');
    const firstWord = words[0];
    const matchedVerb = findClosestMatch(firstWord, commandVerbs);

    if (matchedVerb && matchedVerb !== firstWord) {
      words[0] = matchedVerb;
      lowerCaseCommand = words.join(' ');
    }

    if (lowerCaseCommand.startsWith("change map")) {
      const mapCommand = command.substring(command.lastIndexOf('map') + 3).trim();

      if (!mapCommand) {
        setCommandResponse({
          title: "Invalid Command",
          description: "Please specify a map name. Example: 'Change map Arica Harbor'"
        });
        return;
      }

      const currentGameMode = serverData?.gameMode || null;
      const foundMap = findMapByNameAndMode(mapCommand, currentGameMode);

      if (foundMap) {
        executeCommand('changeMapNow', [foundMap.code], `Changing map to ${foundMap.name}...`);
      } else {
        const availableMaps = getAvailableMapsForCurrentMode().map(m => m.name).slice(0, 10).join(', ');
        setCommandResponse({
          title: "Map Not Found",
          description: `Could not find a close match for "${mapCommand}" in current game mode (${serverData?.gameMode || 'Unknown'}). Available maps: ${availableMaps}...`
        });
      }
    } else if (lowerCaseCommand.startsWith("kick player") || lowerCaseCommand.startsWith("kick")) {
      let playerName = "";
      if (lowerCaseCommand.startsWith("kick player")) {
        playerName = command.substring(12).trim();
      } else if (lowerCaseCommand.startsWith("kick")) {
        playerName = command.substring(5).trim();
      }

      if (!playerName) {
        setCommandResponse({
          title: "Invalid Command",
          description: "Please specify a player name to kick. Example: 'Kick player John' or 'Kick John'"
        });
        return;
      }

      const closestPlayer = findClosestPlayer(playerName, serverData?.players || []);

      if (closestPlayer) {
        const reason = "Kicked by admin via voice command.";
        executeCommand('admin.kickPlayer', [closestPlayer.name, `"${reason}"`],
          `Found player: ${closestPlayer.name} (from your command: "${playerName}"). Kicking...`);
      } else {
        setCommandResponse({
          title: "Player Not Found",
          description: `Could not find a player matching "${playerName}". Available players: ${serverData?.players?.map(p => p.name).join(', ') || 'none'}`
        });
      }
    } else if (lowerCaseCommand.startsWith("switch team")) {
      const playerName = command.substring(11).trim();

      if (!playerName) {
        setCommandResponse({
          title: "Invalid Command",
          description: "Please specify a player name to switch. Example: 'Switch team John'"
        });
        return;
      }

      const closestPlayer = findClosestPlayer(playerName, serverData?.players || []);

      if (closestPlayer) {
        const targetTeamId = closestPlayer.team === 1 ? 2 : 1;
        const targetTeamName = targetTeamId === 1 ? "Americans" : "Russians";

        executeCommand('admin.movePlayer', [closestPlayer.name, String(targetTeamId), '0', 'true'],
          `Found player: ${closestPlayer.name} (from your command: "${playerName}"). Moving to ${targetTeamName}.`);
      } else {
        setCommandResponse({
          title: "Player Not Found",
          description: `Could not find a player matching "${playerName}".`
        });
      }
    } else if (lowerCaseCommand.startsWith("move") && !lowerCaseCommand.startsWith("move squad")) {
      // Handle "move [player] to [squad]" format
      const moveMatch = command.match(/move\s+(.+?)\s+to\s+(\w+)/i);
      if (moveMatch) {
        const playerName = moveMatch[1].trim();
        const squadName = moveMatch[2].trim();
        const squadId = SQUAD_NAME_TO_ID[squadName.toLowerCase()];

        if (squadId === undefined) {
          setCommandResponse({
            title: "Invalid Squad",
            description: `Squad "${squadName}" not recognized. Use names like Alpha, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, or numbers 1-8.`
          });
          return;
        }

        const closestPlayer = findClosestPlayer(playerName, serverData?.players || []);

        if (!closestPlayer) {
          setCommandResponse({
            title: "Player Not Found",
            description: `Could not find a player matching "${playerName}".`
          });
          return;
        }

        const currentTeamId = closestPlayer.team;
        executeCommand('admin.movePlayer', [closestPlayer.name, String(currentTeamId), String(squadId), 'true'],
          `Found player: ${closestPlayer.name} (from: "${playerName}"). Moving to squad ${squadName}.`);
        return;
      }
    } else if (lowerCaseCommand.startsWith("move squad") || lowerCaseCommand.startsWith("change squad")) {
        // Keep existing logic for "move squad [player] [squad]" format
        const parts = command.split(' ');
        if (parts.length < 3) {
            setCommandResponse({ title: "Invalid Command", description: "Format: 'move/change squad [player name] [squad name/number]' or 'move [player] to [squad]'" });
            return;
        }

        const squadName = parts[parts.length - 1];
        const squadId = SQUAD_NAME_TO_ID[squadName.toLowerCase()];

        if (squadId === undefined) {
            setCommandResponse({ title: "Invalid Squad", description: `Squad "${squadName}" not recognized. Use names like Alpha, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, or numbers 1-8.` });
            return;
        }

        const commandPhrase = lowerCaseCommand.startsWith("move squad") ? "move squad" : "change squad";
        const playerAndSquadPart = command.substring(commandPhrase.length).trim();
        const playerNameEndIndex = playerAndSquadPart.toLowerCase().lastIndexOf(squadName.toLowerCase());
        let playerName = '';

        if (playerNameEndIndex !== -1) {
            playerName = playerAndSquadPart.substring(0, playerNameEndIndex).trim();
        } else {
            playerName = parts.slice(commandPhrase.split(' ').length, parts.length - 1).join(' ');
        }

        if (!playerName) {
            setCommandResponse({ title: "Invalid Command", description: "Could not determine player name. Please try again." });
            return;
        }

        const closestPlayer = findClosestPlayer(playerName, serverData?.players || []);

        if (!closestPlayer) {
            setCommandResponse({ title: "Player Not Found", description: `Could not find a player matching "${playerName}".` });
            return;
        }

        const currentTeamId = closestPlayer.team;
        executeCommand('admin.movePlayer', [closestPlayer.name, String(currentTeamId), String(squadId), 'true'],
            `Found player: ${closestPlayer.name} (from: "${playerName}"). Moving to squad ${squadName}.`);

    } else if (lowerCaseCommand.startsWith("set start player count to")) {
        const parts = command.split(' ');
        const countStr = parts[parts.length - 1];
        const count = parseInt(countStr, 10);

        if (!isNaN(count)) {
            executeCommand('vars.roundStartPlayerCount', [String(count)], `Setting round start player count to ${count}.`);
            executeCommand('vars.roundRestartPlayerCount', [String(count)], `Setting round restart player count to ${count}.`);
        } else {
            setCommandResponse({
              title: "Invalid Command",
              description: `Could not parse number from "${countStr}". Please use a number, for example: 'set start player count to 1'.`
            });
        }
    } else if (lowerCaseCommand.startsWith("turn friendly fire")) {
        const state = lowerCaseCommand.includes("on") ? "on" : "off";
        const value = state === "on" ? 'true' : 'false';
        executeCommand('vars.friendlyFire', [value], `Turning friendly fire ${state}.`);
    } else if (lowerCaseCommand.startsWith("say") || lowerCaseCommand.startsWith("broadcast")) {
      const message = command.split(' ').slice(1).join(' ');
      executeCommand('admin.say', [message, 'all'], `Broadcasting message: "${message}"`);
    } else if (lowerCaseCommand.includes("restart round")) {
      executeCommand('admin.restartMap', [], "Round has been restarted.");
    } else if (lowerCaseCommand.includes("next round")) {
      executeCommand('admin.runNextLevel', [], "Forcing next round...");
    } else {
      setCommandResponse({
        title: "Unknown Command",
        description: `Command not recognized: "${command}". Examples: kick [player], switch team [player], move squad [player] [squad], change map [mapname], set start player count to [number], turn friendly fire on/off, say [message], restart round, next round.`
      });
    }
  }, [
    setCommandResponse,
    serverData, // Depends on serverData for gameMode, players
    executeCommand, // Depends on memoized executeCommand
    findClosestPlayer, // Stable utility function
    findMapByNameAndMode, // Stable utility function
    getAvailableMapsForCurrentMode, // Depends on memoized getAvailableMapsForCurrentMode
    findClosestMatch,
    SQUAD_NAME_TO_ID // Constant
  ]);

  useEffect(() => {
    // Event listener for voice commands
    const commandHandler = (event) => {
        handleVoiceCommand(event.detail);
    };

    window.addEventListener('execute-voice-command', commandHandler);

    return () => {
        window.removeEventListener('execute-voice-command', commandHandler);
    };
  }, [handleVoiceCommand]);

  useEffect(() => {
    if (!serverId) {
        return;
    }
    localStorage.setItem('lastServerId', serverId);

    fetchServerData(false); // Initial fetch on load

    // Clear any existing interval from previous renders
    if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
    }

    // Set up a single background refresh interval
    refreshIntervalRef.current = setInterval(() => {
        fetchServerData(true); // isBackgroundRefresh = true
    }, 30000); // Refresh every 30 seconds

    // Cleanup on component unmount
    return () => {
        if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
        }
    };
  }, [serverId, fetchServerData]);

  const handleKickPlayer = useCallback((playerName) => {
    const reason = "Kicked by admin.";
    executeCommand('admin.kickPlayer', [playerName, `"${reason}"`], `Attempting to kick player ${playerName}.`);
  }, [executeCommand]);

  const handleSwitchTeam = useCallback((player) => {
    const targetTeamId = player.team === 1 ? 2 : 1;
    const targetTeamName = targetTeamId === 1 ? "Americans" : "Russians";
    executeCommand('admin.movePlayer', [player.name, String(targetTeamId), '0', 'true'], `Moving player ${player.name} to ${targetTeamName}.`);
  }, [executeCommand]);

  const handleSwitchSquad = useCallback((player, newSquadId) => {
    const squadNames = ['None', 'Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel'];
    const squadName = squadNames[newSquadId] || `Squad ${newSquadId}`;
    executeCommand('admin.movePlayer', [player.name, String(player.team), String(newSquadId), 'false'], `Moving player ${player.name} to ${squadName}.`);
  }, [executeCommand]);

  const handleChangeMap = useCallback((mapCode) => {
    const mapName = MAP_NAMES[mapCode.toLowerCase()] || mapCode;
    executeCommand('changeMapNow', [mapCode], `Changing map to ${mapName}.`);
  }, [executeCommand]);

  const handleGameModeChange = useCallback(async (newMode) => {
    // Function disabled - game mode switching is not available
    return;
  }, []);

  if (!location.pathname.includes('Dashboard') && location.pathname !== '/') {
    return null;
  }

  if (isResolvingServer || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <p className="mt-4 text-lg">
          {isResolvingServer ? 'Finding your server...' : 'Connecting to server...'}
        </p>
      </div>
    );
  }

  if (error && !serverData) {
    return (
      <div className="p-4">
        <div className="p-4 bg-red-100 border border-red-400 text-red-800">
          <div className="flex items-center">
            <ShieldAlert className="h-4 w-4 mr-2" />
            <strong>Connection Failed</strong>
          </div>
          <p className="mt-1">{error}</p>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => fetchServerData(false)} className="bg-orange-500 hover:bg-orange-600 text-white"><RefreshCw className="mr-2 h-4 w-4" />Retry Connection</Button>
            <Button variant="link" onClick={() => navigate(createPageUrl('Servers'))} className="text-blue-600 hover:text-blue-800"><ArrowLeft className="mr-2 h-4 w-4" />Back to Servers</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!serverData) {
      return (
          <div className="p-4">
              <div className="p-4 bg-red-100 border border-red-400 text-red-800">
                  <div className="flex items-center">
                      <ShieldAlert className="h-4 w-4 mr-2" />
                      <strong>Failed to load server data.</strong>
                  </div>
                  <p className="mt-1">The server may be offline or there was a connection issue.</p>
                   <div className="mt-4 flex gap-2">
                    <Button onClick={() => fetchServerData(false)} className="bg-orange-500 hover:bg-orange-600 text-white"><RefreshCw className="mr-2 h-4 w-4" />Retry Connection</Button>
                    <Button variant="link" onClick={() => navigate(createPageUrl('Servers'))} className="text-blue-600 hover:text-blue-800"><ArrowLeft className="mr-2 h-4 w-4" />Back to Servers</Button>
                  </div>
              </div>
          </div>
      )
  }

  const playerPercentage = serverData.maxPlayers > 0 ? (serverData.currentPlayers / serverData.maxPlayers) * 100 : 0;

  return (
    <div className="space-y-6">
      <CommandCenter onCommand={handleVoiceCommand} lastCommand={lastCommand} />

      {isRateLimited && (
        <div className="p-4 bg-yellow-100 border border-yellow-400 text-yellow-800">
          <div className="flex items-center">
            <Circle className="h-4 w-4 mr-2" />
            <strong>Rate Limited</strong>
          </div>
          <p className="mt-1">Please wait a moment before refreshing again to avoid overloading the server.</p>
        </div>
      )}

      {commandResponse && (
        <div className={`p-4 border ${
          commandResponse.variant === 'destructive'
            ? 'bg-red-100 border-red-400 text-red-800'
            : 'bg-gray-200 border-gray-500 text-black'
        }`}>
          <div className="flex items-center">
            <Terminal className="h-4 w-4 mr-2" />
            <strong>{commandResponse.title}</strong>
          </div>
          <p className="mt-1">{commandResponse.description}</p>
        </div>
      )}

      {error && serverData && (
        <div className="p-4 bg-red-100 border border-red-400 text-red-800">
          <div className="flex items-center">
            <ServerCrash className="h-4 w-4 mr-2" />
            <strong>Connection Issue</strong>
          </div>
          <p className="mt-1">Could not refresh server data: {error}. Use the refresh button to try again.</p>
        </div>
      )}

      <Card className="bg-texture-gray border border-gray-500">
        <CardHeader className="bg-black text-white">
          <CardTitle className="flex items-center justify-between">
            <div className='flex items-center'>
              <Server className="mr-2" /> Server Info
            </div>
            <div className="flex items-center gap-2">
               <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(createPageUrl('Servers'))}
                className="text-white hover:bg-gray-800"
              >
                <ArrowLeft className="w-4 h-4 mr-1" /> All Servers
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => fetchServerData(false)}
                disabled={isRefreshing || isRateLimited || isRequestPending}
                className="text-white hover:bg-gray-800"
              >
                <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 p-4">
          <div className="text-center">
            <p className="text-gray-700 text-sm">Server Name</p>
            <p className="text-lg font-bold text-black break-words">{serverData.serverName}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-700 text-sm">IP Address</p>
            <p className="text-lg font-bold text-black break-all">{serverData.ip}:{serverData.gamePort}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-700 text-sm">Players</p>
            <p className="text-lg font-bold text-black">{serverData.currentPlayers} / {serverData.maxPlayers}</p>
            <div className="w-full bg-gray-300 h-2 mt-1">
              <div className="bg-orange-500 h-2" style={{ width: `${playerPercentage}%` }}></div>
            </div>
          </div>
          <div className="text-center">
            <p className="text-gray-700 text-sm">Current Map</p>
            <p className="text-lg font-bold text-black break-words">{serverData.currentMap}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-700 text-sm">Game Mode</p>
            <p className="text-lg font-bold text-black break-words">{serverData.gameMode}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:col-span-3 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="bg-texture-gray border border-gray-500">
            <CardHeader className="bg-black text-white">
              <CardTitle className="flex items-center">
                <Users className="mr-2" /> Players ({serverData.players.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {serverData.players.length > 0 ? (
                <div className="overflow-x-auto bg-texture-white border border-gray-500">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-gray-500 bg-texture-light-gray">
                        <TableHead className="text-black">
                          <UserIcon className="inline-block w-4 h-4 mr-1" /> Player
                        </TableHead>
                        <TableHead className="text-black">Team</TableHead>
                        <TableHead className="text-black">Squad</TableHead>
                        <TableHead className="text-black">
                          <BarChart className="inline-block w-4 h-4 mr-1" /> Score
                        </TableHead>
                        <TableHead className="text-black">
                          <Axe className="inline-block w-4 h-4 mr-1" /> Kills
                        </TableHead>
                        <TableHead className="text-black">
                          <Skull className="inline-block w-4 h-4 mr-1" /> Deaths
                        </TableHead>
                        <TableHead className="text-black">K/D</TableHead>
                        <TableHead className="text-black">
                          <Wifi className="inline-block w-4 h-4 mr-1" /> Ping
                        </TableHead>
                        <TableHead className="text-black">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {serverData.players.map((player, index) => {
                        const squadNames = ['None', 'Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel'];
                        const squadName = squadNames[player.squad] || `Squad ${player.squad}`;
                        
                        return (
                          <TableRow key={player.guid || index} className="border-b border-gray-300 hover:bg-black/10">
                            <TableCell className="font-medium text-black">{player.name}</TableCell>
                            <TableCell className="text-black">{player.teamName}</TableCell>
                            <TableCell className="text-black">{squadName}</TableCell>
                            <TableCell className="text-black">{player.score}</TableCell>
                            <TableCell className="text-black">{player.kills}</TableCell>
                            <TableCell className="text-black">{player.deaths}</TableCell>
                            <TableCell className="text-black">
                              {(player.deaths === 0 ? player.kills : (player.kills / player.deaths)).toFixed(2)}
                            </TableCell>
                            <TableCell className="text-black">{player.ping}ms</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleSwitchTeam(player)}
                                  className="text-blue-600 hover:text-blue-800 hover:bg-blue-100"
                                  title={`Switch ${player.name} to other team`}
                                >
                                  <Repeat className="w-4 h-4" />
                                </Button>
                                
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="text-green-600 hover:text-green-800 hover:bg-green-100"
                                      title={`Switch ${player.name}'s squad`}
                                    >
                                      <UserCog className="w-4 h-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent>
                                    {squadNames.map((name, squadId) => (
                                      <DropdownMenuItem
                                        key={squadId}
                                        onClick={() => handleSwitchSquad(player, squadId)}
                                        disabled={player.squad === squadId}
                                        className={player.squad === squadId ? 'opacity-50 cursor-not-allowed' : ''}
                                      >
                                        {name} {player.squad === squadId && '(Current)'}
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuContent>
                                </DropdownMenu>

                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleKickPlayer(player.name)}
                                  className="text-red-600 hover:text-red-800 hover:bg-red-100"
                                  title={`Kick ${player.name}`}
                                >
                                  <Axe className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-black text-center py-8">No players currently on the server.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <GameModeSwitcher
            currentGameMode={serverData?.gameMode}
            onGameModeChange={handleGameModeChange}
            isLoading={isRequestPending}
          />

          <Card className="bg-texture-gray border border-gray-500">
            <CardHeader className="bg-black text-white">
              <CardTitle className="flex items-center">
                <Map className="mr-2" /> Map Rotation
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 max-h-64 overflow-y-auto">
              {serverData.mapRotation && serverData.mapRotation.length > 0 ? (
                <div className="space-y-2">
                  {serverData.mapRotation.map((map, index) => (
                    <div
                      key={index}
                      className={`p-2 border border-gray-400 transition-all duration-200 ${
                        serverData.currentMap === map.name
                          ? 'btn-orange-textured text-white font-bold'
                          : 'bg-texture-white text-black'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{map.name}</span>
                        {serverData.currentMap === map.name && (
                          <Circle className="w-4 h-4 text-white fill-current" />
                        )}
                      </div>
                      <div className="text-xs font-mono opacity-70 mt-1">{map.code}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-black text-center py-8">Server's map rotation is empty.</p>
              )}
            </CardContent>
          </Card>

          <Card className="bg-texture-gray border border-gray-500">
            <CardHeader className="bg-black text-white">
              <CardTitle className="flex items-center">
                <Map className="mr-2" /> Available Maps
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 max-h-96 overflow-y-auto">
              <TooltipProvider>
                <div className="flex flex-wrap gap-2">
                  {getAvailableMapsForCurrentMode().map((map) => (
                    <Tooltip key={map.code}>
                      <TooltipTrigger asChild>
                        <Button
                          size="sm"
                          className={`transition-all duration-200 ${
                            serverData?.currentMap === map.name
                              ? 'cursor-default btn-orange-textured'
                              : 'bg-texture-white border-gray-500 text-black hover:brightness-95'
                          }`}
                          onClick={() => serverData?.currentMap !== map.name && handleChangeMap(map.code)}
                          disabled={serverData?.currentMap === map.name}
                        >
                          {map.name}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent className="bg-black text-white border-gray-700">
                        <p>
                            {serverData?.currentMap !== map.name ? `Switch to ${map.name}` : `Current Map`}
                        </p>
                        <p className="text-orange-400 font-mono text-xs">{map.code}</p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              </TooltipProvider>
              {getAvailableMapsForCurrentMode().length === 0 && (
                <p className="text-black text-center py-8">No maps available for this mode.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="bg-texture-gray border border-gray-500">
        <CardHeader className="bg-black text-white">
          <CardTitle className="flex items-center">
            <Terminal className="mr-2" /> App Console
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="bg-black p-4 h-32 overflow-y-auto font-mono text-sm text-gray-300 whitespace-pre-wrap break-words border border-gray-500">
            {lastCommand && (
              <div className="flex">
                <span className="text-gray-500 mr-2 flex-shrink-0">[{new Date().toLocaleTimeString()}]</span>
                <span className="text-cyan-400">
                  App Command: {lastCommand}
                </span>
              </div>
            )}
            {commandResponse && (
              <div className="flex mt-1">
                <span className="text-gray-500 mr-2 flex-shrink-0">[{new Date().toLocaleTimeString()}]</span>
                <span className={commandResponse.variant === 'destructive' ? 'text-red-400' : 'text-lime-400'}>
                  {commandResponse.title}: {commandResponse.description}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Console log={consoleLog} status={consoleStatus} onSendCommand={handleRawCommand} />
    </div>
  );
}
