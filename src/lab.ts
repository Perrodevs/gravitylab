import { accelerations, body, MAX_BODIES, radius, record, STEP, step, types, type Body, type Collision, type Kind, type Point } from './physics.ts'
import { drawScene, drawSky, toScreen, type Flash, type Launch, type View } from './draw.ts'
import { scenes, type SceneKey } from './scenes.ts'

export type Settings = { trails: boolean; vectors: boolean; labels: boolean; gravity: number; speed: number }
const defaults: Settings = { trails: true, vectors: false, labels: true, gravity: 1, speed: 1 }
const storageKey = 'gravitylab.settings.v1'
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

function readSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<Settings> | null
    if (saved) return {
      trails: typeof saved.trails === 'boolean' ? saved.trails : defaults.trails,
      vectors: typeof saved.vectors === 'boolean' ? saved.vectors : defaults.vectors,
      labels: typeof saved.labels === 'boolean' ? saved.labels : defaults.labels,
      gravity: typeof saved.gravity === 'number' ? clamp(saved.gravity, 0.1, 3) : defaults.gravity,
      speed: typeof saved.speed === 'number' ? clamp(saved.speed, 0.25, 4) : defaults.speed,
    }
  } catch {
    // The laboratory also runs when browser storage is unavailable.
  }
  return { ...defaults }
}

export type Mode = 'create' | 'select' | 'pan'
export type Snapshot = {
  running: boolean; count: number; time: number; fps: number; zoom: number; scale: number
  mode: Mode; kind: Kind; scene: SceneKey; initialScene: SceneKey
  selected: Pick<Body, 'id' | 'name' | 'kind' | 'mass' | 'color' | 'x' | 'y' | 'vx' | 'vy'> | null
  settings: Settings
}
type Gesture = { pointer: number; mode: Mode; start: Point; previous: Point }
const MAX_PLANET_LAUNCH = 225

export class Lab {
  private ctx: CanvasRenderingContext2D
  private sky = document.createElement('canvas')
  private skyContext: CanvasRenderingContext2D
  private resizeObserver: ResizeObserver
  private view: View = { x: 0, y: 0, zoom: 1, width: 0, height: 0, scale: 1 }
  private bodies: Body[] = []
  private settings = readSettings()
  private scene: SceneKey = 'solar'
  private initialScene: SceneKey = 'solar'
  private mode: Mode = 'create'
  private kind: Kind = 'rocky'
  private selected: number | null = null
  private running = !matchMedia('(prefers-reduced-motion: reduce)').matches
  private flashes: Flash[] = []
  private launch: Launch | null = null
  private pointers = new Map<number, Point>()
  private gesture: Gesture | null = null
  private pinch: [Point, Point] | null = null
  private frame = 0
  private lastFrame = 0
  private lastReport = 0
  private frames = 0
  private fps = 0
  private time = 0
  private accumulator = 0
  private trailTick = 0
  private skyDirty = true
  private readonly events = new AbortController()

  constructor(private canvas: HTMLCanvasElement, private report: (state: Snapshot) => void) {
    const ctx = canvas.getContext('2d', { alpha: false })
    const skyContext = this.sky.getContext('2d', { alpha: false })
    if (!ctx || !skyContext) throw new Error('Canvas 2D no está disponible')
    this.ctx = ctx
    this.skyContext = skyContext
    this.resizeObserver = new ResizeObserver(this.resize)
    this.resizeObserver.observe(canvas)
    this.load('solar')
    this.resize()
    const { signal } = this.events
    canvas.addEventListener('pointerdown', this.down, { signal })
    canvas.addEventListener('pointermove', this.move, { signal })
    canvas.addEventListener('pointerup', this.up, { signal })
    canvas.addEventListener('pointercancel', this.cancel, { signal })
    canvas.addEventListener('lostpointercapture', this.cancel, { signal })
    canvas.addEventListener('wheel', this.wheel, { passive: false, signal })
    canvas.addEventListener('contextmenu', this.suppressMenu, { signal })
    this.frame = requestAnimationFrame(this.animate)
  }

  destroy() {
    cancelAnimationFrame(this.frame)
    this.resizeObserver.disconnect()
    this.events.abort()
  }

  private get fit() {
    return Math.max(0.03, Math.min(this.view.width, this.view.height) / scenes[this.scene].scale * 0.92)
  }

  private resize = () => {
    const { width, height } = this.canvas.getBoundingClientRect()
    if (!width || !height) return
    const ratio = this.view.width ? this.view.zoom / this.fit : 1
    const scale = Math.min(2, window.devicePixelRatio || 1)
    Object.assign(this.view, { width, height, scale })
    this.view.zoom = this.fit * ratio
    this.canvas.width = this.sky.width = Math.round(width * scale)
    this.canvas.height = this.sky.height = Math.round(height * scale)
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0)
    this.skyContext.setTransform(scale, 0, 0, scale, 0, 0)
    this.skyDirty = true
    this.snapshot()
  }

  private snapshot() {
    const b = this.bodies.find(item => item.id === this.selected)
    this.report({ running: this.running, scene: this.scene, initialScene: this.initialScene, fps: this.fps,
      count: this.bodies.length, time: this.time, zoom: this.view.zoom / this.fit, scale: this.view.zoom,
      settings: this.settings, mode: this.mode, kind: this.kind,
      selected: b ? { id: b.id, name: b.name, kind: b.kind, mass: b.mass, color: b.color, x: b.x, y: b.y, vx: b.vx, vy: b.vy } : null })
  }

  private collision = (event: Collision) => {
    if (this.selected === event.removed) this.selected = event.survivor
    if (this.flashes.length < 40) this.flashes.push({ ...event, life: 1 })
  }

  private animate = (now: number) => {
    const elapsed = this.lastFrame ? (now - this.lastFrame) / 1000 : 0
    this.lastFrame = now
    this.frames++
    if (this.running) {
      this.accumulator += Math.min(elapsed, 0.12) * this.settings.speed
      while (this.accumulator >= STEP) {
        step(this.bodies, this.settings.gravity, this.collision)
        this.accumulator -= STEP
        this.time += STEP
        if (++this.trailTick % 10 === 0) record(this.bodies)
      }
    }
    for (const flash of this.flashes) flash.life -= elapsed * 2.7
    if (this.flashes.some(flash => flash.life <= 0)) this.flashes = this.flashes.filter(flash => flash.life > 0)
    const { width, height } = this.view
    if (width && height) {
      if (this.skyDirty) drawSky(this.skyContext, this.view)
      this.skyDirty = false
      this.ctx.drawImage(this.sky, 0, 0, width, height)
      drawScene(this.ctx, this.view, this.bodies, this.selected, this.settings, this.launch, this.flashes)
    }
    if (now - this.lastReport >= 240) {
      this.fps = this.lastReport ? Math.round(this.frames * 1000 / (now - this.lastReport)) : 0
      this.frames = 0
      this.lastReport = now
      this.snapshot()
    }
    this.frame = requestAnimationFrame(this.animate)
  }

  load(key: SceneKey, preserveInitial = false) {
    if (!preserveInitial) this.initialScene = key
    this.scene = key
    this.bodies = scenes[key].make(this.settings.gravity)
    accelerations(this.bodies, this.settings.gravity)
    if (key === 'solar') {
      // Seed the initial trails with the same integrator, starting from reversed velocities.
      const history = scenes.solar.make(this.settings.gravity)
      for (const b of history) { b.vx = -b.vx; b.vy = -b.vy }
      accelerations(history, this.settings.gravity)
      const samples: Point[][] = []
      for (let i = 0; i < 2160; i++) {
        step(history, this.settings.gravity)
        if (i % 10 === 9) samples.push(history.map(b => ({ x: b.x, y: b.y })))
      }
      for (let i = samples.length - 1; i >= 0; i--) {
        if (samples[i].length !== this.bodies.length) continue
        for (const [index, p] of samples[i].entries()) {
          const b = this.bodies[index]
          b.trail[b.trailNext * 2] = p.x
          b.trail[b.trailNext * 2 + 1] = p.y
          b.trailNext++
          b.trailSize++
        }
      }
      record(this.bodies)
    }
    this.selected = null
    this.time = this.accumulator = this.trailTick = 0
    this.flashes = []
    this.launch = null
    this.gesture = null
    this.pinch = null
    this.pointers.clear()
    this.resetCamera()
  }

  reset() { this.load(this.initialScene) }
  clear() { this.load('empty', true) }
  toggleRunning() { this.running = !this.running; this.snapshot() }
  setMode(mode: Mode) { this.mode = mode; this.snapshot() }
  setKind(kind: Kind) { this.kind = kind; this.setMode('create') }
  deselect() { this.selected = null; this.snapshot() }

  setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    this.settings = { ...this.settings, [key]: value }
    if (key === 'gravity') accelerations(this.bodies, this.settings.gravity)
    try { localStorage.setItem(storageKey, JSON.stringify(this.settings)) } catch { /* optional storage */ }
    this.snapshot()
  }

  updateSelected(change: Partial<Pick<Body, 'mass' | 'color'>>) {
    const b = this.bodies.find(item => item.id === this.selected)
    if (!b) return
    Object.assign(b, change)
    if (change.mass !== undefined) accelerations(this.bodies, this.settings.gravity)
    this.snapshot()
  }

  deleteSelected() {
    this.bodies = this.bodies.filter(b => b.id !== this.selected)
    this.selected = null
    accelerations(this.bodies, this.settings.gravity)
    this.snapshot()
  }

  resetCamera() {
    Object.assign(this.view, { x: 0, y: 0, zoom: this.fit })
    this.skyDirty = true
    this.snapshot()
  }

  zoom(factor: number, anchor = { x: this.view.width / 2, y: this.view.height / 2 }) {
    const point = this.world(anchor)
    this.view.zoom = clamp(this.view.zoom * factor, this.fit * 0.24, this.fit * 8)
    const shifted = this.world(anchor)
    this.view.x += point.x - shifted.x
    this.view.y += point.y - shifted.y
    this.skyDirty = true
    this.snapshot()
  }

  private pan(dx: number, dy: number) {
    this.view.x -= dx / this.view.zoom
    this.view.y -= dy / this.view.zoom
    this.skyDirty = true
  }

  private world(p: Point): Point {
    return { x: this.view.x + (p.x - this.view.width / 2) / this.view.zoom,
      y: this.view.y + (p.y - this.view.height / 2) / this.view.zoom }
  }

  private position(event: PointerEvent | WheelEvent) {
    const rect = this.canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  private hit(p: Point) {
    let nearest: Body | null = null
    let best = Infinity
    for (const b of this.bodies) {
      const center = toScreen(b, this.view)
      const distance = Math.hypot(center.x - p.x, center.y - p.y)
      if (distance < best && distance <= Math.max(13, Math.min(75, radius(b) * this.view.zoom) + 5)) {
        nearest = b
        best = distance
      }
    }
    return nearest
  }

  private down = (event: PointerEvent) => {
    if (event.button > 2) return
    const p = this.position(event)
    this.pointers.set(event.pointerId, p)
    this.canvas.setPointerCapture(event.pointerId)
    if (this.pointers.size >= 2) {
      const [a, b] = this.pointers.values()
      this.pinch = [a, b]
      this.gesture = this.launch = null
      return
    }
    const mode = event.button !== 0 || event.shiftKey ? 'pan' : this.mode
    this.gesture = { pointer: event.pointerId, mode, start: p, previous: p }
    if (mode === 'create' && !this.hit(p) && this.bodies.length < MAX_BODIES) {
      const start = this.world(p)
      this.launch = { start, end: start, color: types[this.kind].color }
    }
  }

  private move = (event: PointerEvent) => {
    if (!this.pointers.has(event.pointerId)) return
    const p = this.position(event)
    this.pointers.set(event.pointerId, p)
    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = this.pointers.values()
      const [prevA, prevB] = this.pinch
      const currentDistance = Math.hypot(a.x - b.x, a.y - b.y)
      const previousDistance = Math.hypot(prevA.x - prevB.x, prevA.y - prevB.y)
      this.pan((a.x + b.x - prevA.x - prevB.x) / 2, (a.y + b.y - prevA.y - prevB.y) / 2)
      if (previousDistance > 2 && currentDistance > 2) {
        this.zoom(currentDistance / previousDistance, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
      }
      this.pinch = [a, b]
      return
    }
    const gesture = this.gesture
    if (!gesture || gesture.pointer !== event.pointerId) return
    if (gesture.mode === 'pan') this.pan(p.x - gesture.previous.x, p.y - gesture.previous.y)
    if (this.launch) this.launch.end = this.world(p)
    gesture.previous = p
  }

  private up = (event: PointerEvent) => {
    const gesture = this.gesture
    if (gesture?.pointer === event.pointerId && gesture.mode !== 'pan') {
      const p = this.position(event)
      const dragged = Math.hypot(p.x - gesture.start.x, p.y - gesture.start.y) > 4
      const hit = this.hit(p)
      if (this.launch && (dragged || !hit) && this.bodies.length < MAX_BODIES) {
        const { start } = this.launch
        const end = this.world(p)
        const dx = dragged ? (end.x - start.x) * 0.72 : 0
        const dy = dragged ? (end.y - start.y) * 0.72 : 0
        const scale = Math.min(1, MAX_PLANET_LAUNCH / Math.max(1, Math.hypot(dx, dy)))
        const newBody = body(this.kind, start.x, start.y, dx * scale, dy * scale)
        this.bodies.push(newBody)
        this.selected = newBody.id
        accelerations(this.bodies, this.settings.gravity)
      } else if (!dragged) {
        this.selected = hit?.id ?? null
      }
      this.snapshot()
    }
    this.cancel(event)
  }

  private cancel = (event: PointerEvent) => {
    if (!this.pointers.delete(event.pointerId)) return
    if (this.gesture?.pointer === event.pointerId) this.gesture = this.launch = null
    if (this.pointers.size < 2) this.pinch = null
    else {
      const [a, b] = this.pointers.values()
      this.pinch = [a, b]
    }
  }

  private wheel = (event: WheelEvent) => {
    event.preventDefault()
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.view.height : 1
    this.zoom(Math.exp(clamp(-event.deltaY * unit * 0.002, -0.5, 0.5)), this.position(event))
  }

  private suppressMenu = (event: Event) => event.preventDefault()
}
