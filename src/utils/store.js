import { reactive } from 'vue'

const posterData = ({ src, title }) => ({ src, title })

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
  showTitles: false,
  compactMode: false,
  ranklist: [
    { index: 0, urls: [] },
    { index: 1, name: '年度最爱', color: '#FF6B4A', urls: [] },
    { index: 2, name: '很喜欢', color: '#FF9F1C', urls: [] },
    { index: 3, name: '喜欢', color: '#FFD166', urls: [] },
    { index: 4, name: '一般喜欢', color: '#7BC96F', urls: [] },
    { index: 5, name: '不太喜欢', color: '#8D99AE', urls: [] },
  ],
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
        urls: Array.isArray(item.urls) ? item.urls : [],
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
  },
  AddNewAnime(src, title) {
    this.ranklist[0].urls.push({ src, title })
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
    return JSON.stringify(
      {
        rank: JSON.parse(this.getRankListJson()),
        sortable: JSON.parse(this.getSortableListJson()),
        meta: {
          boardTitle: this.boardTitle,
          writerName: this.writerName,
        },
      },
      null,
      2,
    )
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
