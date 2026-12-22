import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadMotion } from '../App'
import { copy, courses } from '../content'
import { fullMotion, motion } from '../motion/tokens'
import styles from '../styles/story.module.css'

const imageDirectory = import.meta.env.BASE_URL + 'images/'

function readIntroSeen() {
  try { return Boolean(sessionStorage.getItem('last-table-intro')) } catch { return false }
}
function markIntroSeen() {
  try { sessionStorage.setItem('last-table-intro', '1') } catch {}
}

export default function Home() {
  const scope = useRef<HTMLDivElement>(null)
  const doorStage = useRef<HTMLDivElement>(null)
  const room = useRef<HTMLElement>(null)
  const menuStage = useRef<HTMLDivElement>(null)
  const [opened, setOpened] = useState(() => typeof window !== 'undefined' && (window.scrollY > 4 || (Boolean(location.hash) && location.hash !== '#/')))
  const [showIntro, setShowIntro] = useState(() => !readIntroSeen() && !opened && matchMedia(fullMotion).matches)
  const [introPhase, setIntroPhase] = useState<'idle' | 'lit' | 'done'>('idle')

  useEffect(() => {
    if (!showIntro) return
    markIntroSeen()
    let t2 = 0
    const t1 = window.setTimeout(() => {
      setIntroPhase('lit')
      t2 = window.setTimeout(() => setIntroPhase('done'), 420)
    }, 30)
    const t3 = window.setTimeout(() => setShowIntro(false), 820)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [showIntro])

  useEffect(() => {
    const wake = () => setOpened(true)
    if (opened) return
    const events = ['wheel', 'touchstart', 'scroll', 'pointerdown', 'keydown'] as const
    events.forEach((event) => window.addEventListener(event, wake, { passive: true, once: true }))
    return () => events.forEach((event) => window.removeEventListener(event, wake))
  }, [opened])

  useEffect(() => {
    if (!opened) return
    let active = true
    let revert: (() => void) | undefined
    void loadMotion().then(({ gsap, ScrollTrigger, setupReveals }) => {
      if (!active || !scope.current) return
      const cleanReveals = setupReveals(scope.current)
      const ctx = gsap.context(() => {
        const media = gsap.matchMedia()
        media.add(fullMotion, () => {
          const defaults = { ease: motion.scroll.ease }
          const threshold = { scrub: motion.scroll.scrub, invalidateOnRefresh: true }
          const entry = gsap.timeline({
            defaults,
            scrollTrigger: {
              trigger: doorStage.current,
              start: 'top top',
              end: 'bottom bottom',
              ...threshold,
              onUpdate: (self) => { if (self.progress > 0.01) setOpened(true) },
            },
          })
          entry.to('[data-left-door]', { rotateY: 86, duration: .72 }, 0)
            .to('[data-right-door]', { rotateY: -86, duration: .72 }, 0)
            .to('[data-door-copy]', { opacity: 0, yPercent: -18, duration: .34 }, .08)
            .fromTo('[data-entry-room]', { scale: 1.06, opacity: 0.18 }, { scale: 1.24, opacity: .92, duration: 1 }, 0)
            .to('[data-door-seam]', { opacity: 0, scaleX: 6, duration: .35 }, 0)
            .to('[data-door-frame]', { scale: 1.22, opacity: 0, duration: .36 }, .64)

          gsap.fromTo('[data-window-layer]', { yPercent: -4 }, {
            yPercent: 6, ...defaults,
            scrollTrigger: { trigger: room.current, start: 'top bottom', end: 'bottom top', ...threshold },
          })
          gsap.fromTo('[data-table-layer]', { yPercent: 6 }, {
            yPercent: -7, ...defaults,
            scrollTrigger: { trigger: room.current, start: 'top bottom', end: 'bottom top', ...threshold },
          })
          gsap.fromTo('[data-candle-layer]', { yPercent: 17 }, {
            yPercent: -12, ...defaults,
            scrollTrigger: { trigger: room.current, start: 'top bottom', end: 'bottom top', ...threshold },
          })

          const scenes = Array.from(menuStage.current!.querySelectorAll<HTMLElement>('[data-course]'))
          gsap.set(scenes.slice(1), { opacity: 0 })
          const menuMotion = gsap.timeline({
            defaults,
            scrollTrigger: { trigger: menuStage.current, start: 'top top', end: 'bottom bottom', ...threshold },
          })
          const veils = Array.from(menuStage.current!.querySelectorAll<HTMLElement>('[data-course-veil]'))
          for (let index = 1; index < scenes.length; index++) {
            const time = index - .32
            const previous = scenes[index - 1]
            const current = scenes[index]
            menuMotion.to(previous, { opacity: 0, duration: .24 }, time)
              .fromTo(current, { opacity: 0 }, { opacity: 1, duration: .36, immediateRender: false }, time + .26)
              .fromTo(current.querySelector('img'), { rotation: -35, scale: .84 }, { rotation: 0, scale: 1, duration: .6, immediateRender: false }, time + .2)
              .fromTo(current.querySelector('[data-course-copy]'), { opacity: 0, y: 24 },
                { opacity: 1, y: 0, duration: .42, immediateRender: false }, time + .28)
              .fromTo(veils[index], { opacity: 0 }, { opacity: 1, duration: .52, immediateRender: false }, time + .2)
          }
          menuMotion.to({ rest: 0 }, { rest: 1, duration: .8 })
          const update = () => ScrollTrigger.refresh()
          const fonts = document.fonts
          fonts.addEventListener('loadingdone', update)
          return () => fonts.removeEventListener('loadingdone', update)
        })
        return () => media.revert()
      }, scope)
      revert = () => {
        cleanReveals()
        ctx.revert()
      }
    })
    return () => {
      active = false
      revert?.()
    }
  }, [opened])

  return (
    <div ref={scope} data-ready={opened}>
      <div className={styles.doorStage} ref={doorStage}>
        <section className={styles.door} data-opened={opened} aria-labelledby="door-title">
          <div data-entry-room="" className={styles.entryRoom} aria-hidden="true" />
          <div data-door-frame="" className={styles.frame} aria-hidden="true">
            <div data-left-door="" className={styles.leftDoor}><span className={styles.handle} /></div>
            <div data-right-door="" className={styles.rightDoor}><span className={styles.handle} /></div>
            <div className={styles.seam} data-door-seam="" />
          </div>
          <div className={styles.doorCopy} data-door-copy="">
            <h1 id="door-title">{copy.opener}</h1>
            <Link className={styles.scroll} to="/#room">{copy.scroll}<span aria-hidden="true">↓</span></Link>
          </div>
        </section>
      </div>

      <section className={styles.room} id="room" ref={room} aria-labelledby="room-title">
        <div className={styles.roomImage} data-window-layer="">
          {(opened || !matchMedia(fullMotion).matches) && (
            <img src={imageDirectory + 'room.webp'}
              srcSet={imageDirectory + 'room-small.webp 840w, ' + imageDirectory + 'room.webp 1672w'} sizes="100vw"
              alt={copy.roomAlt} width="1672" height="941" loading="lazy" decoding="async" />
          )}
        </div>
        <div className={styles.tableLayer} data-table-layer="" aria-hidden="true" />
        <div className={styles.candleLayer} data-candle-layer={opened ? '' : 'idle'} aria-hidden="true"><span /><span /></div>
        <h2 id="room-title" data-reveal="lines">{copy.room}</h2>
      </section>

      <div id="menu" className={styles.menuStage} ref={menuStage}>
        <section className={styles.menu} aria-labelledby="menu-title">
          {courses.map((course, index) => <span key={course.name} data-course-veil="" data-course-index={index} className={styles.courseVeil} aria-hidden="true" />)}
          <h2 id="menu-title">{copy.menuHeading}</h2>
          <ol className={styles.courseList}>
            {courses.map((course) => (
              <li data-course="" className={styles.course} key={course.name}>
                <figure className={styles.plate}>{(opened || !matchMedia(fullMotion).matches) && (
                  <img src={imageDirectory + course.image + '.webp'} width="512" height="512"
                    alt={course.alt} loading="lazy" decoding="async" />
                )}</figure>
                <div className={styles.courseCopy} data-course-copy=""><h3>{course.name}</h3><p>{course.line}</p></div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className={styles.chef} aria-labelledby="chef-title">
        <h2 id="chef-title" data-reveal="lines">{copy.chef}</h2>
        <div>
          {copy.letter.map((line) => <p key={line} data-reveal="lines">{line}</p>)}
          <p className={styles.signature}>{copy.signature}</p>
        </div>
      </section>
      <section className={styles.end} aria-labelledby="end-title">
        <h2 id="end-title" data-reveal="lines">{copy.cta}</h2>
        <Link to="/reserve" className={styles.claim}>{copy.claim} <span aria-hidden="true">↗</span></Link>
      </section>
      {showIntro && (
        <div className={styles.preloader} data-lit={introPhase} aria-hidden="true">
          <div className={styles.firstCandle}><span data-first-flame="" /><i /></div>
          <span className={styles.match} data-match="" /><span className={styles.spark} data-spark="" />
        </div>
      )}
    </div>
  )
}
