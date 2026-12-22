import { useCallback, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from 'react'
import { copy, scents } from './content'
import { useReveals, useSmoothScroll, useGSAP, gsap, ScrollTrigger } from './motion/system'
import { fullMotion, motion } from './motion/tokens'
import { drawLiquid } from './lib/theme'
import { BottleStage } from './components/BottleStage'
import { Preloader } from './components/Preloader'
import { Cursor } from './components/Cursor'
import { Ingredients } from './sections/Ingredients'
import styles from './styles/site.module.css'

export default function App() {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const effect = useRef<HTMLCanvasElement>(null)
  const solid = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const targetScent = useRef(0)
  const wipeTimeline = useRef<gsap.core.Timeline | null>(null)
  const wipeCleanup = useRef<(() => void) | null>(null)
  const [chosen, setChosen] = useState(0)
  const [note, setNote] = useState(-1)
  const [ready, setReady] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const [quizError, setQuizError] = useState(false)
  const sceneReady = useCallback((value: boolean) => setReady(value), [])
  const scent = scents[chosen]
  useSmoothScroll()
  useReveals(root)

  const { contextSafe } = useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(fullMotion, () => {
      const state = { value: 0 }
      gsap.to(state, {
        value: 1, ease: motion.scroll.ease,
        onUpdate: () => {
          const t = state.value
          progress.current = t
          const index = t >= .75 && t < .90 ? 2 : t >= .55 && t < .75 ? 1 : t >= .35 && t < .55 ? 0 : -1
          setNote(index)
        },
        scrollTrigger: {
          trigger: stage.current, pin: true, start: 'top top', end: '+=400%',
          scrub: motion.scroll.scrub, invalidateOnRefresh: true, refreshPriority: 2,
        },
      })
      ScrollTrigger.refresh()
      return () => { progress.current = 0; setNote(-1) }
    })
    return () => media.revert()
  }, { scope: root })

  const choose = contextSafe((index: number, event?: MouseEvent<HTMLButtonElement>) => {
    if (index === targetScent.current) return
    targetScent.current = index
    if (wipeTimeline.current) {
      wipeTimeline.current.kill()
      wipeTimeline.current = null
    }
    wipeCleanup.current?.()
    wipeCleanup.current = null
    const canvas = effect.current
    const overlay = solid.current
    if (!matchMedia(fullMotion).matches) {
      if (canvas) gsap.set(canvas, { visibility: 'hidden', opacity: 0 })
      if (overlay) gsap.set(overlay, { visibility: 'hidden', opacity: 0 })
      setChosen(index)
      return
    }
    const button = event?.currentTarget.getBoundingClientRect()
    const fromPointer = event && event.detail > 0
    const x = fromPointer ? event.clientX : button ? button.left + button.width / 2 : innerWidth / 2
    const y = fromPointer ? event.clientY : button ? button.top + button.height / 2 : innerHeight / 2
    const color = scents[index].background
    const state = { progress: 0 }
    const liquid = canvas ? drawLiquid(canvas, color, x, y) : null
    const cleanup = () => {
      liquid?.cleanup()
      wipeCleanup.current = null
    }
    wipeCleanup.current = cleanup
    const finish = () => {
      cleanup()
      wipeTimeline.current = null
    }
    const timeline = gsap.timeline({ onComplete: finish })
    wipeTimeline.current = timeline
    if (liquid && canvas) {
      if (overlay) gsap.set(overlay, { visibility: 'hidden', opacity: 0 })
      timeline.set(canvas, { visibility: 'visible', opacity: 1 })
        .to(state, { progress: 1, duration: .62, ease: motion.transition.ease, onUpdate: () => liquid.render(state.progress) })
        .call(() => setChosen(index))
        .to(canvas, { opacity: 0, duration: .58, ease: motion.transition.ease })
        .set(canvas, { visibility: 'hidden' })
    } else if (overlay) {
      if (canvas) gsap.set(canvas, { visibility: 'hidden', opacity: 0 })
      overlay.style.background = color
      overlay.style.clipPath = 'circle(0px at ' + x + 'px ' + y + 'px)'
      timeline.set(overlay, { visibility: 'visible', opacity: 1 })
        .to(overlay, { clipPath: 'circle(' + (Math.hypot(innerWidth, innerHeight) + 10) + 'px at ' + x + 'px ' + y + 'px)', duration: .62, ease: motion.transition.ease })
        .call(() => setChosen(index))
        .to(overlay, { opacity: 0, duration: .58, ease: motion.transition.ease })
        .set(overlay, { visibility: 'hidden' })
    } else {
      setChosen(index)
      finish()
    }
  })
  const recommend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const answers = new FormData(event.currentTarget)
    if (copy.questions.some((_, index) => answers.get(String(index)) === null)) {
      setQuizError(true)
      return
    }
    setQuizError(false)
    const values = copy.questions.map((_, index) => Number(answers.get(String(index))))
    const scores = scents.map((_, scentIndex) => values.filter((value) => value === scentIndex).length)
    const winners = scores.map((score, index) => score === Math.max(...scores) ? index : -1)
    const recommendation = winners.includes(values[0]) ? values[0] : scores.indexOf(Math.max(...scores))
    setResult(recommendation)
    choose(recommendation)
  }

  return (
    <div ref={root} className={styles.site} style={{ '--surface': scent.background, '--text': scent.text, '--liquid': scent.liquid } as CSSProperties}
      data-scent={chosen}>
      <a className={styles.skip} href="#main">{copy.skip}</a>
      <header className={styles.header}>
        <a className={styles.brand} href="#main" aria-label={'N. · ' + copy.brand}>N<span>.</span></a>
        <nav aria-label={copy.brand}>
          {copy.nav.map(([id, label]) => <a href={'#' + id} key={id}>{label}</a>)}
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <div className={styles.intro} data-ready={ready}>
          <BottleStage progress={progress} liquid={scent.liquid} text={scent.text} onReady={sceneReady} image={image} />
          <section className={styles.hero} aria-labelledby="hero-title">
            <h1 id="hero-title" className={styles.wordmark}>{copy.brand}</h1>
            <div className={styles.heroBottom}>
              <p>{copy.tagline}</p>
              <a href="#unveiling" data-cursor="view" className={styles.scrollCue}>{copy.scroll}<span aria-hidden="true">↓</span></a>
              <span className={styles.heroScent}>{scent.name}</span>
            </div>
          </section>
          <section id="unveiling" ref={stage} className={styles.unveil} aria-labelledby="unveiling-title">
            <h2 id="unveiling-title">{copy.unveiling}</h2>
            <dl className={styles.staticNotes}>
              {scent.notes.map((line, index) => <div key={copy.noteKinds[index]}><dt>{copy.noteKinds[index]}</dt><dd>{line}</dd></div>)}
            </dl>
            <div className={styles.activeNotes} aria-hidden="true">
              {scent.notes.map((line, index) => (
                <div data-active={note === index} key={copy.noteKinds[index]}>
                  <span>{copy.noteKinds[index]}</span><p>{line}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section id="collection" className={styles.collection} aria-labelledby="collection-title">
          <h2 id="collection-title" data-reveal="lines">{copy.collection}</h2>
          <div role="group" aria-label={copy.collectionLabel} onKeyDown={(event) => {
            const current = Array.from(event.currentTarget.querySelectorAll('button'))
            const index = current.indexOf(document.activeElement as HTMLButtonElement)
            if (index < 0 || !['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return
            event.preventDefault()
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? scents.length - 1
              : (index + (['ArrowRight','ArrowDown'].includes(event.key) ? 1 : -1) + scents.length) % scents.length
            current[next].focus()
            choose(next)
          }}>
            {scents.map(({ name, liquid }, index) => (
              <button type="button" data-cursor="view" aria-pressed={chosen === index} key={name} onClick={(event) => choose(index, event)}>
                <span className={styles.swatch} style={{ '--sample': liquid } as CSSProperties} />
                <span>{name}</span><span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
          <dl className={styles.collectionNotes} aria-live="polite">
            {scent.notes.map((line, index) => <div key={copy.noteKinds[index]}><dt>{copy.noteKinds[index]}</dt><dd>{line}</dd></div>)}
          </dl>
        </section>

        <Ingredients />
        <section id="atelier" className={styles.atelier} aria-labelledby="atelier-title">
          <h2 id="atelier-title">{copy.nav[2][1]}</h2>
          {copy.atelier.map((line) => <p key={line} data-reveal="words">{line}</p>)}
        </section>
        <section id="discover" className={styles.discover} aria-labelledby="discover-title">
          <h2 data-reveal="lines" id="discover-title">{copy.discover}</h2>
          <form noValidate onSubmit={recommend}>
            {copy.questions.map((question, index) => (
              <fieldset key={question.label}>
                <legend>{question.label}</legend>
                {question.options.map((answer, option) => (
                  <label className={styles.answer} key={answer}>
                    <input type="radio" name={String(index)} value={option} required onChange={() => setQuizError(false)} />
                    <span>{answer}</span>
                  </label>
                ))}
              </fieldset>
            ))}
            <button type="submit" data-magnetic="" className={styles.discoverButton}>{copy.reveal}<span aria-hidden="true">↗</span></button>
            {quizError && <p className={styles.quizError} role="alert">{copy.quizError}</p>}
            <p className={styles.result} aria-live="polite">{result !== null && <>{copy.result} <strong>{scents[result].name}</strong></>}</p>
          </form>
        </section>
      </main>
      <footer className={styles.footer}>
        <p>{copy.fiction}</p>
        <div aria-hidden="true" data-reveal="lines">{copy.brand}</div>
      </footer>
      <Preloader asset={image.current} />
      <Cursor />
      <canvas ref={effect} className={styles.wipe} aria-hidden="true" />
      <div ref={solid} className={styles.wipe} aria-hidden="true" />
    </div>
  )
}
