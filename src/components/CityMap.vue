<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronRight, MapPinned, X } from '@lucide/vue'
import type { Pose, Profile } from '../data/types'
import { districts, gates, landmarks } from '../data/city'

const props = defineProps<{ player: Pose; period: Profile }>()
const emit = defineEmits<{ travel: [id: string] }>()
function travel(id: string) {
  emit('travel', id)
  open.value = false
}
const open = ref(false)
const wards = computed(() => districts(props.period))
const doors = computed(() => gates(props.period))
const highlights = computed(() => landmarks(props.period).filter((i) => i.id !== 'avenue'))
const colors = {
  宫: '#e6995e',
  门: '#ffdd8c',
  市: '#7fcfc5',
  寺: '#f3b1ae',
  苑: '#639998',
  坊: '#ab9775',
  街: '#fff1c4',
}
</script>
<template>
  <aside class="atlas" :class="{ large: open }">
    <button class="map-icon disk" aria-label="展开地图" @click="open = true"><MapPinned /></button>
    <button class="chart" :aria-label="open ? '收起地图' : '长安舆图'" @click="open = !open">
      <svg viewBox="-645 -665 1290 1290" aria-hidden="true">
        <circle
          cy="-20"
          r="637"
          fill="#162c2c"
          fill-opacity=".95"
          stroke="#ffd88a"
          stroke-width="12"
        />
        <circle cy="-20" r="607" fill="none" stroke="#c2a76c" stroke-width="7" />
        <circle
          cy="-20"
          r="587"
          fill="none"
          stroke="#c2a76c"
          stroke-dasharray="6 33"
          stroke-width="19"
        />
        <text x="0" y="-478" text-anchor="middle" font-size="104" fill="#ffdf9c">北</text>
        <rect
          x="-422"
          y="-384"
          width="844"
          height="768"
          stroke="#78a7a2"
          fill="#253d3b"
          stroke-width="14"
        />
        <rect
          v-for="w in wards"
          :key="w.id"
          :x="w.x - w.w / 2"
          :y="w.z - w.d / 2"
          :width="w.w"
          :height="w.d"
          fill="#aa9974"
        />
        <rect
          v-for="w in highlights"
          :key="w.id"
          :x="w.x - w.w / 2"
          :y="w.z - w.d / 2"
          :width="w.w"
          :height="w.d"
          :fill="colors[w.kind]"
          stroke="#203736"
          stroke-width="9"
        />
        <path d="M0 -347V365" stroke="#fef1d3" stroke-width="9" />
        <rect
          v-for="g in doors"
          :key="g.id"
          :x="g.x - 15"
          :y="g.z - 15"
          width="30"
          height="30"
          fill="#ffdd8c"
        />
        <g
          :transform="`translate(${player.x} ${player.z}) rotate(${(-player.yaw * 180) / Math.PI})`"
        >
          <path d="M0 -65L43 39 0 22 -43 39Z" fill="#f64829" stroke="#fff1ca" stroke-width="13" />
        </g>
      </svg>
    </button>
    <div class="legend">
      <span v-for="(title, i) in { 宫: '宫殿', 门: '城门', 市: '市集', 寺: '寺塔' }" :key="i"
        ><i :style="{ background: colors[i] }" />{{ title }}</span
      >
    </div>
    <div v-if="open" class="map-list">
      <h2>
        长安舆图<button aria-label="关闭地图" @click="open = false"><X /></button>
      </h2>
      <button v-for="site in [...highlights, ...doors]" :key="site.id" @click="travel(site.id)">
        {{ site.name }}<ChevronRight :size="15" />
      </button>
    </div>
  </aside>
</template>
