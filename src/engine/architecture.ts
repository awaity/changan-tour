import { Model, random, TAU } from './geometry'
import { finish } from './finishes'

const red = '#b23520',
  wood = '#663320',
  ink = '#293b41',
  gold = '#f4bb5a',
  ivory = '#ffe0a2',
  teal = '#186764'
const both = [-1, 1]

// 统一从立面外侧看，反面使用相反绕序，日照、贴图方向与正面相同。
function panel(
  m: Model,
  region: number[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  s: number,
  color = '#ffffff',
) {
  const a = x - (s * w) / 2,
    b = x + (s * w) / 2
  m.quad(color, [a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], region)
}

// 屋脊向两端收分，翼角比檐口略高；按瓦垄分段着色，避免远景大量细线。
function roof(
  m: Model,
  w: number,
  d: number,
  y: number,
  rise: number,
  rich: boolean,
  detailed = true,
) {
  const a = w / 2,
    b = d / 2,
    spine = Math.max(0, a - b * 0.87),
    e = rich ? 0.2 : 0.1
  const tiles = rich
    ? ['#405f66', '#4a6061', '#3c5862', '#44636a']
    : ['#57626c', '#606e73', '#5b676d', '#677476']
  const rand = random(84)
  for (let side = 0; side < 4; side++) {
    const front = side % 2 === 0,
      s = side < 2 ? 1 : -1
    const n = detailed ? Math.ceil((front ? w : d) * (rich ? 2.45 : 1.9)) : 8
    function p(u: number, t: number, offset = 0) {
      const lift = rise * ((1 - t) ** 1.55 + 0.23 * Math.pow(Math.abs(u), 4) * t)
      return [
        s * (front ? u * (spine + t * (a - spine)) : spine + t * (a - spine)),
        y + lift + offset,
        s * (front ? b * t : -u * b * t),
      ]
    }
    const tiers = rich ? 5 : detailed ? 3 : 2
    for (let i = 0; i < n; i++) {
      const u = (i * 2) / n - 1,
        v = ((i + 1) * 2) / n - 1
      const color = tiles[Math.floor(rand() * tiles.length)]
      for (let j = 0; j < tiers; j++) {
        const l = j / tiers,
          t = (j + 1) / tiers
        const [x0, v0, width, height] = finish.tile(i)
        m.quad(
          color,
          p(u, t),
          p(v, t),
          p(v, l),
          p(u, l),
          detailed ? [x0, v0 + (1 - t) * height, width, height / tiers] : undefined,
        )
        if (rich) {
          const mid = u + 0.31 / n
          m.quad('#638080', p(u, l), p(u, t), p(mid, t, 0.069), p(mid, l, 0.069))
          m.quad(
            '#32464a',
            p(mid, l, 0.069),
            p(mid, t, 0.069),
            p(mid + 0.26 / n, t),
            p(mid + 0.26 / n, l),
          )
        }
        if (i === 0) m.beam('#8e9a89', e * 1.5, p(-1, l, e / 2), p(-1, t, e / 2))
      }
      m.quad(ink, p(u, 1), p(u, 1, -e), p(v, 1, -e), p(v, 1))
      m.quad(rich ? gold : wood, p(u, 1, -e), p(u, 1, -e * 1.48), p(v, 1, -e * 1.48), p(v, 1, -e))
      if (detailed) {
        // 深色望板封住檐底，外露的飞椽按起翘量逐根抬高。
        m.quad(
          '#4b261b',
          p(u, 1, -e * 1.48),
          p(u, 0.51, -e * 1.48),
          p(v, 0.51, -e * 1.48),
          p(v, 1, -e * 1.48),
        )
        if (rich) {
          const [x, yy, z] = p(u, 1, -0.31)
          m.block(
            i % 2 ? '#9d3a21' : '#c25730',
            x - (front ? 0 : s * 0.43),
            yy + 0.041,
            z - (front ? s * 0.43 : 0),
            0.126,
            0.122,
            1.1,
            front ? 0 : Math.PI / 2,
            s * 0.2,
          )
          m.block(
            '#f5cea0',
            x + (front ? 0 : s * 0.105),
            yy - 0.062,
            z + (front ? s * 0.105 : 0),
            0.135,
            0.131,
            0.032,
            front ? 0 : Math.PI / 2,
          )
        }
      }
    }
  }
  m.block(ink, 0, y + rise, 0, spine * 2 + e, e * 2, e * 2)
  if (rich) {
    m.block('#c4a66a', 0, y + rise + 0.2, 0, spine * 2, 0.085, 0.36)
    for (const s of both) {
      const x = s * spine,
        bottom = y + rise
      // 层叠的鸱尾轮廓在远看逆光时也清晰。
      for (let i = 0; i < 8; i++) {
        const t = i / 7,
          u = x + s * (0.08 + t * t * 0.72)
        m.block(
          i % 2 ? '#334d52' : '#41626a',
          u,
          bottom + 0.2 + i * 0.151,
          0,
          1.16 - t * 0.85,
          0.22,
          0.61 - t * 0.3,
        )
        if (i % 2 === 0)
          m.block(
            '#b6975e',
            u,
            bottom + 0.276 + i * 0.151,
            0,
            1.18 - t * 0.85,
            0.054,
            0.637 - t * 0.3,
          )
      }
      m.beam('#566d6c', 0.22, [x + s * 0.78, bottom + 1.22, 0], [x + s * 0.97, bottom + 1.58, 0])
    }
  }
}

function floor(m: Model, w: number, d: number, y: number, h: number, bays: number, rich: boolean) {
  const top = y + h,
    step = w / bays
  m.block(rich ? '#902e1f' : '#e4d2ac', 0, y + h / 2, 0, w - 0.6, h, d - 0.8)
  m.block(wood, 0, y + 0.15, 0, w + 0.5, 0.35, d + 0.6)
  m.block(wood, 0, top - 0.32, 0, w + 1.2, 0.64, d + 1.2)
  m.block(rich ? teal : wood, 0, top - 0.37, 0, w + 1.3, 0.28, d + 1.3)
  m.block(rich ? red : wood, 0, top - 0.065, 0, w + 2, 0.2, d + 2)
  for (const s of both) {
    const face = (s * d) / 2
    m.block('#46261c', 0, top - 0.781, face, w + 0.55, 0.41, 0.24)
    m.block(rich ? '#b33c24' : wood, 0, y + 0.43, face, w + 0.38, 0.19, 0.42)
    m.block('#5a3020', 0, top - 0.2, face + s * 1.03, w + 2.15, 0.34, 0.36)
    for (let i = 0; i <= bays; i++) {
      const x = i * step - w / 2,
        z = (s * d) / 2
      m.post(
        rich ? red : wood,
        x,
        y + h / 2,
        z,
        rich ? 0.433 : 0.26,
        h,
        rich ? 0.433 : 0.26,
        0.9,
        rich ? 12 : 8,
      )
      m.block('#796d60', x, y + 0.19, z, 0.59, 0.26, 0.6)
      if (rich) {
        m.post('#cdc1a4', x, y + 0.35, z, 0.617, 0.164, 0.622, 0.81)
        m.post(gold, x, y + 0.47, z, 0.445, 0.075)
        m.block(teal, x, top - 0.81, z, 0.59, 0.36, 0.64)
        m.block(ivory, x, top - 0.62, z, 1, 0.17, 0.86)
        m.block(red, x, top - 0.52, z, 1.45, 0.22, 0.97)
        m.block('#60291d', x, top - 0.645, z + s * 0.61, 0.28, 0.25, 1.48, 0, -s * 0.22)
        m.block(teal, x, top - 0.5, z + s * 1.137, 0.59, 0.262, 0.421)
        m.block('#b44629', x, top - 0.374, z + s * 1.22, 1.42, 0.146, 0.362)
        m.block('#f0c471', x, top - 0.525, z + s * 1.372, 0.23, 0.123, 0.08)
        for (const k of both) {
          m.block(
            '#edb354',
            x + k * 0.52,
            top - 0.31,
            z + s * 0.87,
            0.23,
            0.52,
            0.83,
            0,
            0,
            -k * 0.53,
          )
          m.block(
            '#8a3022',
            x + k * 0.46,
            top - 0.69,
            z + s * 0.62,
            0.615,
            0.152,
            0.284,
            0,
            0,
            k * 0.39,
          )
        }
      }
      if (i === bays) break
      const center = x + step / 2
      const door = i === Math.floor(bays / 2),
        width = step * (rich ? 0.786 : 0.7),
        base = door ? 0.36 : 0.676
      m.block(
        '#47231c',
        center,
        y + (base + h - 0.77) / 2,
        z - s * 0.336,
        width + 0.117,
        h - 0.77 - base,
        0.228,
      )
      for (const k of both)
        panel(
          m,
          door ? finish.door : finish.lattice,
          center + k * width * 0.25,
          y + base,
          z - s * 0.212,
          width / 2,
          h - 0.858 - base,
          s,
          rich ? '#ffebd6' : '#d3c1a7',
        )
      m.block(wood, center, y + (base + h - 0.77) / 2, z - s * 0.188, 0.079, h - 0.77 - base, 0.115)
      m.block(rich ? '#b44325' : wood, center, y + base, z - s * 0.211, width + 0.201, 0.105, 0.307)
      if (rich) panel(m, finish.beam, center, top - 0.805, z + s * 0.137, step - 0.28, 0.39, s)
      if (door)
        for (const k of both)
          m.round('#d2a351', center + k * 0.171, y + 1.43, z - s * 0.176, 0.126, 0.16, 0.149)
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
  m.block('#ded2b8', 0, 0.405, 0, w + 1.78, 0.1, d + 1.82)
  for (const s of both) {
    panel(m, finish.ashlar, 0, 0, s * (d / 2 + 0.81), w + 1.5, 0.36, s)
    for (let i = 0; i < 3; i++)
      m.block(
        '#ccbaa0',
        0,
        0.078 + i * 0.148,
        s * (d / 2 + 1.08 - 0.21 * i),
        rich ? 3.9 : 2.4,
        0.156,
        0.56,
      )
  }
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
  m.block('#a28e73', 0, 0.17, 0, 9.23, 0.34, 9.23)
  for (let i = 0; i < 7; i++) {
    const w = 8 - i * 0.76,
      y = i * 2.8
    m.block('#dbb288', 0, y + 1.4, 0, w, 2.8, w)
    for (let j = 0; j < 4; j++) {
      const ledge = w + 0.24 + j * 0.268
      m.block(j % 2 ? '#b98b62' : '#dfb689', 0, y + 2.139 + j * 0.115, 0, ledge, 0.125, ledge)
    }
    m.block('#77624f', 0, y + 2.64, 0, w + 1.26, 0.3, w + 1.26)
    for (const side of both)
      for (const vertical of [true, false]) {
        const face = (
          c: string,
          u: number,
          v: number,
          z: number,
          width: number,
          height: number,
          depth: number,
        ) => {
          const f = side * (w / 2 + z)
          m.block(
            c,
            vertical ? f : u,
            y + v,
            vertical ? u : f,
            vertical ? depth : width,
            height,
            vertical ? width : depth,
          )
        }
        const r = 0.47 - i * 0.026
        face('#332521', 0, 0.93, 0.019, r * 2, 1.12, 0.056)
        for (let j = 0; j < 6; j++)
          face(
            '#332521',
            0,
            1.49 + (r * (j + 0.5)) / 6,
            0.02,
            r * 2 * Math.sqrt(1 - ((j + 0.5) / 6) ** 2),
            r / 6 + 0.002,
            0.055,
          )
        for (const s of both) {
          for (const f of [0.219, 0.459]) face('#c59b70', s * w * f, 1.14, 0.054, 0.18, 1.88, 0.159)
          face('#886747', s * (r + 0.045), 0.947, 0.076, 0.086, 1.12, 0.1)
        }
        face('#dcb992', 0, 0.354, 0.07, 2 * r + 0.36, 0.093, 0.16)
      }
  }
  roof(m, 4.34, 4.34, 19.58, 1.29, false)
  m.post('#a97436', 0, 21.52, 0, 0.27, 1.62, 0.27, 0.5)
  for (let j = 0; j < 5; j++) m.post('#cb9851', 0, 21.022 + j * 0.212, 0, 0.83 - j * 0.102, 0.122)
  m.oval(gold, 0, 22.36, 0, 0.34, 0.43, 0.34)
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
    for (let i = -15; i <= 15; i++) m.block('#cd9f62', i, 8.19, s * 4.1, 0.159, 0.115, 0.16)
  }
  return m.finish()
}

// 仅补充门道内壁与台基装饰，门洞位置与碰撞系统共用同一份边界。
export function passage(gaps: number[], span: number, door: number, h: number) {
  const m = new Model(),
    cap = h - 0.32
  for (const s of both) {
    for (let j = 0; j < 10; j++) {
      const x = span * ((j + 0.5) / 10 - 0.5)
      panel(m, finish.beam, x, door + 0.53, s * 4.216, span / 10, cap - door - 0.53, s)
      m.block('#70261a', x, door + 0.473, s * 4.28, span / 10, 0.139, 0.26)
    }
    m.block('#b59462', 0, cap - 0.08, s * 4.33, span, 0.122, 0.27)
    m.block(
      '#51251b',
      0,
      (h + door) / 2,
      s * 4.36,
      span === 40 ? 5.64 : 4.43,
      h - door - 0.065,
      0.345,
    )
  }
  for (let i = 0; i < gaps.length; i += 2) {
    const w = gaps[i + 1] - gaps[i],
      center = (gaps[i] + gaps[i + 1]) / 2
    for (let j = -3; j <= 3; j++) {
      m.block('#572b20', center, door - 0.158, j * 1.26, w, 0.24, 0.207)
      m.block('#98744b', center, door - 0.278, j * 1.26, w, 0.042, 0.102)
    }
    for (const s of both) {
      const edge = center + (s * w) / 2,
        u = edge - s * 0.154,
        leaf = w * 0.49
      // 贴墙全开的门板，厚度收进原有通行留量。
      m.block('#67251b', edge - s * 0.07, door / 2, 0, 0.164, door, leaf + 0.16)
      m.quad(
        '#ffffff',
        [u, 0.18, (-s * leaf) / 2],
        [u, 0.18, (s * leaf) / 2],
        [u, door - 0.26, (s * leaf) / 2],
        [u, door - 0.26, (-s * leaf) / 2],
        finish.door,
      )
      for (const t of both) {
        m.block('#493428', u, door / 2, t * (leaf / 2 + 0.055), 0.083, door - 0.26, 0.103)
        m.post('#9c3422', edge, door / 2, t * 4.193, 0.316, door, 0.426, 0.93, 12)
        m.post('#98754e', edge, 0.58, t * 4.17, 0.381, 0.091, 0.489)
        m.post('#f3b35c', edge, door - 0.61, t * 4.174, 0.351, 0.076, 0.451)
        m.block('#71291f', edge, door - 0.28, t * 4.184, 0.57, 0.211, 0.657)
        m.block('#375653', edge, door - 0.111, t * 4.21, 0.766, 0.124, 0.612)
        m.block('#a37c50', edge, door + 0.919, t * 4.281, 0.124, h - door - 0.428, 0.192)
        m.block('#582b1b', edge, door / 2, t * 2.87, 0.167, door, 0.273)
      }
    }
  }
  return m.finish()
}

export function lanternFrame() {
  const m = new Model()
  m.post('#654022', 0, 0.49, 0, 0.024, 0.25)
  for (const s of both) {
    m.post('#4e2521', 0, s * 0.364, 0, 0.301, 0.07)
    m.post('#e8ac4f', 0, s * 0.339, 0, 0.333, 0.024)
  }
  m.post('#9e2413', 0, -0.561, 0, 0.091, 0.285, 0.091, 0.5)
  m.round('#e9af51', 0, -0.432, 0, 0.105, 0.081, 0.105)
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
    // 交错的枝叶组片由树心向外排布，树冠保留缝隙，斜视也能看见枝干。
    m.round(colors[0], x, y, z, 1.73, 1.31, 1.75)
    for (let j = 0; j < 9; j++) {
      const angle = ((j + rand() * 0.52) * TAU) / 9
      const cx = x + Math.cos(angle) * 1.16,
        cy = y + rand() * 1.25 - 0.43,
        cz = z + Math.sin(angle) * 1.16
      const dx = Math.sin(angle) * (1 + rand() * 0.54),
        dz = -Math.cos(angle) * (1.03 + rand() * 0.54)
      const slant = rand() * 1.25 - 0.625
      const p = (u: number, v: number) => [
        cx + u * dx + v * Math.cos(angle) * slant,
        cy + v,
        cz + u * dz + v * Math.sin(angle) * slant,
      ]
      m.quad(
        colors[~~(rand() * 4)],
        p(-1, -1),
        p(1, -1),
        p(1, 1),
        p(-1, 1),
        [0.044, 0.044, 0.912, 0.912],
      )
    }
  }
  return m.finish()
}
// 远景用贴片保留开间、透光窗和门扇，瓦垄、斗拱只在近处展开。
export function silhouette(levels: number, rich: boolean, gate = false) {
  const m = new Model()
  for (let i = 0; i < levels; i++) {
    const y = gate ? 7 + i * 4.8 : 0.4 + i * 4.7,
      w = gate ? 31 - i * 7 : rich ? 18 - i * 3 : 9,
      d = gate ? 7 - i : rich ? 8 - i : 6,
      h = gate ? (i ? 3.1 : 3.65) : rich ? 3.95 : 2.8,
      bays = gate ? 11 - i * 2 : rich ? 7 - i * 2 : 3,
      step = w / bays
    m.block(rich ? red : '#dec599', 0, y + h / 2, 0, w, h, d)
    m.block(wood, 0, y + h * 0.56, 0, w * 0.97, h * 0.37, d + 0.1)
    for (const s of both) {
      const z = s * (d / 2 + 0.076)
      for (let j = 0; j < bays; j++) {
        const door = j === (bays - 1) / 2,
          base = door ? 0.34 : 0.66
        panel(
          m,
          door ? finish.door : finish.lattice,
          (j + 0.5) * step - w / 2,
          y + base,
          z,
          step * 0.79,
          h - base - 0.76,
          s,
          rich ? '#ffebd6' : '#d3c1a7',
        )
      }
    }
    roof(m, w + (rich ? 5 : 3), d + 3, y + h, rich ? 2.65 : 1.8, false, false)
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
export function stall(variant: number, goods: string) {
  const m = new Model(),
    cloth = ['#a43321', '#327871', '#de8631', '#625073'][variant % 4]
  m.block(wood, 0, 0.45, 0, 4, 0.9, 1.65)
  m.block('#cd9450', 0, 0.91, 0, 4.35, 0.15, 1.92)
  for (const s of both) for (const t of both) m.post(wood, s * 2, 1.48, t * 0.79, 0.12, 2.96)
  for (const s of both) {
    for (let j = 0; j < 9; j++)
      m.block(j % 2 ? '#7d4124' : '#915632', j * 0.44 - 1.76, 0.43, 0.831 * s, 0.423, 0.77, 0.042)
    for (const h of [0.12, 0.73]) m.block(wood, 0, h, 0.861 * s, 4.1, 0.073, 0.068)
    m.beam(wood, 0.086, [s * 2, 2.221, 0.79], [s * 1.29, 2.887, 0.79])
  }
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 ? ivory : cloth
    m.block(c, i * 0.55, 3.05, 0, 0.55, 0.08, 3, 0, 0.17)
    m.block(c, i * 0.55, 2.57, 1.44, 0.55, 0.5, 0.08)
    m.block('#c8964d', i * 0.55, 2.34, 1.49, 0.55, 0.052, 0.032)
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.16
    if (/锦|帛|纸|书/.test(goods)) {
      for (let j = 0; j < 3; j++) {
        const z = j === 2 ? 0 : j ? 0.162 : -0.162,
          y = j === 2 ? 1.427 : 1.137
        const fabric = /锦|帛/.test(goods)
          ? ['#2a7371', '#d29c4c', '#b64934'][(i + j + 1) % 3]
          : ivory
        m.beam(fabric, 0.308, [x - 0.477, y, z], [x + 0.477, y, z])
        m.beam(wood, 0.076, [x - 0.542, y, z], [x + 0.542, y, z])
        m.beam(gold, 0.319, [x - 0.034, y, z], [x + 0.034, y, z])
      }
      continue
    }
    if (/窑|瓷|酒|陶|茶/.test(goods)) {
      const ware = /酒/.test(goods) ? '#824a2c' : '#96c6ac'
      for (const t of both) {
        const a = x + t * 0.259,
          z = t * 0.199,
          h = t > 0 ? 0.58 : 0.788
        m.post(ware, a, 0.976 + h * 0.23, z, 0.302, h * 0.46, 0.302, 1.49, 12)
        m.post(ware, a, 0.976 + h * 0.616, z, 0.454, h * 0.323, 0.454, 0.405, 12)
        m.post(ware, a, 0.976 + h * 0.87, z, 0.18, h * 0.26, 0.18, 1.155, 12)
        m.post('#372921', a, 0.977 + h, z, 0.154, 0.014)
      }
      continue
    }
    m.post('#916138', x, 1, 0, 1, 0.14, 1, 1.18)
    m.post('#d6a65d', x, 1.086, 0, 1.202, 0.052)
    for (let j = 0; j < 7; j++) {
      const x = i * 1.16 + Math.cos(j) * 0.32,
        z = Math.sin(j) * 0.32
      const bread = /饼|食/.test(goods)
      m.round(
        bread ? '#f3bf73' : ['#f39720', '#bd3821', '#6b9b48', '#b07fac'][Math.abs(i + variant) % 4],
        x,
        1.25 + (j === 6 ? 0.19 : 0),
        z,
        0.32,
        bread ? 0.153 : 0.32,
        0.32,
      )
    }
  }
  return m.finish()
}
