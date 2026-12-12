import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outputPath = path.resolve(__dirname, '../public/data/browse-2026.json')

const bangumi = 'https://api.bgm.tv'
const browseYear = 2026
const movieYears = [browseYear - 1, browseYear]
const browsePageSize = 50
const movieCategory = 3
const seasonalPlatforms = new Set(['TV', 'WEB'])
const promotionalTags = new Set(['MV', 'PV', 'CM', '预告片', '宣传片', '样片'])
const shortFilmTags = new Set(['短片', '动画短片'])
const movieMetaTags = new Set(['剧场版', '动画电影'])
const movieTags = new Set(['剧场版', '动画电影', '剧场版动画', '电影', 'MOVIE'])
const chineseMetaTags = new Set(['中国', '中国大陆', '中国台湾', '中国香港', '国产', '国创'])
const chineseUserTags = new Set(['国产', '国产动画', '中国动画', '中国', '国创'])
const regionFields = new Set(['国家/地区', '制片国家/地区', '地区', '产地', '制片地区'])
const runtimeFields = new Set(['片长', '时长', '片長', '時長', '上映時間'])
const distributionFields = new Set(['发行', '发行方', '发行公司', '配给', '配給'])
const shortFilmMinutes = 40
const theatricalDatePattern = new RegExp(
  `(?:${movieYears.join('|')})(?:年\\s*\\d{1,2}月\\s*\\d{1,2}[日号號]|[-/.]\\d{1,2}[-/.]\\d{1,2})`,
)

async function requestJson(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'atoposyz/AnimeTierList (https://github.com/atoposyz/AnimeTierList)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`Bangumi API ${response.status}: ${url}`)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

async function browseAnime(filters) {
  const params = new URLSearchParams({
    type: '2',
    year: String(browseYear),
    sort: 'date',
    limit: String(browsePageSize),
    ...filters,
  })
  const items = []
  for (let offset = 0; ; offset += browsePageSize) {
    params.set('offset', String(offset))
    const page = await requestJson(`${bangumi}/v0/subjects?${params}`)
    if (!Array.isArray(page.data) || !Number.isInteger(page.total)) {
      throw new Error('Unexpected browse response')
    }
    items.push(...page.data)
    if (!page.data.length || offset + browsePageSize >= page.total) {
      return items.filter(anime => !anime.nsfw)
    }
  }
}

function hasTag(anime, tags) {
  return (
    anime.meta_tags?.some(tag => tags.has(tag.toUpperCase())) ||
    anime.tags?.some(({ name }) => tags.has(name.toUpperCase()))
  )
}

function hasBrowseDate(anime, years = [browseYear]) {
  return /^\d{4}-\d{2}-\d{2}$/.test(anime.date) && years.some(year => anime.date.startsWith(`${year}-`))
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

function isWebMovie(anime) {
  if (anime.platform !== 'WEB' || (anime.eps && anime.eps > 1)) return false
  if (hasTag(anime, movieTags)) return true
  const runtime = runtimeMinutes(anime)
  return runtime !== undefined && runtime >= 60
}

function isSeasonalAnime(anime, months) {
  if (!seasonalPlatforms.has(anime.platform) || !hasBrowseDate(anime) || hasTag(anime, promotionalTags)) {
    return false
  }
  if (isWebMovie(anime)) return false
  if (!months.includes(Number(anime.date.slice(5, 7)))) return false
  if (anime.eps > 1 || !hasTag(anime, shortFilmTags)) return true
  return runtimeMinutes(anime) > shortFilmMinutes
}

function hasTheatricalDate(anime) {
  const release = anime.infobox?.find(({ key }) => key === '上映年度')?.value
  if (!release) return true
  const dates = Array.isArray(release) ? release.map(item => item.v) : [release]
  return dates.some(date => theatricalDatePattern.test(date))
}

function isChineseAnime(anime) {
  if (anime.meta_tags?.some(tag => chineseMetaTags.has(String(tag).toUpperCase()))) return true
  const region = anime.infobox?.find(({ key }) => regionFields.has(key))?.value
  if (typeof region === 'string' && /中国|大陆|国产|内地/.test(region)) return true
  return Boolean(anime.tags?.some(({ name }) => chineseUserTags.has(String(name).toUpperCase())))
}

function isTheatricalMovie(anime) {
  const allowedYears = isChineseAnime(anime) ? [browseYear] : movieYears
  if (!hasBrowseDate(anime, allowedYears) || hasTag(anime, promotionalTags)) {
    return false
  }
  if (isWebMovie(anime)) return true
  if (anime.platform !== '剧场版' && !anime.meta_tags?.some(tag => movieMetaTags.has(String(tag).toUpperCase()))) {
    return false
  }
  if (!hasTheatricalDate(anime)) return false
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
  return items
    .map(anime => ({ anime, count: collectionCount(anime) }))
    .sort((a, b) => b.count - a.count || a.anime.id - b.anime.id)
    .map(({ anime }) => anime)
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

async function main() {
  const start = Date.now()
  const result = {
    year: browseYear,
    generatedAt: new Date().toISOString(),
    categories: {},
  }

  for (const quarter of [1, 2, 3, 4]) {
    const t0 = Date.now()
    const months = [quarter * 3 - 2, quarter * 3 - 1, quarter * 3]
    const pages = await Promise.all(months.map(month => browseAnime({ month: String(month) })))
    const filtered = compactResults(byCollection(pages.flat().filter(anime => isSeasonalAnime(anime, months))))
    result.categories[`q${quarter}`] = filtered
    console.log(`q${quarter}: ${filtered.length} items (${Date.now() - t0}ms)`)
  }

  const tMovies = Date.now()
  const moviePages = await Promise.all(
    movieYears.map(year => browseAnime({ year: String(year), cat: String(movieCategory) })),
  )
  const movies = compactResults(byCollection(moviePages.flat().filter(isTheatricalMovie)))
  result.categories.movies = movies
  console.log(`movies (${movieYears.join('-')}): ${movies.length} items (${Date.now() - tMovies}ms)`)

  await fs.mkdir(path.dirname(outputPath), { recursive: true })
  await fs.writeFile(outputPath, JSON.stringify(result), 'utf8')
  const stat = await fs.stat(outputPath)
  console.log(`Saved ${outputPath} (${(stat.size / 1024).toFixed(1)} KB) in ${Date.now() - start}ms`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
