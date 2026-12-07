import { body, G, SOFTENING, type Body, type Kind } from './physics.ts'

function randomGenerator(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

function orbit(center: Body, kind: Kind, distance: number, angle: number, gravity: number,
  props: Parameters<typeof body>[5] = {}, speedFactor = 1) {
  const speed = distance * Math.sqrt(G * gravity * center.mass / (distance ** 2 + SOFTENING ** 2) ** 1.5) * speedFactor
  return body(kind, Math.cos(angle) * distance, Math.sin(angle) * distance,
    -Math.sin(angle) * speed, Math.cos(angle) * speed, props)
}

export const scenes = {
  solar: {
    name: 'Sistema solar', description: 'Planetas con distintas órbitas', scale: 620, icon: 'solar',
    make(gravity: number) {
      const star = body('star', 0, 0, 0, 0, { name: 'Sol', mass: 1850, color: '#ffba70' })
      return [star,
        orbit(star, 'rocky', 65, -2.4, gravity, { name: 'Mercurio', mass: 1.3, color: '#f8ad7c' }),
        orbit(star, 'rocky', 105, 0.68, gravity, { name: 'Venus', mass: 3, color: '#f6d29b' }),
        orbit(star, 'rocky', 151, -0.7, gravity, { name: 'Tierra', mass: 6, color: '#79e5f3' }),
        orbit(star, 'rocky', 188, 2.83, gravity, { name: 'Marte', mass: 2.2, color: '#fa8c8e' }),
        orbit(star, 'gas', 236, -2, gravity, { name: 'Júpiter', mass: 24, color: '#bc9cff' }),
        orbit(star, 'gas', 277, 0.34, gravity, { name: 'Saturno', mass: 19, color: '#efc59f' }),
      ]
    },
  },
  binary: {
    name: 'Estrellas binarias', description: 'Dos estrellas, un centro común', scale: 385, icon: 'binary',
    make(gravity: number) {
      const companionMass = 1260 * 82 / 118
      const omega = Math.sqrt(G * gravity * (1260 + companionMass) / (200 ** 2 + SOFTENING ** 2) ** 1.5)
      return [
        body('star', -82, 0, 0, -82 * omega, { name: 'Ámbar', mass: 1260, color: '#ffc07d' }),
        body('star', 118, 0, 0, 118 * omega, { name: 'Índigo', mass: companionMass, color: '#a4b8ff' }),
      ]
    },
  },
  three: {
    name: 'Tres cuerpos', description: 'Un baile gravitacional en ocho', scale: 480, icon: 'three',
    make(gravity: number) {
      const size = 157
      const speed = Math.sqrt(G * gravity * 640 / size)
      return [
        body('star', -0.97000436 * size, 0.24308753 * size, 0.466203685 * speed, 0.43236573 * speed, { name: 'A', mass: 640, color: '#82e9eb' }),
        body('star', 0.97000436 * size, -0.24308753 * size, 0.466203685 * speed, 0.43236573 * speed, { name: 'B', mass: 640, color: '#ffbc82' }),
        body('star', 0, 0, -0.93240737 * speed, -0.86473146 * speed, { name: 'C', mass: 640, color: '#bcabff' }),
      ]
    },
  },
  hole: {
    name: 'Agujero negro', description: 'Partículas alrededor de un cuerpo masivo', scale: 520, icon: 'hole',
    make(gravity: number) {
      const center = body('hole', 0, 0, 0, 0, { name: 'Singularidad visual', mass: 4600 })
      const random = randomGenerator(45)
      return [center, ...Array.from({ length: 36 }, (_, i) =>
        orbit(center, 'asteroid', 38 + i * 5.4, random() * Math.PI * 2, gravity,
          { name: 'Partícula ' + (i + 1), color: ['#fd9a68', '#ef779e', '#c293fa'][i % 3] }, 0.85 + random() * 0.28))]
    },
  },
  belt: {
    name: 'Campo de asteroides', description: 'Un cinturón de cuerpos pequeños', scale: 540, icon: 'belt',
    make(gravity: number) {
      const center = body('star', 0, 0, 0, 0, { name: 'Estrella central', mass: 2100, color: '#a5b6ff' })
      const random = randomGenerator(90)
      return [center, ...Array.from({ length: 48 }, (_, i) =>
        orbit(center, i % 10 === 0 ? 'comet' : 'asteroid', 105 + i * 3, random() * Math.PI * 2, gravity,
          { name: 'Cuerpo menor ' + (i + 1), color: ['#9fc4f9', '#bbb1ed', '#f6bca2', '#93e0cc'][i % 4] }, 0.93 + random() * 0.16))]
    },
  },
  empty: {
    name: 'Universo vacío', description: 'Un lienzo para experimentar', scale: 620, icon: 'empty',
    make(): Body[] { return [] },
  },
}

export type SceneKey = keyof typeof scenes
