import { cachedAnimeList } from './animeRequestCache.js'

const bangumi = 'https://api.bgm.tv'
const gridApi = 'https://lab.magiconch.com/api/bangumi/'
const coverProxy = 'https://proxyz-tau.vercel.app/api/proxy-image'
const sixHours = 6 * 60 * 60 * 1000
const oneDay = 4 * sixHours
const popularLimit = 30
const popularPageSize = 20

function imageUrl(id, size) {
  return `${bangumi}/v0/subjects/${id}/image?type=${size}`
}

export function animeCoverUrl(id) {
  return `${coverProxy}?url=${encodeURIComponent(imageUrl(id, 'common'))}`
}

export function animeDisplayCoverUrl(id) {
  return imageUrl(id, 'medium')
}

export function upgradeAnimeCover(source) {
  try {
    let url = new URL(source)
    if (`${url.origin}${url.pathname}` === coverProxy) url = new URL(url.searchParams.get('url'))
    if (url.origin === bangumi && url.searchParams.get('type') === 'common') {
      const subject = url.pathname.match(/^\/v0\/subjects\/(\d+)\/image$/)
      if (subject) return animeDisplayCoverUrl(subject[1])
    }
  } catch {
    // Uploaded images and other imported sources can use a different URL format.
  }
  return source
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
