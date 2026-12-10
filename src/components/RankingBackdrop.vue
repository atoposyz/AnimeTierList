<template>
  <div ref="backdrop" class="ranking-backdrop" aria-hidden="true">
    <div v-for="row in rowCount" :key="row" class="ranking-poster-row" :style="rowStyle(row)"></div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  firstRow: { type: Number, default: 0 },
})
const durations = [146, 216, 164, 238, 188]
const backdrop = ref(null)
const rowCount = ref(durations.length)
let observer

function rowStyle(row) {
  const index = (row - 1 + props.firstRow) % durations.length
  const cycle = Math.floor((row - 1) / durations.length)
  return {
    '--poster-offset': -index,
    '--poster-duration': `${durations[index] + cycle * 7}s`,
  }
}

onMounted(() => {
  const layer = backdrop.value
  const firstStrip = layer.firstElementChild
  observer = new ResizeObserver(() => {
    const rowHeight = firstStrip.getBoundingClientRect().height
    if (rowHeight) rowCount.value = Math.max(1, Math.ceil(layer.getBoundingClientRect().height / rowHeight))
  })
  observer.observe(layer)
  observer.observe(firstStrip)
})

onBeforeUnmount(() => observer?.disconnect())
</script>
