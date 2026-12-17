export const clamp = (x: number, lo = 0, hi = 1) =>
  Math.max(lo, Math.min(hi, x))
const smooth = (x: number) => {
  const v = clamp(x)
  return v * v * (3 - 2 * v)
}

export function demonstration(seconds: number) {
  if (seconds >= 6) return 0
  const back = seconds - 4.12
  if (back < 0)
    return (
      0.817 * smooth((seconds - 0.72) / 2.65) +
      0.045 * smooth((seconds - 3.37) / 0.75)
    )
  return (
    0.862 *
    Math.exp(-5 * back) *
    (Math.cos(5.6 * back) + 0.893 * Math.sin(5.6 * back))
  )
}

export function drag(at: number, twist: number, dx: number, dy: number) {
  const target = clamp(at + (dx + dy) * 0.54)
  return {
    target,
    bias:
      clamp(twist + (dy - dx) * 0.48, -0.255, 0.255) * smooth(target / 0.15),
  }
}
