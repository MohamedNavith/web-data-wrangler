import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import FloorMap from '../components/FloorMap'
import { copy } from '../content'
import { dateOfNight, supabase, tables, type Booking, type Sitting } from '../lib/reservations'
import { useOnline, useSeatChanges } from '../lib/availability'
import styles from '../styles/forms.module.css'

const wording = copy.dashboard

function Service({ session }: { session: Session }) {
  const [date, setDate] = useState(dateOfNight)
  const [sitting, setSitting] = useState<Sitting>('23:30')
  const [search, setSearch] = useState('')
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ date: string; rows: Booking[]; error: boolean } | null>(null)
  const [candidate, setCandidate] = useState<Booking | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const online = useOnline()
  const refresh = useCallback(() => setVersion((value) => value + 1), [])
  useSeatChanges(refresh)

  useEffect(() => {
    if (!supabase || !online || !date) return
    const controller = new AbortController()
    void supabase.from('bookings').select('id, code, table_id, booking_date, slot, name, email, guests, occasion, created_at')
      .eq('booking_date', date).order('created_at', { ascending: false }).abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (!controller.signal.aborted) setResult({ date, rows: (data ?? []) as Booking[], error: Boolean(error) })
      })
    return () => controller.abort()
  }, [date, version, online, session.user.id])

  useEffect(() => {
    if (candidate && !dialog.current?.open) dialog.current?.showModal()
    if (!candidate && dialog.current?.open) dialog.current.close()
  }, [candidate])

  const current = result?.date === date ? result : null
  const rows = current?.rows ?? []
  const query = search.toLocaleLowerCase().trim()
  const filtered = rows.filter((row) => [row.name, row.email, row.occasion, row.code, row.slot, String(row.table_id)]
    .some((value) => value?.toLocaleLowerCase().includes(query)))
  const occupants = rows.filter((row) => row.slot === sitting)
  const taken = new Set(occupants.map((row) => row.table_id))
  const covers = occupants.reduce((count, row) => count + row.guests, 0)

  async function remove() {
    if (!supabase || !candidate || deleting) return
    setDeleting(true)
    setNotice('')
    try {
      const { error, data } = await supabase.from('bookings').delete().eq('id', candidate.id).select('id')
      if (error || data?.length !== 1) throw error ?? new Error('Reservation no longer available')
      setResult((previous) => previous && { ...previous, rows: previous.rows.filter((row) => row.id !== candidate.id) })
      setCandidate(null)
      refresh()
    } catch {
      setNotice(wording.cancelError)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className={styles.adminControls}>
        <label className={styles.field}>{wording.filter}<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <label className={styles.field}>{copy.booking.sitting}<select value={sitting} onChange={(event) => setSitting(event.target.value as Sitting)}>
          {copy.times.map((time) => <option key={time}>{time}</option>)}
        </select></label>
        <button className={styles.secondary} onClick={() => void supabase?.auth.signOut()}>{wording.signOut}</button>
      </div>
      {!online ? <p role="status">{copy.booking.offline}</p>
        : !current ? <p role="status">{wording.loading}</p>
        : current.error ? <p role="alert">{wording.failed} <button className={styles.secondary} onClick={refresh}>{copy.booking.retry}</button></p>
        : <>
          <div className={styles.stats}>
            <p><strong>{sitting}</strong> {copy.booking.sitting}</p>
            <p><strong>{covers}</strong> {wording.covers}</p>
            <p><strong>{tables.length - taken.size}</strong> {wording.free}</p>
          </div>
          <FloorMap taken={taken} showList={false} />
          <div className={styles.adminList}>
            <h2>{wording.bookings}</h2>
            <label className={styles.field}>{wording.search}<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            {filtered.length === 0 ? <p role="status">{wording.empty}</p> : (
              <div className={styles.tableScroll}>
                <table aria-label={wording.bookings}>
                  <thead><tr>{[copy.booking.name, copy.booking.table, copy.booking.sitting, copy.booking.guests, copy.booking.occasion, wording.cancel]
                    .map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
                  <tbody>{filtered.map((row) => <tr key={row.id}>
                    <td><strong>{row.name}</strong><br /><small>{row.email}</small></td>
                    <td>{row.table_id}</td><td>{row.slot}</td><td>{row.guests}</td><td>{row.occasion || '—'}</td>
                    <td><button className={styles.secondary} onClick={() => { setNotice(''); setCandidate(row) }}
                      aria-label={wording.cancel + ' · ' + row.name}>{wording.cancel}</button></td>
                  </tr>)}</tbody>
                </table>
              </div>
            )}
          </div>
        </>}
      <dialog className={styles.dialog} ref={dialog} aria-labelledby="cancel-question" onCancel={(event) => {
        event.preventDefault()
        if (!deleting) setCandidate(null)
      }}>
        <h2 id="cancel-question">{wording.cancelQuestion}</h2>
        {candidate && <p>{candidate.name} · {copy.booking.table} {candidate.table_id} · {candidate.slot}</p>}
        {notice && <p role="alert" className={styles.notice}>{notice}</p>}
        <div className={styles.actions}>
          <button autoFocus className={styles.secondary} disabled={deleting} onClick={() => setCandidate(null)}>{wording.keep}</button>
          <button className={styles.primary} disabled={deleting || !online} onClick={() => void remove()}>
            {deleting ? wording.cancelling : wording.cancel}
          </button>
        </div>
      </dialog>
    </>
  )
}

export default function Admin() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [staff, setStaff] = useState<'checking' | 'yes' | 'no' | 'error'>('checking')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const online = useOnline()
  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => subscription.unsubscribe()
  }, [])
  const account = session?.user.id
  useEffect(() => {
    if (!account || !supabase || !online) return
    const controller = new AbortController()
    setStaff('checking')
    void supabase.from('admins').select('user_id').eq('user_id', account).abortSignal(controller.signal).maybeSingle()
      .then(({ data, error: accessError }) => {
        if (!controller.signal.aborted) setStaff(accessError ? 'error' : data ? 'yes' : 'no')
      })
    return () => controller.abort()
  }, [account, online])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || pending) return
    const fields = new FormData(event.currentTarget)
    setError(false)
    setPending(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: String(fields.get('email')).trim(), password: String(fields.get('password')),
      })
      setError(Boolean(signInError))
    } catch { setError(true) }
    finally { setPending(false) }
  }

  return (
    <section className={styles.page}>
      <div className={styles.pageIntro}><h1>{wording.heading}</h1></div>
      <div className={session && staff === 'yes' ? styles.adminPanel : styles.panel}>
        {!supabase ? <p role="status">{wording.unavailable}</p>
          : !online ? <p role="status">{copy.booking.offline}</p>
          : session === undefined || (session && staff === 'checking') ? <p role="status">{wording.loading}</p>
          : session && staff === 'yes' ? <Service key={session.user.id} session={session} />
          : session ? <><p role="alert">{staff === 'error' ? wording.sessionError : wording.denied}</p>
            <button className={styles.secondary} onClick={() => void supabase?.auth.signOut()}>{wording.signOut}</button></>
          : <form onSubmit={(event) => void signIn(event)}>
            <h2>{wording.login}</h2>
            <label className={styles.field}>{copy.booking.email}<input name="email" type="email" autoComplete="username" required /></label>
            <label className={styles.field}>{wording.password}<input name="password" type="password" autoComplete="current-password" required /></label>
            {error && <p className={styles.error} role="alert">{wording.authError}</p>}
            <button className={styles.primary} type="submit" disabled={pending}>{pending ? wording.signingIn : wording.signIn}</button>
          </form>}
      </div>
    </section>
  )
}
