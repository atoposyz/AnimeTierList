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
            <span class="theme-swatch" :style="{ background: item.swatch || item.bg, borderColor: item.swatchBorder || item.border }"></span>
            <span>{{ item.label }}</span>
          </button>
        </div>

        <div class="grid-action-group">
          <button
            v-if="canUndo || filledCount > 0"
            type="button"
            class="grid-ctrl-btn icon-only"
            :disabled="!canUndo"
            title="撤销上一步 (Ctrl+Z)"
            aria-label="撤销"
            @click="handleUndo"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 14 4 9 9 4" />
              <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
            </svg>
          </button>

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
            <span>{{ swapMode ? '退出交换' : '交换' }}</span>
          </button>

          <button
            v-if="mode === 'top20' && hasTierRankedItems"
            type="button"
            class="grid-ctrl-btn"
            @click="pullFromTierBoard"
          >
            <span>导入前 20</span>
          </button>

          <button
            v-if="filledCount > 0"
            type="button"
            class="grid-ctrl-btn"
            @click="copyGridShareLink"
          >
            <span>分享链接</span>
          </button>

          <button
            v-if="filledCount > 0"
            type="button"
            class="grid-ctrl-btn"
            :class="confirmingClear ? 'danger' : 'danger-soft'"
            @click="handleClearAll"
          >
            <span>{{ confirmingClear ? '确认清空？' : '清空' }}</span>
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
          <button type="button" class="preset-btn" @click="applyPreset('2026')">2026 年度九宫格</button>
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
import { useRoute, useRouter } from 'vue-router'
import AnimeGrid, { GRID_THEMES } from '@/utils/animeGrid.js'
import { readBrowserData, saveBrowserData, storageAllowed } from '@/utils/browserStorage.js'
import { consumeTop20Sync, pendingTop20Sync, syncTierToTop20 } from '@/utils/gridBridge.js'
import { decodeGridShare, encodeGridShare } from '@/utils/gridShare.js'
import { store } from '@/utils/store.js'
import { showToast } from '@/utils/toast.js'

const props = defineProps({
  mode: { type: String, required: true },
})

const route = useRoute()
const router = useRouter()

const GRID_META_KEY = `animetierlist:grid-meta:${props.mode}:v1`
const CUSTOM_TAGS_KEY = 'animetierlist:grid-custom-tags:v1'

const favorites = [
  '入坑作', '最喜欢', '看最多次', '最想安利',
  '最佳剧情', '最佳画面', '最佳配乐', '最佳配音',
  '最治愈', '最感动', '最虐心', '最被低估',
  '最过誉', '最离谱', '最讨厌',
]

const presets = {
  '2026': ['年度最佳', '最惊喜黑马', '最佳作画', '最佳配乐', '最催泪', '最上头', '最佳角色', '最想安利', '年度意难平'],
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

function loadSavedMeta() {
  try {
    const raw = readBrowserData(GRID_META_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function loadSavedTags() {
  if (props.mode !== 'custom') return [...favorites]
  try {
    const raw = readBrowserData(CUSTOM_TAGS_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (Array.isArray(parsed) && parsed.length) {
      return parsed.map(t => String(t).trim()).filter(Boolean)
    }
  } catch {
    // Ignore malformed saved custom tags.
  }
  return [...favorites]
}

const initialMeta = loadSavedMeta()
const themeList = Object.values(GRID_THEMES)
const canvasRoot = ref(null)
const tags = ref(loadSavedTags())
const tagInput = ref('')
const editing = ref(true)
const gridTitle = ref(initialMeta?.title || defaultTitleMap[props.mode] || '动画个人喜好表')
const activeTheme = ref(GRID_THEMES[initialMeta?.theme] ? initialMeta.theme : 'light')
const filledCount = ref(0)
const totalCount = ref(props.mode === 'top20' ? 20 : 15)
const swapMode = ref(false)
const swapSourceLabel = ref('')
const canUndo = ref(false)
const confirmingClear = ref(false)
let clearTimer = null
let grid = null
let metaEdited = false
let keydownBound = false

const hasTierRankedItems = computed(() => store.ranklist.slice(1).some(row => row.urls.length > 0))
const progressPercent = computed(() => {
  if (!totalCount.value) return 0
  return Math.min(100, Math.round((filledCount.value / totalCount.value) * 100))
})

function persistMeta() {
  saveBrowserData(
    GRID_META_KEY,
    JSON.stringify({
      title: gridTitle.value,
      theme: activeTheme.value,
    }),
  )
}

function persistTags() {
  if (props.mode === 'custom') {
    saveBrowserData(CUSTOM_TAGS_KEY, JSON.stringify(tags.value))
  }
}

function handleGridState(state) {
  filledCount.value = state.filled
  totalCount.value = state.total
  swapMode.value = state.swapMode
  swapSourceLabel.value = state.swapSourceLabel || ''
  canUndo.value = Boolean(state.canUndo)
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
  metaEdited = true
  grid?.setTitle(gridTitle.value)
  persistMeta()
}

function selectTheme(id) {
  metaEdited = true
  activeTheme.value = id
  grid?.setTheme(id)
  persistMeta()
}

function handleUndo() {
  if (grid?.undo()) {
    showToast('已撤销上一步操作', 'info')
  }
}

function pullFromTierBoard() {
  const count = syncTierToTop20(store.ranklist, store.boardTitle)
  if (!count) {
    showToast('当前动画分组里还没有已分级的作品', 'warning')
    return
  }
  applyPendingTop20Sync()
}

function copyGridShareLink() {
  if (!grid || filledCount.value === 0) return
  try {
    const code = encodeGridShare({
      title: gridTitle.value,
      theme: activeTheme.value,
      bangumis: grid.bangumis.slice(0, grid.aninum),
      types: props.mode === 'custom' ? tags.value : null,
    })
    const href = router.resolve({ name: props.mode, query: { grid: code } }).href
    const fullUrl = `${window.location.origin}${window.location.pathname}${href}`
    navigator.clipboard
      .writeText(fullUrl)
      .then(() => showToast('格子分享链接已复制到剪贴板', 'success'))
      .catch(() => showToast('复制失败，请检查浏览器剪贴板权限', 'warning'))
  } catch {
    showToast('生成分享链接失败', 'error')
  }
}

function applySharedGridIfPresent(rawGrid) {
  if (typeof rawGrid !== 'string' || !rawGrid.trim() || !grid) return
  try {
    const decoded = decodeGridShare(rawGrid)
    if (decoded.title) {
      gridTitle.value = decoded.title
      grid.setTitle(decoded.title)
    }
    if (GRID_THEMES[decoded.theme]) {
      activeTheme.value = decoded.theme
      grid.setTheme(decoded.theme)
    }
    if (props.mode === 'custom' && Array.isArray(decoded.types) && decoded.types.length) {
      tags.value = decoded.types
      persistTags()
      generateCustomGrid(true)
    }
    grid.applyBangumis(decoded.bangumis)
    metaEdited = true
    persistMeta()
    showToast('已导入分享的动画格子（可点撤销恢复）', 'success')
  } catch {
    showToast('格子分享链接无效或已损坏', 'error')
  }
  router.replace({ name: props.mode, query: {} })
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
  persistTags()
}

function applyPendingTop20Sync() {
  if (props.mode !== 'top20' || !grid || !pendingTop20Sync.value) return
  const payload = consumeTop20Sync()
  if (!payload) return
  grid.applyBangumis(payload.items)
  if (payload.title) {
    gridTitle.value = payload.title
    grid.setTitle(payload.title)
    persistMeta()
  }
  showToast(`已从动画分组同步前 ${payload.count} 部作品`, 'success')
}

function onKeydown(event) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return
  if (event.key.toLowerCase() !== 'z') return
  const active = document.activeElement
  if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
    return
  }
  if (grid?.undo()) {
    event.preventDefault()
    showToast('已撤销上一步操作', 'info')
  }
}

function bindKeydown() {
  if (keydownBound) return
  window.addEventListener('keydown', onKeydown)
  keydownBound = true
}

function unbindKeydown() {
  if (!keydownBound) return
  window.removeEventListener('keydown', onKeydown)
  keydownBound = false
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
  if (route.query.grid) {
    applySharedGridIfPresent(route.query.grid)
  }
  bindKeydown()
})

onActivated(() => {
  applyPendingTop20Sync()
  if (route.query.grid) {
    applySharedGridIfPresent(route.query.grid)
  }
  bindKeydown()
})

watch(() => route.query.grid, val => {
  if (val) applySharedGridIfPresent(val)
})

watch(pendingTop20Sync, () => {
  applyPendingTop20Sync()
})

watch(storageAllowed, allowed => {
  if (!allowed) return
  grid?.resumeStorage()
  if (!metaEdited) {
    const saved = loadSavedMeta()
    if (saved?.title) {
      gridTitle.value = saved.title
      grid?.setTitle(saved.title)
    }
    if (GRID_THEMES[saved?.theme]) {
      activeTheme.value = saved.theme
      grid?.setTheme(saved.theme)
    }
    if (props.mode === 'custom') {
      const savedTags = loadSavedTags()
      if (savedTags.length && JSON.stringify(savedTags) !== JSON.stringify(tags.value)) {
        tags.value = savedTags
        generateCustomGrid(false)
      }
    }
  }
})

onDeactivated(() => {
  unbindKeydown()
  grid?.closeOverlays()
  if (swapMode.value) grid?.setSwapMode(false)
})

onBeforeUnmount(() => {
  unbindKeydown()
  clearTimeout(clearTimer)
  grid?.destroy()
})
</script>
