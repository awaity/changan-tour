import * as T from 'three'
import { currentName, pose } from '../data/city'
import type { Events, Profile, Settings } from '../data/types'
import type { AudioManager } from './AudioManager'
import { CameraController } from './CameraController'
import { CityBuilder } from './CityBuilder'
import { Environment } from './Environment'
import { InteractionManager } from './InteractionManager'
import { NpcManager } from './NpcManager'
import { periods, TimelineManager } from './TimelineManager'
import { TourGuideManager } from './TourGuideManager'

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
export class SceneManager {
  private readonly renderer: T.WebGLRenderer
  private readonly scene = new T.Scene()
  private readonly resize = new ResizeObserver(() => this.size())
  private environment!: Environment
  private city!: CityBuilder
  private people!: NpcManager
  private interaction!: InteractionManager
  private timeline: TimelineManager
  private audio?: AudioManager
  private soundPending = false
  private disposed = false
  private previous = 0
  private elapsed = 0
  private locationTick = -1
  readonly controller: CameraController
  readonly guide: TourGuideManager
  constructor(
    private canvas: HTMLCanvasElement,
    private settings: Settings,
    private events: Events,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.controller = new CameraController(canvas, events)
    this.guide = new TourGuideManager(events)
    this.timeline = new TimelineManager(periods[settings.era])
    this.resize.observe(canvas)
    this.size()
  }
  async init() {
    this.events.progress(14, '绘制长安天际')
    await frame()
    if (this.disposed) return
    this.environment = new Environment(this.scene)
    this.events.progress(32, '筑城门，通街衢')
    await frame()
    if (this.disposed) return
    this.city = new CityBuilder(this.timeline.current)
    this.city.buildGround()
    this.events.progress(53, '铺陈坊市与宫阙')
    await frame()
    if (this.disposed) return
    this.build(this.city)
    this.events.progress(82, '点亮街灯，迎接行人')
    await frame()
    if (this.disposed) return
    this.tick(performance.now())
    this.renderer.setAnimationLoop(this.tick)
    this.events.progress(100, '长安城开')
  }
  private build(city: CityBuilder) {
    city.buildDistricts()
    this.city = city
    city.light(this.settings.light)
    city.grid.visible = this.settings.grid
    this.people = new NpcManager(city.period, city.walls)
    this.interaction = new InteractionManager(
      this.canvas,
      this.controller,
      city,
      this.people,
      this.events,
    )
    this.interaction.labels = this.settings.labels
    this.scene.add(city.root, this.people.root)
    this.locationTick = -1
  }
  private rebuild = (profile: Profile) => {
    this.guide.stop()
    this.events.select(null)
    const next = new CityBuilder(profile)
    next.buildGround()
    this.interaction.dispose()
    this.people.dispose()
    this.city.dispose()
    this.build(next)
    const p = this.controller.position
    if (next.walls.blocked(p.x, p.z) || (!profile.palace && p.z < -360))
      this.controller.teleport(pose(0, 398))
    this.events.notify(profile.story)
  }
  private size() {
    const width = this.canvas.clientWidth,
      height = this.canvas.clientHeight,
      aspect = width / height
    if (!width || !height) return
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.settings.low ? 1 : 1.7))
    this.renderer.setSize(width, height, false)
    this.renderer.shadowMap.enabled = !this.settings.low
    const camera = this.controller.camera
    camera.aspect = aspect
    camera.fov = aspect < 0.8 ? 72 : 58
    camera.updateProjectionMatrix()
  }
  apply(s: Settings, touch: boolean) {
    const before = this.settings
    this.settings = { ...s }
    if (s.era !== before.era) this.timeline.change(s.era, this.rebuild)
    if (s.low !== before.low) this.size()
    this.controller.setMode(s.mode, touch)
    if (s.light !== before.light) {
      this.environment.setLight(s.light)
      this.city.light(s.light)
    }
    this.city.grid.visible = s.grid
    this.interaction.labels = s.labels
    if (!s.labels) this.interaction.clear()
    if (!s.muted && !this.audio && !this.soundPending) {
      this.soundPending = true
      void import('./AudioManager')
        .then(({ AudioManager }) => {
          if (this.disposed) return
          this.audio = new AudioManager()
          this.audio.configure(this.settings)
        })
        .catch(() => this.events.notify('音频未能加载'))
        .finally(() => (this.soundPending = false))
    }
    this.audio?.configure(s)
  }
  travel(id: string) {
    const to = this.city.sites.find((s) => s.id === id)?.arrival
    if (to) {
      this.guide.stop()
      this.controller.teleport(to)
      this.interaction.clear()
      this.locationTick = -1
    }
  }
  tour(id: string) {
    this.controller.teleport(this.guide.start(id))
    this.locationTick = -1
  }
  replaceModel(id: string, url: string, scale?: number) {
    return this.city.replace(id, url, scale)
  }
  private tick = (now: number) => {
    if (this.disposed) return
    const dt = Math.max(0, Math.min(0.09, (now - this.previous) / 1000))
    this.previous = now
    this.elapsed += dt
    const c = this.controller,
      s = this.settings
    const moving = c.update(dt, this.city.walls, this.guide),
      p = c.position
    this.people.update(dt, p, c.height, c.heading, c.phase, s.mode === 'third', s.people, s.low)
    this.environment.update(c.camera.position, this.elapsed, this.city.stoves, s.effects, s.low)
    this.city.update(p, this.elapsed, s.low, s.flags, p.yaw, c.camera.aspect)
    this.audio?.update(p, moving, s)
    if (this.elapsed - this.locationTick >= 0.1) {
      this.events.locate({ ...p }, currentName(p, this.city.sites))
      this.locationTick = this.elapsed
    }
    this.renderer.render(this.scene, c.camera)
  }
  dispose() {
    this.disposed = true
    this.renderer.setAnimationLoop(null)
    this.resize.disconnect()
    this.audio?.dispose()
    this.controller.dispose()
    this.interaction?.dispose()
    this.city?.dispose()
    this.environment?.dispose()
    this.people?.dispose()
    this.renderer.dispose()
  }
}
