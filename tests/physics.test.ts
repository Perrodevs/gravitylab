import assert from 'node:assert/strict'
import { test } from 'node:test'
import { accelerations, body, record, STEP, step, TRAIL_POINTS } from '../src/physics.ts'
import { scenes } from '../src/scenes.ts'

function advance(bodies: ReturnType<typeof body>[], count: number, gravity = 1) {
  accelerations(bodies, gravity)
  for (let i = 0; i < count; i++) step(bodies, gravity)
}

test('a pair accelerates inward and responds linearly to the gravity control', () => {
  const a = body('rocky', -30, 0)
  const b = body('rocky', 30, 0)
  accelerations([a, b], 1)
  const original = a.ax
  assert.ok(original > 0)
  assert.equal(original, -b.ax)
  accelerations([a, b], 2)
  assert.equal(a.ax, original * 2)
})

test('binary stars finish an orbit at a stable separation', () => {
  const stars = scenes.binary.make(1)
  const [a, b] = stars
  const period = 2 * Math.PI * Math.abs(a.x / a.vy)
  advance(stars, Math.round(period / STEP))
  assert.equal(stars.length, 2)
  assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 200) < 0.01)
  assert.ok(Math.abs(a.y) < 0.5)
  assert.ok(Math.abs(a.x + 82) < 0.01)
})

test('collisions merge bodies and conserve mass and linear momentum', () => {
  const a = body('rocky', -1, 0, 2, 3, { mass: 4 })
  const b = body('rocky', 1, 0, -4, 5, { mass: 2 })
  const bodies = [a, b]
  accelerations(bodies, 1)
  let removed: number | undefined
  step(bodies, 1, collision => { removed = collision.removed })
  assert.equal(bodies.length, 1)
  assert.equal(bodies[0], a)
  assert.equal(removed, b.id)
  assert.equal(a.mass, 6)
  assert.ok(Math.abs(a.vx * a.mass) < 1e-12)
  assert.ok(Math.abs(a.vy * a.mass - 22) < 1e-12)
})

test('coincident centers stay finite and resolve as a collision', () => {
  const bodies = [body('rocky', 0, 0), body('hole', 0, 0)]
  advance(bodies, 1)
  assert.equal(bodies.length, 1)
  assert.equal(bodies[0].kind, 'hole')
  assert.equal(bodies[0].vx, 0)
  assert.equal(bodies[0].mass, 2904)
})

test('trail storage wraps at its fixed capacity', () => {
  const item = body('rocky', 0, 0)
  for (let i = 0; i < TRAIL_POINTS + 11; i++) {
    item.x = i
    record([item])
  }
  assert.equal(item.trailSize, TRAIL_POINTS)
  assert.equal(item.trailNext, 11)
  assert.equal(item.trail[20], TRAIL_POINTS + 10)
})

for (const [key, scene] of Object.entries(scenes)) {
  test(key + ' stays finite for 30 simulation time units at three gravity settings', () => {
    for (const gravity of [0.1, 1, 3]) {
      const bodies = scene.make(gravity)
      advance(bodies, 3600, gravity)
      assert.ok(key === 'empty' ? bodies.length === 0 : bodies.length > 0)
      for (const b of bodies) {
        assert.ok([b.x, b.y, b.vx, b.vy, b.ax, b.ay, b.mass].every(Number.isFinite))
      }
    }
  })
}
