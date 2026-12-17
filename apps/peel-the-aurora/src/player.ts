/// <reference types="@vgpu/wgsl/wgsl-types" />
import { init, surface, frame, geometry, draw } from 'vgpu'

import type { Gpu } from 'vgpu'
import { bindDrag } from '@ui-sdk/core'
import { clamp, demonstration, drag } from './motion'
import SKY from './sky.wgsl'
import FOIL from './foil.wgsl'
const tilt = 0.135,
  c = Math.cos(tilt),
  s = Math.sin(tilt)
const scale = () => Math.min(innerWidth * 0.806, innerHeight * 0.79)

function grid(gpu: Gpu, n: number) {
  const uv = new Float32Array((n + 1) ** 2 * 2),
    indices = new Uint16Array(n * n * 6)
  let k = 0
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const a = j * (n + 1) + i
      uv[a * 2] = i / n
      uv[a * 2 + 1] = j / n
      if (i < n && j < n) {
        indices.set([a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2], k)
        k += 6
      }
    }
  return geometry(gpu, {
    buffers: [{ attributes: { uv: 'float32x2' }, data: uv }],
    indices,
  })
}

export async function mountPlayer(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  onError: () => void,
) {
  const gpu = await init()
  if (signal.aborted) {
    gpu.dispose()
    return
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf = 0
  let failed = false
  const fail = () => {
    if (signal.aborted || failed) return
    failed = true
    cancelAnimationFrame(raf)
    onError()
  }
  gpu.onError(fail)
  gpu.lost.then(fail).catch(fail)
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(raf)
      gpu.dispose()
    },
    { once: true },
  )
  const screen = surface(gpu, canvas, { dpr: [1, 2], depth: true, msaa: 4 })
  const sky = draw(gpu, { shader: SKY, vertices: 3 })
  const foil = draw(gpu, {
    shader: FOIL,
    geometry: grid(gpu, 220),
    cull: 'none',
  })
  let startTime: number | undefined, previous: number | undefined
  let time = 0,
    demo = !reduced,
    key = false
  let grab: (() => void) | undefined
  let peel = 0,
    velocity = 0,
    target = 0,
    bias = 0,
    angle = 0
  let mouse = [0, 0],
    light = [0, 0],
    hover = false

  function local(e: PointerEvent) {
    const x = (e.clientX - innerWidth / 2) / scale(),
      y = (e.clientY - innerHeight / 2) / scale()
    return [0.5 + x * c + y * s, 0.5 - x * s + y * c]
  }
  function hit(x: number, y: number) {
    const t = 0.91 - peel * 0.93
    return (
      Math.hypot(x - t, y - t) < Math.max(0.205, 48 / scale()) + 0.09 * peel ||
      (x > 0.62 && y > 0.62 && x < 1.06 && y < 1.06 && x + y > 1.42) ||
      (peel > 0.02 &&
        Math.min(x, y) > 0 &&
        Math.max(x, y) < 1 &&
        x + y > 1.47 - 1.86 * peel)
    )
  }
  function release() {
    grab?.()
    grab = undefined
    key = false
    bias = target = 0
    velocity = clamp(velocity, -1.6, 0.7)
    canvas.style.cursor = hover ? 'grab' : 'default'
    delete canvas.dataset.held
  }
  function cancel() {
    hover = false
    mouse = [0, 0]
    release()
  }
  function replay() {
    cancel()
    demo = true
    startTime = undefined
    canvas.dataset.demo = 'playing'
  }
  if (demo) replay()
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (grab || e.button !== 0 || !e.isPrimary) return
      const [x, y] = local(e)
      if (!hit(x, y)) return
      canvas.focus({ preventScroll: true })
      demo = key = false
      delete canvas.dataset.demo
      const start = clamp(peel),
        twist = angle
      velocity = 0
      target = start
      canvas.dataset.held = 'pointer'
      canvas.style.cursor = 'grabbing'
      grab = bindDrag(canvas, e, {
        cancelOnEscape: true,
        onMove: ({ event }) => {
          const [u, v] = local(event)
          mouse = [clamp(u - 0.5, -0.8, 0.8), clamp(v - 0.5, -0.8, 0.8)]
          const next = drag(start, twist, x - u, y - v)
          target = next.target
          bias = next.bias
        },
        onEnd: (end, canceled) => {
          grab = undefined
          const [u, v] = local(end)
          hover =
            !canceled &&
            end.pointerType === 'mouse' &&
            Math.hypot(u - 0.91, v - 0.91) < 0.2
          release()
        },
      })
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (grab) return
      const [x, y] = local(e)
      mouse = [clamp(x - 0.5, -0.8, 0.8), clamp(y - 0.5, -0.8, 0.8)]
      hover = hit(x, y)
      canvas.style.cursor = hover ? 'grab' : 'default'
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerleave',
    () => {
      hover = false
      mouse = [0, 0]
    },
    { signal },
  )
  canvas.addEventListener(
    'lostpointercapture',
    () => {
      if (grab) cancel()
    },
    { signal },
  )
  window.addEventListener('blur', cancel, { signal })
  canvas.addEventListener('blur', cancel, { signal })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) cancel()
    },
    { signal },
  )
  signal.addEventListener('abort', cancel, { once: true })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.code === 'Escape') {
        demo = false
        delete canvas.dataset.demo
        cancel()
        return
      }
      if (grab || !(e.target === canvas || e.target === document.body)) return
      if (e.code === 'Space') {
        e.preventDefault()
        demo = false
        delete canvas.dataset.demo
        key = true
        canvas.dataset.held = 'keyboard'
        target = 0.86
      }
      if (e.code === 'KeyR') replay()
    },
    { signal },
  )
  window.addEventListener(
    'keyup',
    (e) => {
      if (e.code === 'Space' && key) release()
    },
    { signal },
  )

  function render(now: number) {
    if (failed || signal.aborted) return
    if (startTime === undefined) startTime = now
    const dt = Math.min(0.05, (now - (previous ?? now)) / 1000)
    // Let the tiny resting reflection drift at a lower refresh rate. Events
    // that move the light or lift the corner resume full rate immediately.
    const idle =
      !demo &&
      !grab &&
      !key &&
      Math.abs(peel) < 0.0001 &&
      !hover &&
      Math.abs(mouse[0] - light[0]) + Math.abs(mouse[1] - light[1]) < 0.001
    if (previous !== undefined && idle && dt < 0.031) {
      raf = requestAnimationFrame(render)
      return
    }
    previous = now
    time += dt
    const t = (now - startTime) / 1000
    if (demo) {
      peel = demonstration(t)
      angle = 0.059 * Math.sin(1.34 * t) * peel
      if (t >= 6) {
        demo = false
        peel = velocity = angle = 0
        delete canvas.dataset.demo
      }
    } else {
      // Substeps keep the spring stable on a slow GPU.
      let goal = target
      if (!key && !grab && hover && !reduced) goal = 0.018
      const speed = grab ? 52 : key ? 10 : 9
      for (let left = dt; left > 0; left -= 0.004) {
        const h = Math.min(0.004, left)
        velocity +=
          ((goal - peel) * speed * speed -
            velocity * speed * (grab || key || reduced ? 2 : 1.36)) *
          h
        peel += velocity * h
      }
      angle += (bias - angle) * (1 - Math.exp(-dt * 14))
    }
    for (let i = 0; i < 2; i++)
      light[i] += (mouse[i] - light[i]) * (1 - Math.exp(-dt * 6))
    frame(gpu, (f) => {
      const [w, h] = screen.size
      const side = (scale() * w) / innerWidth
      const state = {
        view: [w, h, side, reduced ? 0 : time],
        motion: [clamp(peel, -0.072, 1), angle, ...light],
      }
      sky.set(state)
      foil.set(state)
      f.pass(screen, (p) => {
        p.draw(foil)
        p.draw(sky)
      })
    })
    raf = requestAnimationFrame(render)
  }
  raf = requestAnimationFrame(render)
  return replay
}
