<script setup lang="ts">
import { ref } from 'vue'
import { ArrowBigUp } from '@lucide/vue'
const emit = defineEmits<{ move: [x: number, y: number]; jump: [] }>()
const offset = ref('')
let active = -1
function move(e: PointerEvent) {
  if (active !== e.pointerId) return
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const dx = e.clientX - rect.x - rect.width / 2,
    dy = e.clientY - rect.y - rect.height / 2
  const r = rect.width * 0.32,
    n = Math.max(r, Math.hypot(dx, dy))
  offset.value = `translate(${(dx / n) * r}px,${(dy / n) * r}px)`
  emit('move', dx / n, dy / n)
}
function start(e: PointerEvent) {
  active = e.pointerId
  const el = e.currentTarget as HTMLElement
  el.setPointerCapture(active)
  move(e)
}
function stop() {
  active = -1
  offset.value = ''
  emit('move', 0, 0)
}
</script>
<template>
  <div
    class="stick"
    aria-label="移动摇杆"
    @pointerdown="start"
    @pointermove="move"
    @lostpointercapture="stop"
    @pointerup="stop"
    @pointercancel="stop"
  >
    <i :style="{ transform: offset }" />
  </div>
  <button class="jump disk" aria-label="跳跃" @click="emit('jump')"><ArrowBigUp /></button>
</template>
