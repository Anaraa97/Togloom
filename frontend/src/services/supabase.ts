import { createClient } from '@supabase/supabase-js';
// NOTE: once you've linked this to your Supabase project, generate real
// types with `supabase gen types typescript` and swap this back in as
// createClient<Database>(...). See backend/README section 3.

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Auth helpers
export const signInWithEmail = (email: string, password: string) =>
  supabase.auth.signInWithPassword({ email, password });

export const signUpWithEmail = (email: string, password: string, metadata: { username: string }) =>
  supabase.auth.signUp({ email, password, options: { data: metadata } });

export const signInWithOAuth = (provider: 'google') =>
  supabase.auth.signInWithOAuth({ provider });

export const signOut = () => supabase.auth.signOut();

export const getCurrentUser = () => supabase.auth.getUser();

// Realtime subscriptions
export const subscribeToGroup = (groupId: string, callback: (payload: unknown) => void) => {
  return supabase
    .channel(`group:${groupId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'game_groups', filter: `id=eq.${groupId}` }, callback)
    .subscribe();
};

export const subscribeToPlayers = (groupId: string, callback: (payload: unknown) => void) => {
  return supabase
    .channel(`players:${groupId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `group_id=eq.${groupId}` }, callback)
    .subscribe();
};
