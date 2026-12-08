import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** False when the env vars are missing; `main.tsx` then shows a setup message instead of the app. */
export const isSupabaseConfigured = Boolean(url && key)

// Placeholders keep the import from throwing when unconfigured, so the app can load without a waterfall.
export const supabase = createClient(url ?? 'http://localhost:54321', key ?? 'missing-key')
