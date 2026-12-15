<template>
  <div class="grid-board">
    <section class="grid-toolbar" aria-label="格子工具栏">
      <div class="grid-toolbar-row">
        <label class="grid-title-field">
          <span class="sr-only">表格标题</span>
          <input
            v-model="gridTitle"
            type="text"
            class="grid-title-input"
            placeholder="输入表格标题"
            @input="updateCanvasTitle"
          >
        </label>

        <div class="grid-progress-pill" aria-live="polite">
          <span class="progress-text">已填 <strong>{{ filledCount }}</strong> / {{ totalCount }}</span>
          <span class="progress-bar" aria-hidden="true">
            <span class="progress-fill" :style="{ width: progressPercent + '%' }"></span>
          </span>
        </div>
      </div>

      <div class="grid-toolbar-row grid-controls-row">
        <div class="theme-switcher" role="group" aria-label="画布风格">
          <button
            v-for="item in themeList"
            :key="item.id"
            type="button"
            class="theme-pill"
            :class="{ active: activeTheme === item.id }"
            :aria-pressed="activeTheme === item.id"
            @click="selectTheme(item.id)"
          >
            <span class="theme-swatch" :style="{ backgroundColor: item.bg, borderColor: item.border }"></span>
            <span>{{ item.label }}</span>
          </button>
        </div>

        <div class="grid-action-group">
          <button
            type="button"
            class="grid-ctrl-btn"
            :class="{ active: swapMode }"
            :aria-pressed="swapMode"
            @click="toggleSwapMode"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="17 1 21 5 17 9" />
              <path d="M3 11V9a4 4 0 0 1 4-4h14" />
              <polyline points="7 23 3 19 7 15" />
              <path d="M21 13v2a4 4 0 0 1-4 4H3" />
            </svg>
            <span>{{ swapMode ? '退出交换' : '交换位置' }}</span>
          </button>

          <button
            type="button"
            class="grid-ctrl-btn"
            :class="confirmingClear ? 'danger' : 'danger-soft'"
            :disabled="filledCount === 0"
            @click="handleClearAll"
          >
            <span>{{ confirmingClear ? '确认清空全部？' : '清空' }}</span>
          </button>

          <button
            type="button"
            class="grid-ctrl-btn primary"
            @click="exportGridImage"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>生成图片</span>
          </button>
        </div>
      </div>

      <div v-if="swapMode" class="swap-banner" role="status">
        <span v-if="swapSourceLabel">已选「<strong>{{ swapSourceLabel }}</strong>」，点另一格交换</span>
        <span v-else>点击两个格子互换位置</span>
      </div>
    </section>

    <section v-if="mode === 'custom'" class="custom-panel">
      <div class="custom-panel-head">
        <div class="custom-panel-title">
          <strong>自定义标签</strong>
          <span class="custom-count">{{ tags.length }}</span>
        </div>
        <button
          class="grid-ctrl-btn"
          type="button"
          :aria-expanded="editing"
          aria-controls="grid-tags"
          @click="editing = !editing"
        >
          {{ editing ? '收起标签设置' : '编辑标签' }}
        </button>
      </div>

      <div v-show="editing" id="grid-tags" class="custom-panel-body">
        <div class="preset-row">
          <span class="preset-label">快捷模板：</span>
          <button type="button" class="preset-btn" @click="applyPreset('3x3')">3×3 经典九宫格</button>
          <button type="button" class="preset-btn" @click="applyPreset('4x4')">4×4 十六宫格</button>
          <button type="button" class="preset-btn" @click="applyPreset('5x3')">5×3 生涯喜好表</button>
        </div>

        <form class="diy-form" @submit.prevent="addTag">
          <input
            v-model="tagInput"
            type="text"
            aria-label="添加标签"
            placeholder="输入新标签名称，回车添加"
          >
          <button type="submit" class="grid-ctrl-btn primary">添加</button>
        </form>

        <div class="tag-list">
          <button
            v-for="tag in tags"
            :key="tag"
            class="diy-block"
            type="button"
            :aria-label="'移除标签 ' + tag"
            @click="removeTag(tag)"
          >
            <span>{{ tag }}</span>
            <span class="tag-remove" aria-hidden="true">×</span>
          </button>
        </div>

        <div class="custom-panel-foot">
          <button
            class="grid-ctrl-btn primary"
            type="button"
            :disabled="!tags.length"
            @click="generateCustomGrid(true)"
          >
            应用标签并更新格子
          </button>
        </div>
      </div>
    </section>

    <div ref="canvasRoot" class="anime-grid-box" :class="{ 'is-swap-mode': swapMode }"></div>
  </div>
</template>

<script setup>
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import AnimeGrid, { GRID_THEMES } from '@/utils/animeGrid.js'
import { storageAllowed } from '@/utils/browserStorage.js'
import { consumeTop20Sync, pendingTop20Sync } from '@/utils/gridBridge.js'
import { showToast } from '@/utils/toast.js'

const props = defineProps({
  mode: { type: String, required: true },
})

const favorites = [
  '入坑作', '最喜欢', '看最多次', '最想安利',
  '最佳剧情', '最佳画面', '最佳配乐', '最佳配音',
  '最治愈', '最感动', '最虐心', '最被低估',
  '最过誉', '最离谱', '最讨厌',
]

const presets = {
  '3x3': ['最喜欢', '入坑作', '最佳剧情', '最佳作画', '最佳配乐', '最治愈', '最感动', '最想安利', '看最多次'],
  '4x4': [
    '入坑作', '最喜欢', '看最多次', '最想安利',
    '最佳剧情', '最佳画面', '最佳配乐', '最佳配音',
    '最治愈', '最感动', '最燃', '最搞笑',
    '最虐心', '最被低估', '最意难平', '年度最佳',
  ],
  '5x3': [...favorites],
}

const defaultTitleMap = {
  favorites: '动画生涯个人喜好表',
  top20: '本年度最喜欢的20部动画',
  custom: '动画个人喜好表',
}

const themeList = Object.values(GRID_THEMES)
const canvasRoot = ref(null)
const tags = ref([...favorites])
const tagInput = ref('')
const editing = ref(true)
const gridTitle = ref(defaultTitleMap[props.mode] || '动画个人喜好表')
const activeTheme = ref('light')
const filledCount = ref(0)
const totalCount = ref(props.mode === 'top20' ? 20 : 15)
const swapMode = ref(false)
const swapSourceLabel = ref('')
const confirmingClear = ref(false)
let clearTimer = null
let grid = null

const progressPercent = computed(() => {
  if (!totalCount.value) return 0
  return Math.min(100, Math.round((filledCount.value / totalCount.value) * 100))
})

function handleGridState(state) {
  filledCount.value = state.filled
  totalCount.value = state.total
  swapMode.value = state.swapMode
  swapSourceLabel.value = state.swapSourceLabel || ''
}

function renderGrid(options) {
  const prevBangumis = grid?.bangumis
  const prevEdited = grid?.edited
  grid?.destroy()
  grid = new AnimeGrid({
    el: canvasRoot.value,
    ...options,
    theme: activeTheme.value,
    initialBangumis: prevBangumis,
    edited: prevEdited,
    onStateChange: handleGridState,
  })
}

function updateCanvasTitle() {
  grid?.setTitle(gridTitle.value)
}

function selectTheme(id) {
  activeTheme.value = id
  grid?.setTheme(id)
}

function toggleSwapMode() {
  if (!grid) return
  grid.setSwapMode(!swapMode.value)
}

function handleClearAll() {
  if (!grid || filledCount.value === 0) return
  if (!confirmingClear.value) {
    confirmingClear.value = true
    clearTimeout(clearTimer)
    clearTimer = setTimeout(() => {
      confirmingClear.value = false
    }, 3200)
    return
  }
  clearTimeout(clearTimer)
  confirmingClear.value = false
  grid.clearAll()
  showToast('已清空当前格子内容', 'info')
}

function exportGridImage() {
  grid?.downloadImage()
}

function addTag() {
  const tag = tagInput.value.trim()
  if (!tag) return
  if (tags.value.includes(tag)) {
    showToast('该标签已存在', 'warning')
    return
  }
  tags.value.push(tag)
  tagInput.value = ''
}

function removeTag(tag) {
  if (tags.value.length <= 1) {
    showToast('至少需要保留 1 个标签', 'warning')
    return
  }
  tags.value = tags.value.filter(item => item !== tag)
}

function applyPreset(key) {
  if (!presets[key]) return
  tags.value = [...presets[key]]
  generateCustomGrid(false)
  showToast('已套用模板，点击格子即可填入动画', 'success')
}

function generateCustomGrid(collapse = true) {
  const count = tags.value.length
  if (!count) return
  const columns =
    count === 4 || count === 8
      ? 4
      : count <= 9
        ? 3
        : count <= 16 && count !== 10 && count !== 15
          ? 4
          : 5
  const rows = Math.max(1, Math.ceil(count / columns))
  const labels = [...tags.value, ...Array(rows * columns - count).fill('空')]
  renderGrid({
    title: gridTitle.value || '动画个人喜好表',
    key: 'diy-animes-grid',
    types: labels,
    col: columns,
    row: rows,
    aninum: count,
    copyRight: '我的个人喜好动画表',
  })
  if (collapse) {
    editing.value = false
    showToast('自定义格子已更新', 'success')
  }
}

function applyPendingTop20Sync() {
  if (props.mode !== 'top20' || !grid || !pendingTop20Sync.value) return
  const payload = consumeTop20Sync()
  if (!payload) return
  grid.bangumis = [...payload.items]
  grid.edited = true
  if (payload.title) {
    gridTitle.value = payload.title
    grid.setTitle(payload.title)
  } else {
    grid.renderCanvas()
  }
  grid.saveBangumisToLocalStorage()
  grid.notifyState()
  showToast(`已从动画分组同步前 ${payload.count} 部作品`, 'success')
}

onMounted(() => {
  if (props.mode === 'favorites') {
    renderGrid({
      title: gridTitle.value,
      key: 'margiconch-animes-grid',
      types: favorites,
      col: 5,
      row: 3,
      aninum: 15,
    })
  } else if (props.mode === 'top20') {
    renderGrid({
      title: gridTitle.value,
      key: 'margiconch-animes-grid-ex',
      types: Array.from({ length: 20 }, (_, i) => String(i + 1)),
      col: 5,
      row: 4,
      aninum: 20,
      copyRight: '我的年度动画榜单',
    })
    applyPendingTop20Sync()
  } else if (props.mode === 'custom') {
    generateCustomGrid(false)
  }
})

onActivated(() => {
  applyPendingTop20Sync()
})

watch(pendingTop20Sync, () => {
  applyPendingTop20Sync()
})

watch(storageAllowed, allowed => {
  if (allowed) grid?.resumeStorage()
})

onDeactivated(() => {
  grid?.closeOverlays()
  if (swapMode.value) grid?.setSwapMode(false)
})

onBeforeUnmount(() => {
  clearTimeout(clearTimer)
  grid?.destroy()
})
</script>
