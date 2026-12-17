import { bindDrag, dragThreshold } from '@ui-sdk/core'
import { scene, rotation } from './scene'

const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))

export interface ReceiptState {
  folded: boolean
  revealed: boolean
  dragging: boolean
}
export function mountReceipt(
  canvas: HTMLCanvasElement,
  notify: (state: ReceiptState) => void,
) {
  const ctx = canvas.getContext('webgl2', { alpha: false, antialias: true })
  if (!ctx) throw new Error('WebGL 2 unavailable')
  const paper = scene(canvas, ctx)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const root = canvas.parentElement!
  let width = 0,
    scale = 0,
    cy = 0
  let amount = 0,
    target = 0,
    at = 0.47,
    side = 1
  let armed = false
  let folded = false,
    revealed = false,
    dragging = false
  let frame = 0,
    lastTime = 0
  let cancelDrag: (() => void) | undefined
  function report() {
    notify({ folded, revealed, dragging })
  }
  function draw() {
    paper.draw(amount, at, side, revealed)
    const dx = Math.min(
      width / 2 - 16,
      scale * (0.5 - amount * 0.11) + clamp(width * 0.065, 26, 74),
    )
    root.style.setProperty('--dx', dx + 'px')
  }
  function resize() {
    width = root.clientWidth
    const height = root.clientHeight
    cy = height * 0.468
    scale = Math.min(height * 0.398, (width - 60) / 1.16)
    root.style.setProperty('--cy', cy + 'px')
    paper.resize(width, height, scale, cy)
    draw()
  }
  function update(now: number) {
    // Account for slow frames without counting idle time toward the next fold.
    const dt = Math.max((now - lastTime) / 1000, 0.006)
    lastTime = now
    amount +=
      (target - amount) *
      (motion.matches ? 1 : 1 - Math.exp(-dt * (dragging ? 43 : 18)))
    if (Math.abs(target - amount) < 0.001) amount = target
    if (amount >= 0.44 && target >= 0.44) armed = true
    if (armed && amount < 0.065 && target < 0.065) {
      armed = false
      revealed = true
      report()
    }
    if (!dragging && amount === target) {
      folded = amount === 1
      report()
    }
    draw()
    frame = amount !== target ? requestAnimationFrame(update) : 0
  }
  function request() {
    if (frame) return
    lastTime = performance.now()
    frame = requestAnimationFrame(update)
  }
  function local(x: number, y: number) {
    const X = (x - width / 2) / scale,
      Y = (cy - y) / scale
    const u = X * Math.cos(rotation) + Y * Math.sin(rotation)
    const v = 0.5 - (Y * Math.cos(rotation) - X * Math.sin(rotation)) * 0.5
    const near =
      v > -0.04 &&
      v < 1.04 &&
      (Math.abs(u) < 0.56 ||
        (Math.abs(u) < 0.56 + 102 / scale && Math.abs(v - 0.5) < 0.19))
    return { u, v, near }
  }
  function begin(event: PointerEvent) {
    if (cancelDrag || !event.isPrimary || event.button !== 0) return
    const { u, v, near } = local(event.clientX, event.clientY)
    if (!near) return
    const start = amount,
      previous = target,
      origin = event.clientX
    let direction = Math.abs(u) < 0.08 && start > 0.35 ? 0 : u < 0 ? 1 : -1
    const priorInk = revealed,
      priorArm = armed
    function move(x: number) {
      const dx = x - origin
      if (!dragging && Math.abs(dx) < dragThreshold) return
      if (!direction) direction = -Math.sign(dx)
      if (!dragging) {
        if (start < 0.065) {
          side = direction
          at = clamp(v, 0.16, 0.84)
        }
        dragging = true
        report()
      }
      const travel = Math.max(64, scale * 0.366)
      const room = direction > 0 ? origin : width - origin
      const span = start > 0.5 ? clamp(room * 0.78, 32, travel) : travel
      target = clamp(start + (dx * direction) / span)
      request()
    }
    function finish(canceled: boolean) {
      cancelDrag = undefined
      canvas.style.cursor = 'grab'
      if (!dragging) return
      dragging = false
      if (canceled) {
        target = previous
        revealed = priorInk
        armed = priorArm
      } else {
        target = Number(target >= (target > start ? 0.33 : 0.67))
      }
      report()
      request()
    }
    canvas.style.cursor = 'grabbing'
    const stop = bindDrag(canvas, event, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onMove: ({ x }) => move(x),
      onEnd: (up, canceled) => {
        if (!canceled) move(up.clientX)
        finish(canceled)
      },
    })
    cancelDrag = () => {
      stop()
      finish(true)
    }
  }
  function cancel() {
    cancelDrag?.()
  }
  function hover(e: PointerEvent) {
    if (!cancelDrag)
      canvas.style.cursor = local(e.clientX, e.clientY).near
        ? 'grab'
        : 'default'
  }
  function visibility() {
    if (document.hidden) cancel()
  }
  const events = new AbortController()
  const { signal } = events
  canvas.addEventListener('pointerdown', begin, { signal })
  canvas.addEventListener('pointermove', hover, { signal })
  canvas.addEventListener('webglcontextrestored', resize, { signal })
  window.addEventListener('resize', resize, { signal })
  window.addEventListener('blur', cancel, { signal })
  document.addEventListener('visibilitychange', visibility, { signal })
  resize()
  return {
    toggle() {
      if (cancelDrag) return
      target = target ? 0 : 1
      request()
    },
    reset() {
      cancel()
      armed = false
      folded = false
      revealed = false
      target = 0
      report()
      request()
    },
    dispose() {
      events.abort()
      cancel()
      cancelAnimationFrame(frame)
      paper.dispose()
    },
  }
}
