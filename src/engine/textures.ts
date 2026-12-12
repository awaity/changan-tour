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
          if (kind === 'stone') {
            for (let k = 0; k < 13; k++) {
              const p = x + rand() * a,
                q = y + rand() * b
              ctx.fillStyle = rand() < 0.5 ? '#6648260a' : '#fffbea13'
              ctx.beginPath()
              ctx.ellipse(p, q, rand() * 26, rand() * 9, rand() * 0.6, 0, Math.PI * 2)
              ctx.fill()
            }
            if (rand() < 0.4) {
              ctx.beginPath()
              let u = x + rand() * a
              ctx.moveTo(u, y)
              for (let k = 1; k < 8; k++) {
                u += rand() * 10 - 5
                ctx.lineTo(u, y + k * 3)
              }
              ctx.lineWidth = 0.8
              ctx.strokeStyle = '#56453447'
              ctx.stroke()
            }
          }
        }
    }
    for (let i = 0; i < 21000; i++) {
      ctx.fillStyle = rand() < 0.5 ? '#4d301715' : '#fff1c822'
      ctx.fillRect(rand() * 512, rand() * 512, rand() * (kind === 'pool' ? 48 : 5), rand() * 3)
    }
  })
}
// 叶簇 alpha 裁剪，白色角标供同一批次中的树枝、树干采样。
export function foliage() {
  const rand = random(313)
  return painted(256, 256, (c) => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 10, 10)
    for (let i = 0; i < 36; i++) {
      const r = Math.sqrt(rand()) * 86,
        a = rand() * Math.PI * 2,
        x = 128 + r * Math.sin(a),
        y = 128 + r * Math.cos(a)
      c.lineWidth = 1.5
      c.strokeStyle = '#756355'
      c.beginPath()
      c.moveTo(128, 136)
      c.lineTo(x, y)
      c.stroke()
      for (let j = 0; j < 96; j++) {
        const t = rand() * Math.PI * 2,
          s = Math.sqrt(rand()) * 34,
          shade = ~~(154 + rand() * 100)
        c.fillStyle = `rgb(${shade} ${shade} ${shade})`
        c.beginPath()
        c.ellipse(
          x + s * Math.cos(t),
          y + s * Math.sin(t),
          3 + rand() * 6,
          2 + rand() * 2,
          t,
          0,
          Math.PI * 2,
        )
        c.fill()
      }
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
    for (const x of [26, 486])
      for (const y of [26, 148]) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(Math.PI / 4)
        ctx.fillStyle = '#dda658'
        ctx.fillRect(-7, -7, 14, 14)
        ctx.restore()
      }
    ctx.font = 'bold 112px "Ma Shan Zheng", "Noto Serif CJK SC",serif'
    ctx.shadowColor = '#0008'
    ctx.shadowOffsetX = 4
    ctx.shadowOffsetY = 6
    ctx.shadowBlur = 2
    ctx.fillStyle = '#ffdf81'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 92, 438)
  })
}
export function lanternSilk() {
  return painted(256, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#682319')
    g.addColorStop(0.28, '#e73b19')
    g.addColorStop(0.53, '#ff782d')
    g.addColorStop(0.79, '#e13b19')
    g.addColorStop(1, '#71221c')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 128)
    for (let x = 0; x < 256; x += 16) {
      c.fillStyle = '#761510a2'
      c.fillRect(x, 0, 2, 128)
      c.fillStyle = '#fff19e59'
      c.fillRect(x + 2, 0, 1.5, 128)
    }
    for (const y of [23, 27, 99, 103]) {
      c.fillStyle = '#ffd96b'
      c.fillRect(0, y, 256, 1.72)
    }
    c.fillStyle = '#6d1f151e'
    for (let y = 0; y < 128; y += 3) c.fillRect(0, y, 256, 1)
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
