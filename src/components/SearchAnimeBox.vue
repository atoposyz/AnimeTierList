<template>
  <Teleport to="body">
    <dialog ref="dialog" class="search-dialog" aria-labelledby="anime-search-title"
      @cancel.prevent="dismiss" @click.self="dismiss">
      <div class="search-shell">
        <header class="search-header">
          <div class="heading-row">
            <h2 id="anime-search-title">添加动画</h2>
            <button class="icon-button" type="button" aria-label="关闭" @click="dismiss">×</button>
          </div>

          <form class="search-form" role="search" @submit.prevent="search()">
            <div class="search-field">
              <input ref="searchInput" v-model="query" type="search" aria-label="动画名称或 Bangumi 链接"
                placeholder="输入片名，或粘贴 Bangumi 链接 / ID" enterkeyhint="search" autocomplete="off">
              <button v-if="query" class="clear-button" type="button" aria-label="清空关键词"
                @click="clearSearch">×</button>
            </div>
            <button class="submit-button" type="submit" :disabled="!keyword || searchingCurrentKeyword">搜索</button>
          </form>
          <div class="browse-row">
            <select
              v-model.number="browseYear"
              class="year-picker"
              aria-label="选择浏览年份"
              @change="onYearChange"
            >
              <option v-for="y in BROWSE_YEARS" :key="y" :value="y">{{ y }}年</option>
            </select>
            <div class="browse-filters" role="group" aria-label="浏览动画">
              <button v-for="filter in currentBrowseFilters" :key="filter.id" class="view-button" type="button"
                :aria-pressed="browseFilter?.id === filter.id"
                @click="browseFilter?.id === filter.id ? showSuggestions() : showBrowse(filter)">{{ filter.label }}</button>
            </div>
            <button
              type="button"
              class="view-button custom-url-toggle"
              :aria-pressed="showCustomUrlForm"
              @click="showCustomUrlForm = !showCustomUrlForm"
            >+ 图片链接</button>
          </div>
          <form v-if="showCustomUrlForm" class="custom-url-panel" @submit.prevent="addCustomImageUrl">
            <input
              v-model="customImageUrl"
              type="url"
              aria-label="自定义海报图片直链"
              placeholder="粘贴图片直链（https://...）"
              required
            >
            <input
              v-model="customImageTitle"
              type="text"
              aria-label="动画名称"
              placeholder="片名（可选）"
            >
            <button type="submit" class="submit-button custom-url-submit" :disabled="!isValidCustomUrl">加入</button>
          </form>
        </header>

        <div ref="resultsPane" class="search-content">
          <div class="results-heading">
            <h3>{{ listTitle }}</h3>
            <span v-if="(browseFilter || submittedQuery) && status === 'ready' && results.length" role="status">
              {{ browseFilter?.sortLabel ? `${browseFilter.sortLabel} · ` : '' }}共 {{ results.length }} 部
            </span>
          </div>

          <div v-if="status !== 'ready' || !results.length" class="search-state">
            <p role="status">{{ stateMessage }}</p>
            <button v-if="status === 'error'" class="retry-button" type="button"
              @click="browseFilter ? showBrowse(browseFilter) : search(submittedQuery)">重试</button>
          </div>
          <div v-else class="result-grid" :class="{ 'popular-grid': !browseFilter && !submittedQuery }">
            <button v-for="(anime, idx) in visibleResults" :key="anime.id" class="poster-card" type="button"
              :class="{ 'is-existing': existingIds.has(anime.id) }"
              :aria-label="anime.title + (anime.year ? '（' + anime.year + '）' : '')"
              :aria-pressed="selected.has(anime.id)" :title="anime.title" @click="toggleSelection(anime)">
              <span class="poster-art">
                <img v-if="(posterErrors.get(anime.id) || 0) < 2"
                  :src="posterErrors.get(anime.id) ? anime.coverUrl : anime.previewUrl"
                  alt=""
                  :loading="idx < 8 ? 'eager' : 'lazy'"
                  :fetchpriority="idx < 8 ? 'high' : undefined"
                  decoding="async"
                  @error="recordPosterError(anime.id)">
                <span v-else class="poster-placeholder">暂无海报</span>
                <span v-if="existingIds.has(anime.id)" class="poster-existing-badge">已在榜单</span>
                <span v-else class="poster-add" aria-hidden="true">{{ selected.has(anime.id) ? '✓' : '+' }}</span>
              </span>
              <span class="poster-caption">
                <span class="poster-title">{{ anime.title }}</span>
                <span v-if="anime.year" class="poster-year">{{ anime.year }}</span>
              </span>
            </button>
          </div>
          <div v-if="status === 'ready' && remainingCount > 0" class="load-more-wrap">
            <button type="button" class="view-button load-more-btn" @click="loadMore">
              加载更多（还有 {{ remainingCount }} 部）
            </button>
          </div>
        </div>
        <footer class="selection-bar">
          <div class="selection-status">
            <span role="status">已选 {{ selected.size }} 部</span>
            <button v-if="selected.size" type="button" class="clear-selected-btn" @click="selected.clear()">清空已选</button>
          </div>
          <div class="selection-actions">
            <button class="view-button" type="button" @click="dismiss">取消</button>
            <button class="submit-button" type="button" :disabled="!selected.size" @click="confirmSelection">
              确认加入
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onDeactivated, onMounted, reactive, ref, watch } from 'vue'
import { store } from '@/utils/store.js'
import { showToast } from '@/utils/toast.js'
import {
  BROWSE_YEARS,
  animeCoverUrl,
  animePreviewUrl,
  fetchAnimeSubject,
  getAnimeBrowseFilters,
  parseBangumiSubjectId,
  prefetchBrowseData,
  searchBangumiAnime,
} from '@/utils/animeApi.js'

const emit = defineEmits(['closesearchbox'])
// 参考番组计划 2026 年已播动画的在看与看过人数。
const suggestions = [
  { id: 604826, name_cn: '超辉夜姬！' },
  { id: 515759, name_cn: '葬送的芙莉莲 第二季' },
  { id: 622206, name_cn: '尼古喵喵' },
  { id: 501963, name_cn: '无职转生 第三季 ～到了异世界就拿出真本事～' },
  { id: 443831, name_cn: 'Fate/strange Fake' },
  { id: 554779, name_cn: '学生会也有洞！' },
  { id: 525565, name_cn: '相反的你和我' },
  { id: 543360, name_cn: '上伊那牡丹，酒醉身姿似百合花般' },
  { id: 472741, name_cn: '咒术回战 死灭回游 前篇' },
].map(formatResult)

const dialog = ref(null)
const searchInput = ref(null)
const resultsPane = ref(null)
const query = ref('')
const submittedQuery = ref('')
const browseYear = ref(BROWSE_YEARS[0])
const browseFilter = ref(null)
const showCustomUrlForm = ref(false)
const customImageUrl = ref('')
const customImageTitle = ref('')
const isValidCustomUrl = computed(() => /^https?:\/\/\S+/i.test(customImageUrl.value.trim()))

function addCustomImageUrl() {
  const url = customImageUrl.value.trim()
  if (!/^https?:\/\/\S+/i.test(url)) return
  const title = customImageTitle.value.trim() || '自定义海报'
  store.AddNewAnime(url, title)
  customImageUrl.value = ''
  customImageTitle.value = ''
  showToast('已通过图片链接添加到待排序区', 'success')
}
const PAGE_BATCH = 24
const results = ref(suggestions)
const visibleLimit = ref(PAGE_BATCH)
const status = ref('ready')
const errorHint = ref('')
const posterErrors = reactive(new Map())
const selected = reactive(new Map())
let activeRequest

const currentBrowseFilters = computed(() => getAnimeBrowseFilters(browseYear.value))
const existingIds = computed(() => store.getAllSubjectIds())
const visibleResults = computed(() => results.value.slice(0, visibleLimit.value))
const remainingCount = computed(() => Math.max(0, results.value.length - visibleLimit.value))

function loadMore() {
  visibleLimit.value += PAGE_BATCH
}

const keyword = computed(() => query.value.trim())
const searchingCurrentKeyword = computed(() => status.value === 'loading' && submittedQuery.value === keyword.value)
const listTitle = computed(() => {
  if (browseFilter.value) return browseFilter.value.title
  if (submittedQuery.value) {
    const id = parseBangumiSubjectId(submittedQuery.value)
    return id ? `Bangumi 条目 #${id}` : `「${submittedQuery.value}」的搜索结果`
  }
  return '2026 热门推荐'
})
const stateMessage = computed(() => {
  if (status.value === 'loading') return browseFilter.value ? `正在加载${browseFilter.value.title}…` : '正在搜索动画…'
  if (status.value === 'error') return errorHint.value || '暂时无法连接番组计划。'
  if (browseFilter.value) return '这个分类暂时没有动画。'
  return '没有找到动画，试试其他片名或 Bangumi ID。'
})

function formatResult(anime) {
  return {
    id: anime.id,
    title: anime.title || anime.name_cn,
    year: /^[0-9]{4}/.exec(anime.date || '')?.[0],
    previewUrl: animePreviewUrl(anime),
    coverUrl: animeCoverUrl(anime.id),
  }
}

function recordPosterError(id) {
  posterErrors.set(id, (posterErrors.get(id) || 0) + 1)
}

function showResults(items) {
  posterErrors.clear()
  visibleLimit.value = PAGE_BATCH
  results.value = items
  status.value = 'ready'
  if (resultsPane.value) resultsPane.value.scrollTop = 0
}

function cancelRequest() {
  activeRequest = undefined
}

async function loadResults(load) {
  cancelRequest()
  const request = {}
  activeRequest = request
  errorHint.value = ''
  status.value = 'loading'
  if (resultsPane.value) resultsPane.value.scrollTop = 0
  try {
    const items = await load()
    if (activeRequest === request) showResults(items)
  } catch (err) {
    if (activeRequest === request) {
      errorHint.value =
        err?.message === 'NOT_ANIME'
          ? '该 Bangumi 条目不是动画类型，请确认条目 ID。'
          : err?.message?.includes('404')
            ? '未找到对应的 Bangumi 动画条目。'
            : ''
      status.value = 'error'
    }
  } finally {
    if (activeRequest === request) activeRequest = undefined
  }
}

function search(term = keyword.value) {
  if (!term || (status.value === 'loading' && submittedQuery.value === term)) return
  browseFilter.value = null
  submittedQuery.value = term
  const subjectId = parseBangumiSubjectId(term)
  if (subjectId) {
    return loadResults(async () => (await fetchAnimeSubject(subjectId)).map(formatResult))
  }
  return loadResults(async () => (await searchBangumiAnime(term)).map(formatResult))
}

function showBrowse(filter) {
  submittedQuery.value = ''
  browseFilter.value = filter
  return loadResults(async () => (await filter.load()).map(formatResult))
}

function onYearChange() {
  const activeId = browseFilter.value?.id || 'popular'
  const matched = currentBrowseFilters.value.find(item => item.id === activeId) || currentBrowseFilters.value[0]
  if (matched) showBrowse(matched)
}

function showSuggestions() {
  cancelRequest()
  submittedQuery.value = ''
  browseFilter.value = null
  showResults(suggestions)
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}

watch(keyword, value => {
  if (value || !submittedQuery.value) return
  showSuggestions()
})

function dismiss() {
  cancelRequest()
  dialog.value?.close()
  emit('closesearchbox')
}

function toggleSelection(anime) {
  if (existingIds.value.has(anime.id)) {
    showToast('该动画已在当前榜单中', 'info')
    return
  }
  if (selected.has(anime.id)) selected.delete(anime.id)
  else selected.set(anime.id, anime)
}

function confirmSelection() {
  if (!selected.size) return
  for (const anime of selected.values()) store.AddNewAnime(anime.coverUrl, anime.title)
  dismiss()
}

onMounted(() => {
  dialog.value.showModal()
  prefetchBrowseData()
  if (!window.matchMedia('(pointer: coarse)').matches) searchInput.value?.focus()
})
onDeactivated(dismiss)
onBeforeUnmount(() => {
  cancelRequest()
  dialog.value?.close()
})
</script>

<style scoped>
:global(html:has(.search-dialog[open])) {
  overflow: hidden;
}

.search-dialog {
  width: min(790px, calc(100% - 32px));
  max-width: none;
  max-height: min(760px, calc(100dvh - 32px));
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--ranking-line);
  border-radius: var(--ranking-radius);
  background: var(--ranking-panel);
  color: var(--ranking-ink);
  box-shadow: 0 24px 70px rgb(10 16 28 / 40%);
}

.search-dialog::backdrop {
  background: rgb(10 16 28 / 72%);
  backdrop-filter: blur(5px);
}

.search-dialog[open],
.search-shell {
  display: flex;
  flex-direction: column;
}

.search-shell {
  min-width: 0;
  min-height: 0;
}

.search-header {
  flex: none;
  padding: 18px 22px 16px;
  border-bottom: 1px solid var(--ranking-line);
  background: #fff;
}

.heading-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.heading-row h2 {
  margin: 0;
  font-size: 23px;
  font-weight: 800;
  line-height: 1.3;
}

.heading-row p {
  margin: 4px 0 0;
  color: #53647b;
  font-size: 13px;
}

.icon-button,
.clear-button {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  min-width: 34px;
  min-height: 34px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #425268;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.icon-button {
  background: #eef2f6;
}

.icon-button:hover,
.clear-button:hover {
  background: #e3edf3;
}

.search-form {
  display: flex;
  align-items: stretch;
  gap: 8px;
}

.search-field {
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
  padding-right: 4px;
  border: 1px solid var(--ranking-line);
  border-radius: 10px;
  background: #f7f9fc;
}

.search-field:focus-within {
  border-color: var(--ranking-accent);
  box-shadow: 0 0 0 3px rgb(35 111 134 / 12%);
}

.search-field input {
  flex: 1;
  min-width: 0;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--ranking-ink);
  font: inherit;
  font-size: 16px;
  line-height: 1.4;
}

.search-field input::-webkit-search-cancel-button {
  appearance: none;
}

.submit-button,
.retry-button,
.view-button {
  min-height: 42px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: var(--ranking-accent);
  color: #fff;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.browse-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

.year-picker {
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--ranking-line);
  border-radius: 9px;
  background: #f8fafc;
  color: var(--ranking-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.browse-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.custom-url-toggle {
  margin-left: auto;
}

.custom-url-panel {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
  padding: 9px;
  border: 1px dashed var(--ranking-line);
  border-radius: 10px;
  background: #f8fafc;
}

.custom-url-panel input {
  flex: 1 1 180px;
  min-width: 0;
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--ranking-line);
  border-radius: 8px;
  background: #ffffff;
  color: var(--ranking-ink);
  font: inherit;
  font-size: 13px;
}

.custom-url-submit {
  min-height: 36px;
  padding: 0 14px;
}

.view-button {
  min-height: 36px;
  padding: 0 12px;
  border-color: var(--ranking-line);
  background: #fff;
  color: var(--ranking-ink);
}

.view-button:hover,
.view-button[aria-pressed="true"] {
  border-color: var(--ranking-accent);
  background: #e6f2f5;
  color: var(--ranking-accent-hover);
}

.submit-button:hover:not(:disabled),
.retry-button:hover {
  background: var(--ranking-accent-hover);
}

.submit-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.search-content {
  min-height: 0;
  padding: 14px 22px 20px;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.results-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.results-heading h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 750;
  overflow-wrap: anywhere;
}

.results-heading span,
.poster-year {
  color: #53647b;
  font-size: 12px;
  white-space: nowrap;
}

.search-state {
  display: grid;
  place-items: center;
  gap: 12px;
  min-height: 140px;
  padding: 20px;
  border: 1px dashed var(--ranking-line);
  border-radius: 12px;
  background: #fff;
  color: #53647b;
  text-align: center;
}

.result-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.popular-grid > :nth-child(n + 9) {
  display: none;
}

.poster-card {
  display: grid;
  grid-template-rows: auto 1fr;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--ranking-line);
  border-radius: 11px;
  background: #fff;
  color: var(--ranking-ink);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.poster-card:hover {
  border-color: var(--ranking-accent);
  box-shadow: 0 6px 15px rgb(25 38 56 / 14%);
}

.poster-card[aria-pressed="true"] {
  border-color: var(--ranking-accent);
  box-shadow: 0 0 0 1px var(--ranking-accent);
}

.poster-art {
  position: relative;
  display: grid;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  background: linear-gradient(110deg, #e7edf3 8%, #f3f6fa 18%, #e7edf3 33%);
  background-size: 200% 100%;
  animation: poster-shimmer 1.3s linear infinite;
}

@keyframes poster-shimmer {
  to {
    background-position-x: -200%;
  }
}

.load-more-wrap {
  display: flex;
  justify-content: center;
  margin-top: 14px;
}

.load-more-btn {
  min-width: 200px;
}

.poster-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.poster-placeholder {
  place-self: center;
  color: #53647b;
  font-size: 12px;
}

.poster-add {
  position: absolute;
  top: 6px;
  right: 6px;
  display: grid;
  place-items: center;
  width: 25px;
  height: 25px;
  border-radius: 50%;
  background: rgb(12 25 37 / 86%);
  color: #fff;
  font-size: 19px;
  line-height: 1;
}

.poster-card.is-existing {
  opacity: 0.72;
}

.poster-existing-badge {
  position: absolute;
  top: 6px;
  right: 6px;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgb(15 23 42 / 86%);
  color: #e2e8f0;
  font-size: 11px;
  font-weight: 700;
}

.selection-status {
  display: flex;
  align-items: center;
  gap: 10px;
}

.clear-selected-btn {
  border: 0;
  padding: 2px 8px;
  border-radius: 6px;
  background: #eef4f7;
  color: #19596d;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.clear-selected-btn:hover {
  background: #dff0f2;
}

.poster-card[aria-pressed="true"] .poster-add {
  background: var(--ranking-accent-hover);
}

.selection-bar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 22px;
  border-top: 1px solid var(--ranking-line);
  background: #fff;
  font-size: 14px;
}

.selection-actions {
  display: flex;
  align-items: stretch;
  gap: 8px;
}

.poster-caption {
  display: grid;
  align-content: start;
  gap: 3px;
  padding: 8px 9px 9px;
}

.poster-title {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

@media (max-width: 600px) {
  .search-dialog {
    width: calc(100% - 20px);
    max-height: calc(100dvh - 20px);
  }

  .search-header {
    padding: 14px 12px 12px;
  }

  .search-content {
    padding: 12px 12px 15px;
  }

  .selection-bar {
    padding: 8px 12px;
  }

  .result-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .popular-grid > :nth-child(n + 9) {
    display: grid;
  }

  .poster-caption {
    padding: 6px 7px 8px;
  }
}

@media (max-width: 350px) {
  .result-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
