import type { Era, Profile } from '../data/types'

// 选取三个年景作切片，避免把相隔数十年的建置混作一时。
export const periods: Record<Era, Profile> = {
  early: {
    id: 'early',
    title: '初唐',
    year: '贞观四年 · 630',
    density: 0.68,
    shops: ['粟米', '布帛', '陶器', '麦饼'],
    residences: 1,
    palace: false,
    streetTrade: false,
    accent: '#6b886c',
    story: '贞观年间，太极宫是朝会所在。城南坊间尚多田圃，坊市分立。',
  },
  high: {
    id: 'high',
    title: '盛唐',
    year: '天宝元年 · 742',
    density: 1,
    shops: ['西域香料', '胡饼', '葡萄酒', '蜀锦', '越窑', '茶肆'],
    residences: 3,
    palace: true,
    streetTrade: false,
    accent: '#bb3925',
    story: '开元之后，兴庆宫已成，胡商云集，城中东西两市百货交汇。',
  },
  late: {
    id: 'late',
    title: '晚唐',
    year: '大中五年 · 851',
    density: 0.8,
    shops: ['茶坊', '纸铺', '书肆', '食店', '瓷行'],
    residences: 2,
    palace: true,
    streetTrade: true,
    accent: '#74546b',
    story: '坊市边界渐松，临街食店、茶坊增多，坊内也能听见货郎叫卖。',
  },
}
export class TimelineManager {
  constructor(public current: Profile) {}
  change(era: Era, rebuild: (next: Profile) => void) {
    if (era === this.current.id) return
    const next = periods[era]
    rebuild(next)
    this.current = next
  }
}
