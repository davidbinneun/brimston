import { supabase } from '@/lib/supabaseClient';

/**
 * Switch game mode function wrapper
 * Calls the Vercel API route that handles game mode switching
 */
export async function switchGameMode(params) {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('User must be authenticated to switch game mode');
  }

  const response = await fetch('/api/switchGameMode', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`
    },
    body: JSON.stringify(params)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || 'Switch game mode request failed');
  }

  const data = await response.json();

  // Return in Base44-compatible format { data: <response> }
  return { data };
}
