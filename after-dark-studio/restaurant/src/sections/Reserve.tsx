import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { copy } from '../content'
import FloorMap from '../components/FloorMap'
import TicketCard from '../components/TicketCard'
import { getSeatStatus, useOnline, useSeatChanges } from '../lib/availability'
import { dateOfNight, supabase, tables, type Sitting, type Ticket } from '../lib/reservations'
import styles from '../styles/forms.module.css'

const wording = copy.booking
type Fields = { name: string; email: string; guests: string; occasion: string }
const startingFields: Fields = { name: '', email: '', guests: '2', occasion: '' }

export default function Reserve() {
  const [step, setStep] = useState(0)
  const [date, setDate] = useState(dateOfNight)
  const [sitting, setSitting] = useState<Sitting>('23:30')
  const [selected, setSelected] = useState<number | null>(null)
  const [fields, setFields] = useState(startingFields)
  const [errors, setErrors] = useState<Partial<Fields>>({})
  const [message, setMessage] = useState('')
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [pending, setPending] = useState(false)
  const [availability, setAvailability] = useState<{ key: string; taken: number[]; error: boolean } | null>(null)
  const [version, setVersion] = useState(0)
  const online = useOnline()
  const refresh = useCallback(() => setVersion((value) => value + 1), [])
  const headline = useRef<HTMLHeadingElement>(null)
  const initialStep = useRef(true)
  const requestedKey = date + '/' + sitting
  const sameRequest = availability?.key === requestedKey
  const waiting = !sameRequest
  const table = tables.find((item) => item.id === selected)
  const taken = new Set(sameRequest ? availability?.taken : [])
  const alreadyTaken = selected !== null && taken.has(selected)
  const invalidDate = date < dateOfNight() || date > dateOfNight(30)

  useSeatChanges(refresh)
  useEffect(() => {
    if (!supabase || !online || invalidDate) return
    let cancelled = false
    void getSeatStatus(date, sitting).then(
      (occupied) => { if (!cancelled) setAvailability({ key: requestedKey, taken: occupied, error: false }) },
      () => { if (!cancelled) setAvailability({ key: requestedKey, taken: [], error: true }) },
    )
    return () => { cancelled = true }
  }, [date, sitting, requestedKey, version, online, invalidDate])

  useEffect(() => {
    if (initialStep.current && step === 0) return
    headline.current?.focus()
  }, [step])

  useEffect(() => {
    if (step !== 2 || !alreadyTaken || pending) return
    setSelected(null)
    setMessage(wording.chooseAnother)
    setStep(1)
  }, [step, alreadyTaken, pending])

  function changeStep(index: number) {
    initialStep.current = false
    setStep(index)
    setMessage('')
  }

  function changeField(field: keyof Fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function submitDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !table || !online || pending || alreadyTaken) return
    const name = fields.name.trim()
    const email = fields.email.trim()
    const guests = Number(fields.guests)
    const occasion = fields.occasion.trim()
    const nextErrors: Partial<Fields> = {}
    if (name.length < 2 || name.length > 100) nextErrors.name = wording.invalidName
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) nextErrors.email = wording.invalidEmail
    if (!Number.isInteger(guests) || guests < 1 || guests > table.seats) nextErrors.guests = wording.invalidGuests
    if (occasion.length > 160) nextErrors.occasion = wording.tooLong
    setErrors(nextErrors)
    const firstError = Object.keys(nextErrors)[0]
    if (firstError) { event.currentTarget.querySelector<HTMLElement>('#reserve-' + firstError)?.focus(); return }

    setPending(true)
    setMessage('')
    try {
      const { data, error } = await supabase.rpc('create_booking', {
        p_table_id: table.id, p_booking_date: date, p_slot: sitting,
        p_name: name, p_email: email, p_guests: guests, p_occasion: occasion || null,
      })
      if (error?.message === 'table_taken') {
        setMessage(wording.justTaken)
        setSelected(null)
        setStep(1)
        setAvailability(null)
        refresh()
        return
      }
      if (error?.message === 'booking_limit') { setMessage(wording.limit); return }
      if (error?.message === 'invalid_date') { setStep(0); setMessage(wording.dateRange); return }
      if (error || typeof data !== 'string') throw error ?? new Error('Missing confirmation')
      setTicket({ code: data, name, table_id: table.id, guests, booking_date: date, slot: sitting })
      changeStep(3)
    } catch {
      setMessage(navigator.onLine ? wording.error : wording.offline)
    } finally {
      setPending(false)
    }
  }

  const nextDisabled = invalidDate || !online || !supabase
  const status = !online ? wording.offline : !supabase ? wording.unavailable : ''
  return (
    <section className={styles.page} aria-labelledby="reserve-title">
      <div className={styles.pageIntro}><h1 id="reserve-title">{wording.heading}</h1></div>
      <ol className={styles.steps}>
        {wording.steps.map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined} data-past={index < step}>
          <span>{index + 1}</span>{label}
        </li>)}
      </ol>
      <div className={styles.panel}>
        {message && <p role="alert" className={styles.notice}>{message}</p>}
        {status && step !== 3 && <p role="status" className={styles.notice}>{status}</p>}

        {step === 0 && (
          <form onSubmit={(event) => { event.preventDefault(); if (!nextDisabled) changeStep(1) }}>
            <h2 ref={headline} tabIndex={-1}>{wording.chooseSitting}</h2>
            <label className={styles.field}>{wording.date}
              <input type="date" min={dateOfNight()} max={dateOfNight(30)} required value={date}
                onChange={(event) => { setDate(event.target.value); setSelected(null) }} />
            </label>
            <fieldset className={styles.pills}>
              <legend>{wording.sitting}</legend>
              {copy.times.map((time) => <label key={time}><input type="radio" name="sitting" value={time} checked={sitting === time}
                onChange={() => { setSitting(time); setSelected(null) }} /><span>{time}</span></label>)}
            </fieldset>
            {invalidDate && <p role="alert" className={styles.notice}>{wording.dateRange}</p>}
            <div className={styles.actions}><button type="submit" className={styles.primary} disabled={nextDisabled}>{wording.continue} <span aria-hidden="true">↗</span></button></div>
          </form>
        )}

        {step === 1 && (
          <>
            <h2 ref={headline} tabIndex={-1}>{wording.chooseTable}</h2>
            {online && supabase && waiting && <p role="status">{wording.loading}</p>}
            {sameRequest && availability?.error && (
              <p role="alert">{wording.loadError} <button className={styles.secondary} onClick={refresh}>{wording.retry}</button></p>
            )}
            {sameRequest && !availability?.error && <FloorMap taken={taken} selected={selected} onSelect={online ? (seat) => {
              setSelected(seat.id)
              setMessage('')
              setFields((current) => ({ ...current, guests: String(Math.min(Number(current.guests) || 1, seat.seats)) }))
            } : undefined} />}
            {taken.size === tables.length && <p role="status" className={styles.notice}>{wording.empty}</p>}
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} onClick={() => changeStep(0)}>{wording.back}</button>
              <button type="button" className={styles.primary} disabled={!online || waiting || selected === null || alreadyTaken || availability?.error}
                onClick={() => changeStep(2)}>{wording.continue} <span aria-hidden="true">↗</span></button>
            </div>
          </>
        )}

        {step === 2 && table && (
          <form noValidate onSubmit={(event) => void submitDetails(event)}>
            <h2 ref={headline} tabIndex={-1}>{wording.chooseDetails}</h2>
            <p className={styles.summary}>{wording.table} {table.id} · {date} · {sitting}</p>
            <fieldset className={styles.formGrid} disabled={pending}>
              {(['name', 'email', 'guests', 'occasion'] as const).map((field) => (
                <div className={styles.field} key={field}>
                  <label htmlFor={'reserve-' + field}>{wording[field]}</label>
                  <input id={'reserve-' + field} value={fields[field]} onChange={(event) => changeField(field, event.target.value)}
                    type={field === 'guests' ? 'number' : field === 'email' ? 'email' : 'text'}
                    autoComplete={field === 'email' || field === 'name' ? field : undefined}
                    min={field === 'guests' ? 1 : undefined} max={field === 'guests' ? table.seats : undefined}
                    required={field !== 'occasion'} aria-invalid={Boolean(errors[field])}
                    aria-describedby={errors[field] ? 'error-' + field : undefined} />
                  {errors[field] && <span id={'error-' + field} className={styles.error}>{errors[field]}</span>}
                </div>
              ))}
            </fieldset>
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} disabled={pending} onClick={() => changeStep(1)}>{wording.back}</button>
              <button type="submit" className={styles.primary} disabled={!online || pending || alreadyTaken}>
                {pending ? wording.saving : wording.confirm}
              </button>
            </div>
          </form>
        )}

        {step === 3 && ticket && (
          <>
            <h2 ref={headline} tabIndex={-1}>{wording.booked}</h2>
            <TicketCard ticket={ticket} animate />
            <Link to={'/ticket/' + ticket.code} className={styles.textLink}>{copy.ticket.heading} <span aria-hidden="true">↗</span></Link>
          </>
        )}
      </div>
    </section>
  )
}
