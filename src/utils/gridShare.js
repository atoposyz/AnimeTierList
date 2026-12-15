import LZString from 'lz-string'

export function encodeGridShare({ title = '', theme = 'light', bangumis = [], types = null } = {}) {
  const payload = {
    v: 1,
    b: Array.isArray(bangumis) ? bangumis.map(item => (item === null || item === undefined || item === '' ? 0 : item)) : [],
  }
  const cleanTitle = String(title || '').trim()
  if (cleanTitle) payload.t = cleanTitle
  if (theme && theme !== 'light') payload.th = String(theme)
  if (Array.isArray(types) && types.length) payload.ty = types
  return 'g1:' + LZString.compressToEncodedURIComponent(JSON.stringify(payload))
}

export function extractGridShareCode(input) {
  if (typeof input !== 'string') return ''
  const trimmed = input.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('grid=')) {
    const match = /[?&#]grid=([^&#\s]+)/i.exec(trimmed)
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

export function decodeGridShare(raw) {
  const code = extractGridShareCode(raw)
  if (!code || !code.startsWith('g1:')) {
    throw new Error('INVALID_GRID_SHARE')
  }
  const jsonStr = LZString.decompressFromEncodedURIComponent(code.slice(3))
  if (!jsonStr) throw new Error('DECOMPRESS_FAILED')
  const data = JSON.parse(jsonStr)
  if (!data || data.v !== 1 || !Array.isArray(data.b)) {
    throw new Error('INVALID_GRID_PAYLOAD')
  }
  return {
    title: typeof data.t === 'string' ? data.t : '',
    theme: typeof data.th === 'string' && data.th ? data.th : 'light',
    bangumis: data.b.map(item => (item === 0 || item === '' || item === null || item === undefined ? null : item)),
    types: Array.isArray(data.ty) ? data.ty.map(t => String(t)) : null,
  }
}
