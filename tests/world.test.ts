import { test } from 'node:test'
import assert from 'node:assert/strict'
import { InstancedMesh, Matrix4 } from 'three'
import { CityBuilder } from '../src/engine/CityBuilder'
import { NpcManager } from '../src/engine/NpcManager'
import { gatehouse, hall, silhouette, tower } from '../src/engine/architecture'
import { figure } from '../src/engine/figures'
import { periods } from '../src/engine/TimelineManager'
import { routes, TourGuideManager } from '../src/engine/TourGuideManager'
import { currentName, distance, pose, gates, districts } from '../src/data/city'
import type { Events } from '../src/data/types'

// Node 无画布；仅替换纹理绘制表面，运行与浏览器完全一致的布局及碰撞代码。
Object.defineProperty(globalThis, 'document', {
  value: { createElement: () => ({ getContext: () => null }) },
})
const noop = () => {}
const events: Events = {
  guide: noop,
  hover: noop,
  select: noop,
  locked: noop,
  progress: noop,
  locate: noop,
  notify: noop,
}
test('近景人物与楼阁 · 图集没有缺失或越界的 UV，模型数据有效', () => {
  for (const g of [
    gatehouse(),
    hall(2, true),
    hall(),
    silhouette(2, true, true),
    silhouette(2, true),
    silhouette(1, false),
    tower(),
    ...Array.from({ length: 7 }, (_, i) => figure(i - 1)),
  ]) {
    const { position, uv, normal } = g.attributes
    assert.equal(uv.count, position.count)
    assert.equal(normal.count, position.count)
    assert.ok(uv.array.every((v) => v >= 0 && v <= 1))
    assert.ok(uv.array.some((v) => v > 0.25 && v < 0.75))
    assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
    g.dispose()
  }
})
test('行人分级 · 高低配切换无重影，第一人称隐藏主角', () => {
  const city = new CityBuilder(periods.high)
  city.buildGround()
  city.buildDistricts()
  const people = new NpcManager(periods.high, city.walls)
  const p = pose(0, 398)
  for (const low of [false, true, false]) {
    people.update(0, p, 0, 0, 0, true, true, low)
    const visible = people.root.children.filter(
      (o): o is InstancedMesh => o instanceof InstancedMesh && !!o.name && o.visible,
    )
    const count = (part: string) => visible.find((mesh) => mesh.name === part)?.count ?? 0
    assert.equal(count('hero'), 1)
    assert.equal(
      visible.reduce((n, m) => n + m.count, 0),
      5 * (people.near.length + 1),
    )
    assert.ok(count('man') + count('woman') > 0)
    assert.ok(count('书生') > 0)
  }
  people.update(0, p, 0, 0, 0, false, false, false)
  assert.ok(people.root.children.every((m) => !(m instanceof InstancedMesh) || m.count === 0))
  people.dispose()
  city.dispose()
})
for (const era of Object.values(periods)) {
  const city = new CityBuilder(era)
  city.buildGround()
  city.buildDistricts()
  const people = new NpcManager(era, city.walls)
  test(era.title + ' · 坊数、可通行落点、城门和城墙', () => {
    assert.equal(districts(era).length, 108)
    assert.equal(new Set(districts(era).map((w) => w.name)).size, 108)
    assert.equal(new Set(city.sites.map((s) => s.id)).size, city.sites.length)
    const blocked = city.sites
      .filter((s) => s.arrival && city.walls.blocked(s.arrival.x, s.arrival.z))
      .map((s) => s.name)
    assert.deepEqual(blocked, [])
    for (const site of city.sites) {
      if (site.arrival) assert.equal(currentName(site.arrival, city.sites), site.name)
    }
    for (const g of gates(era)) {
      for (let i = -5; i <= 5; i += 0.25)
        assert.ok(!city.walls.blocked(g.x + (g.side ? i : 0), g.z + (g.side ? 0 : i)), g.name)
    }
    const p = pose(18, 369)
    city.walls.move(p, 0, -20)
    assert.ok(p.z > 362)
    const middle = pose(0, 401)
    city.walls.move(middle, 0, -120)
    assert.ok(middle.z < 300)
    assert.ok(city.walls.blocked(0, -301))
    assert.ok(city.walls.blocked(20, 380))
    assert.ok(!city.walls.blocked(0, 380))
  })
  test(era.title + ' · 全程导览，含暂停与恢复', () => {
    for (const r of routes) {
      const guide = new TourGuideManager(events),
        p = guide.start(r.id)
      const from = { ...p }
      guide.pause(true)
      guide.move(p, 0.1, city.walls)
      assert.deepEqual(p, from)
      guide.pause(false)
      for (let i = 0; i < 2300 && guide.trip; i++) guide.move(p, 0.05, city.walls)
      assert.ok(distance(p, r.path.at(-1)!) < 0.1, `${r.name}停在 ${p.x}, ${p.z}`)
      assert.equal(guide.trip, null)
    }
  })
  test(era.title + ' · 行人动画、对话与低配开关', () => {
    assert.ok(people.walkers.length > 200)
    assert.ok(people.walkers.every((p) => p.dialogue.line.length > 0))
    const w = people.walkers[0],
      start = { ...w },
      p = pose(0, 398)
    people.update(0.1, p, 0, 0, 0, true, true, false)
    assert.ok(distance(w, start) > 0)
    const high = people.near.length
    people.update(0.1, p, 0, 0, 0, true, true, true)
    assert.ok(people.near.length < high)
    people.update(0.1, p, 0, 0, 0, true, false, false)
    assert.equal(people.near.length, 0)
  })
  if (era.id === 'high') {
    test('宫殿落点 · 手机与桌面都只显示一个精细主殿', () => {
      const mat = new Matrix4()
      for (const id of ['taiji', 'daming', 'xing']) {
        const site = city.sites.find((s) => s.id === id)!
        const p = site.arrival!
        for (const low of [true, false]) {
          city.batches.focus(p, low, p.yaw, low ? 390 / 844 : 1100 / 700)
          const matches: string[] = []
          city.root.traverseVisible((m) => {
            if (!(m instanceof InstancedMesh) || !m.name.startsWith('hall2true')) return
            for (let i = 0; i < m.count; i++) {
              m.getMatrixAt(i, mat)
              if (mat.elements[12] === site.x && Math.abs(mat.elements[14] - site.z) < 17)
                matches.push(m.name)
            }
          })
          assert.deepEqual(matches, ['hall2true'], `${site.name} low=${low}`)
        }
      }
    })
    test('静态绘制预算', () => {
      for (const p of [pose(0, 398), pose(0, 95), pose(-256, -12), pose(0, -266)]) {
        city.batches.focus(p, false)
        const counts: Record<string, number> = {}
        let calls = 0
        city.root.traverseVisible((mesh) => {
          if (!(mesh instanceof InstancedMesh)) return
          const n = mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count
          calls++
          counts[n] = (mesh.count * n) / 3 + (counts[n] ?? 0)
        })
        const faces = Object.values(counts).reduce((a, b) => a + b, 0)
        console.log({
          p,
          calls,
          faces,
          heaviest: Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5),
        })
        assert.ok(calls < 65)
        assert.ok(faces < 200000)
      }
    })
  }
}
