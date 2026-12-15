import { reactive } from 'vue'
import { animeCoverSubjectId, animeCoverUrl } from './animeApi.js'
import { decodeBoardJson, encodeCompactBoard } from './tierShare.js'

function posterData(item) {
  if (!item || typeof item !== 'object') return { src: '', title: '' }
  const note = typeof item.note === 'string' ? item.note.trim() : ''
  const title = typeof item.title === 'string' ? item.title : ''
  let src = typeof item.src === 'string' ? item.src : ''
  if (!src && Number.isSafeInteger(Number(item.id)) && Number(item.id) > 0) {
    src = animeCoverUrl(Number(item.id))
  }
  return note ? { src, title, note } : { src, title }
}

const defaultRowColors = [
  '#FF6B4A',
  '#FF9F1C',
  '#FFD166',
  '#7BC96F',
  '#2EC4B6',
  '#3A86FF',
  '#6D5DFB',
  '#B5179E',
  '#8D99AE',
]

export const TIER_PRESETS = [
  {
    id: 'default',
    label: '情感分级',
    rows: [
      { name: '年度最爱', color: '#FF6B4A' },
      { name: '很喜欢', color: '#FF9F1C' },
      { name: '喜欢', color: '#FFD166' },
      { name: '一般喜欢', color: '#7BC96F' },
      { name: '不太喜欢', color: '#8D99AE' },
    ],
  },
  {
    id: 'sabcd',
    label: '经典 S–F',
    rows: [
      { name: 'S', color: '#FF595E' },
      { name: 'A', color: '#FF924C' },
      { name: 'B', color: '#FFCA3A' },
      { name: 'C', color: '#8AC926' },
      { name: 'D', color: '#1982C4' },
      { name: 'F', color: '#6A4C93' },
    ],
  },
  {
    id: 'hang',
    label: '夯到拉',
    rows: [
      { name: '夯', color: '#E63946' },
      { name: '顶级', color: '#F77F00' },
      { name: '人上人', color: '#FCBF49' },
      { name: 'NPC', color: '#4CC9F0' },
      { name: '拉完了', color: '#8D99AE' },
    ],
  },
  {
    id: 'score',
    label: '十分制',
    rows: [
      { name: '10 神作', color: '#FF4D6D' },
      { name: '9 佳作', color: '#FF8FA3' },
      { name: '8 推荐', color: '#FF9F1C' },
      { name: '7 良作', color: '#FFD166' },
      { name: '6 尚可', color: '#7BC96F' },
      { name: '≤5 慎看', color: '#8D99AE' },
    ],
  },
]

export function createDefaultRanklist(presetId = 'default') {
  const preset = TIER_PRESETS.find(item => item.id === presetId) || TIER_PRESETS[0]
  return [
    { index: 0, urls: [] },
    ...preset.rows.map((row, idx) => ({
      index: idx + 1,
      name: row.name,
      color: row.color,
      urls: [],
    })),
  ]
}

export function mapRatingToTierIndex(rate, tierCount) {
  const numericRate = Number(rate)
  const count = Number(tierCount)
  if (!Number.isFinite(numericRate) || numericRate <= 0 || !Number.isFinite(count) || count <= 0) {
    return 0
  }
  const clampedRate = Math.min(10, Math.max(1, numericRate))
  return Math.min(count, Math.max(1, Math.round(1 + ((10 - clampedRate) / 9) * (count - 1))))
}

export function getContrastTextColor(hexColor) {
  if (!hexColor || typeof hexColor !== 'string') return '#111827'
  const hex = hexColor.replace('#', '')
  if (hex.length !== 6) return '#111827'
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.58 ? '#111827' : '#ffffff'
}

export const store = reactive({
  boardTitle: '动画分组',
  writerName: '',
  summaryNote: '',
  showTitles: false,
  compactMode: false,
  ranklist: createDefaultRanklist('default'),
  sortablelist: [],
  ResetRankList(num) {
    this.ranklist = [{ index: 0, urls: [] }]
    for (let i = 1; i <= num; i++) {
      this.ranklist.push({
        index: i,
        name: '新分级',
        color: defaultRowColors[(i - 1) % defaultRowColors.length],
        urls: [],
      })
    }
  },
  ClearRankList() {
    for (let i = 1; i < this.ranklist.length; i++) {
      for (let j = 0; j < this.ranklist[i].urls.length; j++) {
        this.ranklist[0].urls.push(this.ranklist[i].urls[j])
      }
      this.ranklist[i].urls = []
    }
  },
  ClearAllList() {
    for (let i = 0; i < this.ranklist.length; i++) {
      this.ranklist[i].urls = []
    }
    this.sortablelist = []
  },
  LoadRankList(jsonobj) {
    const importjson = JSON.parse(JSON.stringify(jsonobj || []))
    if (Array.isArray(importjson) && importjson.length >= 1) {
      this.ranklist = importjson.map((item, idx) => ({
        index: idx,
        name: item.name || (idx === 0 ? '' : '新分级'),
        color: item.color || (idx === 0 ? undefined : '#FFD166'),
        urls: Array.isArray(item.urls) ? item.urls.map(posterData) : [],
      }))
    }
  },
  LoadSortableList(jsonobj) {
    this.sortablelist = []
    if (!Array.isArray(jsonobj)) return
    this.sortablelist = jsonobj.map(posterData)
  },
  LoadMeta(meta) {
    if (!meta || typeof meta !== 'object') return
    if (typeof meta.boardTitle === 'string' && meta.boardTitle.trim()) {
      this.boardTitle = meta.boardTitle
    }
    if (typeof meta.writerName === 'string') {
      this.writerName = meta.writerName
    }
    if (typeof meta.summaryNote === 'string') {
      this.summaryNote = meta.summaryNote
    }
  },
  LoadBoardPayload(payload) {
    const decoded = decodeBoardJson(payload)
    this.LoadRankList(decoded.ranklist)
    this.LoadSortableList(decoded.sortablelist)
    this.summaryNote = ''
    this.LoadMeta(decoded.meta)
    return decoded
  },
  getAllSubjectIds() {
    const ids = new Set()
    for (const row of this.ranklist) {
      for (const item of row.urls || []) {
        const id = animeCoverSubjectId(item?.src)
        if (id) ids.add(id)
      }
    }
    return ids
  },
  hasPoster(subjectId, src) {
    if (subjectId && this.getAllSubjectIds().has(Number(subjectId))) return true
    if (!src) return false
    return this.ranklist.some(row => (row.urls || []).some(item => item?.src === src))
  },
  AddNewAnime(src, title, note = '', targetRow = 0) {
    const maxRow = Math.max(0, this.ranklist.length - 1)
    const rowIdx = Math.min(maxRow, Math.max(0, Number(targetRow) || 0))
    const cleanedNote = typeof note === 'string' ? note.trim() : ''
    const item = cleanedNote ? { src, title: title || '', note: cleanedNote } : { src, title: title || '' }
    this.ranklist[rowIdx].urls.push(item)
    return rowIdx
  },
  movePoster(fromRow, fromIdx, toRow, toIdx = null) {
    const sourceList = this.ranklist[fromRow]?.urls
    const maxRow = this.ranklist.length - 1
    const targetRowIdx = Math.min(maxRow, Math.max(0, Number(toRow)))
    const targetList = this.ranklist[targetRowIdx]?.urls
    if (!Array.isArray(sourceList) || !Array.isArray(targetList)) return false
    if (fromIdx < 0 || fromIdx >= sourceList.length) return false
    const [item] = sourceList.splice(fromIdx, 1)
    if (toIdx === null || toIdx === undefined || toIdx < 0 || toIdx > targetList.length) {
      targetList.push(item)
    } else {
      targetList.splice(toIdx, 0, item)
    }
    return true
  },
  removePoster(row, idx) {
    const list = this.ranklist[row]?.urls
    if (!Array.isArray(list) || idx < 0 || idx >= list.length) return null
    const [removed] = list.splice(idx, 1)
    return removed || null
  },
  updatePoster(row, idx, patch) {
    const item = this.ranklist[row]?.urls?.[idx]
    if (!item || !patch || typeof patch !== 'object') return false
    if (typeof patch.title === 'string') item.title = patch.title
    if (typeof patch.note === 'string') {
      const cleaned = patch.note.trim()
      if (cleaned) item.note = cleaned
      else delete item.note
    }
    return true
  },
  applyPreset(presetId) {
    const preset = TIER_PRESETS.find(item => item.id === presetId)
    if (!preset) return false
    const pool = [...(this.ranklist[0]?.urls || [])]
    const nextRows = preset.rows.map((row, idx) => ({
      index: idx + 1,
      name: row.name,
      color: row.color,
      urls: [...(this.ranklist[idx + 1]?.urls || [])],
    }))
    for (let i = preset.rows.length + 1; i < this.ranklist.length; i++) {
      const extra = this.ranklist[i]?.urls
      if (extra?.length) pool.push(...extra)
    }
    this.ranklist = [{ index: 0, urls: pool }, ...nextRows]
    return true
  },
  getRankListJson() {
    return JSON.stringify(
      this.ranklist.map(item => ({
        index: item.index,
        name: item.name,
        color: item.color,
        urls: item.urls.map(posterData),
      })),
      null,
      2,
    )
  },
  getSortableListJson() {
    return JSON.stringify(this.sortablelist.map(posterData), null, 2)
  },
  DumpJson() {
    return encodeCompactBoard(this)
  },
  moveUp(row) {
    if (row > 1) {
      ;[this.ranklist[row - 1], this.ranklist[row]] = [this.ranklist[row], this.ranklist[row - 1]]
      this.ranklist[row - 1].index = row - 1
      this.ranklist[row].index = row
    }
  },
  moveDown(row) {
    if (row < this.ranklist.length - 1) {
      ;[this.ranklist[row], this.ranklist[row + 1]] = [this.ranklist[row + 1], this.ranklist[row]]
      this.ranklist[row + 1].index = row + 1
      this.ranklist[row].index = row
    }
  },
  addAbove(row) {
    const color = defaultRowColors[(this.ranklist.length - 1) % defaultRowColors.length]
    this.ranklist.splice(row, 0, { index: 0, name: '新分级', color, urls: [] })
    for (let i = row; i < this.ranklist.length; i++) {
      this.ranklist[i].index = i
    }
  },
  addBelow(row) {
    const color = defaultRowColors[(this.ranklist.length - 1) % defaultRowColors.length]
    this.ranklist.splice(row + 1, 0, { index: 0, name: '新分级', color, urls: [] })
    for (let i = row + 1; i < this.ranklist.length; i++) {
      this.ranklist[i].index = i
    }
  },
  addBottomRow() {
    const idx = this.ranklist.length
    const color = defaultRowColors[(idx - 1) % defaultRowColors.length]
    this.ranklist.push({ index: idx, name: '新分级', color, urls: [] })
  },
  deleteRow(row) {
    if (this.ranklist.length <= 2) return
    const removed = this.ranklist[row]
    if (removed?.urls?.length) {
      this.ranklist[0].urls.push(...removed.urls)
    }
    this.ranklist.splice(row, 1)
    for (let i = row; i < this.ranklist.length; i++) {
      this.ranklist[i].index = i
    }
  },
  clearRow(row) {
    const target = this.ranklist[row]
    if (!target) return
    if (target.urls.length) {
      this.ranklist[0].urls.push(...target.urls)
      target.urls = []
    }
  },
})
