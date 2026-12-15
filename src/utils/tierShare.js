import LZString from 'lz-string'
import { animeCoverSubjectId, animeCoverUrl } from './animeApi.js'

function normalizePosterInput(item) {
  if (!item || typeof item !== 'object') return null
  const note = typeof item.note === 'string' ? item.note.trim() : ''
  const title = typeof item.title === 'string' ? item.title : ''
  let src = typeof item.src === 'string' ? item.src : ''
  if (!src && Number.isSafeInteger(Number(item.id)) && Number(item.id) > 0) {
    src = animeCoverUrl(Number(item.id))
  }
  if (!src) return null
  return note ? { src, title, note } : { src, title }
}

function encodePosterCompact(item) {
  const note = typeof item?.note === 'string' ? item.note.trim() : ''
  const title = typeof item?.title === 'string' ? item.title : ''
  const id = animeCoverSubjectId(item?.src)
  if (id) {
    const entry = { id }
    if (title) entry.title = title
    if (note) entry.note = note
    return entry
  }
  const entry = { src: item?.src || '', title }
  if (note) entry.note = note
  return entry
}

function encodePosterTuple(item) {
  const note = typeof item?.note === 'string' ? item.note.trim() : ''
  const title = typeof item?.title === 'string' ? item.title : ''
  const id = animeCoverSubjectId(item?.src)
  if (id) {
    if (note) return [id, title, note]
    if (title) return [id, title]
    return id
  }
  const entry = { u: item?.src || '', t: title }
  if (note) entry.n = note
  return entry
}

function decodePosterTuple(entry) {
  if (typeof entry === 'number' && Number.isSafeInteger(entry) && entry > 0) {
    return { src: animeCoverUrl(entry), title: '' }
  }
  if (Array.isArray(entry)) {
    const id = Number(entry[0])
    if (!Number.isSafeInteger(id) || id <= 0) return null
    const title = typeof entry[1] === 'string' ? entry[1] : ''
    const note = typeof entry[2] === 'string' ? entry[2].trim() : ''
    return note ? { src: animeCoverUrl(id), title, note } : { src: animeCoverUrl(id), title }
  }
  if (entry && typeof entry === 'object') {
    if (entry.u) {
      const note = typeof entry.n === 'string' ? entry.n.trim() : ''
      return note
        ? { src: String(entry.u), title: String(entry.t || ''), note }
        : { src: String(entry.u), title: String(entry.t || '') }
    }
    return normalizePosterInput(entry)
  }
  return null
}

export function encodeCompactBoard(state) {
  const ranklist = Array.isArray(state?.ranklist) ? state.ranklist : []
  const pool = (ranklist[0]?.urls || []).map(encodePosterCompact)
  const tiers = ranklist.slice(1).map(row => ({
    name: row.name || '新分级',
    color: row.color || '#FFD166',
    items: (row.urls || []).map(encodePosterCompact),
  }))
  const meta = {
    boardTitle: state?.boardTitle || '动画分组',
    writerName: state?.writerName || '',
  }
  if (typeof state?.summaryNote === 'string' && state.summaryNote.trim()) {
    meta.summaryNote = state.summaryNote.trim()
  }
  const payload = { v: 2, meta, tiers, pool }
  if (Array.isArray(state?.sortablelist) && state.sortablelist.length) {
    payload.sortable = state.sortablelist.map(encodePosterCompact)
  }
  return JSON.stringify(payload, null, 2)
}

export function decodeBoardJson(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('INVALID_BOARD_JSON')
  }
  if (parsed.v === 2 && Array.isArray(parsed.tiers)) {
    const pool = Array.isArray(parsed.pool) ? parsed.pool.map(normalizePosterInput).filter(Boolean) : []
    const tiers = parsed.tiers.map((tier, idx) => ({
      index: idx + 1,
      name: typeof tier?.name === 'string' && tier.name.trim() ? tier.name : '新分级',
      color: typeof tier?.color === 'string' && tier.color ? tier.color : '#FFD166',
      urls: Array.isArray(tier?.items) ? tier.items.map(normalizePosterInput).filter(Boolean) : [],
    }))
    const ranklist = [{ index: 0, urls: pool }, ...tiers]
    const sortablelist = Array.isArray(parsed.sortable)
      ? parsed.sortable.map(normalizePosterInput).filter(Boolean)
      : []
    const meta = {
      boardTitle: typeof parsed.meta?.boardTitle === 'string' ? parsed.meta.boardTitle : '',
      writerName: typeof parsed.meta?.writerName === 'string' ? parsed.meta.writerName : '',
      summaryNote: typeof parsed.meta?.summaryNote === 'string' ? parsed.meta.summaryNote : '',
    }
    return { ranklist, sortablelist, meta }
  }

  if (Array.isArray(parsed.rank) && parsed.rank.length >= 1) {
    const ranklist = parsed.rank.map((item, idx) => ({
      index: idx,
      name: item?.name || (idx === 0 ? '' : '新分级'),
      color: item?.color || (idx === 0 ? undefined : '#FFD166'),
      urls: Array.isArray(item?.urls) ? item.urls.map(normalizePosterInput).filter(Boolean) : [],
    }))
    const sortablelist = Array.isArray(parsed.sortable)
      ? parsed.sortable.map(normalizePosterInput).filter(Boolean)
      : []
    const meta = {
      boardTitle: typeof parsed.meta?.boardTitle === 'string' ? parsed.meta.boardTitle : '',
      writerName: typeof parsed.meta?.writerName === 'string' ? parsed.meta.writerName : '',
      summaryNote: typeof parsed.meta?.summaryNote === 'string' ? parsed.meta.summaryNote : '',
    }
    return { ranklist, sortablelist, meta }
  }

  throw new Error('INVALID_BOARD_JSON')
}

export function encodeTierShareCode(state) {
  const ranklist = Array.isArray(state?.ranklist) ? state.ranklist : []
  const pool = (ranklist[0]?.urls || []).map(encodePosterTuple)
  const tiers = ranklist.slice(1).map(row => [
    row.name || '新分级',
    row.color || '#FFD166',
    (row.urls || []).map(encodePosterTuple),
  ])
  const payload = {
    v: 2,
    r: [pool, ...tiers],
  }
  if (state?.boardTitle) payload.t = state.boardTitle
  if (state?.writerName) payload.w = state.writerName
  if (typeof state?.summaryNote === 'string' && state.summaryNote.trim()) {
    payload.n = state.summaryNote.trim()
  }
  return 'v2:' + LZString.compressToEncodedURIComponent(JSON.stringify(payload))
}

export function extractShareCode(input) {
  if (typeof input !== 'string') return ''
  const trimmed = input.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('share=')) {
    const match = /[?&#]share=([^&#\s]+)/i.exec(trimmed)
    if (match) {
      try {
        return decodeURIComponent(match[1])
      } catch {
        return match[1]
      }
    }
  }
  return trimmed
}

export function decodeTierShareCode(input) {
  const code = extractShareCode(input)
  if (!code) throw new Error('EMPTY_SHARE_CODE')

  if (code.startsWith('v2:')) {
    const jsonStr = LZString.decompressFromEncodedURIComponent(code.slice(3))
    if (!jsonStr) throw new Error('DECOMPRESS_FAILED')
    const data = JSON.parse(jsonStr)
    if (!data || data.v !== 2 || !Array.isArray(data.r) || data.r.length < 1) {
      throw new Error('INVALID_V2_SHARE')
    }
    const pool = Array.isArray(data.r[0]) ? data.r[0].map(decodePosterTuple).filter(Boolean) : []
    const tiers = data.r.slice(1).map((tier, idx) => ({
      index: idx + 1,
      name: Array.isArray(tier) && typeof tier[0] === 'string' && tier[0].trim() ? tier[0] : '新分级',
      color: Array.isArray(tier) && typeof tier[1] === 'string' && tier[1] ? tier[1] : '#FFD166',
      urls: Array.isArray(tier) && Array.isArray(tier[2]) ? tier[2].map(decodePosterTuple).filter(Boolean) : [],
    }))
    return {
      ranklist: [{ index: 0, urls: pool }, ...tiers],
      sortablelist: [],
      meta: {
        boardTitle: typeof data.t === 'string' ? data.t : '',
        writerName: typeof data.w === 'string' ? data.w : '',
        summaryNote: typeof data.n === 'string' ? data.n : '',
      },
    }
  }

  const legacyStr = LZString.decompressFromEncodedURIComponent(code)
  if (!legacyStr) throw new Error('DECOMPRESS_FAILED')
  const parsed = JSON.parse(legacyStr)
  return decodeBoardJson(parsed)
}
