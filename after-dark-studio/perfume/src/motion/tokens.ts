export const motion = {
  hover: { duration: 0.35, ease: 'power2.out' },
  text: { duration: 1.1, stagger: 0.08, ease: 'expo.out' },
  image: { duration: 1.4, ease: 'expo.inOut' },
  transition: { duration: 1.2, ease: 'expo.inOut' },
  scroll: { scrub: 1, ease: 'none' },
} as const

export const fullMotion = '(prefers-reduced-motion: no-preference)'
