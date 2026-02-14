import { supabase } from '@/lib/supabaseClient';

/**
 * User entity wrapper for Supabase
 * Provides backward-compatible API matching Base44 SDK
 */
export const User = {
  /**
   * Get the current authenticated user
   */
  async me() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error) {
      console.error('User.me error:', error);
      throw error;
    }

    if (!user) {
      return null;
    }

    // Return format compatible with Base44
    return {
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || user.user_metadata?.name || user.email
    };
  },

  /**
   * Initiate Google OAuth login
   */
  async login() {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent'
        }
      }
    });

    if (error) {
      console.error('User.login error:', error);
      throw error;
    }

    return data;
  },

  /**
   * Sign out the current user
   */
  async logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('User.logout error:', error);
      throw error;
    }
  }
};
