import type { Settings, Point } from '../data/types'
import { markets, distance } from '../data/city'

// 首次主动开启声音才构建音频图。五声音阶拨弦、砂石脚步与人声共振峰均本地合成。
export class AudioManager {
  private context = new AudioContext()
  private master = this.context.createGain()
  private noise = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate)
  private beat = 0
  private lastNote = 0
  private lastStep = 0
  private lastVoice = 0
  constructor() {
    this.master.connect(this.context.destination)
    const buffer = this.noise.getChannelData(0)
    for (let i = 0; i < buffer.length; i++) buffer[i] = Math.random() * 2 - 1
  }
  configure(settings: Settings) {
    if (this.context.state === 'suspended' && !settings.muted) void this.context.resume()
    this.master.gain.setTargetAtTime(
      settings.muted ? 0 : settings.volume,
      this.context.currentTime,
      0.032,
    )
  }
  private sound(
    pitch: number,
    duration: number,
    volume: number,
    type: OscillatorType | 'noise',
    frequency = 1200,
  ) {
    const c = this.context,
      t = c.currentTime,
      env = c.createGain(),
      filter = c.createBiquadFilter()
    const src = type === 'noise' ? c.createBufferSource() : c.createOscillator()
    if (src instanceof OscillatorNode) {
      src.type = type === 'noise' ? 'sine' : type
      src.frequency.value = pitch
      src.frequency.exponentialRampToValueAtTime(
        pitch * (type === 'sawtooth' ? 0.82 : 0.996),
        t + duration,
      )
    } else src.buffer = this.noise
    filter.type = type === 'sawtooth' ? 'bandpass' : 'lowpass'
    filter.frequency.value = frequency
    src.connect(filter).connect(env).connect(this.master)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(volume, t + 0.016)
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.start(t)
    src.stop(t + duration + 0.01)
  }
  update(p: Point, moving: boolean, s: Settings) {
    if (s.muted) return
    const t = this.context.currentTime
    if (s.music && t > this.lastNote) {
      const note = [0, 7, 12, 14, 16, 14, 12, 7, 9, 7, 4, 2, 4, 7, 2, 0][this.beat++ % 16]
      const f = 196 * Math.pow(2, note / 12)
      this.sound(f, 2.34, 0.158, 'triangle')
      this.sound(f * 2, 0.49, 0.045, 'sine')
      this.sound(f * 3.003, 0.33, 0.027, 'sine')
      if (this.beat % 4 === 1) this.sound(98, 3, 0.1, 'sine')
      this.lastNote = t + (this.beat % 4 === 0 ? 1.35 : 0.56)
    }
    if (moving && s.steps && t > this.lastStep) {
      this.sound(0, 0.19, 0.39, 'noise', 640)
      this.sound(103, 0.09, 0.092, 'sine')
      this.lastStep = t + 0.34
    }
    if (s.crowd && t > this.lastVoice && markets.some((m) => distance(p, m) < 52)) {
      for (let i = 0; i < 4; i++)
        this.sound(
          108 + Math.random() * 190,
          0.25 + Math.random() * 0.55,
          0.038,
          'sawtooth',
          360 + Math.random() * 1200,
        )
      this.sound(0, 0.7, 0.075, 'noise', 1350)
      this.lastVoice = t + 0.09 + Math.random() * 0.14
    }
  }
  dispose() {
    void this.context.close()
  }
}
