import { useRef } from 'react'
import { copy } from '../content'
import { gsap, useGSAP } from '../motion/system'
import { motion } from '../motion/tokens'
import styles from '../styles/site.module.css'

export function Cursor() {
  const scope = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const cursor = scope.current!
      const [dot, ring] = Array.from(cursor.children) as HTMLElement[]
      const x = gsap.quickTo(ring, 'x', motion.hover)
      const y = gsap.quickTo(ring, 'y', motion.hover)
      const setX = gsap.quickSetter(dot, 'x', 'px')
      const setY = gsap.quickSetter(dot, 'y', 'px')
      let magnetic: HTMLElement | null = null
      const reset = () => {
        if (magnetic) gsap.to(magnetic, { x: 0, y: 0, ...motion.hover, overwrite: true })
        magnetic = null
      }
      const hide = () => { cursor.dataset.live = 'false'; reset() }
      const move = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') { hide(); return }
        const target = (event.target as Element)?.closest?.<HTMLElement>('[data-cursor], [data-magnetic]')
        const label = target?.dataset.cursor === 'drag' ? copy.drag : target ? copy.view : ''
        cursor.dataset.live = 'true'
        ring.dataset.large = String(Boolean(label))
        ring.textContent = label
        x(event.clientX)
        y(event.clientY)
        setX(event.clientX)
        setY(event.clientY)
        if (target !== magnetic) reset()
        if (target?.hasAttribute('data-magnetic')) {
          magnetic = target
          const rect = target.getBoundingClientRect()
          const dx = event.clientX - (rect.left + rect.width / 2)
          const dy = event.clientY - (rect.top + rect.height / 2)
          const scale = Math.min(0.2, 12 / (Math.hypot(dx, dy) || 1))
          gsap.to(target, { x: dx * scale, y: dy * scale, ...motion.hover, overwrite: true })
        }
      }
      const onScroll = () => { ring.dataset.large = 'false'; ring.textContent = ''; reset() }
      document.addEventListener('pointermove', move)
      document.addEventListener('touchstart', hide, { passive: true })
      window.addEventListener('scroll', onScroll, { passive: true })
      document.documentElement.addEventListener('pointerleave', hide)
      window.addEventListener('blur', hide)
      return () => {
        document.removeEventListener('pointermove', move)
        document.removeEventListener('touchstart', hide)
        window.removeEventListener('scroll', onScroll)
        document.documentElement.removeEventListener('pointerleave', hide)
        window.removeEventListener('blur', hide)
        if (magnetic) gsap.set(magnetic, { clearProps: 'transform' })
        cursor.dataset.live = 'false'
      }
    })
    return () => media.revert()
  }, { scope })
  return <div ref={scope} aria-hidden="true" className={styles.cursor}><span /><span /></div>
}
