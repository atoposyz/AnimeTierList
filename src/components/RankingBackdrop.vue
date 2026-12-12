<template>
  <div
    ref="backdrop"
    class="ranking-backdrop"
    :class="[`bg-mode-${mode}`, { 'is-grid-aura': firstRow > 0 }]"
    :style="{ '--backdrop-tilt': preset.tilt }"
    aria-hidden="true"
  >
    <div v-if="mode !== 'minimal'" class="ranking-poster-stage">
      <div v-for="(row, rowIdx) in visibleRows" :key="rowIdx" class="ranking-poster-row" :style="row.style">
        <div class="ranking-poster-track">
          <span
            v-for="(tile, tileIdx) in row.tiles"
            :key="tileIdx"
            class="ranking-poster-tile"
            :style="{ '--tile-col': tile.col, '--tile-row': tile.row }"
          ></span>
        </div>
      </div>
    </div>
    <div class="ranking-backdrop-glow"></div>
    <div class="ranking-backdrop-vignette"></div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  firstRow: { type: Number, default: 0 },
  mode: { type: String, default: 'dynamic' },
})

// Full 58-poster loop durations (keeps ~12–16s per poster for the same calm speed).
const baseDurations = [700, 920, 780, 980, 840]
const rowStep = 12

// All 58 intact 160x224 poster tiles inside public/ranking-posters.webp (1920x1120 = 12x5).
const allPosterTiles = []
for (let r = 0; r < 5; r++) {
  const isHalfOffset = r === 1 || r === 3
  const count = isHalfOffset ? 11 : 12
  for (let c = 0; c < count; c++) {
    allPosterTiles.push({ col: isHalfOffset ? c + 0.5 : c, row: r })
  }
}

function buildPresetSequence(seed) {
  let state = seed >>> 0
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x100000000
  }
  const pool = [...allPosterTiles]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool
}

function rotateArray(list, offset) {
  const n = list.length
  const start = ((offset % n) + n) % n
  return [...list.slice(start), ...list.slice(0, start)]
}

const backdropPresets = [
  { id: 'loop-a', sequence: buildPresetSequence(202601), phaseOffset: 0.02, flipDirection: false, tilt: '-4deg' },
  { id: 'loop-b', sequence: buildPresetSequence(202602), phaseOffset: 0.19, flipDirection: true, tilt: '-3.2deg' },
  { id: 'loop-c', sequence: buildPresetSequence(202603), phaseOffset: 0.37, flipDirection: false, tilt: '3.5deg' },
  { id: 'loop-d', sequence: buildPresetSequence(202604), phaseOffset: 0.54, flipDirection: true, tilt: '-4.2deg' },
  { id: 'loop-e', sequence: buildPresetSequence(202605), phaseOffset: 0.71, flipDirection: false, tilt: '3deg' },
  { id: 'loop-f', sequence: buildPresetSequence(202606), phaseOffset: 0.86, flipDirection: true, tilt: '-3.6deg' },
]

function pickPreset() {
  const storageKey = 'animetierlist:backdrop-preset-idx'
  let lastIndex = -1
  try {
    const saved = Number(sessionStorage.getItem(storageKey))
    if (Number.isInteger(saved) && saved >= 0 && saved < backdropPresets.length) {
      lastIndex = saved
    }
  } catch {
    // Ignore sessionStorage restrictions.
  }

  let nextIndex = Math.floor(Math.random() * backdropPresets.length)
  if (backdropPresets.length > 1 && nextIndex === lastIndex) {
    nextIndex = (nextIndex + 1 + Math.floor(Math.random() * (backdropPresets.length - 1))) % backdropPresets.length
  }

  try {
    sessionStorage.setItem(storageKey, String(nextIndex))
  } catch {
    // Ignore sessionStorage restrictions.
  }

  return backdropPresets[nextIndex]
}

const preset = pickPreset()
const backdrop = ref(null)
const rowCount = ref(7)
let observer

const visibleRows = computed(() =>
  Array.from({ length: rowCount.value }, (_, zeroIdx) => {
    const logicalRow = zeroIdx + props.firstRow
    const duration = baseDurations[logicalRow % baseDurations.length] + Math.floor(zeroIdx / baseDurations.length) * 40
    const isReverse = (zeroIdx % 2 === 1) !== preset.flipDirection
    // Each row starts where the previous row's initial 12-poster window ends, then loops through all 58 posters.
    const rotated = rotateArray(preset.sequence, logicalRow * rowStep)
    const delay = -(((preset.phaseOffset + zeroIdx * 0.03) % 1) * duration)

    return {
      tiles: [...rotated, ...rotated],
      style: {
        '--poster-duration': `${duration}s`,
        '--poster-delay': `${delay.toFixed(2)}s`,
        '--poster-direction': isReverse ? 'reverse' : 'normal',
      },
    }
  }),
)

function updateRowCount() {
  const layer = backdrop.value
  if (!layer) return
  const firstStrip = layer.querySelector('.ranking-poster-row')
  if (!firstStrip) return
  const rowHeight = firstStrip.getBoundingClientRect().height
  if (rowHeight > 0) {
    const needed = Math.ceil((window.innerHeight * 1.35) / rowHeight) + 2
    rowCount.value = Math.max(5, Math.min(10, needed))
  }
}

onMounted(() => {
  updateRowCount()
  observer = new ResizeObserver(updateRowCount)
  if (backdrop.value) observer.observe(backdrop.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>
