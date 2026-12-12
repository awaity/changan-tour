import * as T from 'three'
import { distance, districts, markets } from '../data/city'
import type { Person, Point, Profile } from '../data/types'
import { dispose, matrix, Model, random } from './geometry'
import type { Obstacles } from './Obstacles'

const roles = [
  [
    '商贩',
    '胡掌柜',
    '新到的香料，隔着两层绢袋也闻得见。客人要不要瞧瞧？',
    '市中何时最热闹？',
    '市鼓响过，行商坐贾都开张，那时人最多。',
  ],
  [
    '书生',
    '柳生',
    '昨日新得一句，行到这长街上，下句却还没个着落。',
    '郎君从何处来？',
    '江南来，投宿在崇仁坊。眼下只愿早些登第。',
  ],
  [
    '侍女',
    '阿绫',
    '我家娘子爱这满城秋色，特遣我来买一匹杏黄绫。',
    '可要去东市？',
    '正是，听说那里的绫罗行才到了一批新货。',
  ],
  [
    '士兵',
    '裴九',
    '城门往来人多，足下还请缓行。',
    '请问朱雀门怎么走？',
    '明德门内沿大街一直向北，望见皇城便到了。',
  ],
  [
    '百姓',
    '杜大娘',
    '早上蒸的饼还热着，带两个在路上吃吧。',
    '这里哪里好游春？',
    '往东南曲江边去，春日水暖花开，最是好看。',
  ],
  [
    '乐伎',
    '月奴',
    '不知谁家吹笛，教我想起旧时学的曲子。',
    '平日最爱哪支曲？',
    '一曲《春江花月夜》，听来便似舟行水上。',
  ],
]
const colors = [
  '#996530',
  '#3d7388',
  '#ce4c37',
  '#803b26',
  '#85719a',
  '#389582',
  '#bb8236',
  '#c06344',
]
const hair = '#211e22',
  gold = '#ffc86b',
  belt = '#562f24',
  skin = '#edb285'

// 中心轴朝 -Z；高髻襦裙、圆领袍与幞头共用四肢枢轴。
function costume(female: boolean, player = false) {
  const m = new Model(),
    c = player ? '#166267' : '#ffffff'
  m.post(c, 0, 0.6, 0, female ? 0.77 : 0.68, female ? 1.08 : 0.84, 0.54, 0.55, 12)
  m.post(c, 0, 1.17, 0, 0.45, 0.49, 0.35, 1.09)
  m.post(female ? '#ca4f31' : belt, 0, female ? 1.15 : 1.01, 0, 0.5, 0.105, 0.41)
  m.post(gold, 0, 1.058, 0, 0.49, 0.012, 0.41)
  m.post('#fff0db', 0, 1.413, 0, 0.28, 0.06, 0.29)
  m.post(skin, 0, 1.48, 0, 0.18, 0.16)
  m.round(skin, 0, 1.654, -0.05, 0.427, 0.512, 0.43)
  m.round(hair, 0, 1.738, 0.021, 0.48, 0.47, 0.48)
  for (const s of [-1, 1]) {
    m.round(hair, s * 0.083, 1.65, -0.245, 0.036, 0.05, 0.025)
    m.round(skin, s * 0.2, 1.626, -0.03, 0.07, 0.11, 0.07)
    m.block('#fff1c8', s * 0.105, 1.29, -0.154, 0.052, 0.33, 0.036, 0, 0, -s * 0.67)
  }
  if (female) {
    m.round(hair, 0, 1.99, 0.112, 0.31, 0.37, 0.31)
    m.round('#ffe092', 0.164, 1.946, 0, 0.13, 0.13, 0.1)
    m.block(gold, 0, 1.947, 0.12, 0.61, 0.025, 0.025, 0, 0, 0.23)
  } else {
    m.post(hair, 0, 1.903, 0.02, 0.42, 0.247, 0.43, 0.76)
    for (const s of [-1, 1])
      m.block(hair, 0.16 * s, 1.65, 0.29, 0.059, 0.44, 0.06, 0, -0.19, -s * 0.37)
  }
  if (player) {
    m.post('#233738', 0, 0.227, 0, 0.682, 0.077, 0.541, 0.99, 12)
    for (const s of [-1, 1])
      m.block(gold, s * 0.1, 0.575, 0.234, 0.014, 0.65, 0.023, 0, -0.05, -s * 0.1)
    m.block('#9d3820', 0.019, 1.364, 0.19, 0.49, 0.124, 0.09)
    m.block('#91291b', -0.111, 1.055, 0.263, 0.135, 0.65, 0.05, -0.25, 0, -0.3)
    m.beam('#c59645', 0.07, [-0.33, 0.87, 0.241], [0.281, 1.463, 0.195])
    m.round('#c48841', -0.32, 0.86, 0.181, 0.264, 0.32, 0.193)
  }
  return m.finish()
}
function limbs(leg: boolean) {
  const m = new Model()
  if (leg) {
    m.post('#362725', 0, -0.29, 0, 0.145, 0.58)
    m.round('#201c1d', 0, -0.545, -0.066, 0.194, 0.182, 0.32)
  } else {
    m.post('#ffffff', 0, -0.244, 0, 0.273, 0.59, 0.32, 0.66)
    m.post('#e5bc76', 0, -0.5, 0, 0.283, 0.046, 0.33)
    m.round(skin, 0, -0.59, 0, 0.146, 0.17, 0.146)
  }
  return m.finish()
}
interface Walker extends Point, Person {
  heading: number
  stride: number
  speed: number
  index: number
  alongZ: boolean
  min: number
  max: number
}
export class NpcManager {
  readonly root = new T.Group()
  readonly walkers: Walker[] = []
  readonly near: Walker[] = []
  private readonly groups: T.InstancedMesh[] = []
  private readonly mat = new T.MeshLambertMaterial({ vertexColors: true })
  private readonly shadows = new T.InstancedMesh(
    new T.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: '#3e291a',
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
    320,
  )
  constructor(
    profile: Profile,
    private walls: Obstacles,
  ) {
    // 实例色只作用于白色的衣料顶点，保留面部、头发和衣带的原色。
    this.mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        `#include <color_vertex>
       if (color.r + color.g + color.b < 2.99) vColor.xyz = color.xyz;`,
      )
    }
    this.shadows.frustumCulled = false
    this.root.add(this.shadows)
    for (const g of [
      costume(false),
      costume(true),
      costume(false, true),
      limbs(false),
      limbs(true),
    ]) {
      const mesh = new T.InstancedMesh(g, this.mat, 640)
      mesh.frustumCulled = false
      mesh.castShadow = true
      mesh.count = 0
      this.groups.push(mesh)
      this.root.add(mesh)
    }
    const rand = random(30),
      chance = (a: number) => rand() < a * profile.density
    const add = (
      x: number,
      z: number,
      alongZ: boolean,
      length: number,
      index = Math.floor(rand() * roles.length),
    ) => {
      const [role, name, line, question, answer] = roles[index],
        id = this.walkers.length
      const start = alongZ ? z : x,
        speed = (0.55 + rand() * 0.64) * (rand() > 0.5 ? 1 : -1)
      const greeting =
        index === 0
          ? `${profile.shops[id % profile.shops.length]}，上好的${profile.shops[id % profile.shops.length]}！客人可要看看？`
          : line
      if (this.walls.blocked(x, z)) return
      this.walkers.push({
        id,
        x,
        z,
        name,
        role,
        index,
        alongZ,
        stride: rand() * 6.28,
        speed,
        heading: 0,
        min: start - length,
        max: start + length,
        dialogue: { line: greeting, replies: [{ label: question, next: { line: answer } }] },
      })
    }
    for (const s of [-1, 1]) {
      add(s * 3.25, 390, true, 3.2, s === 1 ? 2 : 1)
      add(s * 5.5, 385, true, 9, s === 1 ? 0 : 4)
      add(s * 2, 367, true, 2, 3)
      add(s * 6, 372, true, 4)
    }
    for (const m of markets)
      for (let i = 0; i < 64; i++) {
        if (!chance(0.89)) continue
        const a = rand() * 69 - 34.5,
          b = (rand() - 0.5) * 7.8
        add(
          m.x + (i % 2 ? a : b),
          m.z + (i % 2 ? b : a),
          i % 2 === 0,
          10,
          i % 4 === 0 ? 0 : undefined,
        )
      }
    for (let z = -279; z < 357; z += 4.25) if (chance(0.94)) add((rand() - 0.5) * 15, z, true, 19)
    for (const w of districts(profile)) {
      if (chance(0.92)) add(w.x + rand() * 10 - 5, w.z, false, w.w * 0.35)
      if (chance(0.85)) add(w.x, w.z + w.d / 2 + 5, false, w.w * 0.8)
    }
    for (const x of [-304, -208, -128, -64, 64, 128, 208, 304])
      for (let z = -335; z < 360; z += 28) if (chance(0.7)) add(x + 1, z, true, 25)
    if (profile.palace) for (const x of [198, 211, 221]) add(x, -386, true, 12, 3)
  }
  private draw(
    x: number,
    y: number,
    z: number,
    yaw: number,
    phase: number,
    index: number,
    color: string,
  ) {
    const player = index === -1,
      swing = Math.sin(phase)
    const world = matrix(x, y + Math.abs(swing) * 0.039, z, 1, 1, 1, yaw)
    this.shadows.setMatrixAt(this.shadows.count++, matrix(x, 0.071, z, 0.87, 1, 0.49))
    const put = (group: number, m: T.Matrix4, c: string) => {
      const mesh = this.groups[group]
      mesh.setMatrixAt(mesh.count, m)
      mesh.setColorAt(mesh.count++, new T.Color(c))
    }
    put(player ? 2 : [2, 4, 5].includes(index) ? 1 : 0, world, player ? '#ffffff' : color)
    for (const s of [-1, 1]) {
      put(
        3,
        world
          .clone()
          .multiply(matrix(s * 0.292, 1.365, 0, 1, 1, 1, 0, -s * swing * 0.31, s * 0.11)),
        player ? '#1e6c6c' : color,
      )
      put(
        4,
        world.clone().multiply(matrix(s * 0.118, 0.63, 0, 1, 1, 1, 0, s * swing * 0.45)),
        '#ffffff',
      )
    }
  }
  update(
    dt: number,
    p: Point,
    height: number,
    heading: number,
    phase: number,
    third: boolean,
    enabled: boolean,
    low: boolean,
  ) {
    for (const mesh of this.groups) mesh.count = 0
    this.shadows.count = 0
    this.shadows.instanceMatrix.needsUpdate = true
    this.near.length = 0
    if (third) this.draw(p.x, height, p.z, heading, phase, -1, '')
    if (enabled)
      for (const w of this.walkers) {
        if (low && w.id % 3 !== 0) continue
        const axis = w.alongZ ? 'z' : 'x',
          u = w[axis] + w.speed * dt
        if (u < w.min || u > w.max || this.walls.blocked(w.alongZ ? w.x : u, w.alongZ ? u : w.z))
          w.speed *= -1
        else w[axis] = u
        if (distance(w, p) > (low ? 42 : 75)) continue
        w.stride += dt * 6.1 * Math.abs(w.speed)
        w.heading = (w.alongZ ? 0 : Math.PI / 2) + (w.speed > 0 ? Math.PI : 0)
        const c = w.index === 3 ? '#9c4939' : colors[(w.id + w.index) % colors.length]
        this.draw(w.x, 0, w.z, w.heading, w.stride, w.index, c)
        this.near.push(w)
      }
    for (const mesh of this.groups) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  dispose() {
    dispose(this.root)
  }
}
