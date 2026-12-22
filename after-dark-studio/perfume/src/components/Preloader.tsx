import { useRef } from 'react'
import { copy } from '../content'
import { gsap, useGSAP } from '../motion/system'
import { motion } from '../motion/tokens'
import styles from '../styles/site.module.css'

function readIntroSeen() {
  try { return Boolean(sessionStorage.getItem('nocturne-intro')) } catch { return false }
}
function markIntroSeen() {
  try { sessionStorage.setItem('nocturne-intro', '1') } catch {}
}

export function Preloader({ asset }: { asset: HTMLImageElement | null }) {
  const container = useRef<HTMLDivElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  useGSAP((_context, contextSafe) => {
    if (readIntroSeen() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(container.current, { display: 'none' })
      return
    }
    let active = true
    const loading = { value: 0 }
    let finished = 0
    let exitStarted = false
    const render = () => {
      const value = Math.round(loading.value)
      count.current!.textContent = String(value).padStart(2, '0')
      fill.current!.style.clipPath = 'polygon(0 ' + (105-value) + '%,25% ' + (98-value) + '%,50% ' + (103-value) + '%,75% ' + (97-value) + '%,100% ' + (105-value) + '%,100% 100%,0 100%)'
    }
    const close = contextSafe!(() => {
      if (!active || exitStarted) return
      exitStarted = true
      gsap.timeline({ onComplete: markIntroSeen })
        .to(loading, { value: 100, duration: 0.18, onUpdate: render, overwrite: true })
        .to('[data-sheet]', { yPercent: -103, ...motion.transition, duration: 0.65, stagger: 0.07 })
        .set(container.current, { display: 'none' })
    })
    const track = contextSafe!(() => {
      if (!active || exitStarted) return
      finished += 1
      if (finished === 2) close()
      else gsap.to(loading, { value: 50, duration: 0.2, onUpdate: render })
    })
    void document.fonts.load('400 2rem Cormorant Garamond').then(track, track)
    const image = asset ?? new Image()
    if (!asset) image.src = import.meta.env.BASE_URL + 'images/bottle.webp'
    void image.decode().then(track, track)
    const timeout = window.setTimeout(close, 1450)
    return () => { active = false; clearTimeout(timeout) }
  }, { scope: container })
  return (
    <div className={styles.preloader} ref={container} aria-hidden="true">
      <div className={styles.loadSheet} data-sheet />
      <div className={styles.loadSheet} data-sheet>
        <span className={styles.outline}>{copy.brand}<span ref={fill}>{copy.brand}</span></span>
        <span className={styles.counter} ref={count}>00</span>
      </div>
    </div>
  )
}
