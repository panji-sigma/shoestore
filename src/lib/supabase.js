import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// true jika .env sudah diisi dengan nilai sungguhan (bukan placeholder dari .env.example)
export const isConfigured = Boolean(
  url && anonKey && !url.includes('your-project') && anonKey !== 'your-anon-key',
)

// Hanya anon key yang dipakai di frontend. Keamanan data dijaga oleh RLS di database.
export const supabase = isConfigured
  ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
  : null

export const PRODUCT_BUCKET = 'product-images'
