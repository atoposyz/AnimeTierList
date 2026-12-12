import { watch } from 'vue'
import { readBrowserData, removeBrowserData, saveBrowserData, storageAllowed, storageChoice } from './browserStorage.js'

const storageKey = 'animetierlist:anime-api:v1'
const entryLimit = 64
const pending = new Map()
let memory = new Map()

watch(
  storageChoice,
  choice => {
    if (choice === 'deny') {
      removeBrowserData(storageKey)
    }
  },
  { immediate: true, flush: 'sync' },
)

function isFresh(entry, now) {
  return Number.isFinite(entry?.expiresAt) && entry.expiresAt > now && Array.isArray(entry.items)
}

function readStorage(now) {
  try {
    const entries = JSON.parse(readBrowserData(storageKey) || '[]')
    return new Map(entries.filter(entry => Array.isArray(entry) && typeof entry[0] === 'string' && isFresh(entry[1], now)))
  } catch {
    return new Map()
  }
}

function saveMemory(key, items, maxAge) {
  const now = Date.now()
  memory.delete(key)
  memory.set(key, { expiresAt: now + maxAge, items })
  if (memory.size > entryLimit) {
    memory = new Map(Array.from(memory).slice(-entryLimit))
  }
}

function saveResults(key, items, maxAge) {
  saveMemory(key, items, maxAge)
  if (!storageAllowed.value) return
  const now = Date.now()
  const entries = readStorage(now)
  for (const [entryKey, entry] of memory) {
    if (isFresh(entry, now) && (!entries.has(entryKey) || entry.expiresAt > entries.get(entryKey).expiresAt)) {
      entries.set(entryKey, entry)
    }
  }
  entries.delete(key)
  entries.set(key, { expiresAt: now + maxAge, items })
  const recent = Array.from(entries).slice(-entryLimit)
  memory = new Map(recent)
  saveBrowserData(storageKey, JSON.stringify(recent))
}

export async function cachedAnimeList(key, maxAge, load) {
  const now = Date.now()
  const memEntry = memory.get(key)
  if (isFresh(memEntry, now)) return memEntry.items

  if (storageAllowed.value) {
    const saved = readStorage(now).get(key)
    if (saved) {
      memory.set(key, saved)
      return saved.items
    }
  }

  if (pending.has(key)) return pending.get(key)

  const request = Promise.resolve()
    .then(load)
    .then(items => {
      saveResults(key, items, maxAge)
      return items
    })
    .finally(() => pending.delete(key))
  pending.set(key, request)
  return request
}
