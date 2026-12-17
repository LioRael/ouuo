import streetURL from './street.jpg'
import blurSource from './blur.glsl?raw'
import contactSource from './contact.glsl?raw'
import evolveSource from './evolve.glsl?raw'
import glassSource from './glass.glsl?raw'
import segmentVSSource from './segmentVS.glsl?raw'
import vertexSource from './vertex.glsl?raw'

type Surface = { tex: WebGLTexture; w: number; h: number }
type Target = Surface & { fb: WebGLFramebuffer }
type Sample = {
  clientX: number
  clientY: number
  timeStamp: number
  pressure: number
}
type Finger = {
  id: number
  x: number
  y: number
  r: number
  time: number
  dist: number
  phase: number
  next: number
  run: number
}
type Bead = {
  x: number
  y: number
  r: number
  run: boolean
  age: number
  wait: number
  life: number
  phase: number
  speed: number
  travel: number
}
type Pipeline = {
  prog: WebGLProgram
  uniforms: Record<string, WebGLUniformLocation | null>
}

export function mountWindow(canvas: HTMLCanvasElement, fail: () => void) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
  })
  if (!gl) {
    fail()
    return
  }
  const image = new Image()
  let stop: (() => void) | undefined
  function lost(event: Event) {
    event.preventDefault()
    stop?.()
    stop = undefined
  }
  function launch() {
    if (!gl || gl.isContextLost() || !image.naturalWidth || stop) return
    try {
      stop = start(canvas, gl, image)
    } catch (error) {
      console.error(error)
      fail()
    }
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', launch)
  image.onload = launch
  image.onerror = fail
  image.src = streetURL
  return () => {
    image.onload = image.onerror = null
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', launch)
    stop?.()
  }
}

function start(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  image: HTMLImageElement,
) {
  const events = new AbortController()
  const options = { signal: events.signal }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frameId = 0
  const vertex = vertexSource
  function program(src: string, vs = vertex): Pipeline {
    const prog = gl.createProgram()!
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vs],
      [
        gl.FRAGMENT_SHADER,
        '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nout vec4 color;\n' +
          src,
      ],
    ] as const) {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, code)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw new Error(
          gl.getShaderInfoLog(sh) ?? 'WebGL initialization failed',
        )
      gl.attachShader(prog, sh)
      gl.deleteShader(sh)
    }
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(prog) ?? 'WebGL link failed')
    const locations: Pipeline['uniforms'] = {}
    for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(prog, i)!.name
      locations[name] = gl.getUniformLocation(prog, name)
    }
    return { prog, uniforms: locations }
  }
  function texture(
    w: number,
    h: number,
    pixels: Uint8Array<ArrayBuffer> | HTMLCanvasElement | null = null,
    repeatX = false,
    repeatY = false,
  ) {
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    if (pixels instanceof HTMLCanvasElement)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels,
      )
    else
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        w,
        h,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels,
      )
    for (const which of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, which, gl.LINEAR)
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_S,
      repeatX ? gl.REPEAT : gl.CLAMP_TO_EDGE,
    )
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_T,
      repeatY ? gl.REPEAT : gl.CLAMP_TO_EDGE,
    )
    return { tex, w, h }
  }
  function target(w: number, h: number, repeat = false) {
    const t = { ...texture(w, h, null, repeat), fb: gl.createFramebuffer()! }
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb)
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      t.tex,
      0,
    )
    return t
  }
  function release(t: Target) {
    if (t) {
      gl.deleteTexture(t.tex)
      gl.deleteFramebuffer(t.fb)
    }
  }
  function draw(
    p: Pipeline,
    t: Target | null,
    inputs: Record<string, Surface> = {},
  ) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null)
    gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height)
    gl.useProgram(p.prog)
    let unit = 0
    for (const [key, image] of Object.entries(inputs)) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, image.tex)
      gl.uniform1i(p.uniforms[key], unit++)
    }
  }
  function fill() {
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  // Diffuse bright windows into the surrounding air, once, in two separable passes.
  const blur = program(blurSource)
  function scatter(t: Surface, radius: number) {
    const mid = target(t.w >> 1, t.h >> 1, true),
      out = target(mid.w, mid.h, true)
    draw(blur, mid, { source: t })
    gl.uniform2f(blur.uniforms.axis, radius / t.w / 9, 0)
    fill()
    draw(blur, out, { source: mid })
    gl.uniform2f(blur.uniforms.axis, 0, radius / t.h / 9)
    fill()
    release(mid)
    return out
  }

  // Fixed condensation. The channels carry fine grain, bead height, local exposure and haze.
  function condensation() {
    const n = 1024,
      pixels = new Uint8Array(n * n * 4)
    let seed = 3185
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = random() * 255
      pixels[i + 2] = 0
      pixels[i + 3] = random() * 255
    }
    const at = (x: number, y: number) => 4 * ((y & 1023) * n + (x & 1023))
    for (let i = 0; i < 24400; i++) {
      const x = random() * n,
        y = random() * n
      const r =
        0.46 +
        Math.pow(random(), 9) * 2.5 +
        (i < 330 ? 1.4 + random() * 2.25 : 0)
      const stretch = 1 + random() * r * 0.078
      const gain = 0.48 + random() * 0.52
      for (let j = Math.floor(y - r * stretch); j <= y + r * stretch; j++) {
        for (let k = Math.floor(x - r); k <= x + r; k++) {
          const d = 1 - ((k - x) ** 2 + ((j - y) / stretch) ** 2) / (r * r)
          if (d <= 0) continue
          const idx = at(k, j)
          pixels[idx + 1] = Math.max(pixels[idx + 1], Math.sqrt(d) * 255 * gain)
        }
      }
    }
    // Remnants of earlier condensation, interrupted where the film thins.
    for (let i = 0; i < 35; i++) {
      const x = random() * n,
        y = random() * n,
        l = 20 + random() ** 2 * 305
      const width = 1 + random() * 3,
        opacity = 0.22 + random() * 0.48
      for (let j = 0; j < l; j++) {
        const a =
          x + Math.sin(j / 27) * 1.22 + Math.cos(j / 9) * 0.32 + j * 0.018
        const radius = width * (0.89 + 0.21 * Math.cos(j / 5) + random() * 0.16)
        for (let k = Math.floor(a - radius * 2); k <= a + radius * 2; k++) {
          const idx = at(k, Math.floor(y + j))
          const d = (k - a) / radius
          pixels[idx + 2] = Math.max(
            pixels[idx + 2],
            255 * Math.exp(-d * d) * opacity * Math.sqrt(j / l),
          )
        }
      }
    }
    return texture(n, n, pixels, true, true)
  }

  // Relative depth of contact and fine streaks in RG. Runoff and moving bead height in BA.
  // The two fields evolve on different time scales. A is rebuilt from the live particles.
  const evolve = program(evolveSource)
  const segmentVS = segmentVSSource
  const contact = program(contactSource, segmentVS)
  const vao = gl.createVertexArray(),
    instances = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, instances)
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, 16 * i)
    gl.vertexAttribDivisor(i, 1)
  }
  gl.bindVertexArray(null)
  const glass = program(glassSource)
  let layer: Target,
    spare: Target,
    scale: number,
    baseRadius: number,
    hand: Finger | null = null
  const drops: Bead[] = [],
    ink: number[] = []
  function resize() {
    const dpr = Math.min(
      devicePixelRatio,
      2,
      Math.sqrt(2520000 / (innerWidth * innerHeight)),
    )
    const w = Math.round(innerWidth * dpr),
      h = Math.round(innerHeight * dpr)
    if (layer && w === canvas.width && h === canvas.height) return
    canvas.width = w
    canvas.height = h
    scale = Math.min(2.1, Math.max(0.74, Math.min(w, h) / 815, dpr * 0.71))
    baseRadius = Math.max(28 * dpr, Math.min(69 * dpr, Math.min(w, h) * 0.071))
    if (layer) {
      const next = target(w, h)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layer.fb)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, next.fb)
      gl.blitFramebuffer(
        0,
        0,
        layer.w,
        layer.h,
        0,
        0,
        w,
        h,
        gl.COLOR_BUFFER_BIT,
        gl.LINEAR,
      )
      for (const obj of drops) {
        obj.x *= w / layer.w
        obj.y *= h / layer.h
      }
      release(layer)
      release(spare)
      layer = next
    } else layer = target(w, h)
    spare = target(w, h)
    hand = null
    ink.length = 0
  }
  resize()
  window.addEventListener('resize', resize, options)
  const rand = Math.random
  function bead(x: number, y: number, r: number, run: boolean) {
    drops.push({
      x,
      y,
      r,
      run,
      age: 0,
      wait: 0.32 + rand() * 1.25,
      life: run ? 5 + rand() * 4 : 2 + rand() * 4,
      phase: rand() * 6.28,
      speed: 0,
      travel: 0,
    })
    if (drops.length > 280) drops.shift()
  }
  function collect(x: number, y: number, r: number) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const o = drops[i]
      if ((x - o.x) ** 2 + (y - o.y) ** 2 < 0.68 * r * r) drops.splice(i, 1)
    }
  }
  function wipe(e: Sample, start: boolean, id = -1) {
    const x = (e.clientX * canvas.width) / innerWidth,
      y = (e.clientY * canvas.height) / innerHeight
    if (start) {
      const r = baseRadius * 0.83
      collect(x, y, r)
      hand = {
        id,
        x,
        y,
        r,
        time: e.timeStamp,
        dist: 0,
        phase: rand() * 6.28,
        next: r * 0.45,
        run: r * 1.35,
      }
      ink.push(x, y, x, y, r, r, 0, hand.phase)
      return
    }
    const h = hand
    if (!h) return
    const dx = x - h.x,
      dy = y - h.y,
      len = Math.hypot(dx, dy)
    if (len < 0.4) return
    const speed = len / Math.max(e.timeStamp - h.time, 3) / scale
    // Long jumps still sample finger pressure along the whole curve.
    if (len > baseRadius * 0.44) {
      const count = Math.ceil(len / (baseRadius * 0.44))
      const startX = h.x,
        startY = h.y,
        t = h.time
      for (let i = 1; i <= count; i++) {
        const f = i / count
        wipe(
          {
            clientX: ((startX + dx * f) * innerWidth) / canvas.width,
            clientY: ((startY + dy * f) * innerHeight) / canvas.height,
            pressure: e.pressure,
            timeStamp: t + (e.timeStamp - t) * f,
          },
          false,
        )
      }
      return
    }
    const distance = h.dist + len
    const pressure = e.pressure > 0 ? (e.pressure - 0.5) * 0.25 : 0
    const desired =
      baseRadius *
      (1.06 +
        0.108 * Math.sin((distance / baseRadius) * 1.2 + h.phase) +
        0.063 * Math.sin((distance / baseRadius) * 0.53) -
        0.21 * Math.min(1, speed / 1.85) +
        pressure)
    const r = h.r + (desired - h.r) * (1 - Math.exp(-len / (baseRadius * 0.6)))
    collect(x, y, r)
    ink.push(h.x, h.y, x, y, h.r, r, 0, h.phase)
    // Interpolate spacing along the path, even for coalesced or widely spaced events.
    while (h.next < distance) {
      const t = (h.next - h.dist) / len
      const run = h.next >= h.run
      const side =
        run && Math.abs(dx) > 0.3 * len ? Math.sign(dx) : rand() < 0.5 ? 1 : -1
      const offset = (h.r + (r - h.r) * t) * side * (0.88 + rand() * 0.135)
      const bx = h.x + t * dx - (dy / len) * offset,
        by = h.y + t * dy + (dx / len) * offset
      bead(bx, by, scale * (run ? 4.4 + rand() * 2.3 : 1.2 + rand() * 2.4), run)
      if (run) h.run = h.next + baseRadius * (3.2 + rand() * 3.2)
      h.next += baseRadius * (0.26 + rand() * 0.66)
    }
    Object.assign(h, { x, y, r, time: e.timeStamp, dist: distance })
  }

  function cancel() {
    const id = hand?.id
    hand = null
    if (id !== undefined && id >= 0 && canvas.hasPointerCapture(id))
      canvas.releasePointerCapture(id)
  }

  function finish() {
    if (!hand) return
    const { x, y, r } = hand
    bead(x, y + 0.91 * r, 4.8 * scale, true)
    cancel()
  }

  // Preserve all pressure samples, including reversals between animation frames.
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (hand || e.button !== 0 || !e.isPrimary) return
      canvas.setPointerCapture(e.pointerId)
      wipe(e, true, e.pointerId)
    },
    options,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== hand?.id) return
      for (const point of e.getCoalescedEvents?.() || []) wipe(point, false)
      wipe(e, false)
    },
    options,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerId !== hand?.id) return
      wipe(e, false)
      finish()
    },
    options,
  )
  function interrupted(e: PointerEvent) {
    if (e.pointerId === hand?.id) cancel()
  }
  canvas.addEventListener('pointercancel', interrupted, options)
  canvas.addEventListener('lostpointercapture', interrupted, options)
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), options)
  window.addEventListener('blur', cancel, options)
  canvas.addEventListener('blur', cancel, options)
  let xKey = 0.5,
    yKey = 0.55
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        cancel()
        return
      }
      if (hand || e.altKey || e.metaKey || e.ctrlKey) return
      const sweep = e.key === ' ' || e.key === 'Enter'
      const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
      if (!sweep && !dx && !dy) return
      e.preventDefault()
      if (sweep && e.repeat) return
      if (sweep) {
        xKey = 0.18
        yKey = 0.61
      }
      wipe(
        {
          clientX: xKey * innerWidth,
          clientY: yKey * innerHeight,
          timeStamp: e.timeStamp,
          pressure: 0.5,
        },
        true,
      )
      xKey = sweep ? 0.82 : Math.max(0.03, Math.min(0.97, xKey + dx * 0.085))
      yKey = sweep ? 0.48 : Math.max(0.03, Math.min(0.97, yKey + dy * 0.085))
      wipe(
        {
          clientX: xKey * innerWidth,
          clientY: yKey * innerHeight,
          timeStamp: e.timeStamp + 80,
          pressure: 0.5,
        },
        false,
      )
      finish()
    },
    options,
  )
  function runoff(dt: number) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const o = drops[i]
      o.age += dt
      if (o.y > canvas.height + 12 || o.age > o.life) {
        drops.splice(i, 1)
        continue
      }
      const mass = Math.min(1, (o.life - o.age) * 0.77, 0.57 + 0.83 * o.age)
      if (!reduced.matches && o.run && o.age > o.wait) {
        const { x, y, phase } = o
        const pulse =
          Math.sin(3.26 * o.age + phase) + 0.53 * Math.cos(5.1 * o.age)
        const goal = o.r * 8.4 * Math.max(0.025, 0.67 + 0.7 * pulse) * mass
        o.speed += (goal - o.speed) * (1 - Math.exp(-dt * 7))
        const dy = o.speed * dt
        o.travel += dy / scale
        o.y += dy
        o.x +=
          dy *
          (0.075 * Math.cos(o.travel * 0.086 + phase) +
            0.044 * Math.sin(o.travel * 0.31) +
            0.018)
        const radius = o.r * (0.46 + 0.09 * Math.sin(o.travel * 0.38)) * mass
        ink.push(x, y, o.x, o.y, radius, radius, 1, 0.84 * mass)
      }
      const r = o.r * (0.3 + 0.7 * mass)
      ink.push(o.x, o.y, o.x, o.y, r, r, 2, mass)
    }
  }
  let remainder = 0
  function update(dt: number) {
    remainder += dt
    const ticks = Math.floor(remainder * 20)
    remainder -= ticks / 20
    if (!ticks && !drops.length && !ink.length) return
    draw(evolve, spare, { previous: layer })
    gl.uniform1f(evolve.uniforms.ticks, ticks)
    fill()
    ;[layer, spare] = [spare, layer]
    const contacts = ink.length / 8
    runoff(dt)
    if (!ink.length) return
    draw(contact, layer)
    gl.uniform2f(contact.uniforms.resolution, layer.w, layer.h)
    gl.enable(gl.BLEND)
    gl.blendEquation(gl.MAX)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, instances)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ink), gl.STREAM_DRAW)
    if (contacts) {
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT)
      gl.uniform1i(contact.uniforms.removeWater, 1)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, contacts)
      gl.blendEquation(gl.MAX)
      gl.uniform1i(contact.uniforms.removeWater, 0)
    }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ink.length / 8)
    gl.bindVertexArray(null)
    gl.disable(gl.BLEND)
    ink.length = 0
  }

  // Join the two matching ends of the panorama with a short feather across the trees.
  const strip = document.createElement('canvas'),
    join = 32
  strip.width = image.width - join
  strip.height = image.height
  const ctx = strip.getContext('2d')!
  ctx.drawImage(image, -join, 0)
  for (let i = 0; i < join; i++) {
    ctx.globalAlpha = i / join
    ctx.drawImage(
      image,
      i,
      0,
      1,
      image.height,
      strip.width - join + i,
      0,
      1,
      image.height,
    )
  }
  const street = texture(strip.width, strip.height, strip, true)
  const soft = scatter(street, 19),
    wide = scatter(street, 53),
    grain = condensation()
  let time = 0,
    previous = 0
  document.addEventListener(
    'visibilitychange',
    () => {
      cancel()
      previous = 0
    },
    options,
  )
  function frame(now: number) {
    const dt = previous
      ? Math.max(0, Math.min(0.15, (now - previous) * 0.001))
      : 0
    previous = now
    if (!reduced.matches) time += dt
    update(dt)
    draw(glass, null, { street, soft, wide, grain, water: layer })
    gl.uniform2f(glass.uniforms.size, canvas.width, canvas.height)
    gl.uniform1f(glass.uniforms.ratio, strip.width / strip.height)
    gl.uniform1f(glass.uniforms.scale, scale)
    gl.uniform1f(glass.uniforms.time, time)
    fill()
    frameId = requestAnimationFrame(frame)
  }
  frameId = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(frameId)
    events.abort()
    cancel()
    release(layer)
    release(spare)
    release(soft)
    release(wide)
    gl.deleteTexture(street.tex)
    gl.deleteTexture(grain.tex)
    gl.deleteVertexArray(vao)
    gl.deleteBuffer(instances)
    gl.useProgram(null)
    for (const pass of [blur, glass, contact, evolve])
      gl.deleteProgram(pass.prog)
  }
}
