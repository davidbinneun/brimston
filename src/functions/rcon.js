import { supabase } from '@/lib/supabaseClient';

/**
 * RCON function wrapper
 * Calls the Vercel API route that handles RCON communication
 */
export async function rcon(params) {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('User must be authenticated to use RCON');
  }

  const response = await fetch('/api/rcon', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`
    },
    body: JSON.stringify(params)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || 'RCON request failed');
  }

  const data = await response.json();

  // Return in Base44-compatible format { data: <response> }
  return { data };
}
