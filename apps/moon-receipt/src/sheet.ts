import * as T from 'three'
import { random } from './ink'
const { abs, sin, cos, exp, max, min } = Math
const clamp = (x: number) => min(1, max(0, x))
const ease = (x: number) => x * x * (3 - 2 * x)
const nx = 240,
  ny = 200,
  mid = nx / 2
export function sheet() {
  const mesh = new T.PlaneGeometry(1, 2, nx, ny)
  const { position, uv } = mesh.attributes
  const fold = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  mesh.setAttribute('crease', fold)
  fold.setUsage(T.DynamicDrawUsage)
  const rand = random(244)
  const tooth = () =>
    Array.from(
      { length: nx + 1 },
      (_, j) => (0.008 * abs((j % 4) - 2)) / 2 + rand() * 0.0025,
    )
  const top = tooth(),
    end = tooth()
  const xs = new Float32Array(mid + 1),
    zs = xs.slice()
  // Integrate unit tangents across a cross-section so the ink retains its arc length.
  function bend(amount: number, at: number, side: number) {
    const power = amount ** 0.53
    for (let i = 0; i <= ny; i++) {
      const v = i / ny,
        dy = v - at
      const focus = exp(-dy * dy * 7.5)
      const skew =
        side * (0.082 * dy + 0.016 * sin(8 * v + 1.4) + 0.004 * sin(21 * v))
      const center = power * skew
      const w =
        0.122 +
        0.021 * sin(5 * v + 0.4) +
        0.026 * focus +
        0.018 * sin(11 * v + 0.4)
      const depth = power * (0.41 + 0.59 * focus + 0.039 * sin(11 * v))
      const angle = 1.285 * depth
      const radius = 0.046 - 0.029 * depth
      let sx = 0,
        sz = 0
      for (let j = 1; j <= mid; j++) {
        const d = (j - 0.5) / nx
        let a = 0
        if (d < 2 * w) {
          const arch = min(d, 2 * w - d)
          const shoulder = ease(clamp((w - arch) / radius))
          a =
            angle *
            shoulder *
            (d < w ? 1 : -1) *
            (0.86 + 0.14 * ease(clamp((arch - 0.006) / 0.085))) *
            (d < w ? 1 : ease(clamp(arch / 0.068)))
        }
        sx += cos(a) / nx
        sz += sin(a) / nx
        xs[j] = sx
        zs[j] = sz
      }
      const offset = side * (0.5 - sx) * 0.25
      for (let j = 0; j <= nx; j++) {
        const k = i * (nx + 1) + j,
          sign = j < mid ? -1 : 1,
          column = abs(j - mid)
        const t = column / mid
        const delta = center * (1 - ease(t))
        const x0 = (j - mid) / nx + delta
        const u = x0 + 0.5
        const cr = clamp((v - 0.87 + 0.023 * x0 + 0.007 * sin(7 * u)) / 0.13)
        const upper = clamp((0.084 - v - 0.041 * x0) / 0.11)
        const corner = cr * cr * (0.56 + 0.48 * u + 0.16 * sin(5 * u + 1))
        const lip = 0.088 * corner + 0.033 * upper * upper
        const y =
          1 -
          2 * v +
          0.012 * cr * corner -
          0.008 * upper ** 3 +
          (i === 0 ? -top[j] : i === ny ? end[j] : 0) +
          0.003 * sin(5 * u + v * 9) +
          0.006 * power * sin(8 * v + u * 3) * x0
        const lateral =
          0.0054 * sin(10 * v + 0.3) +
          0.003 * sin(19 * v + 0.6) +
          0.012 * cr * cr
        const x =
          sign * xs[column] +
          delta +
          offset +
          lateral +
          0.013 * power * sin(14 * v + u * 6)
        const drape =
          0.009 * sin(12.2 * v + 3 * x0 + 0.9) +
          0.006 * cos(23 * v - 4 * x0 + 1) +
          0.005 * sin(6 * x0 + 6 * v)
        const rim = x0 ** 4 * (0.1 + 0.1 * sin(14 * v + 3 * x0))
        const ridges =
          0.0021 * sin(42 * v + 11 * x0) +
          0.0012 * sin(69 * v - 13 * x0) +
          0.001 * sin(23 * x0 + 18 * v)

        const crinkle =
          (0.45 + 0.43 * power) *
          (0.0017 * sin(16 * u + 46 * v) * sin(53 * v - 8 * u) +
            0.0009 * sin(81 * v + 39 * u) * sin(v * 29))

        const edge = 1 - ease(clamp((column / nx - 0.08) / 0.31))
        const z =
          0.019 +
          lip +
          drape +
          rim +
          ridges +
          crinkle +
          zs[column] +
          0.007 * power * edge * sin(15 * v + 17 * u)

        position.setXYZ(
          k,
          x,
          y +
            0.024 * power * x0 * sin(7 * v) +
            0.01 * power * cos(16 * v + 4 * x0),
          z,
        )
        uv.setXY(k, u, v)
        fold.setXYZ(k, (sign * column) / nx, depth, focus)
      }
    }
    position.needsUpdate = true
    uv.needsUpdate = true
    fold.needsUpdate = true
    mesh.computeVertexNormals()
  }
  return { mesh, bend }
}
