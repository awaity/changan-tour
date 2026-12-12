import * as T from 'three'
import type { Light, Point } from '../data/types'
import { dispose, random, TAU } from './geometry'
import { painted } from './textures'

const palettes = {
  day: ['#3284b4', '#76c4df', '#ffe7b6', '#fff9de', '#9aa8a1', '#718e89', '#fff0d0'],
  dusk: ['#514574', '#e28267', '#ffcf85', '#fff8bd', '#b86c53', '#79535b', '#ffc872'],
  night: ['#08112e', '#162c53', '#496084', '#fff8ce', '#273f65', '#1c3051', '#5b75bc'],
}
// 全景画布的地平线在赤道，山脊按周期函数闭合，天空只跟随相机平移。
function skyTexture(time: Light) {
  const w = 4096,
    h = 2048,
    rand = random(1923)
  return painted(w, h, (c) => {
    const [zenith, high, horizon, sun, far, near, cloud] = palettes[time]
    const g = c.createLinearGradient(0, 390, 0, 1040)
    g.addColorStop(0, zenith)
    g.addColorStop(0.53, high)
    g.addColorStop(1, horizon)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    if (time === 'night')
      for (let i = 0; i < 1600; i++) {
        c.fillStyle = `rgba(255,245,193,${rand() * 0.91})`
        c.fillRect(rand() * w, rand() * 961, 1.6, 1.6)
      }
    const x = 1297,
      y = { day: 795, dusk: 915, night: 788 }[time]
    const glow = c.createRadialGradient(x, y, 28, x, y, 210)
    glow.addColorStop(0, sun + 'b9')
    glow.addColorStop(1, sun + '00')
    c.fillStyle = glow
    c.fillRect(x - 210, y - 210, 420, 420)
    c.fillStyle = sun
    c.beginPath()
    c.arc(x, y, 35, 0, TAU)
    c.fill()
    for (let i = 0; i < 116; i++) {
      const a = rand() * w,
        b = rand() * 470 + 510,
        size = rand() * 90 + 15
      c.globalAlpha = rand() * 0.35 + 0.12
      c.fillStyle = cloud
      c.beginPath()
      for (let j = 0; j < 22; j++) {
        const u = j / 22,
          r = (0.05 + Math.sin(u * Math.PI) * rand()) * size
        c.ellipse(a + u * size * 3, b - r * 0.14, r, 0.22 * r, 0, 0, TAU)
      }
      c.fill()
    }
    c.globalAlpha = 1
    for (let i = 0; i < 3; i++) {
      const grad = c.createLinearGradient(0, 871, 0, 1050)
      grad.addColorStop(0, i === 0 ? far : near)
      grad.addColorStop(1, horizon)
      c.fillStyle = grad
      c.beginPath()
      c.moveTo(0, 1100)
      for (let j = 0; j <= w; j += 2) {
        const v = (j / w) * TAU
        c.lineTo(
          j,
          929 +
            34 * i +
            Math.sin(v * 19 + i * 12) * 19 +
            Math.sin(v * 7 + i) * 23 +
            Math.sin(v * 67) * 6 +
            rand() * 5,
        )
      }
      c.lineTo(w, 1100)
      c.fill()
    }
  })
}

export class Environment {
  readonly root = new T.Group()
  private sun = new T.DirectionalLight(0xffe0a3, 2.05)
  private sky = new T.Mesh(
    new T.SphereGeometry(820, 60, 32),
    new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false }),
  )
  private ambient = new T.HemisphereLight(0xfff6ec, 0xf3cbab, 1.96)
  private birds = new T.BufferGeometry()
  private smoke = new T.BufferGeometry()
  private flight = new T.Mesh(
    this.birds,
    new T.MeshBasicMaterial({ color: '#443d35', side: T.DoubleSide }),
  )
  private vapor = new T.Points(
    this.smoke,
    new T.PointsMaterial({
      map: painted(32, 32, (c) => {
        const g = c.createRadialGradient(16, 16, 0, 16, 16, 16)
        g.addColorStop(0, '#fff5dc')
        g.addColorStop(1, '#ffedcc00')
        c.fillStyle = g
        c.fillRect(0, 0, 32, 32)
      }),
      size: 0.82,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
  )
  private readonly fog = new T.FogExp2(0xffeac3, 0.008)
  private light: Light = 'day'
  private readonly daylight = new T.Vector3()
  constructor(scene: T.Scene) {
    this.sky.renderOrder = -5
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1536, 1536)
    Object.assign(this.sun.shadow.camera, {
      left: -42,
      right: 42,
      top: 42,
      bottom: -42,
      near: 2,
      far: 192,
    })
    this.sun.shadow.normalBias = 0.045
    this.sun.shadow.bias = -0.00032
    this.birds.setAttribute('position', new T.BufferAttribute(new Float32Array(12 * 18), 3))
    this.smoke.setAttribute('position', new T.BufferAttribute(new Float32Array(16 * 28 * 3), 3))
    this.flight.frustumCulled = this.vapor.frustumCulled = false
    this.root.add(this.sun, this.sun.target, this.ambient, this.sky, this.vapor, this.flight)
    scene.add(this.root)
    scene.fog = this.fog
    this.setLight('day')
  }
  setLight(light: Light) {
    this.light = light
    const night = light === 'night',
      day = light === 'day'
    this.sky.material.map?.dispose()
    this.sky.material.map = skyTexture(light)
    this.sky.material.needsUpdate = true
    this.fog.color.set(palettes[light][2])
    this.sun.color.set(night ? '#94cafd' : day ? '#ffedc9' : '#ff9756')
    this.ambient.color.set(night ? '#8cb9ed' : day ? '#e9f3ff' : '#ffd7cf')
    this.ambient.groundColor.set(night ? '#5871b3' : day ? '#e8bea0' : '#ea9774')
    this.sun.intensity = night ? 0.58 : day ? 2.49 : 1.86
    this.ambient.intensity = night ? 0.68 : day ? 1.58 : 1.25
    this.daylight.set(52, day ? 68 : 24, 34)
  }
  update(p: T.Vector3, t: number, stoves: Point[], effects: boolean, low: boolean) {
    this.sky.position.copy(p)
    this.sun.target.position.set(Math.round(p.x), 0, Math.round(p.z))
    this.sun.position.copy(this.sun.target.position).add(this.daylight)
    // 近景保留朱漆与檐下的明暗层次；远景仍需在剔除距离以前融入天际。
    this.fog.density = (low ? 0.013 : 0.0086) * (this.light === 'night' ? 1.45 : 1)
    this.flight.visible = this.vapor.visible = effects
    if (!effects) return
    const attr = this.birds.attributes.position
    for (let i = 0; i < 12; i++) {
      const a = i * 9 + t * 0.071,
        x = p.x + Math.sin(a) * 53,
        z = p.z - Math.cos(a) * 51,
        y = 20 + Math.sin(i * 6.64) * 4
      for (let j = 0; j < 2; j++) {
        const k = i * 6 + j * 3,
          r = j ? 1 : -1,
          h = Math.sin(t * 5 + i) * 0.46
        attr.setXYZ(k, x, y, z)
        attr.setXYZ(k + 1, x + r * 0.87, y + h, z - 0.13)
        attr.setXYZ(k + 2, x + r * 0.28, y + 0.21, z + 0.26)
      }
    }
    attr.needsUpdate = true
    let n = 0
    for (const s of stoves) {
      if (Math.hypot(s.x - p.x, s.z - p.z) > 43 || n >= 16 * 28) continue
      for (let j = 0; j < 28; j++) {
        const y = (j * 0.73 + t * 1.3) % 4.1
        this.smoke.attributes.position.setXYZ(
          n++,
          s.x + 0.18 * y * Math.sin(j + t),
          y + 0.83,
          s.z + 0.2 * y * Math.cos(j),
        )
      }
    }
    this.smoke.setDrawRange(0, n)
    this.smoke.attributes.position.needsUpdate = true
  }
  dispose() {
    this.sun.shadow.dispose()
    dispose(this.root)
  }
}
