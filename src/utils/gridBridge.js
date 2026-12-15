import { ref } from 'vue'
import { animeCoverSubjectId } from './animeApi.js'
import { saveBrowserData } from './browserStorage.js'

const TOP20_STORAGE_KEY = 'margiconch-animes-grid-ex'

export const pendingTop20Sync = ref(null)

export function syncTierToTop20(ranklist, boardTitle = '') {
  const rankedRows = Array.isArray(ranklist) ? ranklist.slice(1) : []
  const collected = []
  const seen = new Set()

  for (const row of rankedRows) {
    for (const poster of row?.urls || []) {
      const id = animeCoverSubjectId(poster?.src)
      const value = id || (poster?.title || '').trim()
      if (!value) continue
      const dedupKey = id ? `id:${id}` : `title:${value}`
      if (seen.has(dedupKey)) continue
      seen.add(dedupKey)
      collected.push(value)
      if (collected.length >= 20) break
    }
    if (collected.length >= 20) break
  }

  if (!collected.length) return 0

  const slots = Array.from({ length: 20 }, (_, idx) => collected[idx] ?? null)
  saveBrowserData(TOP20_STORAGE_KEY, slots.map(item => String(item || 0)).join(','))
  pendingTop20Sync.value = {
    items: slots,
    title: boardTitle ? `${boardTitle} · Top 20` : '',
    count: collected.length,
  }
  return collected.length
}

export function consumeTop20Sync() {
  const payload = pendingTop20Sync.value
  pendingTop20Sync.value = null
  return payload
}
