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
        console.log(`Connecting to ${this.host}:${this.port}`);
        this.socket = await Deno.connect({
            hostname: this.host,
            port: this.port,
            transport: "tcp"
        });
        console.log("TCP connection established");
    }

    disconnect() {
        if (this.socket) {
            this.socket.close();
            console.log("Disconnected.");
        }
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
            if (n === null) {
                throw new Error(`Connection closed. Read ${bytesRead}/${size} bytes`);
            }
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
        if (packetSize < 12 || packetSize > 65536) {
            throw new Error(`Invalid packet size: ${packetSize}`);
        }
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
        if (!this.password) {
            try {
                const versionResponse = await this.sendCommand(['version']);
                if (versionResponse[0] !== 'OK') {
                    throw new Error(`Public server check failed: ${versionResponse.join(' ')}`);
                }
            } catch (e) {
                throw new Error(`Failed to connect to public server (or private server with no password): ${e.message}`);
            }
            return;
        }
        const response = await this.sendCommand(['login.plainText', this.password]);
        if (response[0] !== 'OK') {
            throw new Error(`RCON login failed: ${response.join(' ')}`);
        }
    }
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
        const { serverId, command, params } = await req.json();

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

        let result: any = {};

        if (command === 'getDashboardData') {
            const serverInfo = await client.sendCommand(['serverInfo']);
            const mapList = await client.sendCommand(['mapList.list', 'rounds']);
            const players = await client.sendCommand(['admin.listPlayers', 'all']);

            // Fetch gameplay settings
            const friendlyFire = await client.sendCommand(['vars.friendlyFire']);
            const killCam = await client.sendCommand(['vars.killCam']);
            const miniMap = await client.sendCommand(['vars.miniMap']);
            const tdSpotting = await client.sendCommand(['vars.3dSpotting']);
            const miniMapSpotting = await client.sendCommand(['vars.miniMapSpotting']);
            const vehicleThirdPerson = await client.sendCommand(['vars.thirdPersonVehicleCameras']);
            const teamBalance = await client.sendCommand(['vars.teamBalance']);
            const crossHair = await client.sendCommand(['vars.crossHair']);
            const hardCore = await client.sendCommand(['vars.hardCore']);

            const settings: any = {};
            if (friendlyFire[0] === 'OK') settings.friendlyFire = friendlyFire[1] === 'true';
            if (killCam[0] === 'OK') settings.killCam = killCam[1] === 'true';
            if (miniMap[0] === 'OK') settings.miniMap = miniMap[1] === 'true';
            if (tdSpotting[0] === 'OK') settings.tdSpotting = tdSpotting[1] === 'true';
            if (miniMapSpotting[0] === 'OK') settings.miniMapSpotting = miniMapSpotting[1] === 'true';
            if (vehicleThirdPerson[0] === 'OK') settings.vehicleThirdPerson = vehicleThirdPerson[1] === 'true';
            if (teamBalance[0] === 'OK') settings.teamBalance = teamBalance[1] === 'true';
            if (crossHair[0] === 'OK') settings.crossHair = crossHair[1] === 'true';
            if (hardCore[0] === 'OK') settings.hardCore = hardCore[1] === 'true';

            // Extract game port from serverInfo
            let gamePort = '19567';
            if (serverInfo[0] === 'OK' && serverInfo.length > 0) {
                for (let i = serverInfo.length - 1; i >= 0; i--) {
                    if (serverInfo[i] && typeof serverInfo[i] === 'string' && serverInfo[i].includes(':')) {
                        const parts = serverInfo[i].split(':');
                        if (parts.length === 2 && !isNaN(parseInt(parts[1]))) {
                            gamePort = parts[1];
                            break;
                        }
                    }
                }
            }

            result = {
                serverInfo,
                mapList,
                players,
                gamePort: ['OK', gamePort],
                gameplaySettings: settings
            };
        } else if (command === 'changeMapNow') {
            const mapCode = params[0];
            if (!mapCode) throw new Error("No map code provided for changeMapNow");

            const currentMapList = await client.sendCommand(['mapList.list', 'rounds']);
            let mapDataResponse = currentMapList[0] === 'OK' ? currentMapList.slice(1) : currentMapList;
            const mapCodes: string[] = [];

            if (mapDataResponse.length > 0) {
                for (let i = 0; i < mapDataResponse.length; i += 2) {
                    if (mapDataResponse[i] && mapDataResponse[i].toLowerCase().startsWith('levels/')) {
                        mapCodes.push(mapDataResponse[i]);
                    }
                }
            }

            const targetIndex = mapCodes.findIndex(code => code.toLowerCase() === mapCode.toLowerCase());
            if (targetIndex === -1) {
                throw new Error(`Map ${mapCode} is not in the current server map rotation.`);
            }

            await client.sendCommand(['mapList.nextLevelIndex', String(targetIndex)]);
            const runNextLevelResponse = await client.sendCommand(['admin.runNextLevel']);
            result = { response: runNextLevelResponse };
        } else {
            const response = await client.sendCommand([command, ...(params || [])]);
            result = { response };
        }

        result.log = client.log;
        return new Response(JSON.stringify(result), {
            headers: { "Content-Type": "application/json" }
        });

    } catch (error) {
        console.error("RCON function error:", error);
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
