export type Era = 'early' | 'high' | 'late'
export type Light = 'day' | 'dusk' | 'night'
export type Mode = 'third' | 'first'
export type Feature = 'people' | 'effects' | 'flags' | 'labels' | 'grid' | 'low'
export type Channel = 'music' | 'steps' | 'crowd'
export interface Settings extends Record<Feature | Channel, boolean> {
  mode: Mode
  light: Light
  era: Era
  muted: boolean
  volume: number
}
export interface Point {
  x: number
  z: number
}
export interface Pose extends Point {
  yaw: number
}
export type SiteKind = '门' | '宫' | '市' | '坊' | '寺' | '街' | '苑'
export interface Site extends Point {
  id: string
  name: string
  kind: SiteKind
  history: string
  w: number
  d: number
  height: number
  arrival?: Pose
}
export interface District extends Site {
  row: number
  col: number
}
export interface Gate extends Site {
  side: boolean
  primary: boolean
}
export interface Dialogue {
  line: string
  replies?: { label: string; next: Dialogue; questId?: string }[]
}
export interface Person {
  id: number
  name: string
  role: string
  dialogue: Dialogue
}
export type Selection = { type: 'person'; value: Person } | { type: 'site'; value: Site }
export interface Waypoint extends Point {
  stop?: string
}
export interface Route {
  name: string
  id: string
  path: Waypoint[]
}
export interface Trip {
  id: string
  paused: boolean
  fraction: number
  stop: string
}
export interface Events {
  progress: (percent: number, hint: string) => void
  select: (selection: Selection | null) => void
  hover: (site: Site | null) => void
  locate: (pose: Pose, name: string) => void
  guide: (trip: Trip | null) => void
  locked: (locked: boolean) => void
  notify: (message: string) => void
}
export interface Profile {
  id: Era
  title: string
  year: string
  density: number
  shops: string[]
  residences: number
  palace: boolean
  streetTrade: boolean
  accent: string
  story: string
}
export const defaults = (mobile: boolean): Settings => ({
  people: true,
  effects: !mobile,
  flags: true,
  labels: true,
  grid: false,
  low: mobile,
  mode: 'third',
  light: 'day',
  era: 'high',
  muted: true,
  volume: 0.48,
  music: true,
  steps: true,
  crowd: true,
})
