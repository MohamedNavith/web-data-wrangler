import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { copy } from '../content'
import TicketCard from '../components/TicketCard'
import { useOnline } from '../lib/availability'
import { readTicket, supabase, type Ticket } from '../lib/reservations'
import styles from '../styles/forms.module.css'

export default function TicketPage() {
  const { code = '' } = useParams()
  const online = useOnline()
  const [result, setResult] = useState<{ code: string; data: Ticket | null; error: boolean } | null>(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!online || !supabase) return
    let active = true
    void readTicket(code).then(
      (data) => { if (active) setResult({ code, data, error: false }) },
      () => { if (active) setResult({ code, data: null, error: true }) },
    )
    return () => { active = false }
  }, [code, online, retry])
  const current = result?.code === code ? result : null

  return (
    <section className={styles.page}>
      <div className={styles.pageIntro}><h1>{copy.ticket.heading}</h1></div>
      <div className={styles.panel}>
        {current?.data ? <TicketCard ticket={current.data} />
          : !online ? <p role="status">{copy.booking.offline}</p>
          : !supabase ? <p role="status">{copy.ticket.unavailable}</p>
          : !current ? <p role="status">{copy.ticket.loading}</p>
          : current.error ? <p role="alert">{copy.ticket.error} <button className={styles.secondary} onClick={() => {
            setResult(null)
            setRetry((value) => value + 1)
          }}>{copy.booking.retry}</button></p>
          : <p role="status">{copy.ticket.missing}</p>}
        <Link to="/reserve" className={styles.textLink}>{copy.reserve} <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  )
}
