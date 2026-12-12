import { Model, random, TAU } from './geometry'

const red = '#b23520',
  wood = '#663320',
  ink = '#293b41',
  gold = '#f4bb5a',
  ivory = '#ffe0a2',
  teal = '#186764'
const both = [-1, 1]

// 屋脊向两端收分，翼角比檐口略高；按瓦垄分段着色，避免远景大量细线。
function roof(m: Model, w: number, d: number, y: number, rise: number, rich: boolean) {
  const a = w / 2,
    b = d / 2,
    spine = Math.max(0, a - b * 0.87),
    e = rich ? 0.2 : 0.1
  const tiles = rich
    ? ['#31515b', '#314753', '#3c5862', '#41626b']
    : ['#445059', '#545e65', '#47555e', '#5d696b']
  const rand = random(84)
  for (let side = 0; side < 4; side++) {
    const front = side % 2 === 0,
      s = side < 2 ? 1 : -1
    const n = rich ? Math.ceil((front ? w : d) * 3) : 8
    function p(u: number, t: number, offset = 0) {
      const lift = rise * ((1 - t) ** 1.55 + 0.23 * Math.pow(Math.abs(u), 4) * t)
      return [
        s * (front ? u * (spine + t * (a - spine)) : spine + t * (a - spine)),
        y + lift + offset,
        s * (front ? b * t : -u * b * t),
      ]
    }
    const tiers = rich ? 5 : 2
    for (let i = 0; i < n; i++) {
      const u = (i * 2) / n - 1,
        v = ((i + 1) * 2) / n - 1
      const color = tiles[Math.floor(rand() * tiles.length)]
      for (let j = 0; j < tiers; j++) {
        const l = j / tiers,
          t = (j + 1) / tiers
        m.quad(color, p(u, l), p(u, t), p(v, t), p(v, l))
        if (rich)
          m.quad('#598083', p(u, l, 0.02), p(u, t, 0.04), p(u + 0.26 / n, t), p(u + 0.26 / n, l))
        if (i === 0) m.beam('#8e9a89', e * 1.5, p(-1, l, e / 2), p(-1, t, e / 2))
      }
      m.quad(ink, p(u, 1), p(u, 1, -e), p(v, 1, -e), p(v, 1))
      m.quad(rich ? gold : wood, p(u, 1, -e), p(u, 1, -e * 1.48), p(v, 1, -e * 1.48), p(v, 1, -e))
      if (rich && i % 2 === 0) m.round('#c29250', ...asXYZ(p(u, 1, -0.08)), 0.11, 0.11, 0.11)
    }
  }
  m.block(ink, 0, y + rise, 0, spine * 2 + e, e * 2, e * 2)
  if (rich) {
    m.block('#c4a66a', 0, y + rise + 0.2, 0, spine * 2, 0.085, 0.36)
    for (const s of both) {
      const x = s * spine,
        bottom = y + rise
      m.block('#40555b', x, bottom + 0.35, 0, 0.74, 1, 0.48, 0, 0, -s * 0.26)
      m.beam(gold, 0.16, [x - s * 0.36, bottom + 0.2, 0], [x + s * 0.22, bottom + 0.94, 0])
      m.beam('#51696a', 0.34, [x + s * 0.15, bottom + 0.65, 0], [x + s * 0.72, bottom + 1.19, 0])
      m.round(gold, x + s * 0.72, bottom + 1.19, 0, 0.26, 0.24, 0.26)
    }
  }
}
function asXYZ(a: number[]): [number, number, number] {
  return [a[0], a[1], a[2]]
}

function floor(m: Model, w: number, d: number, y: number, h: number, bays: number, rich: boolean) {
  const top = y + h,
    step = w / bays
  m.block(rich ? red : '#eee2be', 0, y + h / 2, 0, w - 0.6, h, d - 0.8)
  m.block(wood, 0, y + 0.15, 0, w + 0.5, 0.35, d + 0.6)
  m.block(wood, 0, top - 0.32, 0, w + 1.2, 0.64, d + 1.2)
  m.block(rich ? teal : wood, 0, top - 0.37, 0, w + 1.3, 0.28, d + 1.3)
  m.block(rich ? red : wood, 0, top - 0.065, 0, w + 2, 0.2, d + 2)
  for (const s of both) {
    for (let i = 0; i <= bays; i++) {
      const x = i * step - w / 2,
        z = (s * d) / 2
      m.post(rich ? red : wood, x, y + h / 2, z, rich ? 0.38 : 0.24, h)
      if (rich) {
        m.post(gold, x, y + 0.32, z, 0.42, 0.12)
        m.block(teal, x, top - 0.81, z, 0.59, 0.36, 0.64)
        m.block(ivory, x, top - 0.62, z, 1, 0.17, 0.86)
        m.block(red, x, top - 0.52, z, 1.45, 0.22, 0.97)
        for (const k of both)
          m.block(
            '#edb354',
            x + k * 0.52,
            top - 0.31,
            z + s * 0.45,
            0.23,
            0.52,
            0.83,
            0,
            0,
            -k * 0.53,
          )
      }
      if (i === bays) break
      const center = x + step / 2
      m.block(wood, center, y + h * 0.44, z - s * 0.38, step * 0.74, h * 0.69, 0.19)
      m.block(
        rich ? '#f5bc73' : '#ac7b50',
        center,
        y + h * 0.5,
        z - s * 0.26,
        step * 0.64,
        h * 0.4,
        0.08,
      )
      const n = rich ? 8 : 3
      for (let j = 1; j < n; j++)
        m.block(
          wood,
          center + step * 0.64 * (j / n - 0.5),
          y + h * 0.5,
          z - s * 0.2,
          0.069,
          h * 0.4,
          0.06,
        )
      m.block(wood, center, y + h * 0.5, z - s * 0.18, step * 0.67, 0.08, 0.06)
    }
    if (rich)
      for (let i = 1; i < 4; i++) m.post(red, (s * w) / 2, y + h / 2, (i / 4 - 0.5) * d, 0.34, h)
  }
}
export function hall(levels = 1, rich = false) {
  const m = new Model(),
    w = rich ? 18 : 9,
    d = rich ? 8 : 6
  m.block('#afa18c', 0, 0.23, 0, w + 1.5, 0.46, d + 1.6)
  for (let i = 0; i < levels; i++) {
    const y = 0.45 + 4.7 * i,
      h = rich ? 3.95 : 2.8
    const a = w - i * 3,
      b = d - i
    floor(m, a, b, y, h, rich ? 7 - i * 2 : 3, rich)
    roof(m, a + (rich ? 5 : 2.9), b + (rich ? 4.2 : 2.7), y + h + 0.08, rich ? 2.65 : 1.85, rich)
  }
  return m.finish()
}
export function tower() {
  const m = new Model()
  for (let i = 0; i < 7; i++) {
    const w = 8 - i * 0.76,
      y = i * 2.8
    m.block('#dfb584', 0, y + 1.4, 0, w, 2.8, w)
    m.block('#c19560', 0, y + 2.3, 0, w + 0.66, 0.45, w + 0.66)
    m.block('#77624f', 0, y + 2.64, 0, w + 1.26, 0.3, w + 1.26)
    for (const s of both) {
      m.block(wood, (s * w) / 2, y + 1, 0, 0.1, 1.6, 0.7)
      m.block(wood, 0, y + 1, (s * w) / 2, 0.7, 1.6, 0.1)
    }
  }
  m.post(ink, 0, 20.2, 0, 5.6, 1.5, 5.6, 0, 4)
  m.post(gold, 0, 21.5, 0, 0.48, 1.4)
  return m.finish()
}
export function gatehouse() {
  const m = new Model()
  floor(m, 31, 7, 7, 3.65, 11, true)
  roof(m, 37, 11, 10.72, 2.4, true)
  floor(m, 24, 6, 11.8, 3.1, 9, true)
  roof(m, 30, 10, 15, 2.95, true)
  for (const s of both) {
    for (let i = -15; i <= 15; i++) m.block(red, i, 7.65, s * 4.1, 0.13, 1.24, 0.14)
    for (const y of [7.36, 7.98]) m.block('#d8582b', 0, y, s * 4.1, 31, 0.15, 0.14)
    m.block(gold, 0, 8.08, s * 4.1, 31, 0.05, 0.14)
    for (let i = -24; i <= 24; i++)
      m.block('#e49c56', i * 0.7, 10.36, s * 4.94, 0.22, 0.16, 1, 0, -0.19 * s)
  }
  return m.finish()
}
export function tree(variant: number) {
  const m = new Model(),
    rand = random(839 + variant),
    bark = '#594130'
  const colors = [
    ['#f1a121', '#ffd83d', '#ffbc1e', '#ffdb68'],
    ['#b33017', '#db4722', '#f26122', '#f48926'],
    ['#59682c', '#778239', '#9ba842', '#b2b644'],
  ][variant % 3]
  m.post(bark, 0, 2.35, 0, 0.68, 4.7, 0.68, 0.48)
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      r = (1 - i / 11) * 2.7,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      y = 4 + 0.29 * i + rand() * 0.8
    m.beam(bark, 0.19, [0, 1.9 + 0.26 * i, 0], [x, y, z])
    m.round(colors[i % 3], x, y, z, 3.3 + rand(), 2.2 + rand(), 3 + rand())
    for (let j = 0; j < 5; j++) {
      const angle = rand() * TAU
      m.round(
        colors[Math.floor(rand() * 4)],
        x + Math.cos(angle) * 1.6,
        y + rand() * 1.45 - 0.5,
        z + Math.sin(angle) * 1.6,
        1.4,
        1.16,
        1.26,
        angle,
      )
    }
  }
  return m.finish()
}
// 远景保留轮廓与色块，瓦垄、斗拱和窗格只在近处展开。
export function silhouette(levels: number, rich: boolean, gate = false) {
  const m = new Model()
  for (let i = 0; i < levels; i++) {
    const y = gate ? 7 + i * 4.8 : 0.4 + i * 4.7,
      w = gate ? 31 - i * 7 : rich ? 18 - i * 3 : 9,
      d = rich ? 8 : 6,
      h = rich ? 3.95 : 2.8
    m.block(rich ? red : '#dec599', 0, y + h / 2, 0, w, h, d)
    m.block(wood, 0, y + h * 0.56, 0, w * 0.97, h * 0.37, d + 0.1)
    roof(m, w + (rich ? 5 : 3), d + 3, y + h, rich ? 2.65 : 1.8, false)
  }
  return m.finish()
}
export function grove(i: number) {
  const m = new Model()
  m.block('#69533a', 0, 2, 0, 0.49, 4, 0.49)
  m.round(['#ffb529', '#db4722', '#778239'][i], 0, 5, 0, 7.3, 5.6, 7.3)
  return m.finish()
}
export function lamp() {
  const m = new Model()
  m.post('#827560', 0, 0.24, 0, 0.6, 0.48, 0.6, 0.74)
  m.post(wood, 0, 2.6, 0, 0.17, 4.7)
  m.post(gold, 0, 4.98, 0, 0.25, 0.39, 0.25, 0.02)
  m.block('#85321f', 0, 4.39, 0, 2.09, 0.13, 0.22)
  for (const s of both) {
    m.beam(wood, 0.13, [0, 3.85, 0], [s * 0.55, 4.33, 0])
    m.post(gold, s * 0.84, 4.18, 0, 0.035, 0.35)
    m.post(wood, s * 0.84, 4.02, 0, 0.32, 0.1)
    m.post(gold, s * 0.84, 3.28, 0, 0.32, 0.09)
    m.post('#bc2e19', s * 0.84, 3.02, 0, 0.084, 0.48)
  }
  return m.finish()
}
export function stall(variant: number) {
  const m = new Model(),
    cloth = ['#a43321', '#327871', '#de8631', '#625073'][variant % 4]
  m.block(wood, 0, 0.45, 0, 4, 0.9, 1.65)
  m.block('#cd9450', 0, 0.91, 0, 4.35, 0.15, 1.92)
  for (const s of both) for (const t of both) m.post(wood, s * 2, 1.48, t * 0.79, 0.12, 2.96)
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 ? ivory : cloth
    m.block(c, i * 0.55, 3.05, 0, 0.55, 0.08, 3, 0, 0.17)
    m.block(c, i * 0.55, 2.57, 1.44, 0.55, 0.5, 0.08)
  }
  for (let i = -1; i <= 1; i++) {
    m.post('#916138', i * 1.16, 1, 0, 1, 0.14, 1, 1.18)
    for (let j = 0; j < 7; j++) {
      const x = i * 1.16 + Math.cos(j) * 0.32,
        z = Math.sin(j) * 0.32
      m.round(
        ['#f39720', '#bd3821', '#6b9b48', '#b07fac'][Math.abs(i + variant) % 4],
        x,
        1.25 + (j === 6 ? 0.19 : 0),
        z,
        0.32,
        variant % 2 ? 0.32 : 0.54,
        0.32,
      )
    }
  }
  return m.finish()
}
