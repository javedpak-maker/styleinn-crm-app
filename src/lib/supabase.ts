import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const SUPER_ADMIN_EMAIL =
  ((import.meta.env.VITE_SUPER_ADMIN_EMAIL as string | undefined)?.trim() || 'admin@styleinn.co.uk').toLowerCase();

export const STYLEINN_WHATSAPP =
  (import.meta.env.VITE_STYLEINN_WHATSAPP as string | undefined)?.trim() || '923001234567';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

/**
 * Secondary temporary Supabase client for Super Admin zero-logout user provisioning.
 * Configured with persistSession: false & autoRefreshToken: false so signing up a
 * new client account never overwrites or logs out the active Super Admin session.
 */
export function createEphemeralSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase environment variables are not configured.');
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });
}
