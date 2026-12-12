import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import { distance, pose } from '../data/city'
import type { Events, Mode, Pose } from '../data/types'
import type { TourGuideManager } from './TourGuideManager'
import type { Obstacles } from './Obstacles'

export class CameraController {
  readonly camera = new T.PerspectiveCamera(54, 1, 0.08, 1100)
  // 轨道相机独立计算用户期望的距离，显示相机再沿视线回缩，离墙后自动复位。
  private readonly rig = this.camera.clone()
  private orbit: OrbitControls
  private pointer: PointerLockControls
  private keys = new Set<string>()
  private drag?: { id: number; x: number; y: number }
  private readonly listeners = new AbortController()
  private readonly axis = new T.Vector2()
  mode: Mode = 'third'
  position = pose(0, 398)
  heading = 0
  phase = 0
  height = 0
  private velocity = 0
  private walked = 0
  private zoom = 7.1
  constructor(
    private canvas: HTMLCanvasElement,
    events: Events,
  ) {
    this.camera.rotation.order = 'YXZ'
    this.orbit = new OrbitControls(this.rig, canvas)
    this.orbit.enablePan = false
    this.orbit.minDistance = 2.8
    this.orbit.maxDistance = 38
    this.orbit.minPolarAngle = 0.19
    this.orbit.maxPolarAngle = Math.PI / 2 + 0.24
    this.pointer = new PointerLockControls(this.camera, canvas)
    this.pointer.addEventListener('lock', () => events.locked(true))
    this.pointer.addEventListener('unlock', () => events.locked(false))
    const { signal } = this.listeners
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return
        this.keys.add(e.code)
        if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault()
          if (!e.repeat) this.jump()
        }
      },
      { signal },
    )
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), { signal })
    window.addEventListener('blur', () => this.clear(), { signal })
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (this.mode === 'first' && !this.locked) {
          this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
          canvas.setPointerCapture(e.pointerId)
        }
      },
      { signal },
    )
    canvas.addEventListener(
      'pointermove',
      (e) => {
        const drag = this.drag
        if (!drag || drag.id !== e.pointerId || this.locked) return
        this.camera.rotation.y -= (e.clientX - drag.x) * 0.005
        this.camera.rotation.x = T.MathUtils.clamp(
          this.camera.rotation.x - (e.clientY - drag.y) * 0.005,
          -1.41,
          1.41,
        )
        drag.x = e.clientX
        drag.y = e.clientY
      },
      { signal },
    )
    for (const event of ['pointerup', 'pointercancel'])
      canvas.addEventListener(event, () => (this.drag = undefined), { signal })
    this.teleport(this.position)
  }
  get locked() {
    return document.pointerLockElement === this.canvas
  }
  clear() {
    this.keys.clear()
    this.drag = undefined
    this.axis.set(0, 0)
  }
  lock() {
    if (
      !this.locked &&
      this.mode === 'first' &&
      typeof this.canvas.requestPointerLock === 'function'
    )
      this.pointer.lock()
  }
  unlock() {
    if (this.locked) this.pointer.unlock()
  }
  jump() {
    if (this.height === 0) this.velocity = 5.4
  }
  joystick(x: number, y: number) {
    this.axis.set(x, y).clampLength(0, 1)
  }
  setMode(mode: Mode, touch: boolean) {
    if (mode === this.mode) return
    this.mode = mode
    this.orbit.enabled = mode === 'third'
    if (mode === 'first') {
      this.zoom = this.orbit.getDistance()
      this.camera.rotation.set(0, this.position.yaw, 0, 'YXZ')
      if (!touch) this.lock()
    } else {
      this.unlock()
      this.face(this.position.yaw)
    }
  }
  private face(yaw: number) {
    if (this.mode === 'first') this.camera.rotation.set(0, yaw, 0, 'YXZ')
    else {
      this.rig.position
        .set(Math.sin(yaw) * this.zoom, -0.08, Math.cos(yaw) * this.zoom)
        .add(this.orbit.target)
      this.orbit.update()
    }
  }
  teleport(to: Pose) {
    this.position = { ...to }
    this.heading = to.yaw
    this.height = this.velocity = 0
    this.clear()
    this.zoom = 7.6
    this.orbit.target.set(to.x, 2.86, to.z)
    this.face(to.yaw)
  }
  update(dt: number, walls: Obstacles, guide: TourGuideManager) {
    const p = this.position,
      prev = { ...p },
      down = (k: string) => Number(this.keys.has(k))
    const input = new T.Vector2(
      down('KeyD') - down('KeyA') + this.axis.x,
      down('KeyW') - down('KeyS') - this.axis.y,
    ).clampLength(0, 1)
    if (input.lengthSq() > 0.001 && guide.trip) guide.pause(true)
    const yaw = guide.move(p, dt, walls)
    if (yaw !== undefined) {
      const diff = yaw - p.yaw
      this.face(p.yaw + Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(dt * 9, 1))
    }
    p.yaw = this.mode === 'third' ? this.orbit.getAzimuthalAngle() : this.camera.rotation.y
    if (!guide.trip) {
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw),
        speed = dt * (down('ShiftLeft') ? 11 : 5.3)
      walls.move(p, (input.x * c - input.y * s) * speed, (-input.x * s - input.y * c) * speed)
    }
    const delta = distance(p, prev)
    if (delta > 0) {
      this.heading = Math.atan2(prev.x - p.x, prev.z - p.z)
      this.walked += delta * 2.18
    }
    this.phase = delta > 0 ? this.walked : 0
    this.velocity -= dt * 12
    this.height = Math.max(0, this.height + this.velocity * dt)
    if (this.height === 0) this.velocity = 0
    if (this.mode === 'third') {
      // 拉近时从城楼视线过渡到人物胸口，避免近景只看得到帽顶。
      const eye = 1.13 + 1.73 * T.MathUtils.smoothstep(this.orbit.getDistance(), 2.8, 7.6)
      const target = new T.Vector3(p.x, eye + this.height, p.z)
      this.rig.position.sub(this.orbit.target).add(target)
      this.orbit.target.copy(target)
      this.orbit.update()
      this.rig.position.y = Math.max(0.53, this.rig.position.y)
      const ratio = walls.sight(p, this.rig.position, target.y, this.rig.position.y)
      const aim = new T.Vector3(p.x, this.height + Math.min(eye, 1.41 + ratio * 2.35), p.z)
      this.camera.position.copy(aim).lerp(this.rig.position, Math.max(0.01, ratio))
      this.camera.lookAt(aim)
    } else this.camera.position.set(p.x, 1.68 + this.height, p.z)
    this.camera.updateMatrixWorld()
    return delta > 0 && this.height === 0
  }
  dispose() {
    this.unlock()
    this.orbit.dispose()
    this.pointer.dispose()
    this.listeners.abort()
  }
}
