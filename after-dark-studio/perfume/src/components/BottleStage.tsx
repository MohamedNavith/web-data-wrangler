import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { copy } from '../content'
import styles from '../styles/site.module.css'

const BottleScene = lazy(() => import('../three/BottleScene'))

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

export function BottleStage({ progress, liquid, text, onReady, image }: {
  progress: RefObject<number>; liquid: string; text: string
  onReady: (value: boolean) => void; image: RefObject<HTMLImageElement | null>
}) {
  const stage = useRef<HTMLDivElement>(null)
  const [capable, setCapable] = useState(false)
  const [active, setActive] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: no-preference)')
    let intersecting = true
    let requested = false
    let mounted = true
    const update = () => setActive(intersecting && !document.hidden && preference.matches)
    const capability = async () => {
      if (!preference.matches) {
        setReady(false)
        onReady(false)
        setCapable(false)
        return
      }
      const test = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
      if (!test) return
      test.getExtension('WEBGL_lose_context')?.loseContext()
      await document.fonts.load('400 2rem Cormorant Garamond').catch(() => undefined)
      if (mounted && preference.matches) setCapable(true)
    }
    const request = () => {
      if (requested || !preference.matches) return
      requested = true
      update()
      void capability()
    }
    const change = () => {
      update()
      if (requested) void capability()
    }
    const contextLost = () => { setCapable(false); setReady(false); onReady(false) }
    const element = stage.current!
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting
      update()
    })
    observer.observe(element)
    document.addEventListener('visibilitychange', update)
    preference.addEventListener('change', change)
    window.addEventListener('pointermove', request, { passive: true })
    window.addEventListener('pointerdown', request, { passive: true })
    window.addEventListener('scroll', request, { passive: true })
    element.addEventListener('webglcontextlost', contextLost, true)
    return () => {
      mounted = false
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
      preference.removeEventListener('change', change)
      window.removeEventListener('pointermove', request)
      window.removeEventListener('pointerdown', request)
      window.removeEventListener('scroll', request)
      element.removeEventListener('webglcontextlost', contextLost, true)
    }
  }, [onReady])
  const fallback = () => { setCapable(false); setReady(false); onReady(false) }

  return (
    <div className={styles.visual} ref={stage} data-3d={ready} aria-hidden="true">
      <img ref={image} className={styles.still} src={import.meta.env.BASE_URL + 'images/bottle.webp'} width="577" height="860" alt={copy.imageAlt} fetchPriority="high" />
      {capable && (
        <div className={styles.scene}>
          <SceneBoundary onError={fallback}>
            <Suspense>
              <BottleScene progress={progress} active={active} liquid={liquid} text={text} ready={() => {
                setReady(true)
                onReady(true)
              }} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
    </div>
  )
}
