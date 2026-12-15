<template>
  <Teleport to="body">
    <span
      ref="tooltipEl"
      class="tier-poster-title"
      :hidden="!posterTooltipState.visible"
      :style="positionStyle"
      role="tooltip"
    >
      <span v-if="posterTooltipState.text" class="tier-poster-name">{{ posterTooltipState.text }}</span>
      <span v-if="posterTooltipState.note" class="tier-poster-note">“{{ posterTooltipState.note }}”</span>
    </span>
  </Teleport>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { posterTooltipState } from '@/utils/posterTooltip.js'

const tooltipEl = ref(null)
const positionStyle = ref({ left: '0px', top: '0px' })

function reposition() {
  if (!posterTooltipState.visible || !tooltipEl.value) return
  const el = tooltipEl.value
  const left = Math.max(8, Math.min(posterTooltipState.x + 12, window.innerWidth - el.offsetWidth - 8))
  const below = posterTooltipState.y + 14
  const top =
    below + el.offsetHeight + 8 <= window.innerHeight
      ? below
      : Math.max(8, posterTooltipState.y - el.offsetHeight - 8)
  positionStyle.value = { left: `${left}px`, top: `${top}px` }
}

watch(
  () => [posterTooltipState.visible, posterTooltipState.text, posterTooltipState.note, posterTooltipState.x, posterTooltipState.y],
  () => {
    if (posterTooltipState.visible) nextTick(reposition)
  },
)
</script>

<style scoped>
.tier-poster-title {
  position: fixed;
  z-index: 1200;
  display: grid;
  gap: 3px;
  box-sizing: border-box;
  max-width: min(320px, calc(100vw - 16px));
  padding: 7px 10px;
  border-radius: 8px;
  background: rgba(17, 26, 40, 0.94);
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
  pointer-events: none;
  box-shadow: 0 6px 16px rgba(8, 14, 25, 0.28);
}

.tier-poster-note {
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 500;
}

.tier-poster-title[hidden] {
  display: none;
}
</style>
