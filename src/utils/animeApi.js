import { cachedAnimeList } from './animeRequestCache.js'

const bangumi = 'https://api.bgm.tv'
const coverProxy = 'https://proxyz-tau.vercel.app/api/proxy-image'
const sixHours = 6 * 60 * 60 * 1000
const oneDay = 4 * sixHours
const popularLimit = 30
const popularPageSize = 20
const fastSearchPageSize = 20
const browseYear = 2026
const movieYears = [browseYear - 1, browseYear]
const heatSortLabel = '热度降序'
const seasonalPlatforms = new Set(['TV', 'WEB'])
const promotionalTags = new Set(['MV', 'PV', 'CM', '预告片', '宣传片', '样片'])
const shortFilmTags = new Set(['短片', '动画短片'])
const movieMetaTags = new Set(['剧场版', '动画电影'])
const movieTags = new Set(['剧场版', '动画电影', '剧场版动画', '电影', 'MOVIE'])
const chineseMetaTags = new Set(['中国', '中国大陆', '中国台湾', '中国香港', '国产', '国创'])
const chineseUserTags = new Set(['国产', '国产动画', '中国动画', '中国', '国创'])
const regionFields = new Set(['国家/地区', '制片国家/地区', '地区', '产地', '制片地区'])
const runtimeFields = new Set(['片长', '时长', '片長', '時長', '上映時間'])
const shortFilmMinutes = 40

let staticBrowsePromise = null

export const animeBrowseFilters = [
  { id: 'popular', label: '本年热门', title: '本年热门动画', sortLabel: heatSortLabel, load: fetchYearPopularAnime },
  ...[1, 2, 3, 4].map(quarter => ({
    id: `q${quarter}`,
    label: `${browseYear}Q${quarter}`,
    title: `${browseYear}Q${quarter} 动画`,
    sortLabel: heatSortLabel,
    load: () => fetchQuarterAnime(quarter),
  })),
  {
    id: 'movies',
    label: '剧场版',
    title: `${movieYears[0]}–${movieYears[movieYears.length - 1]} 年剧场版`,
    sortLabel: heatSortLabel,
    load: fetchYearMovies,
  },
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

function hasMetaTag(anime, tags) {
  return Boolean(anime.meta_tags?.some(tag => tags.has(String(tag).toUpperCase())))
}

function hasTag(anime, tags) {
  return (
    hasMetaTag(anime, tags) ||
    Boolean(anime.tags?.some(({ name }) => tags.has(String(name).toUpperCase())))
  )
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

function animeReleaseYear(anime) {
  const date = anime?.date || anime?.air_date || ''
  const match = /^(\d{4})/.exec(date)
  return match ? Number(match[1]) : undefined
}

function isChineseAnime(anime) {
  if (!anime) return false
  if (hasMetaTag(anime, chineseMetaTags)) return true
  const region = anime.infobox?.find(({ key }) => regionFields.has(key))?.value
  if (typeof region === 'string' && /中国|大陆|国产|内地/.test(region)) return true
  if (anime.tags?.some(({ name }) => chineseUserTags.has(String(name).toUpperCase()))) return true
  return false
}

function isMovieAnime(anime) {
  if (!anime || hasTag(anime, promotionalTags)) return false
  const year = animeReleaseYear(anime)
  if (year !== undefined) {
    if (isChineseAnime(anime)) {
      if (year !== browseYear) return false
    } else if (!movieYears.includes(year)) {
      return false
    }
  }
  const runtime = runtimeMinutes(anime)
  if (runtime !== undefined && runtime <= shortFilmMinutes) return false

  if (anime.platform === '剧场版' || hasMetaTag(anime, movieMetaTags)) {
    return runtime !== undefined ? runtime > shortFilmMinutes : !hasTag(anime, shortFilmTags)
  }

  // Catch feature-length WEB-released anime movies (e.g. Netflix films like 超辉夜姬！).
  if (anime.platform === 'WEB' && (!anime.eps || anime.eps <= 1)) {
    if (hasTag(anime, movieTags)) return true
    if (runtime !== undefined && runtime >= 60) return true
  }

  return false
}

function isSeasonalAnime(anime) {
  if (!anime || hasTag(anime, promotionalTags) || isMovieAnime(anime)) return false
  if (anime.platform && !seasonalPlatforms.has(anime.platform)) return false
  if (anime.eps > 1 || !hasTag(anime, shortFilmTags)) return true
  return runtimeMinutes(anime) > shortFilmMinutes
}

function collectionCount(anime) {
  if (Number.isFinite(anime.collection_total)) return anime.collection_total
  return Object.values(anime.collection ?? {}).reduce((sum, count) => sum + count, 0)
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

function loadStaticBrowseData() {
  if (!staticBrowsePromise) {
    const base = import.meta.env.BASE_URL || '/'
    const url = `${base.endsWith('/') ? base : base + '/'}data/browse-${browseYear}.json`
    staticBrowsePromise = requestJson(url)
      .then(data => (data && typeof data === 'object' && data.categories ? data.categories : null))
      .catch(() => null)
  }
  return staticBrowsePromise
}

export function prefetchBrowseData() {
  loadStaticBrowseData()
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
    if (result.results === 0 || result.code === 404) return []
    if (!Array.isArray(result.list)) throw new Error('Unexpected search response')
    return compactResults(result.list)
  })
}

async function rawSearchSubjects(filter, limit = 40) {
  const body = JSON.stringify({
    keyword: '',
    sort: 'heat',
    filter: {
      type: [2],
      nsfw: false,
      ...filter,
    },
  })
  const offsets = []
  for (let offset = 0; offset < limit; offset += fastSearchPageSize) {
    offsets.push(offset)
  }
  const pages = await Promise.all(
    offsets.map(async offset => {
      const pageLimit = Math.min(fastSearchPageSize, limit - offset)
      const params = new URLSearchParams({ limit: String(pageLimit), offset: String(offset) })
      const result = await requestJson(`${bangumi}/v0/search/subjects?${params}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      if (!Array.isArray(result.data)) throw new Error('Unexpected search subjects response')
      return result.data
    }),
  )
  return pages.flat()
}

function quarterDateRange(year, quarter) {
  const startMonth = String((quarter - 1) * 3 + 1).padStart(2, '0')
  const endYear = quarter === 4 ? year + 1 : year
  const endMonth = quarter === 4 ? '01' : String(quarter * 3 + 1).padStart(2, '0')
  return [`>=${year}-${startMonth}-01`, `<${endYear}-${endMonth}-01`]
}

async function fetchQuarterAnime(quarter) {
  const staticCategories = await loadStaticBrowseData()
  const staticItems = staticCategories?.[`q${quarter}`]
  if (Array.isArray(staticItems) && staticItems.length) {
    return staticItems
  }
  return cachedAnimeList(`bangumi:browse:v4:${browseYear}:q${quarter}`, oneDay, async () => {
    const raw = await rawSearchSubjects({ air_date: quarterDateRange(browseYear, quarter) }, 60)
    return compactResults(raw.filter(isSeasonalAnime))
  })
}

async function fetchYearMovies() {
  const staticCategories = await loadStaticBrowseData()
  const staticItems = staticCategories?.movies
  if (Array.isArray(staticItems) && staticItems.length) {
    return staticItems
  }
  return cachedAnimeList(`bangumi:browse:v5:${movieYears[0]}-${movieYears[movieYears.length - 1]}:movies`, oneDay, async () => {
    const range = [`>=${movieYears[0]}-01-01`, `<${movieYears[movieYears.length - 1] + 1}-01-01`]
    const [theatrical, webFilms] = await Promise.all([
      rawSearchSubjects({ air_date: range, meta_tags: ['剧场版'] }, 40),
      rawSearchSubjects({ air_date: range, tag: ['动画电影'] }, 20).catch(() => []),
    ])
    const combined = [...theatrical, ...webFilms].filter(isMovieAnime)
    combined.sort((a, b) => collectionCount(b) - collectionCount(a) || a.id - b.id)
    return compactResults(combined)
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
    const pages = await Promise.all(
      [0, popularPageSize].map(async offset => {
        const params = new URLSearchParams({ limit: String(popularPageSize), offset: String(offset) })
        const result = await requestJson(`${bangumi}/v0/search/subjects?${params}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        })
        if (!Array.isArray(result.data)) throw new Error('Unexpected popular anime response')
        return result.data
      }),
    )
    return compactResults(pages.flat()).slice(0, popularLimit)
  })
}
