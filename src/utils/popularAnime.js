const endpoint = 'https://api.bgm.tv/v0/search/subjects'
const resultLimit = 30
const pageSize = 20
let cache

function localDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export async function fetchYearPopularAnime(signal) {
  const today = new Date()
  const year = today.getFullYear()
  const tomorrow = new Date(year, today.getMonth(), today.getDate() + 1)
  const cutoff = localDate(tomorrow)
  if (cache?.cutoff === cutoff) return cache.items

  const body = JSON.stringify({
    keyword: '',
    sort: 'heat',
    filter: {
      type: [2],
      air_date: [`>=${year}-01-01`, `<${cutoff}`],
      nsfw: false,
    },
  })
  const pages = await Promise.all([0, pageSize].map(async offset => {
    const params = new URLSearchParams({ limit: String(pageSize), offset: String(offset) })
    const response = await fetch(`${endpoint}?${params}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal,
    })
    if (!response.ok) throw new Error('Popular anime response: ' + response.status)
    const result = await response.json()
    if (!Array.isArray(result.data)) throw new Error('Unexpected popular anime response')
    return result.data
  }))

  const unique = new Map()
  for (const anime of pages.flat()) {
    if (anime?.id && !unique.has(anime.id)) unique.set(anime.id, anime)
  }
  const items = Array.from(unique.values()).slice(0, resultLimit)
  if (!signal?.aborted) cache = { cutoff, items }
  return items
}
