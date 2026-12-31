import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let klien: SupabaseClient | null = null

/**
 * Klien Supabase sisi server (service_role). RLS 49/49 default-deny + tidak ada hak `anon`,
 * sehingga HANYA server (dengan service key) yang dapat membaca/menulis data (FR-RBAC-003).
 * Env wajib: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (jangan pernah berawalan VITE_/NEXT_PUBLIC_).
 */
export function db(): SupabaseClient {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Env SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diatur pada proyek Vercel.')
  }
  if (!klien) {
    klien = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { 'X-Client-Info': 'santan-server/1.0' } },
    })
  }
  return klien
}
