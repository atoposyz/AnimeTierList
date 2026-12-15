import { describe, expect, it } from 'vitest'
import { decodeGridShare, encodeGridShare, extractGridShareCode } from '../gridShare.js'

describe('gridShare', () => {
  it('round-trips grid payload with Bangumi IDs, text cells, theme, and custom tags', () => {
    const code = encodeGridShare({
      title: '2026 年度九宫格',
      theme: 'twilight',
      bangumis: [515759, null, '自定义文本', 604826],
      types: ['年度最佳', '最黑马', '最催泪', '最想安利'],
    })
    expect(code.startsWith('g1:')).toBe(true)

    const fullUrl = `https://atoposyz.github.io/AnimeTierList/#/grid/custom?grid=${encodeURIComponent(code)}`
    expect(extractGridShareCode(fullUrl)).toBe(code)

    const decoded = decodeGridShare(fullUrl)
    expect(decoded).toEqual({
      title: '2026 年度九宫格',
      theme: 'twilight',
      bangumis: [515759, null, '自定义文本', 604826],
      types: ['年度最佳', '最黑马', '最催泪', '最想安利'],
    })
  })

  it('throws on invalid or malformed grid share codes', () => {
    expect(() => decodeGridShare('')).toThrow()
    expect(() => decodeGridShare('v2:invalid')).toThrow()
    expect(() => decodeGridShare('g1:not-valid-lz')).toThrow()
  })
})
