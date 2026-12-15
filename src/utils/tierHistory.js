import { computed, ref, watch } from 'vue'
import { store } from './store.js'

const MAX_HISTORY = 40
const DEBOUNCE_MS = 350

const past = ref([])
const future = ref([])
let currentBaseline = ''
let applying = false
let initialized = false
let debounceTimer = null
let pendingSnapshot = null

function takeSnapshot() {
  return JSON.stringify({
    boardTitle: store.boardTitle,
    writerName: store.writerName,
    summaryNote: store.summaryNote,
    ranklist: store.ranklist,
  })
}

function applySnapshot(raw) {
  const data = JSON.parse(raw)
  applying = true
  try {
    store.boardTitle = typeof data.boardTitle === 'string' ? data.boardTitle : '动画分组'
    store.writerName = typeof data.writerName === 'string' ? data.writerName : ''
    store.summaryNote = typeof data.summaryNote === 'string' ? data.summaryNote : ''
    if (Array.isArray(data.ranklist)) {
      store.LoadRankList(data.ranklist)
    }
    currentBaseline = takeSnapshot()
  } finally {
    applying = false
  }
}

function flushPending() {
  clearTimeout(debounceTimer)
  debounceTimer = null
  if (!pendingSnapshot || pendingSnapshot === currentBaseline) {
    pendingSnapshot = null
    return
  }
  past.value.push(currentBaseline)
  if (past.value.length > MAX_HISTORY) {
    past.value.shift()
  }
  currentBaseline = pendingSnapshot
  pendingSnapshot = null
  future.value = []
}

export const canUndo = computed(() => past.value.length > 0)
export const canRedo = computed(() => future.value.length > 0)

export function resetHistory() {
  clearTimeout(debounceTimer)
  debounceTimer = null
  pendingSnapshot = null
  past.value = []
  future.value = []
  currentBaseline = takeSnapshot()
}

export function withoutHistory(fn) {
  const prev = applying
  applying = true
  try {
    return fn()
  } finally {
    applying = prev
  }
}

export function undo() {
  flushPending()
  if (!past.value.length) return false
  const target = past.value.pop()
  future.value.push(currentBaseline)
  applySnapshot(target)
  return true
}

export function redo() {
  flushPending()
  if (!future.value.length) return false
  const target = future.value.pop()
  past.value.push(currentBaseline)
  applySnapshot(target)
  return true
}

export function initTierHistory() {
  if (initialized) return
  initialized = true
  currentBaseline = takeSnapshot()

  watch(
    takeSnapshot,
    next => {
      if (applying) {
        currentBaseline = next
        return
      }
      if (next === currentBaseline) return
      pendingSnapshot = next
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(flushPending, DEBOUNCE_MS)
    },
    { flush: 'sync' },
  )
}
