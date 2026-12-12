import { Model, TAU } from './geometry'
import { portraitUV } from './portrait'

const hair = '#211b1d',
  silk = '#ffffff',
  gold = '#e4ad54',
  leather = '#4d2d24',
  ivory = '#fff2cf'
const both = [-1, 1]
export const feminine = (role: number) => role === 2 || role === 4 || role === 5
// 截面自下而上，分别为标高、半宽、半深、前后偏移、褶量。
type Ring = [number, number, number, number?, number?]
function cloth(m: Model, c: string, r: Ring[], pleats = 0, pattern = false, x = 0) {
  const bottom = r[0][0],
    h = r[r.length - 1][0] - bottom
  m.loft(
    c,
    pleats ? pleats * 4 : 16,
    r.length,
    (u, j) => {
      const [y, w, d, z = 0, fold = 0] = r[j],
        a = (u - 0.5) * TAU
      const f = fold * (0.76 * Math.cos(a * pleats + y * 2) + 0.24 * Math.cos(a * (pleats - 3) - y))
      return [x + (w + f) * Math.sin(a), y + f * 0.11, z - (d + f) * Math.cos(a)]
    },
    pattern ? (u, j) => [0.04 + u * 0.92, 0.009 + ((r[j][0] - bottom) / h) * 0.286] : undefined,
  )
}

function head(m: Model, role: number) {
  const lady = feminine(role),
    type = role === 0 ? 2 : lady ? 1 : 0,
    skin = ['#efba92', '#f7c8a5', '#dda780'][type]
  const rows: Ring[] = [
    [1.57, 0.008, 0.012, -0.071],
    [1.581, 0.044, 0.062, -0.046],
    [1.611, 0.079, 0.09, -0.025],
    [1.636, 0.093, 0.103, -0.012],
    [1.65, 0.1, 0.108, -0.005],
    [1.659, 0.103, 0.111, -0.003],
    [1.681, 0.111, 0.117],
    [1.701, 0.113, 0.114],
    [1.722, 0.115, 0.122],
    [1.755, 0.111, 0.123],
    [1.787, 0.101, 0.108],
    [1.822, 0.067, 0.075],
    [1.842, 0.003, 0.004],
  ]
  m.post(skin, 0, 1.55, 0, 0.135, 0.19, 0.15, 0.95, 16)
  m.loft(
    '#fffefe',
    48,
    rows.length,
    (u, j) => {
      const [y, w, d, z = 0] = rows[j],
        a = (u - 0.5) * TAU
      const nose =
        [0, 0, 0, 0.002, 0.012, 0.029, 0.017, 0.01, 0.004, 0, 0, 0, 0][j] * Math.exp(-a * a * 32)
      return [w * Math.sin(a), y, z - d * Math.cos(a) - nose]
    },
    (u, j) => portraitUV(type, u, rows[j][0]),
  )
  m.oval(hair, 0, 1.731, 0.043, 0.254, 0.267, 0.248)
  for (const s of both) {
    m.oval(skin, s * 0.111, 1.67, 0.003, 0.039, 0.078, 0.046)
    m.oval(hair, s * 0.101, 1.755, -0.034, 0.062, 0.166, 0.109, 0, 0.27, s * 0.19)
    if (lady) {
      m.oval(hair, s * 0.063, 1.807, -0.015, 0.174, 0.133, 0.258, s * 0.26, 0.18, s * 0.35)
      m.beam(gold, 0.008, [s * 0.123, 1.646, 0], [s * 0.123, 1.604, 0])
      m.oval(ivory, s * 0.123, 1.595, 0, 0.021, 0.035, 0.021)
    }
  }
  if (lady) {
    const up = role === 4 ? 0 : 0.085
    m.oval(hair, 0, 1.834 + up, 0.083, 0.199, 0.17 + up, 0.19, 0, 0.27, 0.29)
    m.oval(hair, 0.037, 1.856 + up, 0.106, 0.142, 0.162, 0.178)
    m.beam(gold, 0.014, [-0.18, 1.83, 0.09], [0.172, 1.91, 0.09])
    const petals = role === 5 ? '#dc573d' : '#ffe6b1'
    for (let i = 0; i < 6; i++)
      m.round(
        petals,
        0.134,
        1.87 + Math.cos((i * TAU) / 6) * 0.031,
        0.012 + Math.sin((i * TAU) / 6) * 0.031,
        0.045,
        0.041,
        0.042,
      )
    m.round(gold, 0.15, 1.87, 0.012, 0.038, 0.036, 0.036)
    if (role === 5)
      for (const s of both)
        m.oval(hair, s * 0.107, 1.965, 0.056, 0.13, 0.196, 0.153, 0, 0.42, -s * 0.5)
  } else {
    const cap = role === 0 ? '#68402f' : role === 3 ? '#33373a' : '#24232c'
    cloth(m, cap, [
      [1.758, 0.131, 0.156, 0.014],
      [1.806, 0.141, 0.158, 0.013],
      [1.847, 0.123, 0.142, 0.025],
      [1.9, 0.101, 0.091, 0.063],
      [1.917, 0.054, 0.065, 0.059],
      [1.923, 0.001, 0.001, 0.057],
    ])
    cloth(m, role === 3 ? gold : '#393136', [
      [1.761, 0.133, 0.158, 0.014],
      [1.776, 0.139, 0.161, 0.014],
    ])
    m.oval(cap, 0, 1.788, 0.175, 0.107, 0.072, 0.081)
    for (const s of both) {
      const x = s * 0.054
      m.block(cap, x, 1.694, 0.174, 0.042, 0.201, 0.02, 0, -0.08, s * 0.32)
      m.block(cap, x * 1.73, 1.534, 0.163, 0.038, 0.145, 0.018, 0, 0.3, s * 0.12)
    }
    if (role === 0) m.oval('#3a2925', 0, 1.567, -0.088, 0.094, 0.087, 0.048, 0, -0.22)
  }
}

function traveler(m: Model) {
  // 斜背革囊、卷轴、披巾与两条金织边均依附躯干，背面也留有可辨认的层次。
  m.block(leather, -0.234, 0.89, 0.156, 0.235, 0.225, 0.122, 0.22, 0.06, -0.12)
  m.block('#a35a2c', -0.24, 0.938, 0.211, 0.236, 0.118, 0.054, 0.22, 0.06, -0.12)
  m.round(gold, -0.237, 0.901, 0.244, 0.05, 0.049, 0.016)
  m.beam('#b57f46', 0.048, [-0.246, 0.975, 0.184], [0.196, 1.461, 0.129])
  m.beam(ivory, 0.068, [-0.391, 1.03, 0.207], [-0.101, 1.008, 0.156])
  for (const x of [-0.364, -0.142]) m.post(leather, x, 1.016, 0.182, 0.023, 0.118, 0.077)
  cloth(m, '#9e3427', [
    [1.415, 0.233, 0.159],
    [1.455, 0.223, 0.156],
    [1.518, 0.118, 0.11],
    [1.529, 0.088, 0.097],
  ])
  const path = [
    [0.182, 1.462, 0.112],
    [0.089, 1.365, 0.181],
    [0.043, 1.213, 0.177],
    [0.061, 1.055, 0.199],
    [0.014, 0.857, 0.231],
    [-0.039, 0.694, 0.257],
    [-0.127, 0.439, 0.304],
  ]
  for (let i = 1; i < path.length; i++) {
    const edge = (j: number, t: number) => [
      path[j][0] + t * 0.056,
      path[j][1] + t * 0.013,
      path[j][2] + 0.014 * (1 - t * t),
    ]
    for (const s of [-1, 0])
      m.quad(
        s ? '#a42e1f' : '#bd3921',
        edge(i - 1, s),
        edge(i, s),
        edge(i, s + 1),
        edge(i - 1, s + 1),
      )
    for (const s of both) m.beam(gold, 0.007, edge(i - 1, s), edge(i, s))
  }
}

export function figure(role: number) {
  const m = new Model(),
    lady = feminine(role),
    player = role < 0,
    hem = lady ? 0.106 : role === 3 ? 0.388 : 0.228
  const w = lady ? 0.354 : 0.304,
    waist = lady ? 1.229 : 1.045,
    trim = lady ? '#af432d' : role === 3 ? '#303238' : '#163639'
  // 细褶从腰带向外放开，里衬、包边和锦面各有独立截面。
  cloth(
    m,
    silk,
    [
      [hem, w, 0.263, 0.018, 0.027],
      [hem + 0.09, w - 0.009, 0.251, 0.017, 0.025],
      [0.62, 0.263, 0.206, 0.008, 0.016],
      [0.887, 0.228, 0.172, 0, 0.008],
      [waist, 0.172, 0.141, 0, 0.004],
    ],
    lady ? 18 : 13,
    true,
  )
  cloth(
    m,
    trim,
    [
      [hem - 0.006, w + 0.005, 0.27, 0.018, 0.027],
      [hem + 0.056, w, 0.263, 0.018, 0.026],
    ],
    lady ? 18 : 13,
  )
  cloth(
    m,
    gold,
    [
      [hem + 0.048, w + 0.002, 0.265, 0.018, 0.026],
      [hem + 0.06, w, 0.264, 0.018, 0.026],
    ],
    lady ? 18 : 13,
  )
  cloth(
    m,
    lady ? '#ffdfb0' : silk,
    [
      [waist - 0.048, 0.172, 0.139],
      [waist + 0.036, 0.182, 0.132],
      [1.322, 0.214, 0.153, -0.008],
      [1.402, 0.231, 0.135],
      [1.453, 0.202, 0.111],
      [1.49, 0.081, 0.096],
    ],
    0,
    !lady,
  )
  cloth(m, ivory, [
    [1.452, 0.127, 0.131],
    [1.517, 0.081, 0.091],
  ])
  for (const s of both) {
    m.block(
      lady ? '#d18958' : ivory,
      0.056 * s,
      1.37,
      -0.151,
      0.049,
      0.268,
      0.022,
      0,
      0.105,
      -s * 0.51,
    )
    if (lady) {
      m.oval(trim, 0.177 * s, 1.428, 0.009, 0.108, 0.094, 0.328)
      m.block(trim, 0.179 * s, 1.104, 0.165, 0.081, 0.655, 0.039, 0, -0.144, s * 0.092)
      m.block(trim, 0.167 * s, 1.314, -0.145, 0.081, 0.252, 0.032, 0, 0.041, -s * 0.15)
      m.beam(gold, 0.009, [0.151 * s, 1.435, -0.164], [0.111 * s, 1.2, -0.168])
    }
  }
  const sash = lady ? trim : leather
  m.post(sash, 0, waist, 0, 0.394, 0.087, 0.303, 0.98, 20)
  for (const s of both) m.post(gold, 0, waist + s * 0.038, 0, 0.397, 0.008, 0.307, 1, 20)
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    m.block(gold, 0.196 * Math.sin(a), waist, 0.153 * Math.cos(a), 0.038, 0.043, 0.014, a)
  }
  if (lady) {
    for (const s of both)
      m.block(trim, s * 0.033, waist - 0.23, -0.184, 0.043, 0.47, 0.022, 0, 0.18, s * 0.16)
    m.round(gold, 0, waist, -0.169, 0.072, 0.07, 0.028)
  }
  if (role === 3) {
    for (let j = 0; j < 4; j++)
      m.post('#414145', 0, 1.124 + j * 0.077, 0, 0.4 + j * 0.023, 0.081, 0.345, 1.03, 14)
    for (const s of both) m.oval('#965d2c', s * 0.108, 1.286, -0.163, 0.168, 0.2, 0.062)
  }
  if (player) traveler(m)
  head(m, role)
  return m.finish(true)
}

export function limb(leg: boolean, wide = false) {
  const m = new Model()
  if (leg) {
    m.post('#40312c', 0, -0.29, 0, 0.119, 0.58, 0.153, 1.16, 10)
    m.oval('#261f20', 0, -0.546, -0.043, 0.136, 0.14, 0.272)
    m.oval('#151519', 0, -0.596, -0.045, 0.141, 0.056, 0.283)
    m.post('#563d29', 0, -0.389, 0, 0.133, 0.025, 0.167)
  } else {
    const a = wide ? 0.15 : 0.117
    cloth(
      m,
      silk,
      [
        [-0.538, a, 0.138, -0.057],
        [-0.491, a + 0.009, 0.144, -0.049],
        [-0.387, a + 0.002, 0.131, -0.014, 0.009],
        [-0.291, 0.091, 0.119, 0, 0.005],
        [-0.21, 0.098, 0.11, 0, 0.007],
        [-0.055, 0.098, 0.107],
        [0.026, 0.078, 0.089],
        [0.058, 0.003, 0.008],
      ],
      7,
      true,
    )
    m.post('#693328', 0, -0.51, -0.055, a * 2 + 0.013, 0.069, 0.293, 1.026, 16)
    for (const y of [-0.537, -0.492]) m.post(gold, 0, y, -0.055, a * 2 + 0.023, 0.012, 0.301, 1, 16)
    m.post(ivory, 0, -0.557, -0.063, 0.157, 0.057, 0.184, 1.1, 12)
    m.oval('#efb58e', 0, -0.632, -0.079, 0.078, 0.154, 0.104, 0, 0.18)
    m.oval('#e6a882', 0, -0.616, -0.115, 0.055, 0.088, 0.067, 0, 0.34)
  }
  return m.finish(true)
}
