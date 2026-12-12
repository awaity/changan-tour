import { random, TAU } from './geometry'
import { painted } from './textures'

// 人脸以鼻梁为中心展开在三条独立色带中；下方留给袍身的团花暗纹。
export function portraitUV(type: number, u: number, y: number) {
  return [
    0.5 + Math.max(-0.49, Math.min(0.49, (u - 0.5) * 2.15)),
    1 - (36 + 222 * type + (1.846 - y) * 755) / 1024,
  ]
}

export function costumeAtlas() {
  return painted(1024, 1024, (c) => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 1024, 1024)
    const ellipse = (x: number, y: number, w: number, h: number, color: string, rot = 0) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, w, h, rot, 0, TAU)
      c.fill()
    }
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate(512, 36 + i * 222)
      c.scale(2, 1)
      const lady = i === 1,
        mature = i === 2
      const skin = c.createRadialGradient(0, 124, 15, 0, 112, 174)
      skin.addColorStop(0, ['#ffdab4', '#ffe2c9', '#f2c39b'][i])
      skin.addColorStop(0.65, ['#e7af87', '#f9c9ac', '#d9a177'][i])
      skin.addColorStop(1, '#ad664d')
      c.fillStyle = skin
      c.fillRect(-256, -3, 512, 221)
      for (const s of [-1, 1]) {
        c.save()
        c.scale(s, 1)
        const blush = c.createRadialGradient(74, 137, 1, 74, 137, 53)
        blush.addColorStop(0, lady ? '#c33e427d' : '#bf563f42')
        blush.addColorStop(1, '#dc503500')
        c.fillStyle = blush
        c.fillRect(19, 83, 111, 111)
        ellipse(61, 104, 39, 12, '#87372b36', -0.06)
        // 眼裂、虹膜及上眼睑分层，眼角比鼻侧略高。
        c.fillStyle = '#fff3dd'
        c.beginPath()
        c.moveTo(27, 113)
        c.quadraticCurveTo(57, 94, 89, 107)
        c.quadraticCurveTo(60, 126, 27, 113)
        c.fill()
        ellipse(56, 110, 10, 8, '#492a23')
        ellipse(56, 110, 5, 6, '#1b1314')
        ellipse(53, 107, 2.4, 2, '#fff')
        c.fillStyle = '#351f1a'
        c.beginPath()
        c.moveTo(25, 114)
        c.quadraticCurveTo(48, 90, 88, 105)
        c.lineTo(97, 101)
        c.quadraticCurveTo(92, 107, 85, 109)
        c.quadraticCurveTo(53, 97, 25, 114)
        c.fill()
        c.fillStyle = '#48312a'
        c.beginPath()
        c.moveTo(20, 86)
        c.quadraticCurveTo(66, lady ? 67 : 72, 105, 87)
        c.quadraticCurveTo(74, 78, 23, lady ? 91 : 94)
        c.fill()
        ellipse(12, 148, 6, 2.4, '#954935', -0.12)
        if (mature) ellipse(24, 164, 29, 5, '#442c23', 0.4)
        c.restore()
      }
      ellipse(0, 142, 8, 4, '#fff1d54f')
      ellipse(0, 171, 35, 5, lady ? '#ac2829' : '#b56651')
      ellipse(0, 170, 36, 1.4, '#743727')
      ellipse(0, 173, 10, 1.4, '#ffdfc47a')
      if (lady) {
        for (const s of [-1, 1]) ellipse(4 * s, 79, 2.5, 5, '#a62c21', s * 0.67)
        ellipse(0, 74, 2.2, 6, '#c83f2a')
      }
      c.restore()
    }
    const rand = random(178)
    c.fillStyle = '#e9ebe8'
    c.fillRect(0, 712, 1024, 312)
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 10; j++) {
        const x = i * 32 + (j % 2) * 16,
          y = 728 + 32 * j
        for (let k = 0; k < 6; k++) {
          const a = (k * TAU) / 6
          ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 2.5, '#ffffffc6', a)
        }
        ellipse(x, y, 2.8, 2.8, '#d0b883')
        c.strokeStyle = '#c5c4b7'
        c.lineWidth = 1
        c.beginPath()
        c.arc(x, y, 14, 0, TAU)
        c.stroke()
      }
    for (let i = 0; i < 44000; i++) {
      c.fillStyle = rand() < 0.5 ? '#512f240c' : '#ffffff15'
      c.fillRect(rand() * 1024, rand() * 970 + 42, 2, 1)
    }
  })
}

export function contactShadow() {
  return painted(64, 64, (c) => {
    const fade = c.createRadialGradient(32, 32, 0, 32, 32, 31)
    fade.addColorStop(0, '#ffffff')
    fade.addColorStop(0.34, '#ffffffa0')
    fade.addColorStop(1, '#ffffff00')
    c.fillStyle = fade
    c.fillRect(0, 0, 64, 64)
  })
}
