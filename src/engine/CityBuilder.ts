import * as T from 'three'
import { districts, gates, markets, places, xs, zs } from '../data/city'
import type { District, Gate, Light, Point, Profile, Site } from '../data/types'
import { Obstacles } from './Obstacles'
import { Batches, box, dispose, matrix, random } from './geometry'
import { flagTexture, foliage, halo, lanternSilk, paving, plaque } from './textures'
import { paintedTimber } from './finishes'
import {
  gatehouse,
  grove,
  hall,
  lamp,
  lanternFrame,
  passage,
  silhouette,
  stall,
  tower,
  tree,
} from './architecture'

const both = [-1, 1],
  turn = Math.PI / 2
const slab = new T.PlaneGeometry().rotateX(-turn)
const lanternGeo = new T.SphereGeometry(0.5, 16, 8)
const farLanternGeo = new T.SphereGeometry(0.5, 8, 5)
const colored = new T.MeshLambertMaterial()
const tint = '#ffffff'
export class CityBuilder {
  readonly batches = new Batches()
  readonly root = this.batches.root
  readonly walls = new Obstacles()
  readonly sites: Site[]
  readonly lanterns: Point[] = []
  readonly stoves: Point[] = []
  private readonly silk = lanternSilk()
  readonly lamps = new T.MeshLambertMaterial({
    map: this.silk,
    emissiveMap: this.silk,
    emissive: '#ffcd86',
  })
  readonly cloth = new T.MeshLambertMaterial({ side: T.DoubleSide, map: flagTexture() })
  readonly grid = new T.GridHelper(1040, 104, 0xc36f32, 0xfac663)
  private readonly wave = { value: 0 }
  private readonly timber = paintedTimber()
  private readonly leaves = new T.MeshLambertMaterial({
    map: foliage(),
    vertexColors: true,
    alphaTest: 0.48,
    side: T.DoubleSide,
  })
  private readonly rng = random(52)
  private readonly signs = new Map<string, T.Material>()
  private readonly water = new T.MeshLambertMaterial({ map: paving('pool') })
  private readonly surfaces = {
    dust: paving('dust'),
    stone: paving('stone'),
    brick: paving('brick'),
  }
  private readonly ground = new Map<string, T.Material>()
  private readonly glow = new T.MeshBasicMaterial({
    transparent: true,
    map: halo(),
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  private readonly lights = [
    new T.PointLight(0xff913b, 0, 12, 1.6),
    new T.PointLight(0xff913b, 0, 12, 1.6),
  ]
  private readonly models = new Map<string, T.Object3D>()
  private dead = false
  constructor(readonly period: Profile) {
    this.sites = places(period)
    this.grid.position.y = 0.11
    this.grid.visible = false
    this.root.add(this.grid, ...this.lights)
    this.cloth.onBeforeCompile = (shader) => {
      shader.uniforms.time = this.wave
      shader.vertexShader =
        'uniform float time;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
     transformed.z += (1.0-uv.y)*0.17*sin(uv.y*7.0+time*2.6+instanceMatrix[3].x);
     transformed.x += (1.0-uv.y)*0.1*cos(uv.y*5.0+time*2.0);`,
        )
    }
  }
  private cube(color: string, ...args: Parameters<typeof matrix>) {
    this.batches.put('box', () => box, matrix(...args), color, 170, colored)
  }
  private texture(kind: keyof typeof this.surfaces, w: number, d: number) {
    const key = kind + w + ':' + d
    if (!this.ground.has(key)) {
      const map = this.surfaces[kind].clone()
      map.repeat.set(w / 6, d / 6)
      map.needsUpdate = true
      this.ground.set(key, new T.MeshLambertMaterial({ map }))
    }
    return { key, mat: this.ground.get(key)! }
  }
  private path(
    x: number,
    z: number,
    w: number,
    d: number,
    kind: 'stone' | 'dust' = 'stone',
    y = 0.025,
  ) {
    const { key, mat } = this.texture(kind, w, d)
    this.batches.put(key, () => slab, matrix(x, y, z, w, 1, d), tint, Infinity, mat, false)
  }
  private pool(x: number, z: number, w: number, d: number, blocked = true) {
    this.batches.put(
      'water',
      () => slab,
      matrix(x, 0.012, z, w, 1, d),
      tint,
      Infinity,
      this.water,
      false,
    )
    if (blocked) this.walls.add(x, z, w, d, 0.12)
  }
  private sign(name: string, x: number, y: number, z: number, w: number, yaw = 0) {
    let mat = this.signs.get(name)
    if (!mat) {
      mat = new T.MeshBasicMaterial({ map: plaque(name) })
      this.signs.set(name, mat)
    }
    this.batches.put(
      'sign' + name,
      () => new T.PlaneGeometry(),
      matrix(x, y, z, w, w * 0.34, 1, yaw),
      tint,
      118,
      mat,
      false,
    )
  }
  private lantern(x: number, y: number, z: number, size = 1) {
    const body = matrix(x, y, z, 0.59 * size, 0.79 * size, 0.59 * size)
    this.batches.put(
      'lantern-frame',
      lanternFrame,
      matrix(x, y, z, size, size, size),
      tint,
      32,
      undefined,
      false,
    )
    this.batches.put('lantern', () => lanternGeo, body, tint, 32, this.lamps, false)
    this.batches.put('lantern-far', () => farLanternGeo, body, tint, 113, this.lamps, false, 32)
    this.batches.put(
      'glow',
      () => new T.PlaneGeometry(),
      matrix(x, y, z + 0.04, 3.7 * size, 3.7 * size, 1),
      tint,
      100,
      this.glow,
      false,
    )
  }
  private lamp(x: number, z: number) {
    this.batches.put('stand', lamp, matrix(x, 0, z))
    this.lantern(x - 0.84, 3.65, z)
    this.lantern(x + 0.84, 3.65, z)
    this.lanterns.push({ x, z })
    this.walls.add(x, z, 0.35, 0.35, 4.9)
  }
  private flag(x: number, z: number, y = 0, scale = 1) {
    this.cube('#552919', x, y + 3 * scale, z, 0.13, 6 * scale, 0.13)
    this.cube('#d49a43', x, y + 5.6 * scale, z, 2.12 * scale, 0.12, 0.16)
    this.cube('#edba5c', x, y + 6.06 * scale, z, 0.23, 0.42, 0.23)
    this.batches.put(
      'flag',
      () => new T.PlaneGeometry(1, 1, 5, 10),
      matrix(x, y + 3.8 * scale, z + 0.14, 1.83 * scale, 3.52 * scale, 1),
      tint,
      125,
      this.cloth,
    )
    if (!y) this.walls.add(x, z, 0.17, 0.17, 5)
  }
  private plant(x: number, z: number, s = 1, i = Math.floor(this.rng() * 3)) {
    this.batches.lod(
      'tree' + i,
      () => tree(i),
      () => grove(i),
      matrix(x, 0, z, s, s, s, this.rng() * 6.28),
      tint,
      43,
      137,
      undefined,
      this.leaves,
    )
    this.walls.add(x, z, s * 0.44, s * 0.44, 4 * s)
  }
  private house(x: number, z: number, scale = 1, rich = false, levels = 1, yaw = 0, site?: string) {
    this.batches.lod(
      'hall' + levels + rich,
      () => hall(levels, rich),
      () => silhouette(levels, rich),
      matrix(x, 0, z, scale, scale, scale, yaw),
      rich ? tint : ['#f3eadc', '#e7d6bd', '#ffead1', '#eeeef0'][Math.floor(this.rng() * 4)],
      rich ? 47 : 37,
      rich ? 185 : 105,
      site,
      this.timber,
      this.timber,
    )
    const w = (rich ? 19 : 10) * scale,
      d = (rich ? 9 : 7) * scale,
      side = Math.abs(Math.sin(yaw)) > 0.5
    this.walls.add(x, z, side ? d : w, side ? w : d, scale * (rich ? levels * 4.7 + 2 : 4.6))
    if (rich)
      for (const s of both) this.lantern(x + s * 7 * scale, 3 * scale, z + 4.8 * scale, scale)
  }
  // 分段城墙与真门洞共用端点，墙体不会在可通行门道中延伸。
  private wall(x: number, z: number, len: number, side: boolean, inner = false) {
    for (let offset = 0; offset < len - 0.01; offset += 30) {
      const l = Math.min(len - offset, 30),
        a = offset - len / 2 + l / 2
      const px = x + (side ? 0 : a),
        pz = z + (side ? a : 0),
        yaw = side ? turn : 0,
        h = inner ? 5 : 5.8,
        w = inner ? 3.5 : 5
      this.cube(inner ? '#b34b2f' : '#b39672', px, h / 2, pz, l, h, w, yaw)
      this.cube('#706458', px, 0.56, pz, l, 1.11, w + 0.25, yaw)
      this.cube('#5a5148', px, h - 0.06, pz, l, 0.35, w + 0.33, yaw)
      this.cube('#d1b086', px, h + 0.38, pz, l, 0.56, w, yaw)
      for (let i = 1; i < l; i += 2)
        this.cube(
          '#c2a17d',
          px + (side ? 0 : i - l / 2),
          h + 0.95,
          pz + (side ? i - l / 2 : 0),
          1.16,
          0.68,
          w,
          yaw,
        )
      this.walls.add(px, pz, side ? w : l, side ? l : w, h + 1)
    }
  }
  private gate(g: Gate) {
    const { x, z, primary, side, name } = g,
      angle = side ? turn : 0,
      span = primary ? 40 : 23
    const k = primary ? 1 : 0.58,
      h = primary ? 7 : 5.7,
      door = primary ? 4.95 : 4.15
    const at = (u: number, v: number): [number, number] => [x + (side ? v : u), z + (side ? -u : v)]
    const beam = (
      c: string,
      u: number,
      y: number,
      v: number,
      w: number,
      height: number,
      d: number,
    ) => {
      const [a, b] = at(u, v)
      this.cube(c, a, y, b, w, height, d, angle)
    }
    const posts = primary ? [-14, -5.25, 5.25, 14] : [-8.75, -2.8, 2.8, 8.75]
    const gaps = primary
      ? [-15.6, -11.5, -9, -4.8, -3.2, 3.2, 4.8, 9, 11.5, 15.6]
      : [-7, -3.9, -2.1, 2.1, 3.9, 7]
    this.batches.put(
      'passage' + span,
      () => passage(gaps, span, door, h),
      matrix(x, 0, z, 1, 1, 1, angle),
      tint,
      66,
      this.timber,
    )
    const bounds = [-span / 2, ...gaps, span / 2]
    for (let i = 0; i < bounds.length; i += 2) {
      const u = (bounds[i] + bounds[i + 1]) / 2,
        w = bounds[i + 1] - bounds[i],
        [a, b] = at(u, 0)
      const { key, mat } = this.texture('brick', w, door)
      this.batches.put(key, () => box, matrix(a, door / 2, b, w, door, 8.3, angle), tint, 177, mat)
      this.walls.add(a, b, side ? 8.3 : w, side ? w : 8.3, h)
      beam('#826f5d', u, 0.41, 0, w + 0.14, 0.82, 8.6)
      for (const s of both) {
        beam('#8e2516', u + s * (w / 2 - 0.15), door / 2, 0, 0.31, door, 8.56)
        beam('#87311d', u + s * (w / 2 + 0.06), door / 2, 0, 0.14, door, 3.7)
      }
    }
    this.walls.add(x, z, side ? 8.3 : span, side ? span : 8.3, h + 10 * k, door)
    beam('#a93620', 0, (h + door) / 2, 0, span, h - door, 8.4)
    beam('#66301c', 0, door, 0, span, 0.43, 8.8)
    beam('#f6c374', 0, door + 0.31, 0, span, 0.13, 8.55)
    beam('#444449', 0, h - 0.1, 0, span + 0.63, 0.49, 8.9)
    this.batches.lod(
      'gate',
      gatehouse,
      () => silhouette(2, true, true),
      matrix(x, h - 7 * k, z, k, k, k, angle),
      tint,
      72,
      195,
      g.id,
      this.timber,
      this.timber,
    )
    for (const s of both) {
      const [a, b] = at(0, s * 4.56)
      this.sign(
        name,
        a,
        (h + door) / 2 + 0.05,
        b,
        primary ? 5.38 : 4.25,
        angle + (s === 1 ? 0 : Math.PI),
      )
      for (const i of posts) {
        const [u, v] = at(i, s * 4.67)
        this.lantern(u, door - 0.18, v, 1.4)
      }
      const [u, v] = at((span / 2) * s - 1.28 * s, 0)
      this.flag(u, v, h, k)
    }
  }
  private fortifications() {
    const doors = gates(this.period)
    const rampart = (side: boolean, fixed: number, a: number, b: number, inner = false) => {
      const cut = (u: number, v: number) =>
        this.wall(side ? fixed : (u + v) / 2, side ? (u + v) / 2 : fixed, v - u, side, inner)
      let start = a
      for (const g of doors
        .filter((g) => g.side === side && (side ? g.x : g.z) === fixed)
        .sort((u, v) => (side ? u.z - v.z : u.x - v.x))) {
        const c = side ? g.z : g.x,
          r = (side ? g.d : g.w) / 2
        cut(start, c - r)
        start = c + r
      }
      cut(start, b)
    }
    for (const s of both) {
      rampart(false, 360 * s, -400, 400)
      rampart(true, 400 * s, -360, 360)
      rampart(true, s * 128, -360, -90, true)
    }
    rampart(false, -90, -128, 128, true)
    rampart(false, -240, -128, 128, true)
    doors.forEach((g) => this.gate(g))
    for (const s of both) {
      // 南北濠与东西濠在门前断开，石桥保留所有通道。
      this.pool(0, s * 380, 856, 17, false)
      this.pool(s * 420, 0, 17, 742, false)
      for (const side of [false, true]) {
        const end = side ? 371 : 428,
          fixed = (side ? 420 : 380) * s
        const bank = (a: number, b: number) =>
          this.walls.add(
            side ? fixed : (a + b) / 2,
            side ? (a + b) / 2 : fixed,
            side ? 17 : b - a,
            side ? b - a : 17,
            0.12,
          )
        let edge = -end
        for (const gate of doors
          .filter((g) => (side ? g.x === 400 * s : g.z === 360 * s))
          .sort((a, b) => (side ? a.z - b.z : a.x - b.x))) {
          const c = side ? gate.z : gate.x,
            r = gate.primary ? 9.5 : 5.5
          bank(edge, c - r)
          edge = c + r
        }
        bank(edge, end)
      }
      for (const g of doors.filter((g) => (g.side ? g.x === 400 * s : g.z === 360 * s))) {
        const w = g.primary ? 19 : 11,
          x = g.side ? s * 420 : g.x,
          z = g.side ? g.z : s * 380
        this.path(x, z, g.side ? 40 : w, g.side ? w : 40, 'stone', 0.06)
        for (const t of both) {
          const u = x + (g.side ? 0 : (t * w) / 2),
            v = z + (g.side ? (t * w) / 2 : 0)
          this.walls.add(u, v, g.side ? 22 : 0.4, g.side ? 0.4 : 22, 0.96)
          for (const h of [0.23, 0.83])
            this.cube('#efe2bc', u, h, v, 0.42, 0.21, 22, g.side ? turn : 0)
          for (let i = -10; i <= 10; i += 2) {
            const a = u + (g.side ? i : 0),
              b = v + (g.side ? 0 : i)
            this.cube('#ffebc7', a, 0.6, b, 0.48, 1.18, 0.48)
            this.cube('#c8ac83', a, 1.21, b, 0.51, 0.16, 0.51)
          }
        }
      }
    }
  }
  buildGround() {
    this.path(0, 0, 1500, 1500, 'dust', 0)
    for (const x of xs.slice(1, -1)) this.path(x, 0, x === 0 ? 28 : 9, 715, 'dust', 0.015)
    for (const z of zs.slice(1, -1)) this.path(0, z, 794, 9, 'dust', 0.02)
    this.path(0, 60, 17, 680)
    this.path(0, 409, 19, 24)
    for (const s of both) {
      this.path(10 * s, 110, 1, 538, 'stone', 0.04)
      for (let z = -65; z < 349; z += 12) {
        if (zs.some((t) => Math.abs(t - z) < 4)) continue
        this.plant(s * 12.8, z, 0.92 + this.rng() * 0.39)
        this.lamp(s * 9, z + 3)
        if ((z + 65) % 36 === 0) this.flag(s * 10, z - 4)
      }
      for (const z of [369, 392, 405]) this.lamp(7.7 * s, z)
      for (const z of [367, 394])
        this.flag(s * (z === 367 ? 11.8 : 9.2), z, 0, z === 367 ? 1.38 : 1.04)
      for (let i = 0; i < 7; i++) {
        this.plant(
          s * (14 + i * 6),
          391 + this.rng() * 6,
          1.25 + this.rng() * 0.68,
          (i + (s === 1 ? 1 : 0)) % 3,
        )
        this.plant(s * (18 + i * 5), 366 + this.rng() * 4, 1.08 + this.rng() * 0.71, i % 3)
      }
      this.house(34 * s, 354, 1.08, true, 2)
    }
    this.fortifications()
    // 城内引水渠沿街分段，横街和坊门前留桥；以街道走向示意永安、龙首水系。
    for (const s of both) {
      const x = 307.25 * s
      for (let i = 0; i < zs.length - 1; i++) {
        const a = zs[i],
          b = zs[i + 1],
          d = (b - a) / 2 - 9
        for (const z of [a + 5 + d / 2, b - 5 - d / 2]) {
          this.pool(x, z, 3.5, d)
          for (const bank of both) this.cube('#a79a80', x + bank * 1.85, 0.1, z, 0.25, 0.23, d)
        }
        this.path(x, (a + b) / 2, 4.25, 8, 'stone', 0.044)
      }
    }
  }
  private enclosure(site: Site, cross: boolean) {
    const { x, z, w, d } = site
    for (const side of [true, false]) {
      const length = side ? d : w,
        gap = side || cross ? (site.kind === '市' ? 10 : 6) : 0
      for (const s of both) {
        for (const t of both) {
          const l = (length - gap) / 2,
            a = ((length + gap) * t) / 4
          const px = x + (side ? (w * s) / 2 : a),
            pz = z + (side ? a : (d * s) / 2),
            yaw = side ? turn : 0
          this.cube('#ddbe8f', px, 1, pz, l, 2, 0.66, yaw)
          this.cube('#485050', px, 2.04, pz, l, 0.19, 0.95, yaw)
          this.walls.add(px, pz, side ? 0.66 : l, side ? l : 0.66, 2.15)
        }
        if (gap) {
          const px = x + (side ? (s * w) / 2 : 0),
            pz = z + (side ? 0 : (s * d) / 2),
            yaw = side ? turn : 0
          this.cube('#81301e', px, 2.92, pz, gap + 1, 0.4, 1.24, yaw)
          this.cube('#3f4f52', px, 3.24, pz, gap + 2, 0.32, 2, yaw)
          for (const t of both) {
            const a = px + (side ? 0 : (t * gap) / 2),
              b = pz + (side ? (t * gap) / 2 : 0)
            this.cube('#943b22', a, 1.5, b, 0.44, 3, 0.44)
          }
        }
      }
    }
  }
  private ward(w: District) {
    const { x, z, col, row } = w,
      p = this.period,
      cross = col < 3 || col > 6
    this.enclosure(w, cross)
    if (w.name === '兴庆坊') {
      this.house(x, z - 15, 1.42, true, 2, 0, 'xing')
      this.pool(x + 23, z + 13, 21, 18)
      this.house(x - 23, z + 13, 0.95, true)
      this.sign('兴庆宫', x, 4, z - 8, 4)
      for (const s of both) this.plant(x + s * 12, z + 6, 1.2)
      return
    }
    if (w.name === '晋昌坊' && p.palace) {
      this.batches.put(
        'pagoda',
        tower,
        matrix(x, 0, z - 8),
        tint,
        208,
        this.timber,
        true,
        0,
        'cien',
      )
      this.walls.add(x, z - 8, 8, 8, 21)
      for (const s of both) {
        this.house(x + s * 18, z + 8, 0.94, true)
        this.plant(x + s * 9, z - 8)
      }
      return
    }
    const n = Math.floor((w.w - 4) / 24),
      special = (row + col * 5) % 9 === 1
    for (const s of both)
      for (const t of both) {
        for (let i = 0; i < n; i++) {
          const px = x + (t * (w.w / 2 - 2) * (i + 0.5)) / n,
            pz = z + (s * w.d) / 4
          const rich = special && t === 1 && s === -1 && i === 0
          if (!rich && row > 7 && this.rng() > p.residences * 0.31) {
            this.cube('#939447', px, 0.03, pz, 10, 0.08, 8)
            this.plant(px, pz, 0.76)
          } else {
            this.house(
              px,
              pz,
              rich ? 0.7 : 0.82 + this.rng() * 0.28,
              rich,
              rich ? 2 : 1,
              s > 0 ? Math.PI : 0,
            )
            if (rich) this.sign('佛堂', px, 2.14, pz + 3.3, 2.2)
            else this.plant(px + t * 5.8, pz + 2, 0.66 + this.rng() * 0.32)
          }
        }
      }
    if (p.streetTrade && row % 2 === 0) this.shop(x - 9, z + w.d / 2 + 2, 0, (row + col) % 4)
  }
  private shop(x: number, z: number, yaw: number, index: number) {
    const side = Math.abs(Math.sin(yaw)) > 0.5
    const goods = this.period.shops[index % this.period.shops.length]
    this.batches.put(
      'stall' + index,
      () => stall(index, goods),
      matrix(x, 0, z, 1, 1, 1, yaw),
      tint,
      98,
    )
    this.walls.add(x, z, side ? 2 : 4.3, side ? 4.3 : 2, 3.1)
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    this.sign(goods, x + dx * 1.56, 2.54, z + dz * 1.56, 2.6, yaw)
    this.lantern(x + dz * 1.92 + dx, 2.07, z - dx * 1.92 + dz, 0.75)
    this.lanterns.push({ x: x + dx * 2, z: z + dz * 2 })
    if (/饼|食|茶/.test(goods)) this.stoves.push({ x: x - dx * 1.6, z: z - dz * 1.6 })
  }
  private market(m: Site) {
    this.enclosure(m, true)
    this.path(m.x, m.z, 9, 85, 'stone', 0.046)
    this.path(m.x, m.z, 82, 9, 'stone', 0.047)
    for (const s of both)
      for (const t of both) {
        this.house(m.x + s * 25, m.z + t * 25, 1.15, true)
        this.lamp(m.x + s * 4, m.z + t * 5)
        this.flag(m.x + s * 6, m.z + t * 32)
        this.plant(m.x + s * 31, m.z + t * 13)
        for (let i = 0; i < (this.period.id === 'high' ? 5 : 4); i++) {
          const index = (i + (m.x > 0 ? 2 : 0) + (s === 1 ? 1 : 0)) % this.period.shops.length
          this.shop(m.x + s * 6.3, m.z + t * (9 + i * 6), -s * turn, index)
          this.shop(m.x + s * (12 + i * 6), m.z + t * 6.5, t === 1 ? Math.PI : 0, index)
        }
      }
    this.sign(m.name, m.x, 3.01, m.z + 45.1, 2.9)
  }
  private palaces() {
    for (const s of both) {
      for (let x = 28; x < 122; x += 34)
        for (const z of [-117, -148, -184, -210, -282, -317]) {
          this.house(s * x, z, 1.22, true, z < -260 ? 2 : 1)
          this.plant(s * (x - 12), z + 9, 1.06)
        }
      for (let z = -108; z > -295; z -= 13) {
        this.lamp(s * 9, z)
        this.flag(s * 12, z)
      }
      const names =
        s < 0 ? ['太常寺', '大理寺', '御史台', '尚书省'] : ['鸿胪寺', '光禄寺', '太府寺', '秘书省']
      for (const [i, z] of [-117, -148, -184, -210].entries())
        this.sign(names[i], s * 28, 3.26, z + 5.6, 3.7)
    }
    this.house(0, -301, 1.71, true, 2, 0, 'taiji')
    this.sign('太极殿', 0, 5, -293, 5.2)
    this.house(0, -333, 1.32, true)
    if (this.period.palace) {
      this.house(208, -420, 1.85, true, 2, 0, 'daming')
      this.sign('含元殿', 208, 5, -411.5, 5.4)
      this.wall(208, -470, 180, false, true)
      for (const s of both) {
        this.wall(208 + s * 90, -415, 110, true, true)
        for (let z = -405; z >= -455; z -= 24) this.house(208 + s * 49, z, 1.47, true)
        this.flag(208 + s * 12, -397, 0, 1.6)
      }
    }
    this.pool(352, 310, 66, 59)
    for (let x = 320; x <= 384; x += 9) {
      this.plant(x, 278)
      this.plant(x, 346)
    }
    this.house(370, 275, 0.81, true)
  }
  buildDistricts() {
    districts(this.period).forEach((w) => this.ward(w))
    markets.forEach((m) => this.market(m))
    this.palaces()
    this.batches.finish()
  }
  light(light: Light) {
    this.timber.emissiveIntensity = { day: 0, dusk: 0.61, night: 1.12 }[light]
    this.lamps.emissiveIntensity = { day: 0.19, dusk: 1.2, night: 2.15 }[light]
    this.glow.opacity = { day: 0, dusk: 0.6, night: 1 }[light]
    this.glow.visible = light !== 'day'
  }
  update(p: Point, elapsed: number, low: boolean, flags: boolean, yaw: number, aspect: number) {
    this.batches.focus(p, low, yaw, aspect)
    this.wave.value = flags ? elapsed : 0
    this.water.map?.offset.set(elapsed * 0.04, elapsed * 0.011)
    if (this.glow.visible && !low) {
      const dist = (l: Point) => (l.x - p.x) ** 2 + (l.z - p.z) ** 2
      const near = this.lanterns.filter((l) => dist(l) < 289).sort((a, b) => dist(a) - dist(b))
      this.lights.forEach((l, i) => {
        const pos = near[i]
        l.intensity = pos ? 24 : 0
        if (pos) l.position.set(pos.x, 3.6, pos.z)
      })
    } else this.lights.forEach((l) => (l.intensity = 0))
  }
  // GLTF 是可选覆写；以原型占地为碰撞边界。请求完成前若已换代则回收资源。
  async replace(id: string, url: string, scale = 1) {
    const site = this.sites.find((s) => s.id === id)
    if (!site || (site.kind !== '门' && !['taiji', 'cien', 'xing', 'daming'].includes(id)))
      throw new Error('该时期没有可替换的同名主建筑')
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    const { scene } = await new GLTFLoader().loadAsync(url)
    if (this.dead) {
      dispose(scene)
      return
    }
    const prev = this.models.get(id)
    if (prev) dispose(prev)
    const side = site.kind === '门' && site.w < site.d
    const offsets: Record<string, number> = { taiji: -1, daming: -3, cien: -8, xing: -15 }
    scene.scale.setScalar(scale)
    scene.position.set(
      site.x,
      site.kind === '门' ? (Math.max(site.w, site.d) > 25 ? 7 : 5.7) : 0,
      site.z + (offsets[id] ?? 0),
    )
    scene.rotation.y = side ? turn : 0
    this.batches.replace(id)
    this.models.set(id, scene)
    this.root.add(scene)
  }
  dispose() {
    this.dead = true
    dispose(this.root)
  }
}
