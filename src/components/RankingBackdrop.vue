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

const baseDurations = [146, 212, 168, 236, 188]
const tilesPerStrip = 12

// All 58 intact 160x224 poster tiles inside public/ranking-posters.webp (1920x1120 = 12x5).
// Rows 0, 2, 4 have 12 intact tiles (col 0..11); rows 1, 3 are offset by +0.5 col with 11 intact tiles (0.5..10.5).
const allPosterTiles = []
for (let r = 0; r < 5; r++) {
  const isHalfOffset = r === 1 || r === 3
  const count = isHalfOffset ? 11 : 12
  for (let c = 0; c < count; c++) {
    allPosterTiles.push({ col: isHalfOffset ? c + 0.5 : c, row: r })
  }
}

// Deterministic PRNG so each preset has a fixed, well-distributed poster order inside every strip.
function buildPresetStrips(seed) {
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
  // Build 5 strips of 12 posters each (60 slots total, wrapping 2 non-adjacent tiles from the start).
  const extended = [...pool, pool[3], pool[17]]
  return Array.from({ length: 5 }, (_, rowIdx) =>
    extended.slice(rowIdx * tilesPerStrip, (rowIdx + 1) * tilesPerStrip),
  )
}

const backdropPresets = [
  {
    id: 'mix-a',
    strips: buildPresetStrips(202601),
    phases: [0.06, 0.41, 0.74, 0.22, 0.58, 0.89, 0.33],
    flipDirection: false,
    tilt: '-4deg',
  },
  {
    id: 'mix-b',
    strips: buildPresetStrips(202602),
    phases: [0.31, 0.65, 0.14, 0.84, 0.47, 0.19, 0.72],
    flipDirection: true,
    tilt: '-3.2deg',
  },
  {
    id: 'mix-c',
    strips: buildPresetStrips(202603),
    phases: [0.54, 0.18, 0.82, 0.39, 0.07, 0.68, 0.27],
    flipDirection: false,
    tilt: '3.5deg',
  },
  {
    id: 'mix-d',
    strips: buildPresetStrips(202604),
    phases: [0.73, 0.28, 0.51, 0.05, 0.87, 0.41, 0.15],
    flipDirection: true,
    tilt: '-4.2deg',
  },
  {
    id: 'mix-e',
    strips: buildPresetStrips(202605),
    phases: [0.19, 0.81, 0.37, 0.64, 0.11, 0.53, 0.92],
    flipDirection: false,
    tilt: '3deg',
  },
  {
    id: 'mix-f',
    strips: buildPresetStrips(202606),
    phases: [0.45, 0.09, 0.63, 0.91, 0.34, 0.77, 0.21],
    flipDirection: true,
    tilt: '-3.6deg',
  },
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
    const stripSlot = (zeroIdx + props.firstRow) % preset.strips.length
    const cycle = Math.floor(zeroIdx / preset.strips.length)
    const duration = baseDurations[stripSlot] + cycle * 11
    const phase = preset.phases[zeroIdx % preset.phases.length]
    const delay = -(phase * duration)
    const isReverse = (zeroIdx % 2 === 1) !== preset.flipDirection
    const strip = preset.strips[stripSlot]

    return {
      // Duplicate the 12-poster strip twice for a seamless infinite translateX(-50%) loop.
      tiles: [...strip, ...strip],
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
    rowCount.value = Math.max(5, Math.min(12, needed))
  }
}

onMounted(() => {
  updateRowCount()
  observer = new ResizeObserver(updateRowCount)
  if (backdrop.value) observer.observe(backdrop.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>
