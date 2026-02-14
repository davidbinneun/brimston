# Brimston Migration Plan: Base44 → Supabase + Vercel

## Overview
Migrate the Brimston BFBC2 server admin app from Base44 platform to a standalone stack:
- **GitHub** - Source code repository
- **Supabase** - Authentication (Google OAuth) + PostgreSQL database
- **Vercel** - Frontend hosting + serverless API routes (for RCON)

## Architecture Changes

### Current (Base44)
```
Frontend (React + Vite)
    ↓
Base44 SDK (@base44/sdk)
    ├─ Auth: base44.auth.me(), login(), logout()
    ├─ Entities: Server.filter(), get(), create(), update(), delete()
    └─ Functions: rcon(), switchGameMode() (Deno serverless)
```

### New (Supabase + Vercel)
```
Frontend (React + Vite) → Vercel
    ↓
Supabase Client (@supabase/supabase-js)
    ├─ Auth: supabase.auth.getUser(), signInWithOAuth(), signOut()
    ├─ Database: supabase.from('servers').select/insert/update/delete
    └─ API Routes: /api/rcon, /api/switchGameMode (Node.js serverless on Vercel)
```

## Implementation Steps

### Phase 1: Supabase Setup & Database Schema

**1.1 Create Supabase Project**
- Create new project at supabase.com
- Note: Project URL, anon key, service role key

**1.2 Configure Google OAuth**
- Enable Google provider in Supabase Auth settings
- Configure OAuth consent screen
- Add authorized redirect URIs

**1.3 Database Migration**
Create migration file: `supabase/migrations/20260214000000_initial_schema.sql`

```sql
-- Servers table
CREATE TABLE servers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  ip TEXT NOT NULL,
  port INTEGER NOT NULL DEFAULT 19567,
  rcon_password TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL, -- email for backward compatibility
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_servers_user_id ON servers(user_id);
CREATE INDEX idx_servers_created_by ON servers(created_by);

-- Row Level Security
ALTER TABLE servers ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own servers"
  ON servers FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create servers"
  ON servers FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own servers"
  ON servers FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own servers"
  ON servers FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_servers_updated_at
  BEFORE UPDATE ON servers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

### Phase 2: Frontend - Supabase Client & Auth

**2.1 Install Dependencies**
```bash
npm install @supabase/supabase-js
npm uninstall @base44/sdk @base44/vite-plugin
```

**2.2 Create Supabase Client**
File: `src/lib/supabaseClient.js`

```javascript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

**2.3 Rewrite AuthContext**
File: `src/lib/AuthContext.jsx`

Replace Base44 auth with Supabase:
- `base44.auth.me()` → `supabase.auth.getUser()`
- `base44.auth.login()` → `supabase.auth.signInWithOAuth({ provider: 'google' })`
- `base44.auth.logout()` → `supabase.auth.signOut()`
- Remove app public settings checks (Base44-specific)
- Simplify error handling

**2.4 Update NavigationTracker**
File: `src/lib/NavigationTracker.jsx`

Remove Base44 app logging:
- Delete `base44.appLogs.logUserInApp()` call
- Keep navigation tracking for internal use (optional)

**2.5 Delete Base44 Client Files**
- Delete: `src/api/base44Client.js`
- Delete: `src/lib/app-params.js` (no longer needed)

### Phase 3: Entity Wrappers (Backward Compatibility Layer)

**3.1 Create Server Entity Wrapper**
File: `src/entities/Server.js`

```javascript
import { supabase } from '@/lib/supabaseClient';

export const Server = {
  async filter(filters) {
    let query = supabase.from('servers').select('*');

    // Apply filters (e.g., { created_by: 'user@example.com' })
    for (const [key, value] of Object.entries(filters)) {
      query = query.eq(key, value);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async get(id) {
    const { data, error } = await supabase
      .from('servers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  async create(serverData) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('servers')
      .insert({
        ...serverData,
        user_id: user.id,
        created_by: user.email
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id, serverData) {
    const { data, error } = await supabase
      .from('servers')
      .update(serverData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id) {
    const { error } = await supabase
      .from('servers')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};
```

**3.2 Create User Entity Wrapper**
File: `src/entities/User.js`

```javascript
import { supabase } from '@/lib/supabaseClient';

export const User = {
  async me() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error) throw error;

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || user.user_metadata?.name || user.email
    };
  },

  async login() {
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
  },

  async logout() {
    return supabase.auth.signOut();
  }
};
```

### Phase 4: Vercel API Routes (RCON Backend)

**4.1 Convert Deno RCON to Node.js**
File: `api/rcon.js`

Port from Deno to Node.js:
- `Deno.connect()` → `net.Socket()`
- `Deno.env.get()` → `process.env`
- Verify Supabase JWT using `@supabase/supabase-js` with service role key
- Look up server from Supabase database
- Keep RCON protocol implementation (binary encoding/decoding)

Key changes:
```javascript
// Deno TCP connection
const socket = await Deno.connect({ hostname, port, transport: 'tcp' });

// Node.js TCP connection
const net = require('net');
const socket = new net.Socket();
await new Promise((resolve, reject) => {
  socket.connect(port, hostname, resolve);
  socket.on('error', reject);
});
```

**4.2 Convert switchGameMode to Node.js**
File: `api/switchGameMode.js`

Same TCP conversion as rcon.js, with map switching logic intact.

**4.3 Create Function Wrappers**
File: `src/functions/rcon.js`

```javascript
import { supabase } from '@/lib/supabaseClient';

export async function rcon(params) {
  const { data: { session } } = await supabase.auth.getSession();

  const response = await fetch('/api/rcon', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`
    },
    body: JSON.stringify(params)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error);
  }

  return { data: await response.json() };
}
```

File: `src/functions/switchGameMode.js`

```javascript
import { supabase } from '@/lib/supabaseClient';

export async function switchGameMode(params) {
  const { data: { session } } = await supabase.auth.getSession();

  const response = await fetch('/api/switchGameMode', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`
    },
    body: JSON.stringify(params)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error);
  }

  return { data: await response.json() };
}
```

### Phase 5: Configuration Updates

**5.1 Update vite.config.js**
Remove Base44 plugin:

```javascript
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()]
});
```

**5.2 Update package.json**
Already covered in Phase 2.1

**5.3 Update .gitignore**
Add:
```
.env.local
.vercel
supabase/.branches
supabase/.temp
```

**5.4 Create .env.local**
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

**5.5 Create .env.production (for Vercel)**
Same as .env.local but with production values

**5.6 Create vercel.json**
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "/api/:path*"
    }
  ]
}
```

### Phase 6: Page Component Updates

**6.1 Update Import Paths**
All pages already use `@/entities/Server` and `@/entities/User`, which will now resolve to the new wrapper files. No changes needed!

**6.2 Update Dashboard.jsx**
- Import `rcon` from `@/functions/rcon` (now resolves to new wrapper)
- No other changes needed (entity API is compatible)

**6.3 Update GameModeSwitcher Component**
- Check if it imports `switchGameMode` from `@/functions/switchGameMode`
- If yes, it will automatically use the new wrapper

**6.4 Remove Base44-Specific Components**
File: `src/components/UserNotRegisteredError.jsx`
- Check if still needed (likely Base44-specific)
- Update or remove based on new auth error handling

### Phase 7: GitHub Repository Setup

**7.1 Initialize Git (if not already)**
```bash
git init
git add .
git commit -m "Initial commit: Brimstone BFBC2 admin app"
```

**7.2 Create GitHub Repository**
```bash
gh repo create brimston --public --source=. --remote=origin
git push -u origin main
```

Or manually via GitHub web interface.

**7.3 Update README.md**
Update with:
- Project description (Brimston - BFBC2 server admin)
- Setup instructions (Supabase, Vercel)
- Environment variables needed
- Development guide

### Phase 8: Vercel Deployment

**8.1 Import Project to Vercel**
- Visit vercel.com
- Import GitHub repository
- Framework preset: Vite
- Root directory: ./

**8.2 Configure Environment Variables**
Add in Vercel dashboard:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (for API routes)

**8.3 Configure Supabase Redirect URLs**
In Supabase dashboard → Authentication → URL Configuration:
- Add Vercel deployment URL (e.g., `https://brimston.vercel.app`)
- Add to redirect URLs

**8.4 Deploy**
- Vercel auto-deploys on push to main
- Check build logs for errors
- Test authentication and RCON functionality

## Rollout Strategy

### Development Phase
1. Complete all code changes locally
2. Test with local Supabase (optional: use `supabase start`)
3. Test with Vercel dev server (`vercel dev`)

### Staging Phase
1. Create staging Supabase project
2. Deploy to Vercel preview deployment
3. Test all features end-to-end
4. Migrate test data

### Production Phase
1. Create production Supabase project
2. Run database migrations
3. Configure Google OAuth production credentials
4. Deploy to Vercel production
5. Update DNS (if custom domain)

## Critical Files Summary

### Files to Create
- `src/lib/supabaseClient.js` - Supabase client initialization
- `src/entities/Server.js` - Server entity wrapper
- `src/entities/User.js` - User entity wrapper
- `src/functions/rcon.js` - RCON API wrapper
- `src/functions/switchGameMode.js` - Game mode switch API wrapper
- `api/rcon.js` - Node.js RCON API route
- `api/switchGameMode.js` - Node.js game mode switch API route
- `supabase/migrations/20260214000000_initial_schema.sql` - Database schema
- `.env.local` - Local environment variables
- `vercel.json` - Vercel configuration

### Files to Modify
- `src/lib/AuthContext.jsx` - Rewrite for Supabase auth
- `src/lib/NavigationTracker.jsx` - Remove Base44 logging
- `vite.config.js` - Remove Base44 plugin
- `package.json` - Update dependencies
- `.gitignore` - Add Supabase/Vercel entries
- `README.md` - Update setup instructions

### Files to Delete
- `src/api/base44Client.js`
- `src/lib/app-params.js`
- `functions/rcon.ts` (replaced by api/rcon.js)
- `functions/switchGameMode.ts` (replaced by api/switchGameMode.js)
- `functions/rconStream.ts` (optional WebSocket, can remove)

### Files Unchanged (No modifications needed)
- All `src/components/dashboard/*` - Compatible with entity wrappers
- All `src/components/ui/*` - No Base44 dependencies
- `src/pages/Dashboard.jsx` - Uses entity wrappers via imports
- `src/pages/Servers.jsx` - Uses entity wrappers via imports
- `src/pages/Configure.jsx` - Uses entity wrappers via imports
- `src/pages/Settings.jsx` - Uses entity wrappers via imports
- Most other UI components

## Testing Checklist

After migration, verify:
- [ ] Google OAuth login works
- [ ] User can create/edit/delete servers
- [ ] Dashboard loads server data via RCON
- [ ] Player list updates correctly
- [ ] Map rotation works
- [ ] Gameplay settings update
- [ ] Voice commands work (Web Speech API is client-side, unaffected)
- [ ] Server configuration page saves settings
- [ ] Logout works correctly
- [ ] RLS prevents users from seeing others' servers
- [ ] Mobile responsive layout works

## Estimated Effort
- Phase 1 (Supabase setup): 30 minutes
- Phase 2-3 (Auth + Entities): 1 hour
- Phase 4 (API routes): 2 hours (Deno → Node.js conversion)
- Phase 5 (Config): 15 minutes
- Phase 6 (Component updates): 30 minutes
- Phase 7 (GitHub): 15 minutes
- Phase 8 (Vercel): 30 minutes
- Testing: 1 hour

**Total: ~6 hours**

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| TCP socket issues in Vercel | Vercel serverless functions support Node.js `net` module; tested pattern |
| RCON timeout (10s Vercel limit) | RCON commands are typically < 2s; add timeout handling |
| Auth session management | Supabase handles token refresh automatically |
| RLS policy bugs | Thoroughly test with multiple users |
| Missing environment variables | Use Vercel CLI to sync `.env.local` |

## Notes
- The entity wrapper pattern preserves backward compatibility, minimizing changes to page components
- Import paths remain the same (`@/entities/*`, `@/functions/*`) because we create actual files at those locations
- The RCON protocol implementation can be reused almost as-is (just TCP API changes)
- Supabase RLS provides automatic security filtering (better than manual email checks)
