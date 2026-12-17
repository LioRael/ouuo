import * as T from 'three'

export function random(seed: number) {
  return () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}
export function receipt() {
  const paper = document.createElement('canvas')
  paper.width = 1200
  paper.height = 2400
  const c = paper.getContext('2d', { willReadFrequently: true })!
  c.scale(2, 2)
  c.fillStyle = 'white'
  c.fillRect(0, 0, 600, 1200)
  c.fillStyle = '#151413'
  function type(
    str: string,
    x: number,
    y: number,
    size = 30,
    font = 'Till',
    align: CanvasTextAlign = 'left',
    scale = 1,
    tracking = 0,
  ) {
    c.save()
    c.translate(x, y)
    c.scale(scale, 1)
    c.font = size + 'px ' + font
    c.textAlign = align
    c.letterSpacing = tracking + 'px'
    c.fillText(str, 0, 0)
    c.restore()
  }
  function row(l: string, r: string, y: number, size = 31, font = 'Till') {
    type(l, 48, y, size, font, 'left', 0.92)
    type(r, 552, y, size, font, 'right', 0.92)
  }
  function dash(y: number) {
    for (let i = 0; i < 32; i++) c.fillRect(47 + i * 16, y, 10.5, 3)
  }
  function star(x: number, y: number, r: number) {
    c.beginPath()
    c.moveTo(x, y - r)
    c.quadraticCurveTo(x + 1, y - 1, x + r * 0.77, y)
    c.quadraticCurveTo(x + 1, y + 1, x, y + r)
    c.quadraticCurveTo(x - 1, y + 1, x - r * 0.77, y)
    c.quadraticCurveTo(x - 1, y - 1, x, y - r)
    c.fill()
  }
  c.beginPath()
  c.arc(293, 105, 55, 0, Math.PI * 2)
  c.fill()
  c.save()
  c.clip()
  c.fillStyle = 'white'
  c.beginPath()
  c.arc(315, 84, 48, 0, Math.PI * 2)
  c.fill()
  c.restore()
  star(325, 80, 23)
  star(361, 112, 10)
  star(288, 105, 8)
  type('MOON MART', 300, 230, 72, 'Sign', 'center', 1.04, 2)
  type('OPEN 24 HOURS', 300, 273, 25, 'Till', 'center', 1, 3.2)
  dash(302)
  row('2025/06/11', '23:58', 349, 27)
  row('REG 02', '#004218', 390, 27)
  dash(418)
  row('Whole milk', '3.20', 474)
  row('White bread', '2.50', 524)
  row('', '1.80', 574)
  row('Dark chocolate', '3.50', 624)
  row('Paper bag', '0.10', 674)
  dash(707)
  row('TOTAL', '$11.10', 776, 44, 'Heavy')
  row('CASH', '20.00', 836, 29)
  row('CHANGE', '8.90', 883, 29)
  dash(916)
  type('** THANK YOU **', 300, 975, 30, 'Till', 'center', 1, 2)
  // EAN-13
  const numbers = '200611004218'
  const digits =
    numbers +
    ((10 -
      (numbers
        .split('')
        .reduce((a, b, i) => a + (i % 2 ? 3 : 1) * Number(b), 0) %
        10)) %
      10)
  const bits = [
    '0001101',
    '0011001',
    '0010011',
    '0111101',
    '0100011',
    '0110001',
    '0101111',
    '0111011',
    '0110111',
    '0001011',
  ]
  const invert = (s: string) =>
    s
      .split('')
      .map((v) => 1 - Number(v))
      .join('')
  let code = '101'
  for (let i = 1; i <= 6; i++) {
    const b = bits[Number(digits[i])]
    code += 'LLGGLG'[i - 1] === 'L' ? b : invert(b).split('').reverse().join('')
  }
  code += '01010'
  for (let i = 7; i < 13; i++) code += invert(bits[Number(digits[i])])
  code += '101'
  code.split('').forEach((n, i) => {
    if (n === '1') c.fillRect(91 + i * 4.4, 1013, 4.4, 80)
  })
  type(digits, 300, 1127, 23, 'Till', 'center', 1, 4.7)
  // Store the two immutable print states in separate texture channels.
  function expose(label: string) {
    c.save()
    c.fillStyle = 'white'
    c.fillRect(40, 534, 390, 50)
    c.restore()
    type(label, 48, 574, 31, 'Till', 'left', 0.92)
    return c.getImageData(0, 0, paper.width, paper.height).data
  }
  const first = expose('Mineral water'),
    next = expose('One more night')
  const rand = random(12)
  const heads = Array.from({ length: 1200 }, () => rand() ** 9 * 0.27)
  for (let y = 0; y < 2400; y++) {
    const fade = 0.045 + rand() ** 5 * 0.24 + 0.02 * Math.sin(y * 0.34)
    for (let x = 0; x < 1200; x++) {
      const i = (y * 1200 + x) * 4
      const strength = Math.max(
        0,
        1.022 - fade - heads[x] - 0.2 * rand() - (rand() < 0.035 ? 0.84 : 0),
      )
      first[i] = 255 - (255 - first[i]) * strength
      first[i + 1] = 255 - (255 - next[i]) * strength
    }
  }
  const tex = new T.DataTexture(first, 1200, 2400, T.RGBAFormat)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 8
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
export function grain() {
  const n = 512,
    data = new Uint8Array(n * n * 4),
    rand = random(599)
  for (let i = 0; i < data.length; i++) data[i] = rand() * 256
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
