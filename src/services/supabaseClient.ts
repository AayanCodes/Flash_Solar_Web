import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Reads public environment variables if provided
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl.startsWith('https://') &&
  supabaseAnonKey.length > 20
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

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  url: string;
  hasAnonKey: boolean;
  statusMessage: string;
}

export function getSupabaseStatus(): SupabaseConfigStatus {
  return {
    isConfigured: isSupabaseConfigured,
    url: supabaseUrl ? `${supabaseUrl.slice(0, 18)}...` : 'Not configured (using local reactive storage)',
    hasAnonKey: Boolean(supabaseAnonKey),
    statusMessage: isSupabaseConfigured 
      ? 'Connected to Live Supabase Backend & Auth' 
      : 'Running in Local-First Browser Storage Mode (Full CRUD & Persistence enabled)'
  };
}
