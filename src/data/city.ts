import type { District, Gate, Point, Pose, Profile, Site } from './types'

// 以朱雀街中轴为 x=0，向北为 -z。街巷压缩，门楼、人物保留可辨尺寸。
export const xs = [-400, -304, -208, -128, -64, 0, 64, 128, 208, 304, 400]
export const zs = [-360, -300, -240, -165, -90, -40, 10, 60, 110, 160, 210, 260, 310, 360]
export const pose = (x: number, z: number, yaw = 0): Pose => ({ x, z, yaw })
const site = (
  id: string,
  name: string,
  kind: Site['kind'],
  x: number,
  z: number,
  w: number,
  d: number,
  height: number,
  history: string,
  arrival?: Pose,
): Site => ({ id, name, kind, x, z, w, d, height, history, arrival })

export function gates(profile: Profile): Gate[] {
  const result: Gate[] = []
  function gate(
    id: string,
    name: string,
    x: number,
    z: number,
    history: string,
    side = false,
    primary = false,
  ) {
    const width = primary ? 40 : 23
    const yaw = side ? (Math.sign(x) * Math.PI) / 2 : z === -360 ? Math.PI : 0
    const arrival = pose(
      x + (side ? Math.sign(x) * 30 : 0),
      z + (side ? 0 : z === -360 ? -30 : id === 'ming' ? 38 : 32),
      yaw,
    )
    result.push({
      ...site(
        id,
        name,
        '门',
        x,
        z,
        side ? 8 : width,
        side ? width : 8,
        primary ? 18 : 12,
        history,
        arrival,
      ),
      primary,
      side,
    })
  }
  gate(
    'ming',
    '明德门',
    0,
    360,
    '外郭城南面正门，五门道并列。穿门北望，朱雀大街直通皇城。',
    false,
    true,
  )
  gate('anhu', '安化门', -128, 360, '外郭南墙西门，门内大街北通城西诸坊。')
  gate('qi', '启夏门', 128, 360, '南墙东门，与安化门遥对，东近曲江。')
  gate('yan', '延平门', -400, 110, '西墙南门，向西可赴丰镐故地。', true)
  gate('jin', '金光门', -400, -90, '西墙中门，隔城与春明门相望，近西市。', true)
  gate('kai', '开远门', -400, -240, '长安西出要道，由此可往河西走廊。', true)
  gate('yanxing', '延兴门', 400, 110, '东墙南门，往来城东南郊的门户。', true)
  gate('chun', '春明门', 400, -90, '东墙中门，出城东向灞桥、潼关。', true)
  gate('tong', '通化门', 400, -240, '外郭东墙北门，门内横街连通皇城以东诸坊。', true)
  gate('jing', '景曜门', -304, -360, '长安北面城门之一，在宫城之西。')
  gate('guang', '光化门', -208, -360, '北垣西段的门，北出可往禁苑一带。')
  gate('fang', '芳林门', -148, -360, '宫城西侧门户，北接禁苑。')
  gate('xuan', '玄武门', 0, -360, '太极宫北门。武德九年，玄武门之变发生于此。')
  gate('anli', '安礼门', 64, -360, '太极宫北面东侧的宫门。')
  gate('zhu', '朱雀门', 0, -90, '皇城南面正门，南接朱雀大街，北对承天门。', false, true)
  gate(
    'cheng',
    profile.palace ? '承天门' : '顺天门',
    0,
    -240,
    '宫城正门，隋代称广阳门，是举行大典的重要场所。',
    false,
    true,
  )
  for (const s of [-1, 1]) {
    gate(
      s < 0 ? 'han' : 'jingfeng',
      s < 0 ? '含光门' : '安上门',
      s * 64,
      -90,
      '皇城南面侧门，连通官署与郭城诸坊。',
    )
    gate(
      s < 0 ? 'shun' : 'wang',
      s < 0 ? '顺义门' : '景风门',
      s * 128,
      -165,
      '皇城侧门，出入官署的通道。',
      true,
    )
    gate(
      s < 0 ? 'anfu' : 'yanxi',
      s < 0 ? '安福门' : '延喜门',
      s * 128,
      -226,
      '皇城近北的侧门，通往长安东西干道。',
      true,
    )
  }
  if (profile.palace)
    gate('dan', '丹凤门', 208, -360, '大明宫南正门，正对含元殿，门前长街向南延伸。', false, true)
  return result
}

// 以典型里坊填充复原网格，南端两格留给曲江苑池。名称位置为示意。
const names = [
  '修真 安定 修德 - - - - 翊善 长乐 光宅',
  '普宁 休祥 辅兴 - - - - 永昌 大宁 兴宁',
  '义宁 金城 颁政 - - - - 永兴 永嘉 安兴',
  '居德 醴泉 布政 - - - - 崇仁 胜业 兴庆',
  '群贤 - 延寿 太平 善和 兴道 务本 平康 - 道政',
  '怀德 - 光德 通义 通化 开化 崇义 宣阳 - 常乐',
  '崇化 怀远 延康 兴化 丰乐 安仁 长兴 亲仁 安邑 靖恭',
  '丰邑 长寿 崇贤 崇德 安业 光福 永乐 永宁 宣平 新昌',
  '待贤 嘉会 延福 怀真 崇业 靖善 靖安 永崇 升平 升道',
  '永和 永平 永安 宣义 永达 兰陵 安善 昭国 修行 高阳',
  '长安 通轨 敦义 丰安 道德 开明 大业 晋昌 修政 昌化',
  '和平 归义 大通 昌明 光行 保宁 昌乐 通善 曲池 -',
  '永阳 昭行 大安 安乐 延祚 安义 安德 通济 延年 -',
].map((row) => row.split(' '))
export function districts(profile: Profile) {
  const wards: District[] = []
  names.forEach((line, row) =>
    line.forEach((label, col) => {
      if (label === '-') return
      const a = xs[col] + (col === 5 ? 16 : 6),
        b = xs[col + 1] - (col === 4 ? 16 : 6)
      const c = zs[row] + 6,
        d = zs[row + 1] - 6
      const special = (label === '晋昌' && profile.palace) || (label === '兴庆' && profile.palace)
      const name = label === '兴庆' && !profile.palace ? '隆庆' : label
      const intro =
        label === '平康'
          ? '平康坊中宴饮歌舞，文士云集。'
          : label === '崇仁'
            ? '邻近皇城，赴试举子常在此寓居。'
            : col < 5
              ? '朱雀街西属长安县，坊内以街巷划分宅地。'
              : '朱雀街东属万年县，坊墙围合，里门定时启闭。'
      wards.push({
        ...site(
          `ward-${row}-${col}`,
          name + '坊',
          '坊',
          (a + b) / 2,
          (c + d) / 2,
          b - a,
          d - c,
          2.2,
          intro,
        ),
        row,
        col,
        ...(special ? { height: 2.5 } : {}),
      })
    }),
  )
  return wards
}
export const markets = [
  site(
    'west',
    '西市',
    '市',
    -256,
    -40,
    84,
    88,
    6,
    '西市近开远门，丝绸、香料与异域器物在这里易手，旅商往来不绝。',
    pose(-256, -12),
  ),
  site(
    'east',
    '东市',
    '市',
    256,
    -40,
    84,
    88,
    6,
    '东市邻近贵族宅第，绫罗、珍玩与食货纷陈，各业分行而聚。',
    pose(256, -12),
  ),
]
export function landmarks(p: Profile): Site[] {
  const core = [
    site(
      'avenue',
      '朱雀大街',
      '街',
      0,
      135,
      30,
      431,
      0.12,
      '朱雀大街南起明德门，北至朱雀门。以街为界，东西分属万年、长安两县。',
      pose(0, 96),
    ),
    site(
      'royal',
      '皇城',
      '宫',
      0,
      -165,
      255,
      150,
      5,
      '皇城位于宫城与郭城之间，中央官署、宗庙与社稷坛分列御街两侧。',
      pose(0, -137),
    ),
    site(
      'taiji',
      '太极宫',
      '宫',
      0,
      -300,
      255,
      120,
      15,
      '由隋大兴宫改名，居全城北部中央，宫内前朝后寝，唐初是朝政中枢。',
      pose(0, -266),
    ),
    ...markets,
    site(
      'lake',
      '曲江池',
      '苑',
      352,
      310,
      81,
      84,
      1,
      '城东南的苑池。春日士庶游赏，进士题名后常来此宴集。',
      pose(352, 351),
    ),
  ]
  if (p.palace)
    core.push(
      site(
        'daming',
        '大明宫',
        '宫',
        208,
        -417,
        180,
        106,
        17,
        '龙首原上的宫殿群。高宗时扩建，含元殿用于举行盛大朝会。',
        pose(208, -397),
      ),
      site(
        'cien',
        '大慈恩寺',
        '寺',
        168,
        235,
        68,
        38,
        21,
        '贞观二十二年建寺，玄奘法师曾在此译经。寺塔又称大雁塔。',
        pose(168, 251),
      ),
      site(
        'xing',
        '兴庆宫',
        '宫',
        352,
        -127.5,
        84,
        63,
        12,
        '玄宗由旧邸改建的宫苑，位于长安东部，又称南内。',
        pose(352, -102),
      ),
    )
  return core
}
export function places(p: Profile): Site[] {
  return [...gates(p), ...landmarks(p), ...districts(p)]
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export function currentName(pos: Point, sites: Site[]) {
  // 门前的观景位在护城河外；沿门轴走到城门之前，保留该门的地名。
  for (const gate of sites) {
    if (gate.kind !== '门' || !gate.arrival) continue
    const { x, z } = gate.arrival
    const dx = pos.x - Math.max(Math.min(x, gate.x), Math.min(pos.x, Math.max(x, gate.x)))
    const dz = pos.z - Math.max(Math.min(z, gate.z), Math.min(pos.z, Math.max(z, gate.z)))
    if (Math.hypot(dx, dz) < 6) return gate.name
  }
  for (const s of sites) {
    if (s.kind === '门' && distance(pos, s) < 15) return s.name
    if (s.kind !== '门' && Math.abs(pos.x - s.x) <= s.w / 2 && Math.abs(pos.z - s.z) <= s.d / 2)
      return s.name
  }
  if (Math.abs(pos.z) > 360 || Math.abs(pos.x) > 400) return '长安城外'
  return pos.x > 0 ? '万年县' : '长安县'
}
