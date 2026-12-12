import { chromium, type Page } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const server = await preview({ preview: { host: '127.0.0.1', port: 5310 } })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const errors: string[] = []
const out = 'test-results'
await mkdir(out, { recursive: true })
async function open(mobile: boolean) {
  const p = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1100, height: 700 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  p.setDefaultTimeout(60000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  p.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  await p.goto(server.resolvedUrls!.local[0])
  await p.locator('.timeline').waitFor()
  await p.evaluate(() => document.fonts.ready)
  return p
}
// WebGL 默认在合成后丢弃后缓冲，必须在同一帧的渲染回调之后采样。
async function pixels(p: Page) {
  return p.evaluate(
    () =>
      new Promise<number[]>((resolve) =>
        requestAnimationFrame(() => {
          const sample = document.createElement('canvas')
          sample.width = 60
          sample.height = 40
          const ctx = sample.getContext('2d')!
          ctx.drawImage(document.querySelector('canvas')!, 0, 0, 60, 40)
          resolve([...ctx.getImageData(0, 0, 60, 40).data].filter((_, i) => i % 4 !== 3))
        }),
      ),
  )
}
async function capture(p: Page, file: string) {
  const values = await pixels(p)
  assert.ok(new Set(values).size > 55, `空白画布：${file}`)
  const light = values.reduce((a, b) => a + b, 0) / values.length
  await p.screenshot({ path: `${out}/${file}.png` })
  console.log(file, 'mean RGB', light.toFixed(1))
  return light
}
function click(p: Page, name: string) {
  return p.getByRole('button', { name, exact: true }).first().click()
}
async function checkMoving(p: Page) {
  const before = await pixels(p)
  await pixels(p)
  const after = await pixels(p)
  const changed = before.filter((v, i) => v !== after[i]).length
  console.log('changed channels', changed)
  assert.ok(changed > 5)
}
async function desktop() {
  const p = await open(false)
  const day = await capture(p, 'desktop')
  await checkMoving(p)
  await p.mouse.move(550, 296)
  await p.locator('.history').waitFor()
  assert.match(await p.locator('.history').innerText(), /明德门/)
  await p.mouse.click(550, 296)
  await p.getByRole('dialog').waitFor()
  await click(p, '关闭')
  await click(p, '时辰')
  await click(p, '黄昏')
  await capture(p, 'dusk')
  await click(p, '地点')
  await click(p, '西市')
  await click(p, '时辰')
  await click(p, '夜晚')
  assert.ok((await capture(p, 'market-night')) < day)
  await click(p, '开启声音')
  await p.waitForFunction(() =>
    performance.getEntriesByType('resource').some((e) => e.name.includes('AudioManager')),
  )
  await click(p, '静音')
  await click(p, '初唐')
  await click(p, '地点')
  assert.equal(await p.getByText('大明宫', { exact: true }).count(), 0)
  await click(p, '晚唐')
  await click(p, '地点')
  await click(p, '太极宫')
  await capture(p, 'palace')
  await click(p, '时辰')
  await click(p, '白天')
  await click(p, '盛唐')
  await click(p, '导览')
  await p.locator('.routes button').first().click()
  await click(p, '暂停导览')
  await click(p, '继续导览')
  await click(p, '结束导览')
  await click(p, '视角')
  await click(p, '第一人称')
  await p.waitForFunction(() => document.pointerLockElement !== null)
  await p.keyboard.down('w')
  await p.keyboard.press('Space')
  await checkMoving(p)
  await p.keyboard.up('w')
  await p.evaluate(() => document.exitPointerLock())
  await click(p, '视角')
  await click(p, '第三人称')
  await click(p, '设置')
  await p.getByRole('switch', { name: '行人', exact: true }).uncheck()
  await click(p, '关闭面板')
  await p.close()
}
async function mobile() {
  const p = await open(true)
  await capture(p, 'mobile')
  await checkMoving(p)
  await p.touchscreen.tap(195, 350)
  await p.getByRole('dialog').waitFor()
  await click(p, '关闭')
  await click(p, '漫游工具')
  await click(p, '视角')
  await click(p, '第一人称')
  assert.ok(!(await p.evaluate(() => !!document.pointerLockElement)))
  const session = await p.context().newCDPSession(p)
  const send = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    touchPoints: { x: number; y: number }[],
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const before = await pixels(p)
  await send('touchStart', [{ x: 67, y: 770 }])
  await send('touchMove', [{ x: 67, y: 728 }])
  await pixels(p)
  await send('touchEnd', [])
  await send('touchStart', [{ x: 322, y: 350 }])
  await send('touchMove', [{ x: 245, y: 365 }])
  await send('touchEnd', [])
  const after = await pixels(p)
  assert.ok(before.filter((v, i) => Math.abs(v - after[i]) > 10).length > 500)
  await p.setViewportSize({ width: 844, height: 390 })
  await click(p, '漫游工具')
  await click(p, '导览')
  await capture(p, 'landscape')
  await p.close()
}
async function gestures(mobile: boolean) {
  const p = await open(mobile)
  // 沿首位书生的正常步行区间点选，避免把浮动位置绑定到某个特定帧。
  const candidates = mobile ? [73, 58, 91, 45] : [420, 398, 435, 385]
  for (const x of candidates) {
    if (mobile) await p.touchscreen.tap(x, 486)
    else await p.mouse.click(x, 428)
    if (await p.locator('.dialog small').count()) break
    if (await p.locator('.veil').count()) await click(p, '关闭')
  }
  const dialogue = p.locator('.dialog p')
  assert.ok(await p.locator('.dialog small').count(), '未能点中书生')
  const text = await dialogue.textContent()
  await p.locator('.dialog > button').click()
  assert.notEqual(await dialogue.textContent(), text)
  if (mobile) await p.touchscreen.tap(105, 124)
  else await p.mouse.click(221, 105)
  assert.equal(await p.getByRole('dialog').count(), 0)
  const start = await pixels(p)
  if (mobile) {
    const touch = await p.context().newCDPSession(p)
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { x: 120, y: 400 },
        { x: 270, y: 400 },
      ],
    })
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { x: 58, y: 400 },
        { x: 310, y: 400 },
      ],
    })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await p.mouse.move(550, 375)
    await p.mouse.wheel(0, -370)
  }
  await pixels(p)
  const end = await pixels(p)
  assert.ok(start.filter((v, i) => Math.abs(v - end[i]) > 14).length > 350, '缩放未生效')
  assert.equal(await p.getByRole('dialog').count(), 0)
  console.log(mobile ? 'touch' : 'mouse', 'dialogue and zoom OK')
  await p.close()
}
try {
  if (!process.argv.includes('--input')) {
    if (!process.argv.includes('--mobile')) await desktop()
    await mobile()
  }
  await gestures(true)
  await gestures(false)
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
  await server.close()
}
