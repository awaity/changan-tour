import * as T from 'three'
import { random, TAU } from './geometry'
import { painted } from './textures'

// 图集分区保留边距，避免远处的缩略纹理把彩绘混入纸窗和素木。
const rect = (x: number, y: number, w: number, h: number) => [
  (x + 2) / 1024,
  (1024 - y - h + 2) / 1024,
  (w - 4) / 1024,
  (h - 4) / 1024,
]
export const finish = {
  lattice: rect(0, 512, 256, 512),
  door: rect(256, 512, 256, 512),
  beam: rect(0, 288, 512, 160),
  ashlar: rect(512, 512, 512, 512),
  tile: (row: number) => rect(544 + (row % 4) * 112, 16, 112, 448),
}

function craftAtlas() {
  const rand = random(913)
  return painted(1024, 1024, (c) => {
    const band = (color: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const frame = (color: string, x: number, y: number, w: number, h: number, size: number) => {
      c.strokeStyle = color
      c.lineWidth = size
      c.strokeRect(x, y, w, h)
    }
    const disc = (color: string, x: number, y: number, r: number) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, TAU)
      c.fill()
    }
    band('#fff', 0, 0, 1024, 1024)
    // 绢窗：外框、连续竖棂、分段横枨和素障板。
    const paper = c.createLinearGradient(0, 512, 0, 935)
    paper.addColorStop(0, '#69402c')
    paper.addColorStop(0.34, '#d89b59')
    paper.addColorStop(0.86, '#ffdaa0')
    paper.addColorStop(1, '#a45530')
    c.fillStyle = paper
    c.fillRect(0, 512, 256, 512)
    for (let j = 0; j < 10; j++) {
      const x = 14 + j * 25
      band('#46251e', x - 4, 530, 8, 384)
      band('#ad5737', x - 2, 530, 2, 384)
    }
    for (const y of [569, 610, 747, 876]) {
      band('#3d1d1b', 0, y, 256, 11)
      band('#b26838', 0, y, 256, 2)
    }
    band('#62231b', 0, 911, 256, 113)
    frame('#aa5833', 23, 933, 210, 66, 6)
    frame('#3c211b', 0, 512, 256, 512, 42)
    frame('#d39e56', 12, 524, 232, 488, 3)
    // 门板竖向木纹与铜钉，高光固定在钉头左上方。
    for (let i = 0; i < 8; i++) {
      band(`hsl(${9 + rand() * 3} 63% ${30 + rand() * 5}%)`, 256 + i * 32, 512, 32, 512)
      band('#401e1c', 256 + i * 32, 512, 2, 512)
    }
    for (let j = 0; j < 2300; j++)
      band(
        rand() < 0.5 ? '#310e140f' : '#ffdb9814',
        256 + rand() * 255,
        512 + rand() * 512,
        1,
        rand() * 70,
      )
    frame('#5a231b', 256, 512, 256, 512, 26)
    frame('#c46939', 268, 524, 232, 488, 3)
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 4; i++) {
        const x = 294 + 60 * i,
          y = 552 + j * 70
        disc('#4c1914', x + 2, y + 3, 10)
        disc('#b87930', x, y, 8)
        disc('#ffdf90', x - 2, y - 2, 4)
      }
    // 梁枋青绿地，赭边与团花间隔排列。
    band('#632e21', 0, 288, 512, 160)
    band('#194c4a', 0, 304, 512, 128)
    for (const y of [298, 315, 419, 433]) band('#e3ab62', 0, y, 512, 4)
    for (let i = 0; i < 8; i++) {
      const x = i * 64 + 32
      disc('#5e8780', x, 367, 30)
      disc('#2a514d', x, 367, 26)
      for (let j = 0; j < 8; j++)
        disc(
          j % 2 ? '#c68742' : '#f1cf8a',
          x + Math.cos((j * TAU) / 8) * 16,
          367 + Math.sin((j * TAU) / 8) * 16,
          5,
        )
      disc('#b84726', x, 367, 9)
      disc('#f9d597', x, 367, 4)
    }
    // 每垄瓦独立渐变，筒瓦高光、板瓦阴面以及逐层搭接的暗缝。
    for (let i = 0; i < 4; i++) {
      const x = 544 + i * 112
      for (let j = 0; j < 14; j++) {
        const y = 16 + j * 32,
          g = c.createLinearGradient(x, 0, x + 112, 0)
        for (const [position, value] of [
          [0, 0.65],
          [0.15, 1],
          [0.26, 0.84],
          [0.35, 0.47],
          [0.45, 0.59],
          [0.9, 0.81],
          [1, 0.66],
        ]) {
          const v = ~~(244 * value + rand() * 9)
          g.addColorStop(position, `rgb(${v - 3},${v},${v})`)
        }
        c.fillStyle = g
        c.fillRect(x, y, 112, 32)
        band('#0b141785', x, y, 112, 3)
        band('#c7dfdf76', x, y + 29, 112, 2)
      }
    }
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 8; i++) {
        const x = 512 + i * 64 + (j % 2) * 32,
          y = 512 + j * 32
        if (x + 64 <= 512) continue
        const left = Math.max(512, x),
          w = x + 64 - left
        band(`hsl(33 11% ${57 + rand() * 15}%)`, left, y, w, 32)
        band('#443b3266', left, y, w, 2)
        band('#fffbdd65', left, y + 2, w, 1)
        band('#40393580', left, y, 2, 32)
      }
    for (let i = 0; i < 59000; i++) {
      band(rand() < 0.5 ? '#30180c16' : '#ffe7b51f', rand() * 1024, rand() * 1024, rand() * 3, 1.8)
    }
    band('#fff', 0, 0, 48, 48)
  })
}

// 整栋楼保持单次绘制；窗格直接取贴图亮度作发光遮罩，不为每扇窗布灯。
export function paintedTimber() {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: craftAtlas(),
    emissive: 0xffa34b,
    emissiveIntensity: 0,
  })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float paper = (1.0-step(0.25,vMapUv.x))*(1.0-step(0.5,vMapUv.y));
      totalEmissiveRadiance *= paper * smoothstep(0.09,0.68,diffuseColor.r);
    `,
    )
  }
  return material
}
