import type { RefObject } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { Flip } from 'gsap/Flip'
import { useGSAP } from '@gsap/react'
import { fullMotion, motion } from './tokens'

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, Flip)
gsap.ticker.lagSmoothing(0)

export function useSmoothScroll() {
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(fullMotion, () => {
      const lenis = new Lenis({ anchors: true, stopInertiaOnNavigate: true })
      const step = (time: number) => lenis.raf(time * 1000)
      lenis.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(step)
      return () => {
        gsap.ticker.remove(step)
        lenis.destroy()
      }
    })
    return () => media.revert()
  })
}

export function useReveals(scope: RefObject<HTMLElement | null>) {
  useGSAP((_context, contextSafe) => {
    const media = gsap.matchMedia()
    media.add({
      animate: fullMotion,
      reduce: '(prefers-reduced-motion: reduce)',
    }, ({ conditions }) => {
      const root = scope.current!
      if (conditions?.reduce) {
        root.querySelectorAll<HTMLElement>('[data-reveal], [data-image]').forEach((node) => {
          gsap.from(node, {
            opacity: 0, duration: 0.35,
            scrollTrigger: { trigger: node, start: 'top 92%', once: true },
          })
        })
        return
      }
      const splits: SplitText[] = []
      const animations: gsap.core.Animation[] = []
      const reveal = contextSafe!((node: HTMLElement) => {
        if (node.hasAttribute('data-reveal')) {
          const words = node.dataset.reveal === 'words'
          splits.push(SplitText.create(node, {
            type: words ? 'lines,words' : 'lines',
            mask: words ? 'words' : 'lines',
            aria: node.matches('h1,h2,h3,h4,h5,h6') ? 'auto' : 'none',
            autoSplit: true,
            onSplit: (split) => gsap.from(words ? split.words : split.lines, {
              yPercent: 110, ...motion.text,
              scrollTrigger: { trigger: node, start: 'top 90%', once: true },
            }),
          }))
          return
        }
        const image = node.querySelector('img')
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: node, start: 'top 90%', once: true },
        })
        timeline.from(node, { clipPath: 'inset(100% 0 0)', ...motion.image })
        if (image) timeline.from(image, { scale: 1.2, ...motion.image }, 0)
        animations.push(timeline)
      })
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          observer.unobserve(entry.target)
          reveal(entry.target as HTMLElement)
        })
      }, { rootMargin: '0px 0px 20% 0px' })
      root.querySelectorAll('[data-reveal], [data-image]').forEach((node) => observer.observe(node))
      return () => {
        observer.disconnect()
        splits.forEach((split) => split.revert())
        animations.forEach((animation) => animation.revert())
      }
    })
    return () => media.revert()
  }, { scope })
}

export { gsap, ScrollTrigger, Flip, useGSAP }
