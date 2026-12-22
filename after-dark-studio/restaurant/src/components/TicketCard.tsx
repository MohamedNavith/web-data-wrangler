import { useEffect, useRef } from 'react'
import { copy } from '../content'
import { formatDate, type Ticket } from '../lib/reservations'
import { fullMotion, motion } from '../motion/tokens'
import styles from '../styles/forms.module.css'

async function downloadTicket(ticket: Ticket) {
  await Promise.all([
    document.fonts.ready,
    document.fonts.load('400 76px Italiana').catch(() => undefined),
    document.fonts.load('500 50px Inter').catch(() => undefined),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 760
  const ctx = canvas.getContext('2d')!
  const foil = ctx.createLinearGradient(0, 0, 1200, 760)
  foil.addColorStop(0, '#D9A55B')
  foil.addColorStop(0.48, '#EDE4D3')
  foil.addColorStop(1, '#D9A55B')
  ctx.fillStyle = foil
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#2A0E17'
  ctx.lineWidth = 2
  ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60)
  ctx.fillStyle = '#2A0E17'
  ctx.textAlign = 'center'
  ctx.font = '76px Italiana'
  ctx.fillText(copy.brand, 600, 145)
  ctx.font = '29px Inter'
  ctx.fillText(copy.ticket.heading, 600, 228)
  ctx.font = '500 50px Inter'
  ctx.fillText(ticket.name, 600, 335, 1040)
  ctx.font = '31px Inter'
  ctx.fillText(formatDate(ticket.booking_date) + ' · ' + ticket.slot, 600, 412, 1040)
  ctx.fillText(copy.booking.table + ' ' + ticket.table_id + ' · ' + copy.booking.guests + ' ' + ticket.guests, 600, 466)
  ctx.beginPath()
  ctx.moveTo(85, 524)
  ctx.lineTo(1115, 524)
  ctx.stroke()
  ctx.font = '24px Inter'
  ctx.fillText(copy.ticket.code, 600, 590)
  ctx.font = '23px monospace'
  ctx.fillText(ticket.code, 600, 638, 1040)
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!png) return
  const url = URL.createObjectURL(png)
  const link = document.createElement('a')
  link.href = url
  link.download = 'the-last-table-' + ticket.code.slice(0, 12) + '.png'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function TicketCard({ ticket, animate = false }: { ticket: Ticket; animate?: boolean }) {
  const card = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!animate || !card.current) return
    let killed = false
    let cleanup: (() => void) | undefined
    void import('../motion/system').then(({ gsap }) => {
      if (killed || !card.current) return
      const ctx = gsap.context(() => {
        if (!matchMedia(fullMotion).matches) {
          gsap.from(card.current, { opacity: 0, duration: 0.35 })
          return
        }
        gsap.timeline()
          .fromTo(
            card.current,
            { scale: 0.9, rotationY: -72, opacity: 0.15, transformPerspective: 820, transformOrigin: 'center center' },
            { scale: 1, rotationY: 0, opacity: 1, ...motion.transition },
            0,
          )
          .to('[data-foil]', { xPercent: 255, ...motion.transition }, 0.12)
      }, card)
      cleanup = () => ctx.revert()
    })
    return () => {
      killed = true
      cleanup?.()
    }
  }, [animate, ticket.code])
  return (
    <div className={styles.ticketArea}>
      <article ref={card} className={styles.ticket}>
        <span className={styles.foil} aria-hidden="true" data-foil="" />
        <p className={styles.ticketBrand}>{copy.brand}</p>
        <p>{copy.ticket.heading}</p>
        <h2>{ticket.name}</h2>
        <p>{formatDate(ticket.booking_date)} · {ticket.slot}</p>
        <p>{copy.booking.table} {ticket.table_id} · {copy.booking.guests} {ticket.guests}</p>
        <div className={styles.ticketCode}>{copy.ticket.code}<code>{ticket.code}</code></div>
      </article>
      <button type="button" className={styles.secondary} onClick={() => void downloadTicket(ticket)}>{copy.ticket.download}</button>
    </div>
  )
}
