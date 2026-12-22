import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { BrowserRouter, HashRouter, Link, Route, Routes, useLocation, type Location } from 'react-router-dom'
import { copy } from './content'
import { fullMotion, motion } from './motion/tokens'
import Home from './sections/Home'
import styles from './styles/story.module.css'

const Reserve = lazy(() => import('./sections/Reserve'))
const TicketPage = lazy(() => import('./sections/TicketPage'))
const Admin = lazy(() => import('./sections/Admin'))

let motionPromise: Promise<typeof import('./motion/system')> | null = null
export function loadMotion() {
  return (motionPromise ??= import('./motion/system'))
}

function sameLocation(a: Location, b: Location) {
  return a.pathname === b.pathname && a.search === b.search && a.hash === b.hash
}

function Restaurant() {
  const actual = useLocation()
  const [shown, setShown] = useState(actual)
  const root = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const curtain = useRef<HTMLDivElement>(null)
  const previous = useRef(actual.pathname)
  const motionRef = useRef<typeof import('./motion/system') | null>(null)
  const curtainTl = useRef<ReturnType<typeof import('./motion/system')['gsap']['timeline']> | null>(null)

  const motionStarted = useRef(false)
  const cleanSmoothRef = useRef<(() => void) | undefined>(undefined)

  const ensureMotion = () => {
    if (motionStarted.current) return
    motionStarted.current = true
    void loadMotion().then((mod) => {
      motionRef.current = mod
      cleanSmoothRef.current = mod.mountSmoothScroll()
    })
  }

  useEffect(() => {
    const events = ['wheel', 'touchstart', 'scroll', 'pointerdown', 'keydown'] as const
    const wake = () => ensureMotion()
    events.forEach((event) => window.addEventListener(event, wake, { passive: true, once: true }))
    return () => {
      events.forEach((event) => window.removeEventListener(event, wake))
      cleanSmoothRef.current?.()
    }
  }, [])

  useEffect(() => {
    if (actual.pathname !== '/' || window.scrollY > 4 || (Boolean(actual.hash) && actual.hash !== '#/')) {
      ensureMotion()
    }
  }, [actual.pathname, actual.hash])

  useEffect(() => {
    if (actual.key === shown.key && sameLocation(actual, shown)) return
    const gsap = motionRef.current?.gsap
    if (actual.pathname === shown.pathname || !matchMedia(fullMotion).matches || !gsap || !curtain.current) {
      curtainTl.current?.kill()
      curtainTl.current = null
      if (curtain.current && gsap) gsap.set(curtain.current, { visibility: 'hidden' })
      setShown(actual)
      if (actual.pathname !== shown.pathname && main.current && matchMedia(fullMotion).matches) {
        main.current.animate?.([{ opacity: 0.5 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' })
      }
      return
    }
    curtainTl.current?.kill()
    const fabric = curtain.current
    const tl = gsap.timeline({
      onComplete: () => { curtainTl.current = null },
    })
    curtainTl.current = tl
    tl.set(fabric, { visibility: 'visible', xPercent: -106 })
      .to(fabric, { xPercent: 0, duration: .52, ease: motion.transition.ease })
      .call(() => setShown(actual))
      .to(fabric, { xPercent: 106, duration: .58, ease: motion.transition.ease })
      .set(fabric, { visibility: 'hidden' })
  }, [actual, shown])

  useEffect(() => {
    const changed = previous.current !== shown.pathname
    previous.current = shown.pathname
    const frame = requestAnimationFrame(() => {
      const anchor = shown.hash && document.getElementById(shown.hash.slice(1))
      if (anchor) anchor.scrollIntoView({ behavior: 'instant' })
      else if (changed) window.scrollTo({ top: 0, behavior: 'instant' })
      if (changed) main.current?.focus({ preventScroll: true })
      motionRef.current?.ScrollTrigger.refresh()
    })
    return () => cancelAnimationFrame(frame)
  }, [shown])

  return (
    <div className={styles.site} ref={root} data-home={shown.pathname === '/'}>
      <a className={styles.skip} href="#main" onClick={(event) => {
        event.preventDefault()
        main.current?.focus()
        main.current?.scrollIntoView()
      }}>{copy.skip}</a>
      <header className={styles.header}>
        <Link to="/" className={styles.brand} aria-label={copy.home}>{copy.brand}</Link>
        <nav aria-label={copy.brand}>
          <Link to="/#menu">{copy.menu}</Link>
          <Link className={styles.navReserve} to="/reserve">{copy.reserve} <span aria-hidden="true">↗</span></Link>
        </nav>
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        <Suspense fallback={<div className={styles.routeLoading} role="status">{copy.booking.loading}</div>}>
          <Routes location={shown}>
            <Route path="/" element={<Home />} />
            <Route path="/reserve" element={<Reserve />} />
            <Route path="/ticket/:code" element={<TicketPage />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<div className={styles.routeLoading}><h1>{copy.lost}</h1>
              <Link to="/">{copy.returnHome}</Link></div>} />
          </Routes>
        </Suspense>
      </main>
      <footer className={styles.footer}>
        <Link to="/" className={styles.brand}>{copy.brand}</Link>
        <Link to="/admin">{copy.admin}</Link>
      </footer>
      <div className={styles.curtain} aria-hidden="true" ref={curtain} />
    </div>
  )
}

export default function App() {
  const Router = import.meta.env.VITE_HASH_ROUTES === 'true' ? HashRouter : BrowserRouter
  return <Router><Restaurant /></Router>
}
