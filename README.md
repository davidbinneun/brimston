# Brimston

A modern web-based administration tool for Battlefield: Bad Company 2 (BFBC2) game servers with voice command support and real-time server management.

![Tech Stack](https://img.shields.io/badge/React-18.2-blue) ![Vite](https://img.shields.io/badge/Vite-6.1-purple) ![Supabase](https://img.shields.io/badge/Supabase-2.39-green) ![Vercel](https://img.shields.io/badge/Vercel-Deployed-black)

## Features

- 🎮 **Real-time Server Management** - Monitor players, map rotation, and server status
- 🎤 **Voice Commands** - Control your server using voice recognition (Chrome/Edge)
- 🗺️ **Map Rotation Control** - Change maps and game modes on the fly
- 👥 **Player Management** - Kick players, move teams, broadcast messages
- ⚙️ **Server Configuration** - Customize gameplay settings, player limits, and more
- 🔐 **Secure Authentication** - Google OAuth via Supabase
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile

## Tech Stack

- **Frontend**: React 18 + Vite
- **UI Components**: Radix UI + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth)
- **API Routes**: Vercel Edge Functions (Deno)
- **RCON Protocol**: Custom TCP implementation for BFBC2
- **Deployment**: Vercel

## Prerequisites

- Node.js 18+ and npm
- A Supabase account (free tier works)
- A Vercel account (free tier works)
- A Google Cloud project for OAuth (free)
- Access to a BFBC2 game server with RCON enabled

## Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/your-username/brimston.git
cd brimston
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Settings → API** and copy:
   - Project URL
   - `anon` public key
   - `service_role` secret key (for API routes)
3. Go to **SQL Editor** and run the migration:

```bash
# Copy the SQL from supabase/migrations/20260214000000_initial_schema.sql
# and paste it into the Supabase SQL Editor, then run it
```

4. Enable Google OAuth:
   - Go to **Authentication → Providers**
   - Enable Google
   - Add your Google OAuth credentials (see below)

### 3. Set Up Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project (or use existing)
3. Enable **Google+ API**
4. Go to **Credentials → Create Credentials → OAuth 2.0 Client ID**
5. Add authorized redirect URIs:
   - `https://your-project.supabase.co/auth/v1/callback`
   - `http://localhost:5173` (for local dev)
6. Copy the Client ID and Client Secret to Supabase

### 4. Configure Environment Variables

Create a `.env.local` file in the project root:

```bash
# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# For Vercel API Routes (keep this secret!)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 5. Run Locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 6. Deploy to Vercel

#### Option A: Via Vercel CLI

```bash
npm i -g vercel
vercel login
vercel
```

#### Option B: Via Vercel Dashboard

1. Go to [vercel.com](https://vercel.com)
2. Import your GitHub repository
3. Configure environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy!

#### Important: Update Supabase Redirect URLs

After deployment, add your Vercel URL to Supabase:

1. Go to Supabase **Authentication → URL Configuration**
2. Add your Vercel URL: `https://your-app.vercel.app`
3. Also update Google OAuth redirect URIs

## Project Structure

```
brimston/
├── api/                      # Vercel Edge Functions (Deno)
│   ├── rcon.ts              # RCON protocol handler
│   └── switchGameMode.ts    # Game mode switching logic
├── src/
│   ├── components/          # React components
│   │   ├── dashboard/       # Server management UI
│   │   ├── servers/         # Server CRUD
│   │   ├── shared/          # Shared components (FloatingMic)
│   │   └── ui/              # Radix UI components
│   ├── entities/            # Data layer (Supabase wrappers)
│   │   ├── Server.js        # Server entity
│   │   └── User.js          # User entity
│   ├── functions/           # API client wrappers
│   │   ├── rcon.js          # RCON API client
│   │   └── switchGameMode.js
│   ├── lib/                 # Utilities
│   │   ├── supabaseClient.js
│   │   └── AuthContext.jsx  # Auth state management
│   ├── pages/               # Main pages
│   │   ├── Dashboard.jsx    # Server control dashboard
│   │   ├── Servers.jsx      # Server management
│   │   ├── Configure.jsx    # Server configuration
│   │   └── Index.jsx        # Login page
│   └── utils/               # Helper functions
├── supabase/
│   └── migrations/          # Database schema
└── vercel.json              # Vercel configuration
```

## Usage

### Adding a Server

1. Log in with Google
2. Go to **Servers** page
3. Click **Add Server**
4. Enter:
   - Server name (e.g., "My BFBC2 Server")
   - IP address
   - Port (default: 19567)
   - RCON password

### Managing Your Server

#### Dashboard Features

- **Server Status**: Real-time player count, current map, game mode
- **Player List**: View all players with K/D, ping, squad, team
- **Map Rotation**: Change maps instantly
- **Game Mode Switcher**: Switch between Conquest, Rush, Squad Rush, Squad Deathmatch
- **Console**: Execute raw RCON commands
- **Command Center**: Text-based command input

#### Voice Commands

Click the microphone button and say:

- "Change map to Arica Harbor"
- "Kick player [name]"
- "Switch to Conquest"
- "Restart map"
- "Say [message]" (broadcasts to all players)

### Server Configuration

Go to **Configure** to adjust:

- **Server Info**: Name, description, banner URL
- **Gameplay Settings**: Friendly fire, kill cam, mini-map, hardcore mode, etc.
- **Player Settings**: Max players, idle timeout, rank limit
- **Team Balance**: Auto-balance teams

## RCON Commands

Brimston uses a custom TCP-based RCON protocol for BFBC2. Common commands:

- `serverInfo` - Get server details
- `mapList.list` - View map rotation
- `admin.listPlayers all` - List all players
- `admin.kickPlayer <name> <reason>` - Kick a player
- `admin.say <message> all` - Broadcast message
- `vars.serverName` - Get/set server name
- `admin.runNextLevel` - Skip to next map

See the [BFBC2 RCON documentation](https://battlefield.fandom.com/wiki/RCON) for more commands.

## Development

### Running Tests

```bash
npm test
```

### Linting

```bash
npm run lint
npm run lint:fix
```

### Type Checking

```bash
npm run typecheck
```

### Building for Production

```bash
npm run build
npm run preview
```

## Troubleshooting

### "Failed to connect to server"

- Check that your server IP, port, and RCON password are correct
- Ensure the game server has RCON enabled
- Verify firewall rules allow connections to the RCON port

### "Authentication required"

- Check that Supabase environment variables are set correctly
- Verify Google OAuth is configured in both Google Cloud and Supabase
- Ensure redirect URLs match your deployment URL

### "Server not found"

- The server may have been deleted or you don't have permission
- Try re-adding the server

### Voice commands not working

- Voice recognition only works in Chrome/Edge browsers
- Ensure microphone permissions are granted
- Speak clearly and use exact map/player names

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details

## Acknowledgments

- [Battlefield: Bad Company 2](https://www.ea.com/games/battlefield/battlefield-bad-company-2) by DICE/EA
- [Supabase](https://supabase.com) for backend infrastructure
- [Vercel](https://vercel.com) for hosting
- [Radix UI](https://www.radix-ui.com) for accessible components
- [Tailwind CSS](https://tailwindcss.com) for styling

## Support

For issues, questions, or suggestions:

- Open an [issue on GitHub](https://github.com/your-username/brimston/issues)
- Join our [Discord community](#) (coming soon)

---

Built with ❤️ for the BFBC2 community
