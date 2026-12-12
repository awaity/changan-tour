import * as T from 'three'
import { random } from './geometry'

export function painted(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) draw(ctx)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export function paving(kind: 'dust' | 'stone' | 'brick' | 'pool') {
  const rand = random(32)
  return painted(512, 512, (ctx) => {
    ctx.fillStyle = { dust: '#caa772', brick: '#756555', stone: '#938875', pool: '#388f90' }[kind]
    ctx.fillRect(0, 0, 512, 512)
    if (kind === 'brick' || kind === 'stone') {
      const a = kind === 'brick' ? 64 : 128,
        b = a / 2
      for (let j = 0; j < 512 / b; j++)
        for (let i = -1; i < 512 / a; i++) {
          const x = i * a + (j % 2) * b,
            y = j * b,
            l = rand() * 9
          ctx.fillStyle = `hsl(${kind === 'brick' ? 27 : 37}, ${kind === 'brick' ? 21 : 23}%,${(kind === 'brick' ? 59 : 69) + l}%)`
          ctx.fillRect(x + 0.8, y + 0.8, a - 1.6, b - 1.6)
          ctx.fillStyle = '#fff0ce66'
          ctx.fillRect(x + 1, y + 1, a - 3, 1.8)
          ctx.fillStyle = '#51352733'
          ctx.fillRect(x + 1, y + b - 3, a - 2, 2)
        }
    }
    for (let i = 0; i < 21000; i++) {
      ctx.fillStyle = rand() < 0.5 ? '#4d301715' : '#fff1c822'
      ctx.fillRect(rand() * 512, rand() * 512, rand() * (kind === 'pool' ? 48 : 5), rand() * 3)
    }
  })
}
export function plaque(text: string) {
  return painted(512, 174, (ctx) => {
    ctx.fillStyle = '#351f17'
    ctx.fillRect(0, 0, 512, 174)
    ctx.fillStyle = '#1b3231'
    ctx.fillRect(12, 12, 488, 150)
    ctx.lineWidth = 4
    ctx.strokeStyle = '#f2c373'
    ctx.strokeRect(10, 10, 492, 154)
    ctx.lineWidth = 2
    ctx.strokeRect(20, 20, 472, 134)
    ctx.font = 'bold 112px "Ma Shan Zheng", "Noto Serif CJK SC",serif'
    ctx.fillStyle = '#ffdf81'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 92, 438)
  })
}
export function flagTexture() {
  return painted(192, 384, (ctx) => {
    ctx.fillStyle = '#bc3018'
    ctx.fillRect(0, 0, 192, 384)
    ctx.strokeStyle = '#f5b947'
    ctx.lineWidth = 7
    ctx.strokeRect(10, 10, 172, 365)
    ctx.lineWidth = 2
    ctx.strokeRect(18, 18, 156, 348)
    ctx.save()
    ctx.translate(96, 192)
    ctx.scale(1, 1.55)
    ctx.rotate(Math.PI / 4)
    ctx.lineWidth = 4
    ctx.strokeRect(-50, -50, 100, 100)
    ctx.restore()
    ctx.fillStyle = '#ffe68c'
    ctx.font = 'bold 87px serif'
    ctx.fillText('唐', 53, 222)
  })
}
export function halo() {
  return painted(64, 64, (c) => {
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, '#fffacd')
    grad.addColorStop(0.22, '#ff9e38b3')
    grad.addColorStop(1, '#ee541000')
    c.fillStyle = grad
    c.fillRect(0, 0, 64, 64)
  })
}
