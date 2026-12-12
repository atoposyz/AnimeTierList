import { watch } from 'vue'
import { readBrowserData, saveBrowserData, storageAllowed } from './browserStorage.js'
import { store } from './store.js'

function snapshot() {
  return [
    JSON.stringify(store.ranklist),
    JSON.stringify(store.sortablelist),
    JSON.stringify({
      boardTitle: store.boardTitle,
      writerName: store.writerName,
      showTitles: store.showTitles,
      compactMode: store.compactMode,
    }),
  ]
}

function saveSnapshot([rank, sortable, meta]) {
  saveBrowserData('rank', rank)
  saveBrowserData('sortable', sortable)
  saveBrowserData('tier-meta', meta)
}

function restoreDraft(key, apply) {
  try {
    const raw = readBrowserData(key)
    if (!raw) return
    const data = JSON.parse(raw)
    if (data !== null && data !== undefined) apply(data)
  } catch {
    // 跳过损坏的存档，当前榜单仍可使用。
  }
}

export function useTierStorage() {
  const initial = snapshot()
  let initialized = false

  watch(
    storageAllowed,
    allowed => {
      if (!allowed) return
      const current = snapshot()
      if (!initialized && current.every((value, index) => value === initial[index])) {
        restoreDraft('rank', data => {
          if (Array.isArray(data)) store.LoadRankList(data)
        })
        restoreDraft('sortable', data => {
          if (Array.isArray(data)) store.LoadSortableList(data)
        })
        restoreDraft('tier-meta', data => {
          if (data && typeof data === 'object') {
            store.LoadMeta(data)
            if (typeof data.showTitles === 'boolean') store.showTitles = data.showTitles
            if (typeof data.compactMode === 'boolean') store.compactMode = data.compactMode
          }
        })
      } else {
        saveSnapshot(current)
      }
      initialized = true
    },
    { immediate: true },
  )

  watch(
    snapshot,
    draft => {
      if (storageAllowed.value) saveSnapshot(draft)
    },
    { flush: 'post' },
  )
}
