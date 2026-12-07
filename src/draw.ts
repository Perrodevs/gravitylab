import { radius, TRAIL_POINTS, type Body, type Point } from './physics.ts'

export type View = Point & { zoom: number; width: number; height: number; scale: number }
export type Launch = { start: Point; end: Point; color: string }
export type Flash = Point & { color: string; life: number }

export function toScreen(p: Point, view: View): Point {
  return { x: view.width / 2 + (p.x - view.x) * view.zoom, y: view.height / 2 + (p.y - view.y) * view.zoom }
}

const stars = Array.from({ length: 530 }, (_, i) => {
  const value = (n: number) => {
    const number = Math.sin(i * 124.53 + n * 73.7) * 43537.76
    return number - Math.floor(number)
  }
  return { x: value(1), y: value(2), size: value(3), brightness: value(4) }
})

export function drawSky(ctx: CanvasRenderingContext2D, view: View) {
  const { width, height } = view
  ctx.fillStyle = '#080a12'
  ctx.fillRect(0, 0, width, height)
  const glow = ctx.createRadialGradient(width * 0.55, height * 0.48, 0, width * 0.55, height * 0.48, Math.max(width, height) * 0.65)
  glow.addColorStop(0, '#181428')
  glow.addColorStop(0.56, '#0d101e')
  glow.addColorStop(1, '#080a12')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)

  const origin = toScreen({ x: 0, y: 0 }, view)
  const step = 40 * view.zoom * 2 ** Math.ceil(Math.log2(0.72 / view.zoom))
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = origin.x % step; x < width; x += step) {
    ctx.moveTo(Math.floor(x) + 0.5, 0)
    ctx.lineTo(Math.floor(x) + 0.5, height)
  }
  for (let y = origin.y % step; y < height; y += step) {
    ctx.moveTo(0, Math.floor(y) + 0.5)
    ctx.lineTo(width, Math.floor(y) + 0.5)
  }
  ctx.strokeStyle = '#9a8bdb13'
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, Math.floor(origin.y) + 0.5)
  ctx.lineTo(width, Math.floor(origin.y) + 0.5)
  ctx.moveTo(Math.floor(origin.x) + 0.5, 0)
  ctx.lineTo(Math.floor(origin.x) + 0.5, height)
  ctx.strokeStyle = '#9a8bdb26'
  ctx.stroke()

  for (const star of stars) {
    const x = (star.x * width - view.x * 0.1) % width
    const y = (star.y * height - view.y * 0.1) % height
    ctx.fillStyle = star.size > 0.96 ? '#cbc4fa' : '#b4c3eb'
    ctx.globalAlpha = 0.12 + star.brightness * (star.size > 0.96 ? 0.59 : 0.30)
    ctx.fillRect((x + width) % width, (y + height) % height, star.size > 0.96 ? 1.7 : 1, star.size > 0.96 ? 1.7 : 1)
  }
  ctx.globalAlpha = 1
}

function trails(ctx: CanvasRenderingContext2D, view: View, b: Body) {
  const size = b.trailSize
  if (size < 2) return
  const first = (b.trailNext - size + TRAIL_POINTS) % TRAIL_POINTS
  ctx.strokeStyle = b.color
  ctx.lineWidth = b.kind === 'asteroid' ? 1 : 1.55
  for (let band = 0; band < 7; band++) {
    const start = Math.floor((size - 1) * band / 7)
    const end = Math.floor((size - 1) * (band + 1) / 7)
    if (start === end) continue
    ctx.beginPath()
    for (let i = start; i <= end; i++) {
      const index = ((first + i) % TRAIL_POINTS) * 2
      const x = view.width / 2 + (b.trail[index] - view.x) * view.zoom
      const y = view.height / 2 + (b.trail[index + 1] - view.y) * view.zoom
      if (i === start) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    if (band === 6) {
      const p = toScreen(b, view)
      ctx.lineTo(p.x, p.y)
    }
    ctx.globalAlpha = 0.09 + Math.pow((band + 1) / 7, 1.35) * 0.63
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

function arrow(ctx: CanvasRenderingContext2D, start: Point, end: Point, color: string) {
  const angle = Math.atan2(end.y - start.y, end.x - start.x)
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  ctx.lineTo(end.x, end.y)
  ctx.lineTo(end.x - 8 * Math.cos(angle - 0.46), end.y - 8 * Math.sin(angle - 0.46))
  ctx.moveTo(end.x, end.y)
  ctx.lineTo(end.x - 8 * Math.cos(angle + 0.46), end.y - 8 * Math.sin(angle + 0.46))
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.stroke()
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string | CanvasGradient) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

function drawBody(ctx: CanvasRenderingContext2D, view: View, b: Body, labels: boolean, selected: boolean) {
  const { x, y } = toScreen(b, view)
  const r = Math.max(1.65, Math.min(75, radius(b) * view.zoom))
  if (x < -r * 5 || x > view.width + r * 5 || y < -r * 5 || y > view.height + r * 5) return
  if (r < 3.5 && b.kind === 'asteroid') {
    disc(ctx, x, y, r, b.color)
  } else {
    const haloRadius = r * (b.kind === 'star' ? 4.5 : 3.1)
    const halo = ctx.createRadialGradient(x, y, r * 0.32, x, y, haloRadius)
    halo.addColorStop(0, b.color + (b.kind === 'star' ? '8c' : '52'))
    halo.addColorStop(0.40, b.color + '28')
    halo.addColorStop(1, b.color + '00')
    disc(ctx, x, y, haloRadius, halo)

    if (b.kind === 'hole') {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(-0.32)
      for (let i = 0; i < 5; i++) {
        ctx.beginPath()
        ctx.ellipse(0, 0, r * (1.32 + i * 0.23), r * (0.48 + i * 0.095), 0, 0, Math.PI * 2)
        ctx.strokeStyle = b.color + ['ef', 'be', '90', '64', '35'][i]
        ctx.lineWidth = Math.max(1, r * 0.075)
        ctx.stroke()
      }
      ctx.restore()
      disc(ctx, x, y, r, '#050409')
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.strokeStyle = b.color + 'b5'
      ctx.lineWidth = 1.3
      ctx.stroke()
    } else {
      const surface = ctx.createRadialGradient(x - r * 0.28, y - r * 0.36, 0, x, y, r * 1.13)
      surface.addColorStop(0, '#fff6e6')
      surface.addColorStop(b.kind === 'star' ? 0.50 : 0.26, b.color)
      surface.addColorStop(0.83, b.color)
      surface.addColorStop(1, b.kind === 'star' ? '#f78b55' : b.color + '82')
      disc(ctx, x, y, r, surface)
      if (b.kind === 'gas') {
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.clip()
        ctx.translate(x, y)
        ctx.rotate(-0.25)
        ctx.fillStyle = '#1b103350'
        ctx.fillRect(-r * 1.1, -r * 0.22, r * 2.2, r * 0.28)
        ctx.fillRect(-r * 1.1, r * 0.30, r * 2.2, r * 0.18)
        ctx.restore()
      }
    }
  }
  if (b.kind === 'comet') {
    const angle = Math.atan2(b.vy, b.vx)
    const length = Math.min(35, Math.hypot(b.vx, b.vy) * 0.36 * view.zoom)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x - Math.cos(angle) * length, y - Math.sin(angle) * length)
    ctx.strokeStyle = b.color + '80'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  if (selected) {
    ctx.beginPath()
    ctx.arc(x, y, r + 7, 0, Math.PI * 2)
    ctx.strokeStyle = '#e4dbff'
    ctx.setLineDash([3, 4])
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.setLineDash([])
  }
  if (selected || (labels && b.kind !== 'asteroid' && b.kind !== 'comet')) {
    ctx.font = '11px ui-monospace, monospace'
    ctx.textAlign = 'center'
    ctx.strokeStyle = '#0a0a13'
    ctx.lineWidth = 3.5
    ctx.strokeText(b.name.toUpperCase(), x, y + r + 21)
    ctx.fillStyle = selected ? '#f1eaff' : '#cdc4e6'
    ctx.fillText(b.name.toUpperCase(), x, y + r + 21)
  }
}

export function drawScene(ctx: CanvasRenderingContext2D, view: View, bodies: Body[], selected: number | null,
  options: { trails: boolean; vectors: boolean; labels: boolean }, launch: Launch | null, flashes: Flash[]) {
  if (options.trails) for (const b of bodies) trails(ctx, view, b)
  for (const b of bodies) {
    drawBody(ctx, view, b, options.labels, selected === b.id)
    if (options.vectors) {
      const p = toScreen(b, view)
      const speed = Math.hypot(b.vx, b.vy)
      if (speed > 0.4) {
        const scale = Math.min(view.zoom * 0.95, 100 / speed)
        arrow(ctx, p, { x: p.x + b.vx * scale, y: p.y + b.vy * scale }, b.color)
      }
    }
  }
  for (const flash of flashes) {
    const p = toScreen(flash, view)
    ctx.beginPath()
    ctx.arc(p.x, p.y, 4 + (1 - flash.life) * 25, 0, Math.PI * 2)
    ctx.globalAlpha = flash.life * 0.8
    ctx.strokeStyle = flash.color
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  if (launch) {
    const from = toScreen(launch.start, view)
    const to = toScreen(launch.end, view)
    disc(ctx, from.x, from.y, 5, launch.color)
    if (Math.hypot(to.x - from.x, to.y - from.y) > 3) arrow(ctx, from, to, launch.color)
  }
}
