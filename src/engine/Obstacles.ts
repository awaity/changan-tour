import type { Point } from '../data/types'

interface Block {
  left: number
  right: number
  near: number
  far: number
  bottom: number
  top: number
}
const cell = (x: number) => Math.floor(x / 20)
const key = (i: number, j: number) => i * 1000 + j
export class Obstacles {
  private cells = new Map<number, Block[]>()
  // 门洞上方的过梁只挡相机；水体边缘则只限制行人。
  add(x: number, z: number, w: number, d: number, top = 4, bottom = 0) {
    const box = { left: x - w / 2, right: x + w / 2, near: z - d / 2, far: z + d / 2, top, bottom }
    for (let i = cell(box.left - 1); i <= cell(box.right + 1); i++)
      for (let j = cell(box.near - 1); j <= cell(box.far + 1); j++) {
        const id = key(i, j)
        if (!this.cells.has(id)) this.cells.set(id, [])
        this.cells.get(id)?.push(box)
      }
  }
  blocked(x: number, z: number, r = 0.36, y = 0) {
    if (Math.abs(x) > 452 || z > 423 || z < -498) return true
    return !!this.cells
      .get(key(cell(x), cell(z)))
      ?.some(
        (b) =>
          y >= b.bottom &&
          y <= b.top &&
          x > b.left - r &&
          x < b.right + r &&
          z > b.near - r &&
          z < b.far + r,
      )
  }
  // 分轴、分步推进，贴墙可滑动；跳跃不改变脚下的通行掩码。
  move(p: Point, dx: number, dz: number) {
    const n = Math.ceil(Math.hypot(dx, dz) / 0.2)
    for (let i = 0; i < n; i++) {
      if (!this.blocked(p.x + dx / n, p.z)) p.x += dx / n
      if (!this.blocked(p.x, p.z + dz / n)) p.z += dz / n
    }
  }
  sight(a: Point, b: Point, from: number, to: number) {
    const len = Math.hypot(a.x - b.x, a.z - b.z, to - from)
    for (let i = 0.1; i < len; i += 0.16) {
      const t = i / len
      if (this.blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 0.12, from + (to - from) * t))
        return Math.max(0, (i - 0.12) / len)
    }
    return 1
  }
}
