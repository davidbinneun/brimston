import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('VITE_SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

class SimpleRCONClient {
    host: string;
    port: number;
    password: string;
    socket: Deno.Conn | null;
    sequence: number;
    log: Array<{ type: string; content: string; timestamp: string }>;

    constructor(host: string, port: number, password: string) {
        this.host = host;
        this.port = port;
        this.password = password;
        this.socket = null;
        this.sequence = 0;
        this.log = [];
    }

    async connect() {
        this.socket = await Deno.connect({ hostname: this.host, port: this.port, transport: "tcp" });
    }

    disconnect() {
        if (this.socket) this.socket.close();
    }

    encodePacket(words: string[]): Uint8Array {
        this.log.push({ type: 'send', content: `> ${words.join(' ')}`, timestamp: new Date().toISOString() });
        let totalWordSize = 0;
        for (const word of words) {
            totalWordSize += 4 + new TextEncoder().encode(word).length + 1;
        }
        const packetSize = 12 + totalWordSize;
        const packet = new Uint8Array(packetSize);
        const view = new DataView(packet.buffer);
        view.setUint32(0, this.sequence, true);
        view.setUint32(4, packetSize, true);
        view.setUint32(8, words.length, true);
        let offset = 12;
        for (const word of words) {
            const wordBytes = new TextEncoder().encode(word);
            view.setUint32(offset, wordBytes.length, true);
            offset += 4;
            packet.set(wordBytes, offset);
            offset += wordBytes.length;
            packet[offset] = 0;
            offset += 1;
        }
        this.sequence++;
        return packet;
    }

    async readExactly(size: number): Promise<Uint8Array> {
        const buffer = new Uint8Array(size);
        let bytesRead = 0;
        while (bytesRead < size) {
            const remaining = size - bytesRead;
            const chunk = new Uint8Array(remaining);
            const n = await this.socket!.read(chunk);
            if (n === null) throw new Error(`Connection closed. Read ${bytesRead}/${size} bytes`);
            buffer.set(chunk.subarray(0, n), bytesRead);
            bytesRead += n;
        }
        return buffer;
    }

    async readPacket(): Promise<string[]> {
        const header = await this.readExactly(12);
        const headerView = new DataView(header.buffer);
        const packetSize = headerView.getUint32(4, true);
        const wordCount = headerView.getUint32(8, true);
        if (packetSize < 12 || packetSize > 65536) throw new Error(`Invalid packet size: ${packetSize}`);
        const bodySize = packetSize - 12;
        const body = bodySize > 0 ? await this.readExactly(bodySize) : new Uint8Array(0);
        const words: string[] = [];
        let offset = 0;
        for (let i = 0; i < wordCount && offset < body.length; i++) {
            if (offset + 4 > body.length) break;
            const wordLength = new DataView(body.buffer, offset, 4).getUint32(0, true);
            offset += 4;
            if (offset + wordLength > body.length) break;
            const wordBytes = body.subarray(offset, offset + wordLength);
            words.push(new TextDecoder().decode(wordBytes));
            offset += wordLength + 1;
        }
        this.log.push({ type: 'receive', content: `< ${words.join(' ')}`, timestamp: new Date().toISOString() });
        return words;
    }

    async sendCommand(words: string[]): Promise<string[]> {
        const packet = this.encodePacket(words);
        await this.socket!.write(packet);
        return await this.readPacket();
    }

    async login() {
        if (!this.password) return;
        const response = await this.sendCommand(['login.plainText', this.password]);
        if (response[0] !== 'OK') throw new Error(`RCON login failed: ${response.join(' ')}`);
    }
}

const MAP_NAMES: Record<string, string> = {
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

async function executeMapChange(client: SimpleRCONClient, mapCode: string) {
    await client.sendCommand(['mapList.clear']);
    await client.sendCommand(['mapList.add', mapCode, '1']);
    await client.sendCommand(['mapList.setNextMapIndex', '0']);
    await client.sendCommand(['admin.runNextLevel']);
}

async function handleGameModeSwitch(client: SimpleRCONClient, { newMode, currentMapName, players }: any) {
    const SQUAD_DEATHMATCH_TEAM_MAX = 8;
    const SQUAD_RUSH_TEAM_MAX = 4;
    const lowerNewMode = newMode.toLowerCase();

    let playersToKick: any[] = [];
    if (lowerNewMode.includes('squad deathmatch') || lowerNewMode.includes('squad rush')) {
        const team1Players = players.filter((p: any) => p.team === 1).sort((a: any, b: any) => b.score - a.score);
        const team2Players = players.filter((p: any) => p.team === 2).sort((a: any, b: any) => b.score - a.score);

        if (lowerNewMode.includes('squad deathmatch')) {
            playersToKick.push(...team1Players.slice(SQUAD_DEATHMATCH_TEAM_MAX));
            playersToKick.push(...team2Players.slice(SQUAD_DEATHMATCH_TEAM_MAX));
        } else if (lowerNewMode.includes('squad rush')) {
            playersToKick.push(...team1Players.slice(SQUAD_RUSH_TEAM_MAX));
            playersToKick.push(...team2Players.slice(SQUAD_RUSH_TEAM_MAX));
        }
    }

    let kickMessages: string[] = [];
    if (playersToKick.length > 0) {
        const kickReason = "Kicked due to game mode change.";
        for (const player of playersToKick) {
            await client.sendCommand(['admin.kickPlayer', player.name, `"${kickReason}"`]);
        }
        kickMessages.push(`Kicked ${playersToKick.length} players to meet ${newMode} player limit.`);
    }

    // Map selection logic
    const CONQUEST_BASE_MAPS = ['levels/mp_001', 'levels/mp_003', 'levels/mp_005', 'levels/mp_007'];
    const RUSH_BASE_MAPS = ['levels/mp_002', 'levels/mp_004', 'levels/mp_006', 'levels/mp_008'];

    const getModeForCode = (code: string) => {
        const lc = code.toLowerCase();
        if (lc.includes('cq') || CONQUEST_BASE_MAPS.includes(lc)) return 'conquest';
        if (lc.includes('sr')) return 'squad rush';
        if (lc.includes('sdm')) return 'squad deathmatch';
        if (lc.includes('gr') || lc.includes('r') || RUSH_BASE_MAPS.includes(lc)) return 'rush';
        return 'unknown';
    };

    // Find all map codes that have the same friendly name as the current map
    const mapCandidates = Object.keys(MAP_NAMES).filter(code => MAP_NAMES[code] === currentMapName);

    // From that list, find the one that matches the new game mode
    let targetMapCode = mapCandidates.find(code => getModeForCode(code) === lowerNewMode);

    // If no direct match is found, pick a random map from the correct mode
    if (!targetMapCode) {
        const CONQUEST_MAPS = ['levels/mp_001', 'levels/mp_003', 'levels/mp_005', 'levels/mp_006cq', 'levels/mp_007', 'levels/mp_008cq', 'levels/mp_009cq', 'levels/mp_012cq', 'levels/bc1_oasis_cq', 'levels/bc1_harvest_day_cq', 'levels/mp_sp_005cq'];
        const RUSH_MAPS = ['levels/mp_002', 'levels/mp_004', 'levels/mp_005gr', 'levels/mp_006', 'levels/mp_007gr', 'levels/mp_008', 'levels/mp_009gr', 'levels/mp_012gr', 'levels/mp_sp_002gr', 'levels/bc1_harvest_day_gr', 'levels/bc1_oasis_gr'];
        const SQUAD_RUSH_MAPS = ['levels/mp_sp_002sr', 'levels/bc1_harvest_day_sr', 'levels/mp_003sr', 'levels/mp_009sr', 'levels/bc1_oasis_sr', 'levels/mp_001sr', 'levels/mp_012sr', 'levels/mp_002sr'];
        const SQUAD_DEATHMATCH_MAPS = ['levels/mp_006sdm', 'levels/bc1_harvest_day_sdm', 'levels/mp_sp_005sdm', 'levels/mp_004sdm', 'levels/mp_009sdm', 'levels/mp_008sdm', 'levels/bc1_oasis_sdm', 'levels/mp_001sdm', 'levels/mp_sp_002sdm', 'levels/mp_007sdm'];

        let availableMapCodes: string[] = [];
        if (lowerNewMode.includes('conquest')) availableMapCodes = CONQUEST_MAPS;
        else if (lowerNewMode.includes('squad rush')) availableMapCodes = SQUAD_RUSH_MAPS;
        else if (lowerNewMode.includes('squad deathmatch')) availableMapCodes = SQUAD_DEATHMATCH_MAPS;
        else if (lowerNewMode.includes('rush')) availableMapCodes = RUSH_MAPS;

        if (availableMapCodes.length > 0) {
            targetMapCode = availableMapCodes[Math.floor(Math.random() * availableMapCodes.length)];
        }
    }

    if (!targetMapCode) throw new Error(`Could not find any valid maps for the game mode "${newMode}".`);

    await executeMapChange(client, targetMapCode);
    const targetMapName = MAP_NAMES[targetMapCode] || targetMapCode;

    return `OK. ${kickMessages.join(' ')} Changing to ${targetMapName} (${newMode}).`.trim();
}

export default async function handler(req: Request) {
    let client: SimpleRCONClient | null = null;

    try {
        // Verify authentication
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response(JSON.stringify({ error: 'Unauthorized' }), {
                status: 401,
                headers: { "Content-Type": "application/json" }
            });
        }

        const token = authHeader.split(' ')[1];
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return new Response(JSON.stringify({ error: 'Invalid token' }), {
                status: 401,
                headers: { "Content-Type": "application/json" }
            });
        }

        // Parse request body
        const { serverId, commandParams } = await req.json();

        // Get server from database
        const { data: server, error: serverError } = await supabase
            .from('servers')
            .select('*')
            .eq('id', serverId)
            .eq('user_id', user.id)
            .single();

        if (serverError || !server) {
            throw new Error("Server not found or access denied");
        }

        if (!server.ip || !server.port) {
            throw new Error("Server configuration incomplete");
        }

        // Connect to game server via RCON
        client = new SimpleRCONClient(server.ip, server.port, server.rcon_password?.trim() || '');
        await client.connect();
        await client.login();

        const responseMessage = await handleGameModeSwitch(client, commandParams);
        const result = { response: responseMessage, log: client.log };

        return new Response(JSON.stringify(result), {
            headers: { "Content-Type": "application/json" }
        });

    } catch (error) {
        const errorResponse: any = { error: error.message, details: error.stack };
        if (client) errorResponse.log = client.log;
        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { "Content-Type": "application/json" }
        });
    } finally {
        if (client) client.disconnect();
    }
}
