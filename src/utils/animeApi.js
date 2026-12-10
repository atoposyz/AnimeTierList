import { cachedAnimeList } from './animeRequestCache.js'

const bangumi = 'https://api.bgm.tv'
const gridApi = 'https://lab.magiconch.com/api/bangumi/'
const coverProxy = 'https://proxyz-tau.vercel.app/api/proxy-image'
const sixHours = 6 * 60 * 60 * 1000
const oneDay = 4 * sixHours
const popularLimit = 30
const popularPageSize = 20
const browseYear = 2026
const browsePageSize = 50
const movieCategory = 3
const collectionSortLabel = '收藏人数降序'
const seasonalPlatforms = new Set(['TV', 'WEB'])
const promotionalTags = new Set(['MV', 'PV', 'CM', '预告片', '宣传片', '样片'])
const shortFilmTags = new Set(['短片', '动画短片'])
const runtimeFields = new Set(['片长', '时长', '片長', '時長', '上映時間'])
const distributionFields = new Set(['发行', '发行方', '发行公司', '配给', '配給'])
const shortFilmMinutes = 40
const theatricalDatePattern = new RegExp(`${browseYear}(?:年\\s*\\d{1,2}月\\s*\\d{1,2}[日号號]|[-/.]\\d{1,2}[-/.]\\d{1,2})`)

export const animeBrowseFilters = [
  { id: 'popular', label: '本年热门', title: '本年热门动画', load: fetchYearPopularAnime },
  ...[1, 2, 3, 4].map(quarter => ({
    id: `q${quarter}`,
    label: `${browseYear}Q${quarter}`,
    title: `${browseYear}Q${quarter} 动画`,
    sortLabel: collectionSortLabel,
    load: () => fetchQuarterAnime(quarter),
  })),
  { id: 'movies', label: '剧场版', title: `${browseYear} 年剧场版`, sortLabel: collectionSortLabel, load: fetchYearMovies },
]

function imageUrl(id, size) {
  return `${bangumi}/v0/subjects/${id}/image?type=${size}`
}

export function animeCoverUrl(id) {
  return `${coverProxy}?url=${encodeURIComponent(imageUrl(id, 'common'))}`
}

export function animeDisplayCoverUrl(id) {
  return imageUrl(id, 'medium')
}

export function animeCoverSubjectId(source, size) {
  try {
    let url = new URL(source)
    if (`${url.origin}${url.pathname}` === coverProxy) url = new URL(url.searchParams.get('url'))
    if (url.origin !== bangumi || (size && url.searchParams.get('type') !== size)) return
    const id = Number(url.pathname.match(/^\/v0\/subjects\/(\d+)\/image$/)?.[1])
    if (Number.isSafeInteger(id) && id > 0) return id
  } catch {
    // Uploaded images and other imported sources can use a different URL format.
  }
}

export function upgradeAnimeCover(source) {
  const id = animeCoverSubjectId(source, 'common')
  return id ? animeDisplayCoverUrl(id) : source
}

export function animePreviewUrl(anime) {
  return anime.preview || animeDisplayCoverUrl(anime.id)
}

function compactResults(items) {
  const unique = new Map()
  for (const anime of items) {
    const id = Number(anime?.id)
    if (!Number.isSafeInteger(id) || id <= 0 || unique.has(id)) continue
    const preview = anime.images?.medium?.replace(/^http:/i, 'https:')
    unique.set(id, {
      id,
      title: anime.name_cn?.trim() || anime.name?.trim() || anime.title?.trim() || '未命名动画',
      date: anime.air_date || anime.date || '',
      preview: preview?.startsWith('https://') ? preview : undefined,
    })
  }
  return Array.from(unique.values())
}

async function requestJson(url, options) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    if (!response.ok) throw new Error('Anime API response: ' + response.status)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchAnimeTitle(id) {
  const titles = await cachedAnimeList(`bangumi:subject-title:${id}`, oneDay, async () => {
    const anime = await requestJson(`${bangumi}/v0/subjects/${id}`)
    const title = anime.name_cn?.trim() || anime.name?.trim()
    return anime.type === 2 && title ? [title] : []
  })
  return titles[0]
}

export function searchBangumiAnime(keyword) {
  const term = keyword.trim()
  return cachedAnimeList(`bangumi:keyword:${term}`, oneDay, async () => {
    const params = new URLSearchParams({ type: '2', responseGroup: 'small', max_results: '12' })
    const result = await requestJson(`${bangumi}/search/subject/${encodeURIComponent(term)}?${params}`)
    if (!Array.isArray(result.list) && result.results !== 0) throw new Error('Unexpected search response')
    return compactResults(result.list || [])
  })
}

export function searchGridAnime(endpoint, keyword = '') {
  const term = keyword.trim()
  const query = term ? `?keyword=${encodeURIComponent(term)}` : ''
  return cachedAnimeList(`grid:${endpoint}:${term}`, oneDay, async () => {
    const result = await requestJson(gridApi + endpoint + query)
    if (!Array.isArray(result)) throw new Error('Unexpected grid search response')
    return compactResults(result)
  })
}

async function browseAnime(filters) {
  const params = new URLSearchParams({ type: '2', year: browseYear, sort: 'date', limit: browsePageSize, ...filters })
  const items = []
  for (let offset = 0; ; offset += browsePageSize) {
    params.set('offset', offset)
    const page = await requestJson(`${bangumi}/v0/subjects?${params}`)
    if (!Array.isArray(page.data) || !Number.isInteger(page.total)) throw new Error('Unexpected browse response')
    items.push(...page.data)
    if (!page.data.length || offset + browsePageSize >= page.total) return items.filter(anime => !anime.nsfw)
  }
}

function hasTag(anime, tags) {
  return anime.meta_tags?.some(tag => tags.has(tag.toUpperCase())) ||
    anime.tags?.some(({ name }) => tags.has(name.toUpperCase()))
}

function hasBrowseDate(anime) {
  return /^\d{4}-\d{2}-\d{2}$/.test(anime.date) && anime.date.startsWith(`${browseYear}-`)
}

function runtimeMinutes(anime) {
  const value = anime.infobox?.find(({ key }) => runtimeFields.has(key))?.value
  if (typeof value !== 'string') return undefined
  const runtime = value.normalize('NFKC')
  const hours = runtime.match(/(\d+(?:\.\d+)?)\s*(?:小时|小時|時間|h(?:ours?|rs?)?(?![a-z]))/i)
  const minutes = runtime.match(/(\d+(?:\.\d+)?)\s*(?:分|m(?:in(?:utes?)?)?(?![a-z]))/i)
  const seconds = runtime.match(/(\d+(?:\.\d+)?)\s*(?:秒|s(?:ec(?:onds?)?)?(?![a-z]))/i)
  if (!hours && !minutes && !seconds) return undefined
  return Number(hours?.[1] ?? 0) * 60 + Number(minutes?.[1] ?? 0) + Number(seconds?.[1] ?? 0) / 60
}

function isSeasonalAnime(anime, months) {
  if (!seasonalPlatforms.has(anime.platform) || !hasBrowseDate(anime) || hasTag(anime, promotionalTags)) return false
  if (!months.includes(Number(anime.date.slice(5, 7)))) return false
  if (anime.eps > 1 || !hasTag(anime, shortFilmTags)) return true
  return runtimeMinutes(anime) > shortFilmMinutes
}

function hasTheatricalDate(anime) {
  const release = anime.infobox?.find(({ key }) => key === '上映年度')?.value
  if (!release) return true
  const dates = Array.isArray(release) ? release.map(item => item.v) : [release]
  // Bangumi can return January 1 as the API date for an entry whose wiki only lists a year.
  return dates.some(date => theatricalDatePattern.test(date))
}

function isTheatricalMovie(anime) {
  if (anime.platform !== '剧场版' || !hasBrowseDate(anime) || !hasTheatricalDate(anime) || hasTag(anime, promotionalTags)) return false
  const runtime = runtimeMinutes(anime)
  if (runtime !== undefined) return runtime > shortFilmMinutes
  const hasDistributor = anime.infobox?.some(({ key, value }) => distributionFields.has(key) && value?.length)
  return hasDistributor || !hasTag(anime, shortFilmTags)
}

function collectionCount(anime) {
  if (Number.isFinite(anime.collection_total)) return anime.collection_total
  return Object.values(anime.collection ?? {}).reduce((sum, count) => sum + count, 0)
}

function byCollection(items) {
  return items.map(anime => ({ anime, count: collectionCount(anime) }))
    .sort((a, b) => b.count - a.count || a.anime.id - b.anime.id)
    .map(({ anime }) => anime)
}

function fetchQuarterAnime(quarter) {
  return cachedAnimeList(`bangumi:browse:v2:${browseYear}:q${quarter}`, oneDay, async () => {
    const months = [quarter * 3, quarter * 3 - 1, quarter * 3 - 2]
    const pages = await Promise.all(months.map(month => browseAnime({ month })))
    return compactResults(byCollection(pages.flat().filter(anime => isSeasonalAnime(anime, months))))
  })
}

function fetchYearMovies() {
  return cachedAnimeList(`bangumi:browse:v2:${browseYear}:movies`, oneDay, async () => {
    const items = await browseAnime({ cat: movieCategory })
    return compactResults(byCollection(items.filter(isTheatricalMovie)))
  })
}

function localDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function fetchYearPopularAnime() {
  const today = new Date()
  const year = today.getFullYear()
  const cutoff = localDate(new Date(year, today.getMonth(), today.getDate() + 1))

  return cachedAnimeList(`bangumi:popular:${cutoff}`, sixHours, async () => {
    const body = JSON.stringify({
      keyword: '',
      sort: 'heat',
      filter: {
        type: [2],
        air_date: [`>=${year}-01-01`, `<${cutoff}`],
        nsfw: false,
      },
    })
    const pages = await Promise.all([0, popularPageSize].map(async offset => {
      const params = new URLSearchParams({ limit: String(popularPageSize), offset: String(offset) })
      const result = await requestJson(`${bangumi}/v0/search/subjects?${params}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      if (!Array.isArray(result.data)) throw new Error('Unexpected popular anime response')
      return result.data
    }))
    return compactResults(pages.flat()).slice(0, popularLimit)
  })
}
