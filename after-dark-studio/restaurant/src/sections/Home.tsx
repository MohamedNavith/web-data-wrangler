import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { copy, courses } from '../content'
import { gsap, ScrollTrigger, useGSAP, useReveals } from '../motion/system'
import { fullMotion, motion } from '../motion/tokens'
import styles from '../styles/story.module.css'

const imageDirectory = import.meta.env.BASE_URL + 'images/'

export default function Home() {
  const scope = useRef<HTMLDivElement>(null)
  const door = useRef<HTMLElement>(null)
  const room = useRef<HTMLElement>(null)
  const menu = useRef<HTMLElement>(null)
  const first = useRef<HTMLDivElement>(null)
  const [moving, setMoving] = useState(false)
  useReveals(scope)
  useEffect(() => {
    const events = ['wheel', 'touchstart', 'scroll', 'pointerdown', 'keydown', 'hashchange'] as const
    const remove = () => events.forEach((event) => window.removeEventListener(event, begin))
    const begin = () => { remove(); setMoving(true) }
    if (location.hash || window.scrollY > 0) begin()
    else events.forEach((event) => window.addEventListener(event, begin, { passive: true }))
    return remove
  }, [])

  useGSAP((_context, contextSafe) => {
    if (sessionStorage.getItem('last-table-intro') || !matchMedia(fullMotion).matches) {
      gsap.set(first.current, { display: 'none' })
      return
    }
    const finish = contextSafe!(() => sessionStorage.setItem('last-table-intro', '1'))
    gsap.timeline({ onComplete: finish })
      .from('[data-match]', { x: 55, y: -18, rotation: -22, opacity: 0, duration: .32, ease: 'power2.out' })
      .from('[data-spark]', { scale: 0.2, opacity: 0, duration: 0.18 }, .22)
      .from('[data-first-flame]', { scaleY: .1, opacity: 0, duration: 0.45, ease: 'power2.out' }, .32)
      .to('[data-match], [data-spark]', { x: -20, opacity: 0, duration: 0.3 }, .55)
      .to(first.current, { opacity: 0, duration: 0.29, ease: motion.transition.ease }, .61)
      .set(first.current, { display: 'none' })
  }, { scope: first })

  useGSAP(() => {
    if (!moving) return
    const media = gsap.matchMedia()
    media.add(fullMotion, () => {
      const defaults = { ease: motion.scroll.ease }
      const threshold = { scrub: motion.scroll.scrub, invalidateOnRefresh: true }
      const entry = gsap.timeline({
        defaults, scrollTrigger: { trigger: door.current, pin: true, start: 'top top', end: '+=250%', ...threshold },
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

      const scenes = Array.from(menu.current!.querySelectorAll<HTMLElement>('[data-course]'))
      gsap.set(scenes.slice(1), { opacity: 0 })
      const menuMotion = gsap.timeline({
        defaults, scrollTrigger: { trigger: menu.current, pin: true, start: 'top top', end: '+=460%', ...threshold },
      })
      const veils = Array.from(menu.current!.querySelectorAll<HTMLElement>('[data-course-veil]'))
      for (let index = 1; index < scenes.length; index++) {
        const time = index - .25
        const previous = scenes[index - 1]
        const current = scenes[index]
        menuMotion.to(previous, { opacity: 0, duration: .4 }, time)
          .fromTo(current, { opacity: 0 }, { opacity: 1, duration: .48, immediateRender: false }, time + .1)
          .fromTo(current.querySelector('img'), { rotation: -37, scale: .83 }, { rotation: 0, scale: 1, duration: .64, immediateRender: false }, time)
          .fromTo(current.querySelector('[data-course-copy]'), { opacity: 0, y: 28 },
            { opacity: 1, y: 0, duration: .46, immediateRender: false }, time + .2)
          .fromTo(veils[index], { opacity: 0 }, { opacity: 1, duration: .55, immediateRender: false }, time)
      }
      menuMotion.to({ rest: 0 }, { rest: 1, duration: .8 })
      const update = () => ScrollTrigger.refresh()
      const fonts = document.fonts
      fonts.addEventListener('loadingdone', update)
      return () => fonts.removeEventListener('loadingdone', update)
    })
    return () => media.revert()
  }, { scope, dependencies: [moving], revertOnUpdate: true })

  return (
    <div ref={scope}>
      <section className={styles.door} data-moving={moving} ref={door} aria-labelledby="door-title">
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

      <section className={styles.room} id="room" ref={room} aria-labelledby="room-title">
        <div className={styles.roomImage} data-window-layer="">
          <img src={imageDirectory + 'room.webp'}
            srcSet={imageDirectory + 'room-small.webp 840w, ' + imageDirectory + 'room.webp 1672w'} sizes="100vw"
            alt={copy.roomAlt} width="1672" height="941" loading="lazy" />
        </div>
        <div className={styles.tableLayer} data-table-layer="" aria-hidden="true" />
        <div className={styles.candleLayer} data-candle-layer="" aria-hidden="true"><span /><span /></div>
        <h2 id="room-title" data-reveal="lines">{copy.room}</h2>
      </section>

      <section id="menu" className={styles.menu} ref={menu} aria-labelledby="menu-title">
        {courses.map((course, index) => <span key={course.name} data-course-veil="" data-course-index={index} className={styles.courseVeil} aria-hidden="true" />)}
        <h2 id="menu-title">{copy.menuHeading}</h2>
        <ol className={styles.courseList}>
          {courses.map((course) => (
            <li data-course="" className={styles.course} key={course.name}>
              <figure className={styles.plate}><img src={imageDirectory + course.image + '.webp'} width="512" height="512"
                alt={course.alt} loading="lazy" /></figure>
              <div className={styles.courseCopy} data-course-copy=""><h3>{course.name}</h3><p>{course.line}</p></div>
            </li>
          ))}
        </ol>
      </section>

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

      <div ref={first} className={styles.preloader} aria-hidden="true">
        <div className={styles.firstCandle}><span data-first-flame="" /><i /></div>
        <span className={styles.match} data-match="" /><span className={styles.spark} data-spark="" />
      </div>
    </div>
  )
}
