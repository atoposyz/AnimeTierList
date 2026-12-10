<template>
  <Teleport to="body">
    <dialog ref="dialog" class="search-dialog" aria-labelledby="anime-search-title"
      @cancel.prevent="dismiss" @click.self="dismiss">
      <div class="search-shell">
        <header class="search-header">
          <div class="heading-row">
            <div>
              <h2 id="anime-search-title">添加动画</h2>
              <p>可多选海报，确认后加入待排序区。</p>
            </div>
            <button class="icon-button" type="button" aria-label="关闭" @click="dismiss">×</button>
          </div>

          <form class="search-form" role="search" @submit.prevent="search()">
            <div class="search-field">
              <input ref="searchInput" v-model="query" type="search" aria-label="动画名称"
                placeholder="输入动画名称" enterkeyhint="search" autocomplete="off">
              <button v-if="query" class="clear-button" type="button" aria-label="清空关键词"
                @click="clearSearch">×</button>
            </div>
            <button class="submit-button" type="submit" :disabled="!keyword || searchingCurrentKeyword">搜索</button>
          </form>
          <button class="view-button" type="button" :aria-pressed="popularView"
            @click="popularView ? showSuggestions() : showPopular()">本年热门</button>
        </header>

        <div ref="resultsPane" class="search-content">
          <div class="results-heading">
            <h3>{{ listTitle }}</h3>
            <span v-if="(popularView || submittedQuery) && status === 'ready' && results.length" role="status">
              共 {{ results.length }} 部
            </span>
          </div>

          <div v-if="status !== 'ready' || !results.length" class="search-state">
            <p role="status">{{ stateMessage }}</p>
            <button v-if="status === 'error'" class="retry-button" type="button"
              @click="popularView ? showPopular() : search(submittedQuery)">重试</button>
          </div>
          <div v-else class="result-grid" :class="{ 'popular-grid': !popularView && !submittedQuery }">
            <button v-for="anime in results" :key="anime.id" class="poster-card" type="button"
              :aria-label="anime.title + (anime.year ? '（' + anime.year + '）' : '')"
              :aria-pressed="selected.has(anime.id)" :title="anime.title" @click="toggleSelection(anime)">
              <span class="poster-art">
                <img v-if="(posterErrors.get(anime.id) || 0) < 2"
                  :src="posterErrors.get(anime.id) ? anime.coverUrl : anime.previewUrl"
                  alt="" loading="lazy" decoding="async" @error="recordPosterError(anime.id)">
                <span v-else class="poster-placeholder">暂无海报</span>
                <span class="poster-add" aria-hidden="true">{{ selected.has(anime.id) ? '✓' : '+' }}</span>
              </span>
              <span class="poster-caption">
                <span class="poster-title">{{ anime.title }}</span>
                <span v-if="anime.year" class="poster-year">{{ anime.year }}</span>
              </span>
            </button>
          </div>
        </div>
        <footer class="selection-bar">
          <span role="status">已选 {{ selected.size }} 部</span>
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
import { fetchYearPopularAnime } from '@/utils/popularAnime.js'

const emit = defineEmits(['closesearchbox'])
const searchEndpoint = 'https://api.bgm.tv/search/subject/'
const coverEndpoint = 'https://api.bgm.tv/v0/subjects/'
const coverProxy = 'https://proxyz-tau.vercel.app/api/proxy-image?url='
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
const popularView = ref(false)
const results = ref(suggestions)
const status = ref('ready')
const posterErrors = reactive(new Map())
const selected = reactive(new Map())
const cache = new Map()
let activeRequest

const keyword = computed(() => query.value.trim())
const searchingCurrentKeyword = computed(() => status.value === 'loading' && submittedQuery.value === keyword.value)
const listTitle = computed(() => {
  if (popularView.value) return `${new Date().getFullYear()} 热门动画`
  if (submittedQuery.value) return `「${submittedQuery.value}」的搜索结果`
  return '2026 热门推荐'
})
const stateMessage = computed(() => {
  if (status.value === 'loading') return popularView.value ? '正在加载本年热门动画…' : '正在搜索动画…'
  if (status.value === 'error') return '暂时无法连接番组计划。'
  if (popularView.value) return '暂时没有本年热门动画。'
  return '没有找到动画，试试其他片名。'
})

function formatResult(anime) {
  const image = coverEndpoint + anime.id + '/image?type='
  return {
    id: Number(anime.id),
    title: anime.name_cn?.trim() || anime.name?.trim() || '未命名动画',
    year: /^[0-9]{4}/.exec(anime.air_date || anime.date || '')?.[0],
    previewUrl: image + 'medium',
    coverUrl: coverProxy + encodeURIComponent(image + 'common'),
  }
}

function recordPosterError(id) {
  posterErrors.set(id, (posterErrors.get(id) || 0) + 1)
}

function showResults(items) {
  posterErrors.clear()
  results.value = items
  status.value = 'ready'
  if (resultsPane.value) resultsPane.value.scrollTop = 0
}

function cancelRequest() {
  activeRequest?.abort()
  activeRequest = undefined
}

async function loadResults(load) {
  cancelRequest()
  const request = new AbortController()
  activeRequest = request
  status.value = 'loading'
  if (resultsPane.value) resultsPane.value.scrollTop = 0
  try {
    const items = await load(request.signal)
    if (activeRequest === request) showResults(items)
  } catch {
    if (activeRequest === request) status.value = 'error'
  } finally {
    if (activeRequest === request) activeRequest = undefined
  }
}

function search(term = keyword.value) {
  if (!term || (status.value === 'loading' && submittedQuery.value === term)) return
  popularView.value = false
  submittedQuery.value = term
  return loadResults(async signal => {
    const cached = cache.get(term)
    if (cached) return cached
    const params = new URLSearchParams({ type: '2', responseGroup: 'small', max_results: '12' })
    const response = await fetch(searchEndpoint + encodeURIComponent(term) + '?' + params, { signal })
    if (!response.ok) throw new Error('Search response: ' + response.status)
    const data = await response.json()
    if (!Array.isArray(data.list) && data.results !== 0) throw new Error('Unexpected search response')
    const unique = new Map()
    for (const anime of data.list || []) {
      if (anime?.id && !unique.has(anime.id)) unique.set(anime.id, formatResult(anime))
    }
    const matches = Array.from(unique.values())
    cache.set(term, matches)
    return matches
  })
}

function showPopular() {
  submittedQuery.value = ''
  popularView.value = true
  return loadResults(async signal => (await fetchYearPopularAnime(signal)).map(formatResult))
}

function showSuggestions() {
  cancelRequest()
  submittedQuery.value = ''
  popularView.value = false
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
  if (selected.has(anime.id)) selected.delete(anime.id)
  else selected.set(anime.id, anime)
}

function confirmSelection() {
  if (!selected.size) return
  for (const anime of selected.values()) store.AddNewAnime(anime.coverUrl)
  dismiss()
}

onMounted(() => {
  dialog.value.showModal()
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

.search-header > .view-button {
  margin-top: 8px;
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
  background: #e7edf3;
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
