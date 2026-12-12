import * as T from 'three'
import type { Point } from '../data/types'

export const TAU = Math.PI * 2
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const box = new T.BoxGeometry()
const rock = new T.DodecahedronGeometry(0.5)
const tube = new T.CylinderGeometry(0.5, 0.5, 1, 8)
const temp = new T.Object3D()
export function matrix(
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1,
  yaw = 0,
  tilt = 0,
  roll = 0,
) {
  temp.position.set(x, y, z)
  temp.rotation.set(tilt, yaw, roll, 'YXZ')
  temp.scale.set(w, h, d)
  temp.updateMatrix()
  return temp.matrix.clone()
}
// 一个原型内烘焙构件的变换和顶点色，重复的整栋建筑再做实例化。
export class Model {
  private pos: number[] = []
  private rgb: number[] = []
  private normals: number[] = []
  private index: number[] = []
  add(g: T.BufferGeometry, color: string, m: T.Matrix4) {
    const { position, normal } = g.attributes
    const offset = this.pos.length / 3,
      c = new T.Color(color),
      v = new T.Vector3(),
      n = new T.Matrix3().getNormalMatrix(m)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(m)
      this.pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, i).applyNormalMatrix(n)
      this.normals.push(v.x, v.y, v.z)
      this.rgb.push(c.r, c.g, c.b)
    }
    for (let i = 0; i < (g.index?.count ?? position.count); i++)
      this.index.push(offset + (g.index?.getX(i) ?? i))
  }
  block(c: string, ...args: Parameters<typeof matrix>) {
    this.add(box, c, matrix(...args))
  }
  round(c: string, ...args: Parameters<typeof matrix>) {
    this.add(rock, c, matrix(...args))
  }
  post(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d = w,
    ratio = 1,
    sides = 8,
  ) {
    this.add(
      ratio === 1 && sides === 8 ? tube : new T.CylinderGeometry(ratio * 0.5, 0.5, 1, sides),
      c,
      matrix(x, y, z, w, h, d),
    )
  }
  beam(c: string, r: number, a: number[], b: number[]) {
    const start = new T.Vector3().fromArray(a),
      end = new T.Vector3().fromArray(b),
      dir = end.clone().sub(start)
    const rot = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      dir.clone().normalize(),
    )
    this.add(
      tube,
      c,
      new T.Matrix4().compose(start.lerp(end, 0.5), rot, new T.Vector3(r, dir.length(), r)),
    )
  }
  quad(c: string, a: number[], b: number[], d: number[], e: number[]) {
    const i = this.pos.length / 3,
      color = new T.Color(c)
    const origin = new T.Vector3().fromArray(a)
    const n = new T.Vector3()
      .fromArray(b)
      .sub(origin)
      .cross(new T.Vector3().fromArray(e).sub(origin))
      .normalize()
    for (const p of [a, b, d, e]) {
      this.pos.push(...p)
      this.normals.push(n.x, n.y, n.z)
      this.rgb.push(color.r, color.g, color.b)
    }
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setIndex(this.index)
    return g
  }
}

interface Instance extends Point {
  m: T.Matrix4
  tint: T.Color
  site?: string
}
interface Batch {
  geometry: T.BufferGeometry
  material: T.Material
  items: Instance[]
  reach: number
  mesh?: T.InstancedMesh
  shadow: boolean
  minimum: number
}
export class Batches {
  readonly root = new T.Group()
  private readonly palette = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  private batches = new Map<string, Batch>()
  private last = { x: Infinity, z: Infinity, low: false, yaw: 0, aspect: 1 }
  private replaced = new Set<string>()
  put(
    id: string,
    create: () => T.BufferGeometry,
    m: T.Matrix4,
    tint = '#ffffff',
    reach = 130,
    material: T.Material = this.palette,
    shadow = true,
    minimum = 0,
    site?: string,
  ) {
    if (!this.batches.has(id))
      this.batches.set(id, { geometry: create(), material, items: [], reach, shadow, minimum })
    this.batches
      .get(id)
      ?.items.push({ m, x: m.elements[12], z: m.elements[14], tint: new T.Color(tint), site })
  }
  lod(
    id: string,
    detail: () => T.BufferGeometry,
    simple: () => T.BufferGeometry,
    m: T.Matrix4,
    tint: string,
    cut: number,
    reach: number,
    site?: string,
  ) {
    this.put(id, detail, m, tint, cut, this.palette, true, 0, site)
    this.put(id + '-far', simple, m, tint, reach, this.palette, false, cut, site)
  }
  replace(site: string) {
    this.replaced.add(site)
    this.last.x = Infinity
  }
  finish() {
    for (const b of this.batches.values()) {
      const mesh = new T.InstancedMesh(b.geometry, b.material, b.items.length)
      mesh.castShadow = b.shadow
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      b.mesh = mesh
      this.root.add(mesh)
    }
  }
  // 只在跨过一段街巷后刷新 GPU 实例列表，不逐帧遍历全城。
  focus(p: Point, low: boolean, yaw = 0, aspect = 1.78) {
    if (
      Math.hypot(this.last.x - p.x, this.last.z - p.z) < 5 &&
      low === this.last.low &&
      Math.abs(yaw - this.last.yaw) < 0.2 &&
      aspect === this.last.aspect
    )
      return
    this.last = { x: p.x, z: p.z, low, yaw, aspect }
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw),
      k = Math.cos(Math.atan(aspect * 0.7) + 0.28)
    for (const b of this.batches.values()) {
      const mesh = b.mesh
      if (!mesh) continue
      let n = 0
      const factor = low ? 0.72 : 1,
        limit = (b.reach * factor) ** 2,
        min = (b.minimum * factor) ** 2
      for (const v of b.items) {
        const dx = p.x - v.x,
          dz = p.z - v.z,
          dist = dx * dx + dz * dz
        if (dist > limit || dist < min || (v.site && this.replaced.has(v.site))) continue
        // 仅裁掉远端实例，留出相机后退、斜视及日影的余量。
        if (
          dist > 48 ** 2 &&
          Number.isFinite(limit) &&
          dx * sin + dz * cos + 22 < k * Math.sqrt(dist)
        )
          continue
        mesh.setMatrixAt(n, v.m)
        mesh.setColorAt(n, v.tint)
        n++
      }
      mesh.count = n
      mesh.visible = n > 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
export function dispose(root: T.Object3D) {
  const assets = new Set<T.Material | T.Texture | T.BufferGeometry>()
  root.traverse((node) => {
    if (node instanceof T.InstancedMesh) node.dispose()
    if (
      node instanceof T.Mesh ||
      node instanceof T.Line ||
      node instanceof T.Points ||
      node instanceof T.Sprite
    ) {
      if (!(node instanceof T.Sprite)) assets.add(node.geometry)
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
        assets.add(mat)
        for (const v of Object.values(mat)) if (v instanceof T.Texture) assets.add(v)
      }
    }
  })
  assets.forEach((a) => a.dispose())
  root.removeFromParent()
}
