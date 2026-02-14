import { supabase } from '@/lib/supabaseClient';

/**
 * Server entity wrapper for Supabase
 * Provides backward-compatible API matching Base44 SDK
 */
export const Server = {
  /**
   * Filter servers by criteria (e.g., { created_by: 'user@example.com' })
   */
  async filter(filters = {}) {
    let query = supabase.from('servers').select('*');

    // Apply filters
    for (const [key, value] of Object.entries(filters)) {
      query = query.eq(key, value);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Server.filter error:', error);
      throw error;
    }

    return data || [];
  },

  /**
   * Get a single server by ID
   */
  async get(id) {
    const { data, error } = await supabase
      .from('servers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Server.get error:', error);
      throw error;
    }

    return data;
  },

  /**
   * Create a new server
   */
  async create(serverData) {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('User must be authenticated to create a server');
    }

    const { data, error } = await supabase
      .from('servers')
      .insert({
        ...serverData,
        user_id: user.id,
        created_by: user.email
      })
      .select()
      .single();

    if (error) {
      console.error('Server.create error:', error);
      throw error;
    }

    return data;
  },

  /**
   * Update a server
   */
  async update(id, serverData) {
    const { data, error } = await supabase
      .from('servers')
      .update(serverData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Server.update error:', error);
      throw error;
    }

    return data;
  },

  /**
   * Delete a server
   */
  async delete(id) {
    const { error } = await supabase
      .from('servers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Server.delete error:', error);
      throw error;
    }
  }
};
