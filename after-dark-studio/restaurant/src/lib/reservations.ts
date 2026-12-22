import { createClient } from '@supabase/supabase-js'
import { copy } from '../content'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
function createSupabase() {
  if (!url || !anonKey || !/^https?:\/\//i.test(url)) return null
  try {
    return createClient(url, anonKey, {
      auth: { detectSessionInUrl: import.meta.env.VITE_HASH_ROUTES !== 'true' },
    })
  } catch {
    return null
  }
}
export const supabase = createSupabase()

export type Sitting = typeof copy.times[number]
export const tables = [
  { id: 1, seats: 2, x: 78, y: 66 }, { id: 2, seats: 2, x: 168, y: 66 },
  { id: 3, seats: 2, x: 258, y: 66 }, { id: 4, seats: 2, x: 348, y: 66 },
  { id: 5, seats: 2, x: 438, y: 66 }, { id: 6, seats: 2, x: 528, y: 66 },
  { id: 7, seats: 4, x: 106, y: 177 }, { id: 8, seats: 4, x: 237, y: 177 },
  { id: 9, seats: 4, x: 368, y: 177 }, { id: 10, seats: 4, x: 499, y: 177 },
  { id: 11, seats: 6, x: 181, y: 290 }, { id: 12, seats: 6, x: 425, y: 290 },
] as const
export type Seat = typeof tables[number]
export type Ticket = {
  code: string; table_id: number; booking_date: string; slot: Sitting; name: string; guests: number
}
export type Booking = Ticket & { id: string; email: string; occasion: string | null; created_at: string }

export function dateOfNight(days = 0) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(date + 'T12:00:00Z'))
}

export async function readTicket(code: string) {
  if (!supabase || !/^[a-f\d]{64}$/.test(code)) return null
  const { data, error } = await supabase.rpc('get_ticket', { p_code: code }).maybeSingle()
  if (error) throw error
  return data as Ticket | null
}
