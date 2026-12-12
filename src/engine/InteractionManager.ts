import * as T from 'three'
import type { CameraController } from './CameraController'
import type { NpcManager } from './NpcManager'
import type { CityBuilder } from './CityBuilder'
import type { Events, Selection, Site } from '../data/types'

export class InteractionManager {
  private readonly listeners = new AbortController()
  private down?: { x: number; y: number; id: number }
  private readonly ray = new T.Raycaster()
  labels = true
  private hovered?: Site
  constructor(
    private canvas: HTMLCanvasElement,
    private controller: CameraController,
    private city: CityBuilder,
    private npcs: NpcManager,
    private events: Events,
  ) {
    const { signal } = this.listeners
    // 触屏抬起时已按指针拾取，阻止兼容鼠标点击穿透到刚打开的 Vue 弹窗。
    canvas.addEventListener(
      'touchend',
      (e) => {
        if (e.cancelable) e.preventDefault()
      },
      { passive: false, signal },
    )
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        this.down =
          e.button === 0 && e.isPrimary
            ? { x: e.clientX, y: e.clientY, id: e.pointerId }
            : undefined
        this.clear()
      },
      { signal },
    )
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (e.buttons || e.pointerType === 'touch' || controller.locked || !this.labels) return
        const sel = this.pick(e)
        canvas.style.cursor = sel ? 'pointer' : 'grab'
        const site = sel?.type === 'site' ? sel.value : undefined
        if (site !== this.hovered) {
          this.hovered = site
          events.hover(site ?? null)
        }
      },
      { signal },
    )
    canvas.addEventListener('pointerleave', () => this.clear(), { signal })
    canvas.addEventListener(
      'pointerup',
      (e) => {
        const d = this.down
        this.down = undefined
        if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) return
        const sel = this.pick(e)
        if (sel) this.controller.unlock()
        else if (e.pointerType === 'mouse') this.controller.lock()
        this.events.select(sel)
      },
      { signal },
    )
  }
  private pick(e: PointerEvent): Selection | null {
    const rect = this.canvas.getBoundingClientRect(),
      camera = this.controller.camera
    const coords = this.controller.locked
      ? new T.Vector2()
      : new T.Vector2(
          ((e.clientX - rect.x) * 2) / rect.width - 1,
          1 - ((e.clientY - rect.y) * 2) / rect.height,
        )
    this.ray.setFromCamera(coords, camera)
    const target = new T.Vector3(),
      box = new T.Box3(),
      ray = this.ray.ray
    let limit = 36,
      selected: Selection | null = null
    const hit = (x: number, z: number, w: number, h: number, d: number) => {
      box.min.set(x - w / 2, 0, z - d / 2)
      box.max.set(x + w / 2, h, z + d / 2)
      return ray.intersectBox(box, target) ? ray.origin.distanceTo(target) : Infinity
    }
    // 对约束盒拾取，不对全城所有三角形逐一求交。移动端稍宽松。
    for (const npc of this.npcs.near) {
      const r = e.pointerType === 'touch' ? 1.08 : 0.82,
        dist = hit(npc.x, npc.z, r, 2.16, r)
      if (
        dist < limit &&
        this.city.walls.sight(camera.position, npc, camera.position.y, 1.42) === 1
      ) {
        selected = { type: 'person', value: npc }
        limit = dist
      }
    }
    if (!this.labels || selected) return selected
    limit = 88
    for (const s of this.city.sites) {
      // 路面只在近处生效，避免远处的朱雀街抢占门楼和行人的指针。
      if (s.kind === '街' && (selected || ray.direction.y > -0.14)) continue
      const broad = s.kind === '坊' || s.kind === '市' || s.kind === '宫'
      const dist = hit(s.x, s.z, s.w, s.kind === '坊' ? 5 : s.height, s.d)
      if (dist >= limit || (broad && box.containsPoint(ray.origin) && ray.direction.y > 0.04))
        continue
      if (broad && selected?.type === 'site' && selected.value.kind === '门') continue
      selected = { type: 'site', value: s }
      limit = dist
    }
    return selected
  }
  clear() {
    this.hovered = undefined
    this.events.hover(null)
    this.canvas.style.cursor = 'grab'
  }
  dispose() {
    this.listeners.abort()
    this.clear()
  }
}
