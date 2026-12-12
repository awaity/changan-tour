import * as T from 'three'
import { distance, districts, markets } from '../data/city'
import type { Person, Point, Profile } from '../data/types'
import { dispose, matrix, Model, random } from './geometry'
import { feminine, figure, limb } from './figures'
import { contactShadow, costumeAtlas } from './portrait'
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
// 远景只保留发型、衣带与摆动的袖口。高低模共用肩关节和脚底高度。
function distant(female: boolean) {
  const m = new Model()
  m.post('#ffffff', 0, 0.63, 0, female ? 0.705 : 0.61, female ? 1.04 : 0.85, 0.52, 0.55)
  m.post(female ? '#ffdfb0' : '#ffffff', 0, 1.24, 0, 0.368, 0.47, 0.294, 1.22)
  m.post(female ? '#b5462c' : '#51362a', 0, female ? 1.19 : 1.049, 0, 0.416, 0.09, 0.34)
  m.post('#e2a880', 0, 1.527, 0, 0.135, 0.149)
  m.round('#edb089', 0, 1.698, -0.023, 0.23, 0.285, 0.222)
  m.round('#251e22', 0, 1.739, 0.034, 0.262, 0.277, 0.247)
  m.round('#211d22', 0, 1.861, 0.047, female ? 0.192 : 0.265, female ? 0.23 : 0.14, 0.18)
  return m.finish(true)
}

function distantLimb(leg: boolean) {
  const m = new Model()
  m.post(
    leg ? '#302322' : '#ffffff',
    0,
    -0.265,
    0,
    leg ? 0.14 : 0.231,
    0.557,
    leg ? 0.153 : 0.246,
    leg ? 1 : 0.8,
    6,
  )
  m.round(leg ? '#201c1d' : '#e9b287', 0, -0.57, -0.048, 0.119, 0.124, leg ? 0.26 : 0.121)
  return m.finish(true)
}
const parts = [
  'man',
  'woman',
  'arm',
  'leg',
  'sleeve',
  'wide',
  'boot',
  'hero',
  ...roles.map((r) => r[0]),
]
const heroBatch = parts.indexOf('hero')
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
  private readonly mat = new T.MeshLambertMaterial({ vertexColors: true, map: costumeAtlas() })
  private elapsed = 0
  private readonly shadows = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: '#3e291a',
      transparent: true,
      opacity: 0.68,
      map: contactShadow(),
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
      distant(false),
      distant(true),
      distantLimb(false),
      distantLimb(true),
      limb(false),
      limb(false, true),
      limb(true),
      figure(-1),
      ...roles.map((_, i) => figure(i)),
    ]) {
      const mesh = new T.InstancedMesh(g, this.mat, this.groups.length === heroBatch ? 1 : 320)
      mesh.name = parts[this.groups.length]
      mesh.receiveShadow = true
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
    close: boolean,
    id: number,
  ) {
    const player = index === -1,
      lady = feminine(index),
      swing = Math.sin(phase),
      scale = player ? 1 : (lady ? 0.93 : 0.99) + Math.sin(id * 3.7) * 0.036
    const breath = Math.sin(this.elapsed * 2.4 + id) * 0.004
    const world = matrix(
      x,
      y + 0.037 + Math.abs(swing) * 0.018,
      z,
      scale,
      scale + breath,
      scale,
      yaw + 0.044 * swing,
      0,
      0.009 * swing,
    )
    const shade = 1 / (1 + y)
    this.shadows.setMatrixAt(
      this.shadows.count++,
      matrix(x, 0.071, z, 1.22 * shade, 1, 0.87 * shade, yaw),
    )
    const put = (group: number, m: T.Matrix4, c: string) => {
      const mesh = this.groups[group]
      mesh.setMatrixAt(mesh.count, m)
      mesh.setColorAt(mesh.count++, new T.Color(c))
    }
    // 主角编号为 -1；各职业的近景躯干依角色表顺序紧随主角。
    put(close ? heroBatch + 1 + index : lady ? 1 : 0, world, color)
    for (const s of [-1, 1]) {
      put(
        close ? (lady ? 5 : 4) : 2,
        world
          .clone()
          .multiply(
            matrix(
              s * 0.216,
              1.398,
              0,
              1,
              1,
              1,
              0,
              0.052 - s * swing * (lady ? 0.16 : 0.29),
              s * (lady ? 0.2 : 0.138),
            ),
          ),
        lady ? '#f4cda0' : color,
      )
      put(
        close ? 6 : 3,
        world
          .clone()
          .multiply(
            matrix(
              s * 0.094,
              0.63 + Math.max(0, s * Math.cos(phase)) * Math.min(1, Math.abs(phase)) * 0.055,
              0,
              1,
              1,
              1,
              0,
              s * swing * (lady ? 0.28 : 0.397),
            ),
          ),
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
    this.elapsed += dt
    for (const mesh of this.groups) mesh.count = 0
    this.shadows.count = 0
    this.shadows.instanceMatrix.needsUpdate = true
    this.near.length = 0
    if (third) this.draw(p.x, height, p.z, heading, phase, -1, '#197176', true, -1)
    if (enabled)
      for (const w of this.walkers) {
        if (low && w.id % 3 !== 0) continue
        const axis = w.alongZ ? 'z' : 'x',
          u = w[axis] + w.speed * dt
        if (u < w.min || u > w.max || this.walls.blocked(w.alongZ ? w.x : u, w.alongZ ? u : w.z))
          w.speed *= -1
        else w[axis] = u
        const range = distance(w, p)
        if (range > (low ? 42 : 75)) continue
        w.stride += dt * 6.1 * Math.abs(w.speed)
        w.heading = (w.alongZ ? 0 : Math.PI / 2) + (w.speed > 0 ? Math.PI : 0)
        const c = w.index === 3 ? '#9c4939' : colors[(w.id + w.index) % colors.length]
        this.draw(w.x, 0, w.z, w.heading, w.stride, w.index, c, range < (low ? 10 : 15), w.id)
        this.near.push(w)
      }
    for (const mesh of this.groups) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  dispose() {
    dispose(this.root)
  }
}
