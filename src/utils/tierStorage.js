import { watch } from 'vue'
import { readBrowserData, saveBrowserData, storageAllowed } from './browserStorage.js'
import { store } from './store.js'

function snapshot() {
  return [JSON.stringify(store.ranklist), JSON.stringify(store.sortablelist)]
}

function saveSnapshot([rank, sortable]) {
  const rankSaved = saveBrowserData('rank', rank)
  const sortableSaved = saveBrowserData('sortable', sortable)
  return rankSaved && sortableSaved
}

export function saveTierDraft() {
  return saveSnapshot(snapshot())
}

function restoreDraft(key, apply) {
  try {
    const data = JSON.parse(readBrowserData(key))
    if (Array.isArray(data)) apply(data)
  } catch {
    // 跳过损坏的存档，当前榜单仍可使用。
  }
}

export function useTierStorage() {
  const initial = snapshot()
  let initialized = false

  watch(storageAllowed, allowed => {
    if (!allowed) return
    const current = snapshot()
    if (!initialized && current.every((value, index) => value === initial[index])) {
      restoreDraft('rank', data => store.LoadRankList(data))
      restoreDraft('sortable', data => store.LoadSortableList(data))
    } else {
      saveSnapshot(current)
    }
    initialized = true
  }, { immediate: true })

  watch(snapshot, draft => {
    if (storageAllowed.value) saveSnapshot(draft)
  }, { flush: 'post' })
}
