export const copy = {
  brand: 'NOCTURNE',
  tagline: 'Worn after dark.',
  skip: 'Skip to content',
  nav: [['collection', 'Collection'], ['notes', 'Notes'], ['atelier', 'Atelier'], ['discover', 'Discover']],
  scroll: 'Scroll to unveil',
  unveiling: 'The unveiling',
  noteKinds: ['Top', 'Heart', 'Base'],
  collection: 'The collection',
  collectionLabel: 'Choose a fragrance',
  notes: 'The ingredients',
  atelier: ['Blended in small numbers.', 'Rested in the dark.', 'Poured by hand.'],
  discover: 'Find your hour.',
  questions: [
    { label: 'What mood are you in?', options: ['Intense', 'Romantic', 'Quiet'] },
    { label: 'Which season draws you in?', options: ['Autumn', 'Spring', 'Summer'] },
    { label: 'What time of night feels like yours?', options: ['Dusk', 'Midnight', 'Before dawn'] },
  ],
  reveal: 'Reveal my fragrance',
  quizError: 'Select one option for each question.',
  result: 'Your fragrance',
  fiction: 'Nocturne is a fictional fragrance house.',
  imageAlt: 'Nocturne perfume in a heavy glass bottle with a dark metal cap',
  view: 'View',
  drag: 'Drag',
} as const

export const scents = [
  {
    name: 'Ambre Noir', background: '#0B0A09', text: '#F2EBDD', liquid: '#C8893B',
    notes: ['Saffron, pink pepper', 'Rose, labdanum', 'Amber, oud'],
  },
  {
    name: 'Fleur de Minuit', background: '#1A1024', text: '#F3E9F1', liquid: '#9B5C8F',
    notes: ['Pear, violet leaf', 'Tuberose, jasmine', 'White musk, sandalwood'],
  },
  {
    name: 'Sel d’Argent', background: '#DCE3E4', text: '#10202A', liquid: '#7FA7B3',
    notes: ['Bergamot, sea salt', 'Sage, iris', 'Driftwood, vetiver'],
  },
] as const

export const ingredients = [
  { name: 'Saffron', image: 'saffron', alt: 'Crimson saffron threads', line: 'A warm, leathery spice with a faint metallic edge.' },
  { name: 'Rose', image: 'rose', alt: 'Dark red rose and its scattered petals', line: 'The velvet depth of petals gathered after dusk.' },
  { name: 'Oud', image: 'oud', alt: 'Resinous pieces of oud wood', line: 'A dark, resinous wood that lingers close to the skin.' },
  { name: 'Jasmine', image: 'jasmine', alt: 'White jasmine blossoms', line: 'A white flower whose heady sweetness deepens after sunset.' },
  { name: 'Vetiver', image: 'vetiver', alt: 'Dry, tangled vetiver roots', line: 'Dry grasses and damp earth distilled from a single root.' },
  { name: 'Sea salt', image: 'sea-salt', alt: 'Pale flakes of coarse sea salt', line: 'A trace of brine, like salt left on skin by the tide.' },
] as const
