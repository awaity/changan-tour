import { distance, pose } from '../data/city'
import type { Events, Point, Route, Trip, Waypoint } from '../data/types'
import type { Obstacles } from './Obstacles'

const at = (x: number, z: number, stop?: string): Waypoint => ({ x, z, stop })
export const routes: Route[] = [
  {
    id: 'south',
    name: '明德入长安',
    path: [at(0, 398, '明德门'), at(0, 342, '朱雀大街'), at(0, 274), at(0, 229, '坊里人家')],
  },
  {
    id: 'palace',
    name: '宫阙朝仪',
    path: [at(0, -58, '朱雀门'), at(0, -135, '皇城'), at(0, -208, '承天门'), at(0, -275, '太极宫')],
  },
  {
    id: 'silk',
    name: '丝路寻珍',
    path: [
      at(-256, 21, '西市南街'),
      at(-256, -37, '西市'),
      at(-256, -40),
      at(-304, -40),
      at(-304, -90, '金光门街'),
    ],
  },
  {
    id: 'brocade',
    name: '东市观锦',
    path: [
      at(256, 18, '东市南街'),
      at(256, -40, '东市'),
      at(304, -40, '东市东街'),
      at(304, -90, '春明门街'),
    ],
  },
]
export class TourGuideManager {
  private route?: Route
  private index = 1
  private progress = 0
  private total = 0
  private wait = 0
  trip: Trip | null = null
  constructor(private events: Events) {}
  start(id: string) {
    const route = routes.find((r) => r.id === id)!
    this.route = route
    this.index = 1
    this.progress = 0
    this.wait = 0
    this.total = route.path.slice(1).reduce((n, p, i) => n + distance(p, route.path[i]), 0)
    const origin = route.path[0]
    this.trip = { id, paused: false, fraction: 0, stop: origin.stop ?? '' }
    this.publish()
    return pose(origin.x, origin.z)
  }
  private publish() {
    this.events.guide(this.trip ? { ...this.trip } : null)
  }
  pause(value: boolean) {
    if (this.trip && value !== this.trip.paused) {
      this.trip.paused = value
      this.publish()
    }
  }
  stop() {
    this.route = undefined
    this.trip = null
    this.publish()
  }
  // 所有路段也要过碰撞检测。若外部模型改变通行边界，留在原位允许退出。
  move(point: Point, dt: number, walls: Obstacles) {
    if (!this.route || !this.trip || this.trip.paused) return
    if (this.wait > 0) {
      this.wait -= dt
      return
    }
    const target = this.route.path[this.index],
      dx = target.x - point.x,
      dz = target.z - point.z
    const len = Math.hypot(dx, dz),
      step = Math.min(dt * 6.8, len),
      yaw = Math.atan2(-dx, -dz)
    if (len > 0.001) {
      const previous = { x: point.x, z: point.z }
      walls.move(point, (dx * step) / len, (dz * step) / len)
      if (step > 0 && distance(point, previous) < step * 0.1) {
        this.pause(true)
        this.events.notify('前路受阻，导览已暂停')
        return
      }
      this.progress += step
      this.trip.fraction = Math.min(1, this.progress / this.total)
    }
    if (distance(point, target) < 0.01) {
      if (target.stop) {
        this.trip.stop = target.stop
        this.wait = 1.6
      }
      if (++this.index === this.route.path.length) {
        this.events.notify(`${this.route.name} · 已抵达终点`)
        this.stop()
        return
      }
    }
    this.publish()
    return yaw
  }
}
