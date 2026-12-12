<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, shallowRef, watch } from 'vue'
import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronRight,
  Eye,
  MapPin,
  MapPinned,
  Maximize,
  Menu,
  Minimize,
  Moon,
  Pause,
  PersonStanding,
  Play,
  Route,
  Settings2,
  Square,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from '@lucide/vue'
import { pose, places } from './data/city'
import {
  defaults,
  type Channel,
  type Dialogue,
  type Feature,
  type Light,
  type Era,
  type Mode,
  type Selection,
  type Site,
  type Trip,
} from './data/types'
import { periods } from './engine/TimelineManager'
import { routes } from './engine/TourGuideManager'
import type { SceneManager } from './engine/SceneManager'
import CityMap from './components/CityMap.vue'
import TouchPad from './components/TouchPad.vue'

const canvas = ref<HTMLCanvasElement>()
const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const settings = reactive(defaults(touch || innerWidth < 730))
const times = {
  day: { name: '白天', hour: '午时', icon: Sun },
  dusk: { name: '黄昏', hour: '酉时', icon: Sunset },
  night: { name: '夜晚', hour: '子时', icon: Moon },
}
const features: Record<Feature, string> = {
  people: '行人',
  effects: '炊烟与飞鸟',
  flags: '旗幡飘动',
  grid: '地面网格',
  labels: '地名标注',
  low: '低配模式',
}
const sounds: Record<Channel, string> = { music: '古风乐曲', steps: '脚步声', crowd: '市井人声' }
const tools = computed(() => ({
  mode: { name: '视角', icon: settings.mode === 'third' ? PersonStanding : Eye },
  light: { name: '时辰', icon: times[settings.light].icon },
  travel: { name: '地点', icon: MapPinned },
  tour: { name: '导览', icon: Route },
  settings: { name: '设置', icon: Settings2 },
}))
const progress = ref(2),
  hint = ref('展开长安舆图'),
  failure = ref(false),
  menu = ref(false),
  fullscreen = ref(false)
const player = shallowRef(pose(0, 398)),
  locationName = ref('明德门'),
  locked = ref(false)
const panel = ref<keyof typeof tools.value | null>(null)
const period = computed(() => periods[settings.era])
const list = computed(() => {
  const all = places(period.value)
  return [
    'ming',
    'avenue',
    'west',
    'taiji',
    'east',
    'zhu',
    'royal',
    'daming',
    'cien',
    'xing',
    'lake',
    'xuan',
    'tong',
  ].flatMap((id) => all.filter((s) => s.id === id))
})
const hover = shallowRef<Site | null>(null),
  selected = shallowRef<Selection | null>(null),
  line = shallowRef<Dialogue>()
const trip = shallowRef<Trip | null>(null),
  notice = ref('')
let scene: SceneManager | undefined,
  timer = 0,
  disposed = false
function notify(text: string) {
  notice.value = text
  window.clearTimeout(timer)
  timer = window.setTimeout(() => (notice.value = ''), 3800)
}
function close() {
  selected.value = null
  panel.value = null
  menu.value = false
  hover.value = null
}
function toggle(id: keyof typeof tools.value) {
  selected.value = null
  hover.value = null
  panel.value = panel.value === id ? null : id
}
function travel(id: string) {
  scene?.travel(id)
  close()
}
function start(id: string) {
  scene?.tour(id)
  close()
}
function changeEra(era: Era) {
  settings.era = era
  close()
}
function changeMode(mode: Mode) {
  settings.mode = mode
  close()
}
function toggleMenu() {
  menu.value = !menu.value
  panel.value = null
}
function changeLight(light: Light) {
  settings.light = light
  close()
}
function key(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}
function onFull() {
  fullscreen.value = !!document.fullscreenElement
}
async function screen() {
  try {
    if (fullscreen.value) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('当前浏览器不支持全屏')
  }
}
function retry() {
  window.location.reload()
}
watch(
  settings,
  () => {
    if (progress.value === 100) scene?.apply({ ...settings }, touch)
  },
  { flush: 'sync' },
)
onMounted(async () => {
  window.addEventListener('keydown', key)
  document.addEventListener('fullscreenchange', onFull)
  try {
    const { SceneManager } = await import('./engine/SceneManager')
    if (disposed || !canvas.value) return
    scene = new SceneManager(
      canvas.value,
      { ...settings },
      {
        progress: (n, label) => {
          progress.value = n
          hint.value = label
        },
        select: (s) => {
          if (!s) {
            close()
            return
          }
          if (panel.value || selected.value || menu.value) {
            close()
            return
          }
          selected.value = s
          hover.value = null
          if (s.type === 'person') line.value = s.value.dialogue
          scene?.guide.pause(true)
        },
        hover: (s) => (hover.value = s),
        locate: (p, name) => {
          player.value = p
          locationName.value = name
        },
        guide: (t) => (trip.value = t),
        locked: (l) => (locked.value = l),
        notify,
      },
    )
    await scene.init()
  } catch (error) {
    failure.value = true
    hint.value = '场景未能加载，请检查 WebGL 2 支持'
    console.error(error)
  }
})
onUnmounted(() => {
  disposed = true
  window.clearTimeout(timer)
  scene?.dispose()
  window.removeEventListener('keydown', key)
  document.removeEventListener('fullscreenchange', onFull)
})
</script>
<template>
  <main :class="{ touch }">
    <canvas ref="canvas" aria-label="唐长安城三维漫游" tabindex="0" />
    <div v-if="progress < 100" class="loader">
      <h1>长安行</h1>
      <div class="track"><i :style="{ width: `${progress}%` }" /></div>
      <span
        >{{ hint }} <b v-if="!failure">{{ progress }}%</b></span
      ><button v-if="failure" @click="retry">重新加载</button>
    </div>
    <template v-else>
      <header class="brand">
        <h1>长安行</h1>
        <span>大唐</span>
      </header>
      <nav class="timeline lacquer" aria-label="时代">
        <button
          v-for="era in periods"
          :key="era.id"
          :aria-pressed="settings.era === era.id"
          :title="era.year"
          @click="changeEra(era.id)"
        >
          <i />{{ era.title }}
        </button>
      </nav>
      <div class="actions">
        <button
          class="disk"
          :aria-label="settings.muted ? '开启声音' : '静音'"
          :title="settings.muted ? '开启声音' : '静音'"
          @click="settings.muted = !settings.muted"
        >
          <VolumeX v-if="settings.muted" /><Volume2 v-else />
        </button>
        <button
          class="disk full"
          :aria-label="fullscreen ? '退出全屏' : '全屏'"
          :title="fullscreen ? '退出全屏' : '全屏'"
          @click="screen"
        >
          <Minimize v-if="fullscreen" /><Maximize v-else />
        </button>
      </div>
      <button class="disk mobile-menu" aria-label="漫游工具" @click="toggleMenu">
        <X v-if="menu" /><Menu v-else />
      </button>
      <aside class="toolbar" :class="{ expanded: menu }">
        <nav class="rail lacquer" aria-label="漫游控制">
          <button
            v-for="(tool, id) in tools"
            :key="id"
            :aria-expanded="panel === id"
            @click="toggle(id)"
          >
            <component :is="tool.icon" />{{ tool.name }}
          </button>
        </nav>
        <section v-if="panel" class="panel lacquer scroll">
          <h2>
            {{
              {
                mode: '漫游视角',
                light: '切换时辰',
                travel: '移步长安',
                tour: '推荐导览',
                settings: '漫游设置',
              }[panel]
            }}<button aria-label="关闭面板" @click="close"><X /></button>
          </h2>
          <div v-if="panel === 'mode'" class="segments">
            <button :aria-pressed="settings.mode === 'third'" @click="changeMode('third')">
              <PersonStanding />第三人称
            </button>
            <button :aria-pressed="settings.mode === 'first'" @click="changeMode('first')">
              <Eye />第一人称
            </button>
          </div>
          <div v-else-if="panel === 'light'" class="segments">
            <button
              v-for="(v, k) in times"
              :key="k"
              :aria-pressed="settings.light === k"
              @click="changeLight(k)"
            >
              <component :is="v.icon" />{{ v.name }}
            </button>
          </div>
          <div v-else-if="panel === 'travel'" class="locations">
            <button v-for="site in list" :key="site.id" @click="travel(site.id)">
              {{ site.name }}<Check v-if="site.name === locationName" /><ChevronRight v-else />
            </button>
          </div>
          <div v-else-if="panel === 'tour'" class="routes">
            <button v-for="r in routes" :key="r.id" @click="start(r.id)">
              <span
                >{{ r.name }}<small>{{ r.path[0].stop }} 至 {{ r.path.at(-1)?.stop }}</small></span
              ><Play />
            </button>
          </div>
          <template v-else>
            <label v-for="(title, id) in features" :key="id"
              >{{ title }}<input v-model="settings[id]" role="switch" type="checkbox"
            /></label>
            <h3><AudioLines />声音</h3>
            <label>静音<input v-model="settings.muted" role="switch" type="checkbox" /></label>
            <label
              >音量<input
                v-model.number="settings.volume"
                type="range"
                min="0"
                max="1"
                step="0.01"
                @input="settings.muted = false"
            /></label>
            <label v-for="(title, id) in sounds" :key="id"
              >{{ title }}<input v-model="settings[id]" role="switch" type="checkbox"
            /></label>
          </template>
        </section>
      </aside>
      <div class="locality">
        <h2><MapPin />{{ locationName }}</h2>
        <span>{{ period.year.split(' · ')[0] }} · {{ times[settings.light].hour }}</span>
      </div>
      <CityMap :period="period" :player="player" @travel="travel" />
      <TouchPad
        v-if="touch"
        @jump="scene?.controller.jump()"
        @move="(x, y) => scene?.controller.joystick(x, y)"
      />
      <i v-if="locked" class="crosshair" />
      <div v-if="notice" role="status" class="notice lacquer">{{ notice }}</div>
      <div v-if="trip && !selected" class="trip lacquer">
        <span>{{ trip.stop }}</span><button
          :aria-label="trip.paused ? '继续导览' : '暂停导览'"
          @click="scene?.guide.pause(!trip.paused)"
        >
          <Play v-if="trip.paused" /><Pause v-else /></button
        ><button aria-label="结束导览" @click="scene?.guide.stop()"><Square /></button>
        <div class="track"><i :style="{ width: `${trip.fraction * 100}%` }" /></div>
      </div>
      <div v-if="hover && !selected && !panel && !trip && !notice" class="history lacquer">
        <strong>{{ hover.name }}</strong>{{ hover.history }}
      </div>
      <div v-if="selected" class="veil" @pointerdown.self="close">
        <article role="dialog" class="dialog lacquer">
          <h2>
            {{ selected.value.name
            }}<small v-if="selected.type === 'person'">{{ selected.value.role }}</small
            ><button aria-label="关闭" @click="close"><X /></button>
          </h2>
          <template v-if="selected.type === 'person'">
            <p>{{ line?.line }}</p>
            <button v-for="r in line?.replies" :key="r.label" @click="line = r.next">
              {{ r.label }}<ArrowRight />
            </button>
          </template>
          <template v-else
            ><p>{{ selected.value.history }}</p>
            <button v-if="selected.value.arrival" @click="travel(selected.value.id)">
              前往此处<ArrowRight /></button
          ></template>
        </article>
      </div>
    </template>
  </main>
</template>
