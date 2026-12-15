<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="bgm-import-dialog"
      aria-labelledby="bgm-import-title"
      @cancel.prevent="dismiss"
      @click.self="dismiss"
    >
      <div class="bgm-import-shell">
        <header class="import-header">
          <div>
            <h2 id="bgm-import-title">从 Bangumi 导入观看记录</h2>
            <p>输入 Bangumi 用户名或主页链接，批量导入已看 / 在看动画</p>
          </div>
          <button type="button" class="close-btn" aria-label="关闭" @click="dismiss">×</button>
        </header>

        <div class="import-body">
          <form class="fetch-form" @submit.prevent="fetchCollections">
            <div class="user-input-row">
              <input
                ref="usernameInput"
                v-model="usernameInputVal"
                type="text"
                aria-label="Bangumi 用户名或主页链接"
                placeholder="输入 Bangumi 用户名 / UID，或粘贴 bgm.tv/user/... 链接"
                autocomplete="username"
              >
              <button
                v-if="fetching"
                type="button"
                class="btn-soft"
                @click="cancelFetch"
              >
                停止
              </button>
              <button
                v-else
                type="submit"
                class="btn-primary"
                :disabled="!parsedUsername || !selectedTypes.length"
              >
                拉取记录
              </button>
            </div>

            <div class="filter-controls">
              <div class="control-row">
                <span class="control-label">收藏状态</span>
                <div class="chip-group" role="group" aria-label="收藏状态">
                  <button
                    v-for="opt in statusOptions"
                    :key="opt.type"
                    type="button"
                    class="chip-btn"
                    :class="{ active: selectedTypes.includes(opt.type) }"
                    :aria-pressed="selectedTypes.includes(opt.type)"
                    @click="toggleType(opt.type)"
                  >
                    {{ opt.label }}
                  </button>
                </div>
              </div>

              <div class="control-row">
                <span class="control-label">年份筛选</span>
                <div class="chip-group">
                  <button
                    v-for="mode in yearModes"
                    :key="mode.id"
                    type="button"
                    class="chip-btn"
                    :class="{ active: yearMode === mode.id }"
                    @click="yearMode = mode.id"
                  >
                    {{ mode.label }}
                  </button>
                  <select
                    v-if="yearMode !== 'all'"
                    v-model.number="targetYear"
                    class="year-select"
                    aria-label="选择年份"
                  >
                    <option v-for="y in yearChoices" :key="y" :value="y">{{ y }} 年</option>
                  </select>
                </div>
              </div>
            </div>
          </form>

          <div v-if="fetching" class="status-box" role="status">
            <span class="spinner" aria-hidden="true"></span>
            <span>{{ progressText }}</span>
          </div>

          <div v-else-if="errorMessage" class="status-box error" role="alert">
            <span>{{ errorMessage }}</span>
          </div>

          <template v-else-if="hasFetched">
            <div v-if="!filteredRecords.length" class="status-box">
              <span>当前筛选条件下没有找到动画记录，试试切换年份或收藏状态。</span>
            </div>

            <template v-else>
              <div class="results-toolbar">
                <span class="results-summary">
                  匹配到 <strong>{{ filteredRecords.length }}</strong> 部动画
                  <template v-if="existingMatchCount > 0">
                    （{{ existingMatchCount }} 部已在榜单中）
                  </template>
                </span>
                <div class="results-quick-btns">
                  <button type="button" class="mini-btn" @click="selectAllNew">全选未导入</button>
                  <button type="button" class="mini-btn" @click="clearSelection">清空选择</button>
                </div>
              </div>

              <div v-if="filteredRecords.length > 8" class="results-filter-bar">
                <input
                  v-model="resultSearch"
                  type="search"
                  class="result-search-input"
                  aria-label="在记录中筛选片名或短评"
                  placeholder="筛选片名或短评…"
                >
                <select v-model="sortBy" class="year-select" aria-label="排序方式">
                  <option value="updated">按标记时间</option>
                  <option value="rate">按个人评分</option>
                  <option value="date">按播出日期</option>
                </select>
                <label class="hide-existing-toggle">
                  <input v-model="hideExisting" type="checkbox">
                  <span>仅看未导入</span>
                </label>
              </div>

              <div v-if="!displayedRecords.length" class="status-box">
                <span>当前筛选下没有可显示的记录。</span>
              </div>

              <div v-else class="collection-grid">
                <button
                  v-for="item in visibleRecords"
                  :key="item.id"
                  type="button"
                  class="collection-card"
                  :class="{
                    selected: selectedIds.has(item.id),
                    'already-on-board': existingIds.has(item.id),
                  }"
                  :aria-pressed="selectedIds.has(item.id)"
                  @click="toggleSelect(item.id)"
                >
                  <span class="card-cover">
                    <img
                      :src="item.preview || animeCoverUrl(item.id)"
                      alt=""
                      loading="lazy"
                      decoding="async"
                    >
                    <span v-if="item.rate > 0" class="rate-badge">★{{ item.rate }}</span>
                    <span v-if="existingIds.has(item.id)" class="exists-badge">已在榜单</span>
                    <span class="check-badge" aria-hidden="true">{{ selectedIds.has(item.id) ? '✓' : '+' }}</span>
                  </span>
                  <span class="card-meta">
                    <span class="card-title">{{ item.title }}</span>
                    <span v-if="item.comment" class="card-comment-hint">含短评</span>
                  </span>
                </button>
              </div>
              <div v-if="remainingCount > 0" class="load-more-wrap">
                <button type="button" class="btn-soft load-more-btn" @click="loadMore">
                  展开更多（还有 {{ remainingCount }} 部）
                </button>
              </div>
            </template>
          </template>
        </div>

        <footer class="import-footer">
          <div v-if="filteredRecords.length" class="import-options">
            <div class="option-pills" role="group" aria-label="导入去向">
              <button
                type="button"
                class="chip-btn"
                :class="{ active: importMode === 'pool' }"
                @click="importMode = 'pool'"
              >
                导入待排序区
              </button>
              <button
                type="button"
                class="chip-btn"
                :class="{ active: importMode === 'by-rating' }"
                @click="importMode = 'by-rating'"
              >
                按评分自动分档
              </button>
            </div>
            <label class="comment-toggle">
              <input v-model="syncComments" type="checkbox">
              <span>同时导入短评</span>
            </label>
          </div>

          <div class="footer-actions">
            <span class="selected-count">已选 {{ selectedIds.size }} 部</span>
            <div class="action-btns">
              <button type="button" class="btn-soft" @click="dismiss">取消</button>
              <button
                type="button"
                class="btn-primary"
                :disabled="!selectedIds.size"
                @click="confirmImport"
              >
                确认导入 ({{ selectedIds.size }})
              </button>
            </div>
          </div>
        </footer>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  animeCoverUrl,
  fetchUserAnimeCollections,
  parseBangumiUsername,
} from '@/utils/animeApi.js'
import { readBrowserData, saveBrowserData } from '@/utils/browserStorage.js'
import { mapRatingToTierIndex, store } from '@/utils/store.js'
import { showToast } from '@/utils/toast.js'

const emit = defineEmits(['close'])

const BGM_USER_KEY = 'animetierlist:bgm-user:v1'
const statusOptions = [
  { type: 2, label: '看过' },
  { type: 3, label: '在看' },
  { type: 4, label: '搁置' },
  { type: 5, label: '抛弃' },
  { type: 1, label: '想看' },
]
const yearModes = [
  { id: 'updated', label: '按标记年份' },
  { id: 'air', label: '按播出年份' },
  { id: 'all', label: '全部年份' },
]
const currentYear = new Date().getFullYear()
const yearChoices = Array.from({ length: 12 }, (_, idx) => currentYear - idx)

const dialog = ref(null)
const usernameInput = ref(null)
const usernameInputVal = ref(readBrowserData(BGM_USER_KEY) || '')
const selectedTypes = ref([2, 3])
const yearMode = ref('updated')
const targetYear = ref(currentYear)
const fetching = ref(false)
const hasFetched = ref(false)
const progressText = ref('正在读取 Bangumi 收藏记录…')
const errorMessage = ref('')
const PAGE_BATCH = 48
const visibleLimit = ref(PAGE_BATCH)
const resultSearch = ref('')
const sortBy = ref('updated')
const hideExisting = ref(false)
const rawRecords = ref([])
const selectedIds = reactive(new Set())
const importMode = ref('pool')
const syncComments = ref(true)
let abortController = null

const parsedUsername = computed(() => parseBangumiUsername(usernameInputVal.value))
const existingIds = computed(() => store.getAllSubjectIds())

const filteredRecords = computed(() => {
  if (yearMode.value === 'all') return rawRecords.value
  const yearPrefix = `${targetYear.value}-`
  return rawRecords.value.filter(item => {
    if (yearMode.value === 'updated') {
      return typeof item.updatedAt === 'string' && item.updatedAt.startsWith(yearPrefix)
    }
    return typeof item.date === 'string' && item.date.startsWith(yearPrefix)
  })
})

const displayedRecords = computed(() => {
  const term = resultSearch.value.trim().toLowerCase()
  const list = filteredRecords.value.filter(item => {
    if (hideExisting.value && existingIds.value.has(item.id)) return false
    if (!term) return true
    return (
      (item.title || '').toLowerCase().includes(term) ||
      (item.comment || '').toLowerCase().includes(term)
    )
  })
  if (sortBy.value === 'rate') {
    return [...list].sort((a, b) => (b.rate || 0) - (a.rate || 0) || (b.updatedAt || '').localeCompare(a.updatedAt || ''))
  }
  if (sortBy.value === 'date') {
    return [...list].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.rate || 0) - (a.rate || 0))
  }
  return list
})

const visibleRecords = computed(() => displayedRecords.value.slice(0, visibleLimit.value))
const remainingCount = computed(() => Math.max(0, displayedRecords.value.length - visibleLimit.value))
const existingMatchCount = computed(() =>
  filteredRecords.value.filter(item => existingIds.value.has(item.id)).length,
)

function loadMore() {
  visibleLimit.value += PAGE_BATCH
}

function toggleType(type) {
  if (selectedTypes.value.includes(type)) {
    if (selectedTypes.value.length <= 1) return
    selectedTypes.value = selectedTypes.value.filter(t => t !== type)
  } else {
    selectedTypes.value = [...selectedTypes.value, type]
  }
}

function applyDefaultSelection() {
  selectedIds.clear()
  for (const item of displayedRecords.value) {
    if (!existingIds.value.has(item.id)) {
      selectedIds.add(item.id)
    }
  }
}

watch(filteredRecords, () => {
  visibleLimit.value = PAGE_BATCH
  if (hasFetched.value) applyDefaultSelection()
})

watch([resultSearch, sortBy, hideExisting], () => {
  visibleLimit.value = PAGE_BATCH
})

async function fetchCollections() {
  const user = parsedUsername.value
  if (!user || !selectedTypes.value.length || fetching.value) return
  saveBrowserData(BGM_USER_KEY, user)

  abortController?.abort()
  abortController = new AbortController()
  fetching.value = true
  hasFetched.value = false
  errorMessage.value = ''
  progressText.value = '正在连接 Bangumi…'

  const typeNameMap = Object.fromEntries(statusOptions.map(o => [o.type, o.label]))
  try {
    const items = await fetchUserAnimeCollections(user, {
      types: selectedTypes.value,
      stopBeforeYear: yearMode.value === 'updated' ? targetYear.value : null,
      signal: abortController.signal,
      onProgress: ({ type, loaded, total }) => {
        const label = typeNameMap[type] || '收藏'
        progressText.value = total
          ? `正在读取「${label}」记录 (${loaded} / ${total})…`
          : `正在读取「${label}」记录 (${loaded})…`
      },
    })
    rawRecords.value = items
    hasFetched.value = true
    applyDefaultSelection()
  } catch (err) {
    if (err?.name === 'AbortError') return
    if (err?.message === 'USER_NOT_FOUND') {
      errorMessage.value = `未找到 Bangumi 用户「${user}」，请检查用户名或 UID 是否正确。`
    } else {
      errorMessage.value = '拉取 Bangumi 收藏失败，请检查网络或稍后重试。'
    }
  } finally {
    fetching.value = false
  }
}

function cancelFetch() {
  abortController?.abort()
  fetching.value = false
}

function toggleSelect(id) {
  if (selectedIds.has(id)) selectedIds.delete(id)
  else selectedIds.add(id)
}

function selectAllNew() {
  applyDefaultSelection()
}

function clearSelection() {
  selectedIds.clear()
}

function confirmImport() {
  if (!selectedIds.size) return
  const tierCount = Math.max(1, store.ranklist.length - 1)
  let imported = 0
  let autoRanked = 0

  const sourceList = [...filteredRecords.value].sort((a, b) => {
    if (sortBy.value === 'rate') return (b.rate || 0) - (a.rate || 0)
    if (sortBy.value === 'date') return (b.date || '').localeCompare(a.date || '')
    return 0
  })

  for (const item of sourceList) {
    if (!selectedIds.has(item.id)) continue
    const targetRow = importMode.value === 'by-rating' ? mapRatingToTierIndex(item.rate, tierCount) : 0
    const note = syncComments.value ? item.comment : ''
    store.AddNewAnime(animeCoverUrl(item.id), item.title, note, targetRow)
    imported++
    if (targetRow > 0) autoRanked++
  }

  if (imported) {
    const msg =
      importMode.value === 'by-rating'
        ? `已导入 ${imported} 部动画（其中 ${autoRanked} 部已按评分自动分档）`
        : `已导入 ${imported} 部动画到待排序区`
    showToast(msg, 'success')
  }
  dismiss()
}

function dismiss() {
  cancelFetch()
  dialog.value?.close()
  emit('close')
}

onMounted(() => {
  dialog.value?.showModal()
  if (!window.matchMedia('(pointer: coarse)').matches) {
    usernameInput.value?.focus()
  }
})

onBeforeUnmount(() => {
  cancelFetch()
  dialog.value?.close()
})
</script>

<style scoped>
:global(html:has(.bgm-import-dialog[open])) {
  overflow: hidden;
}

.bgm-import-dialog {
  box-sizing: border-box;
  width: min(760px, calc(100% - 28px));
  max-width: none;
  max-height: min(780px, calc(100dvh - 28px));
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: var(--ranking-radius, 18px);
  background: var(--ranking-panel, #f7f9fc);
  color: var(--ranking-ink, #192638);
  box-shadow: 0 24px 70px rgb(10 16 28 / 42%);
}

.bgm-import-dialog::backdrop {
  background: rgb(10 16 28 / 72%);
  backdrop-filter: blur(5px);
}

.bgm-import-dialog[open] {
  display: flex;
  flex-direction: column;
  max-height: min(780px, calc(100dvh - 28px));
}

.bgm-import-shell {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
  max-height: 100%;
  overflow: hidden;
}

.import-header {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px 14px;
  border-bottom: 1px solid var(--ranking-line, #dce4eb);
  background: #ffffff;
}

.import-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
}

.import-header p {
  margin: 3px 0 0;
  color: #5b6b7f;
  font-size: 13px;
}

.close-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border: 0;
  border-radius: 8px;
  background: #eef2f6;
  color: #425268;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.close-btn:hover {
  background: #e3edf3;
}

.import-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  padding: 16px 22px;
  display: grid;
  gap: 14px;
  align-content: start;
}

.fetch-form {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 12px;
  background: #ffffff;
}

.user-input-row {
  display: flex;
  gap: 8px;
}

.user-input-row input {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 9px;
  background: #f8fafc;
  color: #192638;
  font: inherit;
  font-size: 14px;
  outline: none;
}

.user-input-row input:focus {
  border-color: var(--ranking-accent, #236f86);
  background: #ffffff;
  box-shadow: 0 0 0 3px rgb(35 111 134 / 12%);
}

.filter-controls {
  display: grid;
  gap: 9px;
}

.control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.control-label {
  min-width: 60px;
  color: #5b6b7f;
  font-size: 12px;
  font-weight: 800;
}

.chip-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.chip-btn {
  min-height: 30px;
  padding: 0 11px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 999px;
  background: #f8fafc;
  color: #425268;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.14s ease;
}

.chip-btn:hover {
  border-color: rgba(35, 111, 134, 0.35);
  background: #eef7f8;
}

.chip-btn.active {
  border-color: var(--ranking-accent, #236f86);
  background: #e3f3f6;
  color: var(--ranking-accent-hover, #19596d);
}

.year-select {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 8px;
  background: #ffffff;
  color: #192638;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
}

.status-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 110px;
  padding: 18px;
  border: 1px dashed var(--ranking-line, #dce4eb);
  border-radius: 12px;
  background: #ffffff;
  color: #53647b;
  font-size: 14px;
  text-align: center;
}

.status-box.error {
  border-color: #fecaca;
  background: #fff5f5;
  color: #991b1b;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #cbd5e1;
  border-top-color: var(--ranking-accent, #236f86);
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.results-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.results-summary {
  color: #425268;
  font-size: 13px;
}

.results-quick-btns {
  display: flex;
  gap: 6px;
}

.results-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.result-search-input {
  flex: 1 1 180px;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 8px;
  background: #ffffff;
  color: #192638;
  font: inherit;
  font-size: 13px;
  outline: none;
}

.result-search-input:focus {
  border-color: var(--ranking-accent, #236f86);
}

.hide-existing-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #425268;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.mini-btn {
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 7px;
  background: #ffffff;
  color: #19596d;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.mini-btn:hover {
  background: #eef7f8;
}

.collection-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
  gap: 10px;
}

.collection-card {
  display: grid;
  grid-template-rows: auto 1fr;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 10px;
  background: #ffffff;
  color: #192638;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}

.collection-card.selected {
  border-color: var(--ranking-accent, #236f86);
  box-shadow: 0 0 0 1.5px var(--ranking-accent, #236f86);
}

.collection-card.already-on-board {
  opacity: 0.72;
}

.card-cover {
  position: relative;
  aspect-ratio: 2 / 3;
  background: #e2e8f0;
  overflow: hidden;
}

.card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.rate-badge,
.exists-badge {
  position: absolute;
  left: 5px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  line-height: 1.4;
}

.rate-badge {
  bottom: 5px;
  background: rgba(15, 23, 42, 0.82);
  color: #fde047;
}

.exists-badge {
  top: 5px;
  background: rgba(15, 23, 42, 0.8);
  color: #e2e8f0;
}

.check-badge {
  position: absolute;
  top: 5px;
  right: 5px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(12, 25, 37, 0.78);
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
}

.collection-card.selected .check-badge {
  background: var(--ranking-accent, #236f86);
}

.card-meta {
  display: grid;
  align-content: start;
  gap: 2px;
  padding: 6px 7px 8px;
}

.card-title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
}

.card-comment-hint {
  color: #236f86;
  font-size: 11px;
  font-weight: 600;
}

.load-more-wrap {
  display: flex;
  justify-content: center;
  padding: 4px 0 2px;
}

.load-more-btn {
  min-width: 200px;
}

.import-footer {
  flex: none;
  display: grid;
  gap: 10px;
  padding: 12px 22px;
  border-top: 1px solid var(--ranking-line, #dce4eb);
  background: #ffffff;
}

.import-options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.option-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.comment-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #425268;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.footer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.selected-count {
  color: #425268;
  font-size: 13px;
  font-weight: 700;
}

.action-btns {
  display: flex;
  gap: 8px;
}

.btn-primary,
.btn-soft {
  min-height: 38px;
  padding: 0 15px;
  border-radius: 9px;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.btn-primary {
  border: 0;
  background: var(--ranking-accent, #236f86);
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--ranking-accent-hover, #19596d);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-soft {
  border: 1px solid var(--ranking-line, #dce4eb);
  background: #f8fafc;
  color: #192638;
}

.btn-soft:hover {
  background: #eef4f7;
}

@media (max-width: 560px) {
  .import-header,
  .import-body,
  .import-footer {
    padding-inline: 14px;
  }

  .user-input-row {
    flex-direction: column;
  }
}
</style>
