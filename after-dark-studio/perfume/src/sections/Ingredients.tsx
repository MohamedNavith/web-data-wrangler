import { useRef } from 'react'
import { copy, ingredients } from '../content'
import { gsap, useGSAP, ScrollTrigger } from '../motion/system'
import { motion } from '../motion/tokens'
import styles from '../styles/site.module.css'

export function Ingredients() {
  const scope = useRef<HTMLElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const section = scope.current!
      const track = strip.current!
      const distance = () => Math.max(0, track.scrollWidth - windowRef.current!.clientWidth)
      const move = gsap.to(track, {
        x: () => -distance(), ease: motion.scroll.ease,
        scrollTrigger: {
          trigger: section, pin: true, start: 'top top', end: () => '+=' + distance(),
          scrub: motion.scroll.scrub, invalidateOnRefresh: true, refreshPriority: 1,
        },
      })
      const crops = Array.from(track.querySelectorAll<HTMLElement>('[data-image]'))
      gsap.from(crops, {
        clipPath: 'inset(100% 0 0)',
        ...motion.image,
        stagger: 0.08,
        scrollTrigger: { trigger: section, start: 'top 85%', once: true },
      })
      track.querySelectorAll('img').forEach((image) => {
        gsap.fromTo(image, { xPercent: -7 }, {
          xPercent: 7, ease: motion.scroll.ease,
          scrollTrigger: {
            trigger: image.parentElement, containerAnimation: move,
            start: 'left right', end: 'right left', scrub: motion.scroll.scrub,
          },
        })
      })
      let drag: { pointer: number; x: number; scroll: number } | null = null
      const begin = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse' || event.button !== 0 || !move.scrollTrigger?.isActive) return
        drag = { pointer: event.pointerId, x: event.clientX, scroll: move.scrollTrigger.scroll() }
        track.setPointerCapture(event.pointerId)
        track.dataset.dragging = 'true'
        event.preventDefault()
      }
      const shift = (event: PointerEvent) => {
        const trigger = move.scrollTrigger
        if (!drag || drag.pointer !== event.pointerId || !trigger) return
        const scroll = drag.scroll + drag.x - event.clientX
        trigger.scroll(Math.max(trigger.start + 1, Math.min(trigger.end - 1, scroll)))
        ScrollTrigger.update()
      }
      const end = () => { drag = null; delete track.dataset.dragging }
      track.addEventListener('pointerdown', begin)
      track.addEventListener('pointermove', shift)
      track.addEventListener('lostpointercapture', end)
      return () => {
        track.removeEventListener('pointerdown', begin)
        track.removeEventListener('pointermove', shift)
        track.removeEventListener('lostpointercapture', end)
      }
    })
    return () => media.revert()
  }, { scope })
  return (
    <section id="notes" className={styles.ingredients} ref={scope} aria-labelledby="ingredients-heading">
      <h2 id="ingredients-heading" data-reveal="lines">{copy.notes}</h2>
      <div className={styles.ingredientWindow} ref={windowRef} data-horizontal="">
        <div className={styles.ingredientStrip} ref={strip} data-cursor="drag">
          {ingredients.map((item) => (
            <article className={styles.ingredient} key={item.image}>
              <div className={styles.crop} data-image=""><img src={import.meta.env.BASE_URL + 'images/' + item.image + '.webp'} width="506" height="506" draggable={false} alt={item.alt} loading="lazy" decoding="async" /></div>
              <h3>{item.name}</h3>
              <p>{item.line}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
