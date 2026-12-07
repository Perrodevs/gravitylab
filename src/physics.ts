export const STEP = 1 / 120
export const G = 240
export const SOFTENING = 8
export const MAX_BODIES = 100
export const TRAIL_POINTS = 264

export const types = {
  rocky: { name: 'Rocoso', full: 'Planeta rocoso', mass: 4, radius: 5, color: '#65d9ef' },
  gas: { name: 'Gaseoso', full: 'Gigante gaseoso', mass: 24, radius: 9, color: '#c6a1ff' },
  star: { name: 'Estrella', full: 'Estrella', mass: 1600, radius: 16, color: '#ffbb67' },
  asteroid: { name: 'Asteroide', full: 'Asteroide', mass: 0.3, radius: 2.3, color: '#b2aec0' },
  comet: { name: 'Cometa', full: 'Cometa', mass: 0.8, radius: 3.2, color: '#92f7ca' },
  hole: { name: 'Agujero negro', full: 'Agujero negro', mass: 2900, radius: 12, color: '#fa865f' },
}
export type Kind = keyof typeof types
export type Point = { x: number; y: number }
export type Body = Point & {
  id: number; kind: Kind; name: string; mass: number; color: string
  vx: number; vy: number; ax: number; ay: number
  trail: Float32Array; trailSize: number; trailNext: number
}
let id = 0
export function body(kind: Kind, x: number, y: number, vx = 0, vy = 0, props: Partial<Pick<Body, 'name' | 'mass' | 'color'>> = {}): Body {
  const { full, mass, color } = types[kind]
  return { id: ++id, kind, name: full, mass, color, x, y, vx, vy, ax: 0, ay: 0,
    trail: new Float32Array(TRAIL_POINTS * 2), trailSize: 0, trailNext: 0, ...props }
}

export function radius(b: Body) {
  return types[b.kind].radius * Math.min(3, Math.max(0.55, Math.cbrt(b.mass / types[b.kind].mass)))
}

export function record(bodies: Body[]) {
  for (const b of bodies) {
    b.trail[b.trailNext * 2] = b.x
    b.trail[b.trailNext * 2 + 1] = b.y
    b.trailNext = (b.trailNext + 1) % TRAIL_POINTS
    b.trailSize = Math.min(b.trailSize + 1, TRAIL_POINTS)
  }
}

export function accelerations(bodies: Body[], gravity: number) {
  for (const b of bodies) b.ax = b.ay = 0
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distanceSquared = dx * dx + dy * dy + SOFTENING ** 2
      const factor = G * gravity / (distanceSquared * Math.sqrt(distanceSquared))
      a.ax += dx * factor * b.mass
      a.ay += dy * factor * b.mass
      b.ax -= dx * factor * a.mass
      b.ay -= dy * factor * a.mass
    }
  }
}

export type Collision = Point & { color: string; removed: number; survivor: number }

function mergeCollisions(bodies: Body[], onCollision?: (event: Collision) => void) {
  // Restart the current scan after a merge because the center and radius change.
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length;) {
      const a = bodies[i]
      const b = bodies[j]
      if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 > (radius(a) + radius(b)) ** 2) {
        j++
        continue
      }
      const [major, minor] = a.kind === 'hole' || (b.kind !== 'hole' && a.mass >= b.mass) ? [a, b] : [b, a]
      const total = major.mass + minor.mass
      const portion = minor.mass / total
      major.x += (minor.x - major.x) * portion
      major.y += (minor.y - major.y) * portion
      major.vx += (minor.vx - major.vx) * portion
      major.vy += (minor.vy - major.vy) * portion
      major.mass = total
      bodies[i] = major
      bodies.splice(j, 1)
      onCollision?.({ x: major.x, y: major.y, color: major.color, removed: minor.id, survivor: major.id })
      j = i + 1
    }
  }
}

// Cached acceleration: call accelerations() whenever the scene or gravity is edited.
export function step(bodies: Body[], gravity: number, onCollision?: (event: Collision) => void) {
  for (const b of bodies) {
    b.vx += b.ax * STEP / 2
    b.vy += b.ay * STEP / 2
    b.x += b.vx * STEP
    b.y += b.vy * STEP
  }
  mergeCollisions(bodies, onCollision)
  accelerations(bodies, gravity)
  for (const b of bodies) {
    b.vx += b.ax * STEP / 2
    b.vy += b.ay * STEP / 2
  }
}
