import { computed, reactive, watch } from 'vue'
import { readBrowserData, saveBrowserData, storageAllowed } from './browserStorage.js'
import { createDefaultRanklist, store } from './store.js'
import { resetHistory, withoutHistory } from './tierHistory.js'

const BOARDS_KEY = 'animetierlist:boards:v2'

const boardsState = reactive({
  activeId: '',
  boards: [],
})

function generateBoardId() {
  return `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

function captureBoardRecord(id, existingCreatedAt = Date.now()) {
  return {
    id,
    createdAt: existingCreatedAt,
    updatedAt: Date.now(),
    boardTitle: store.boardTitle || '动画分组',
    writerName: store.writerName || '',
    summaryNote: store.summaryNote || '',
    showTitles: Boolean(store.showTitles),
    compactMode: Boolean(store.compactMode),
    ranklist: JSON.parse(JSON.stringify(store.ranklist)),
    sortablelist: JSON.parse(JSON.stringify(store.sortablelist)),
  }
}

function applyBoardToStore(board) {
  if (!board) return
  withoutHistory(() => {
    store.boardTitle = typeof board.boardTitle === 'string' && board.boardTitle.trim() ? board.boardTitle : '动画分组'
    store.writerName = typeof board.writerName === 'string' ? board.writerName : ''
    store.summaryNote = typeof board.summaryNote === 'string' ? board.summaryNote : ''
    store.showTitles = Boolean(board.showTitles)
    store.compactMode = Boolean(board.compactMode)
    if (Array.isArray(board.ranklist) && board.ranklist.length >= 1) {
      store.LoadRankList(board.ranklist)
    } else {
      store.ranklist = createDefaultRanklist('default')
    }
    store.LoadSortableList(board.sortablelist || [])
  })
  resetHistory()
}

function persistBoards() {
  if (!storageAllowed.value) return
  saveBrowserData(
    BOARDS_KEY,
    JSON.stringify({
      activeId: boardsState.activeId,
      boards: boardsState.boards,
    }),
  )
}

function readLegacyBoard() {
  try {
    const rawRank = readBrowserData('rank')
    const rawSortable = readBrowserData('sortable')
    const rawMeta = readBrowserData('tier-meta')
    if (!rawRank && !rawSortable && !rawMeta) return null
    const ranklist = rawRank ? JSON.parse(rawRank) : null
    const sortablelist = rawSortable ? JSON.parse(rawSortable) : []
    const meta = rawMeta ? JSON.parse(rawMeta) : {}
    return {
      id: generateBoardId(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      boardTitle: meta?.boardTitle || '动画分组',
      writerName: meta?.writerName || '',
      summaryNote: meta?.summaryNote || '',
      showTitles: Boolean(meta?.showTitles),
      compactMode: Boolean(meta?.compactMode),
      ranklist: Array.isArray(ranklist) && ranklist.length >= 1 ? ranklist : createDefaultRanklist('default'),
      sortablelist: Array.isArray(sortablelist) ? sortablelist : [],
    }
  } catch {
    return null
  }
}

function storeSignature() {
  return JSON.stringify([
    store.boardTitle,
    store.writerName,
    store.summaryNote,
    store.showTitles,
    store.compactMode,
    store.ranklist,
    store.sortablelist,
  ])
}

export const activeBoardId = computed(() => boardsState.activeId)

export const boardsList = computed(() =>
  boardsState.boards.map(board => {
    const ranklist = Array.isArray(board.ranklist) ? board.ranklist : []
    const rankedCount = ranklist.slice(1).reduce((sum, row) => sum + (row.urls?.length || 0), 0)
    const waitingCount = ranklist[0]?.urls?.length || 0
    return {
      id: board.id,
      title: board.boardTitle || '未命名榜单',
      rankedCount,
      waitingCount,
      updatedAt: board.updatedAt || board.createdAt || 0,
      isActive: board.id === boardsState.activeId,
    }
  }),
)

function ensureInitialBoard() {
  if (!boardsState.boards.length) {
    const first = captureBoardRecord(generateBoardId())
    boardsState.boards.push(first)
    boardsState.activeId = first.id
  }
}

export function switchBoard(id) {
  const target = boardsState.boards.find(board => board.id === id)
  if (!target || target.id === boardsState.activeId) return false
  syncActiveBoardRecord()
  boardsState.activeId = target.id
  applyBoardToStore(target)
  persistBoards()
  return true
}

export function createBoard({ title = '新动画榜单', presetId = 'default' } = {}) {
  syncActiveBoardRecord()
  const cleanTitle = (title || '').trim() || '新动画榜单'
  const id = generateBoardId()
  const record = {
    id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    boardTitle: cleanTitle,
    writerName: store.writerName || '',
    summaryNote: '',
    showTitles: store.showTitles,
    compactMode: store.compactMode,
    ranklist: createDefaultRanklist(presetId),
    sortablelist: [],
  }
  boardsState.boards.unshift(record)
  boardsState.activeId = id
  applyBoardToStore(record)
  persistBoards()
  return record
}

export function duplicateBoard(id = boardsState.activeId) {
  syncActiveBoardRecord()
  const source = boardsState.boards.find(board => board.id === id)
  if (!source) return null
  const copyId = generateBoardId()
  const clone = JSON.parse(JSON.stringify(source))
  clone.id = copyId
  clone.createdAt = Date.now()
  clone.updatedAt = Date.now()
  clone.boardTitle = `${source.boardTitle || '动画分组'}（副本）`
  boardsState.boards.unshift(clone)
  boardsState.activeId = copyId
  applyBoardToStore(clone)
  persistBoards()
  return clone
}

export function deleteBoard(id) {
  if (boardsState.boards.length <= 1) return false
  const idx = boardsState.boards.findIndex(board => board.id === id)
  if (idx === -1) return false
  const deletingActive = boardsState.activeId === id
  boardsState.boards.splice(idx, 1)
  if (deletingActive) {
    const next = boardsState.boards[Math.min(idx, boardsState.boards.length - 1)]
    boardsState.activeId = next.id
    applyBoardToStore(next)
  }
  persistBoards()
  return true
}

export function importAsNewBoard(decodedData) {
  syncActiveBoardRecord()
  const id = generateBoardId()
  const record = {
    id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    boardTitle: decodedData?.meta?.boardTitle?.trim() || '导入的动画榜单',
    writerName: decodedData?.meta?.writerName || '',
    summaryNote: decodedData?.meta?.summaryNote || '',
    showTitles: store.showTitles,
    compactMode: store.compactMode,
    ranklist: Array.isArray(decodedData?.ranklist) && decodedData.ranklist.length >= 1
      ? JSON.parse(JSON.stringify(decodedData.ranklist))
      : createDefaultRanklist('default'),
    sortablelist: Array.isArray(decodedData?.sortablelist) ? decodedData.sortablelist : [],
  }
  boardsState.boards.unshift(record)
  boardsState.activeId = id
  applyBoardToStore(record)
  persistBoards()
  return record
}

function syncActiveBoardRecord() {
  ensureInitialBoard()
  const idx = boardsState.boards.findIndex(board => board.id === boardsState.activeId)
  if (idx === -1) {
    const first = captureBoardRecord(boardsState.activeId)
    boardsState.boards.unshift(first)
    return
  }
  const existing = boardsState.boards[idx]
  boardsState.boards[idx] = captureBoardRecord(existing.id, existing.createdAt)
}

export function useTierStorage() {
  const initialSignature = storeSignature()
  let initialized = false

  ensureInitialBoard()

  watch(
    storageAllowed,
    allowed => {
      if (!allowed) return
      const currentSignature = storeSignature()
      if (!initialized && currentSignature === initialSignature) {
        try {
          const rawV2 = readBrowserData(BOARDS_KEY)
          if (rawV2) {
            const parsed = JSON.parse(rawV2)
            if (Array.isArray(parsed?.boards) && parsed.boards.length) {
              boardsState.boards = parsed.boards
              const active = parsed.boards.find(b => b.id === parsed.activeId) || parsed.boards[0]
              boardsState.activeId = active.id
              applyBoardToStore(active)
              initialized = true
              return
            }
          }
        } catch {
          // 跳过损坏的多榜单存档，尝试迁移旧版存档。
        }

        const legacy = readLegacyBoard()
        if (legacy) {
          boardsState.boards = [legacy]
          boardsState.activeId = legacy.id
          applyBoardToStore(legacy)
          persistBoards()
        } else {
          syncActiveBoardRecord()
          persistBoards()
        }
      } else {
        syncActiveBoardRecord()
        persistBoards()
      }
      initialized = true
    },
    { immediate: true },
  )

  watch(
    storeSignature,
    () => {
      syncActiveBoardRecord()
      if (storageAllowed.value) {
        persistBoards()
      }
    },
    { flush: 'post' },
  )
}
