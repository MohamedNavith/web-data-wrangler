import { useEffect, useState } from 'react'
import { supabase, type Sitting } from './reservations'

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

// Requery after subscription (and reconnection) to close the initial snapshot race.
// DELETE events cannot be filtered by Supabase, so every occupancy change invalidates the snapshot.
export function useSeatChanges(onChange: () => void) {
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let subscribedOnce = false
    const channel = client.channel('seats-' + crypto.randomUUID())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seat_status' }, onChange)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          if (subscribedOnce) onChange()
          subscribedOnce = true
        }
      })
    window.addEventListener('online', onChange)
    return () => {
      window.removeEventListener('online', onChange)
      void client.removeChannel(channel)
    }
  }, [onChange])
}

export const getSeatStatus = async (date: string, sitting: Sitting, signal?: AbortSignal) => {
  if (!supabase) return []
  let query = supabase.from('seat_status')
    .select('table_id').eq('booking_date', date).eq('slot', sitting)
  if (signal) query = query.abortSignal(signal)
  const { data, error } = await query
  if (error) throw error
  return data.map(({ table_id }) => table_id as number)
}
