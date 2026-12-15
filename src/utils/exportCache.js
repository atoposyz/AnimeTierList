const MAX_POSTER_CACHE = 240
const MAX_RENDER_CACHE = 24

const posterBase64Cache = new Map()
const renderedExportCache = new Map()
let lastBoardFingerprint = ''

export function computeExportFingerprint(state, showWriter = false) {
  return JSON.stringify({
    boardTitle: state?.boardTitle || '',
    writerName: showWriter ? state?.writerName || '' : '',
    summaryNote: state?.summaryNote || '',
    compactMode: Boolean(state?.compactMode),
    ranklist: Array.isArray(state?.ranklist) ? state.ranklist.slice(1) : [],
  })
}

export function getCachedExport(fingerprint, variantKey) {
  if (!fingerprint || !variantKey || fingerprint !== lastBoardFingerprint) return ''
  const cached = renderedExportCache.get(variantKey)
  if (!cached) return ''
  // Refresh LRU order
  renderedExportCache.delete(variantKey)
  renderedExportCache.set(variantKey, cached)
  return cached
}

export function setCachedExport(fingerprint, variantKey, dataUrl) {
  if (!fingerprint || !variantKey || !dataUrl) return
  if (fingerprint !== lastBoardFingerprint) {
    renderedExportCache.clear()
    lastBoardFingerprint = fingerprint
  }
  renderedExportCache.delete(variantKey)
  renderedExportCache.set(variantKey, dataUrl)
  if (renderedExportCache.size > MAX_RENDER_CACHE) {
    const oldestKey = renderedExportCache.keys().next().value
    if (oldestKey !== undefined) renderedExportCache.delete(oldestKey)
  }
}

export function getCachedPosterDataUrl(src) {
  if (!src) return ''
  return posterBase64Cache.get(src) || ''
}

export function setCachedPosterDataUrl(src, dataUrl) {
  if (!src || !dataUrl) return
  posterBase64Cache.delete(src)
  posterBase64Cache.set(src, dataUrl)
  if (posterBase64Cache.size > MAX_POSTER_CACHE) {
    const oldestKey = posterBase64Cache.keys().next().value
    if (oldestKey !== undefined) posterBase64Cache.delete(oldestKey)
  }
}

export function clearExportCache() {
  lastBoardFingerprint = ''
  renderedExportCache.clear()
  posterBase64Cache.clear()
}
