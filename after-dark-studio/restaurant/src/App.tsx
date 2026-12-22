import { lazy, Suspense, useRef, useState } from 'react'
import { BrowserRouter, HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { copy } from './content'
import { gsap, ScrollTrigger, useGSAP, useSmoothScroll } from './motion/system'
import { fullMotion, motion } from './motion/tokens'
import Home from './sections/Home'
import styles from './styles/story.module.css'

const Reserve = lazy(() => import('./sections/Reserve'))
const TicketPage = lazy(() => import('./sections/TicketPage'))
const Admin = lazy(() => import('./sections/Admin'))

function Restaurant() {
  const actual = useLocation()
  const [shown, setShown] = useState(actual)
  const root = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const curtain = useRef<HTMLDivElement>(null)
  const previous = useRef(actual.pathname)
  useSmoothScroll()

  useGSAP(() => {
    if (actual.key === shown.key) return
    if (actual.pathname === shown.pathname || !matchMedia(fullMotion).matches) {
      setShown(actual)
      if (actual.pathname !== shown.pathname) {
        gsap.fromTo(main.current, { opacity: .5 }, { opacity: 1, duration: .35 })
      }
      return
    }
    const fabric = curtain.current!
    gsap.timeline().set(fabric, { visibility: 'visible', xPercent: -106 })
      .to(fabric, { xPercent: 0, duration: .57, ease: motion.transition.ease })
      .call(() => setShown(actual))
      .to(fabric, { xPercent: 106, duration: .63, ease: motion.transition.ease })
      .set(fabric, { visibility: 'hidden' })
  }, { scope: root, dependencies: [actual.key], revertOnUpdate: true })

  useGSAP(() => {
    const changed = previous.current !== shown.pathname
    previous.current = shown.pathname
    const frame = requestAnimationFrame(() => {
      const anchor = shown.hash && document.getElementById(shown.hash.slice(1))
      if (anchor) anchor.scrollIntoView()
      else if (changed) window.scrollTo({ top: 0, behavior: 'instant' })
      if (changed) main.current?.focus({ preventScroll: true })
      ScrollTrigger.refresh()
    })
    return () => cancelAnimationFrame(frame)
  }, { scope: root, dependencies: [shown.key], revertOnUpdate: true })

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
