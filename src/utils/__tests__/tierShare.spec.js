import { describe, expect, it } from 'vitest'
import LZString from 'lz-string'
import { animeCoverUrl } from '../animeApi.js'
import {
  decodeBoardJson,
  decodeTierShareCode,
  encodeCompactBoard,
  encodeTierShareCode,
  extractShareCode,
} from '../tierShare.js'

describe('tierShare', () => {
  const sampleState = {
    boardTitle: '2026 年度动画总结',
    writerName: '测试君',
    summaryNote: '今年佳作频出，体验拉满。',
    ranklist: [
      {
        index: 0,
        urls: [
          { src: animeCoverUrl(604826), title: '超辉夜姬！' },
        ],
      },
      {
        index: 1,
        name: '年度最爱',
        color: '#FF6B4A',
        urls: [
          { src: animeCoverUrl(515759), title: '葬送的芙莉莲 第二季', note: '神回连发' },
          { src: 'data:image/jpeg;base64,abc123', title: '本地上传封面', note: '自定义备注' },
        ],
      },
      {
        index: 2,
        name: '喜欢',
        color: '#FFD166',
        urls: [],
      },
    ],
    sortablelist: [],
  }

  it('encodes compact v2 JSON using Bangumi IDs and decodes back cleanly', () => {
    const json = encodeCompactBoard(sampleState)
    const parsed = JSON.parse(json)

    expect(parsed.v).toBe(2)
    expect(parsed.meta.summaryNote).toBe('今年佳作频出，体验拉满。')
    expect(parsed.tiers[0].items[0]).toEqual({
      id: 515759,
      title: '葬送的芙莉莲 第二季',
      note: '神回连发',
    })
    expect(parsed.tiers[0].items[1]).toEqual({
      src: 'data:image/jpeg;base64,abc123',
      title: '本地上传封面',
      note: '自定义备注',
    })

    const decoded = decodeBoardJson(parsed)
    expect(decoded.meta.boardTitle).toBe('2026 年度动画总结')
    expect(decoded.meta.writerName).toBe('测试君')
    expect(decoded.meta.summaryNote).toBe('今年佳作频出，体验拉满。')
    expect(decoded.ranklist[0].urls[0]).toEqual({
      src: animeCoverUrl(604826),
      title: '超辉夜姬！',
    })
    expect(decoded.ranklist[1].urls[0]).toEqual({
      src: animeCoverUrl(515759),
      title: '葬送的芙莉莲 第二季',
      note: '神回连发',
    })
    expect(decoded.ranklist[1].urls[1]).toEqual({
      src: 'data:image/jpeg;base64,abc123',
      title: '本地上传封面',
      note: '自定义备注',
    })
  })

  it('round-trips compact v2 share codes and extracts from full URLs', () => {
    const code = encodeTierShareCode(sampleState)
    expect(code.startsWith('v2:')).toBe(true)

    const fullUrl = `https://atoposyz.github.io/AnimeTierList/#/tier?share=${encodeURIComponent(code)}`
    expect(extractShareCode(fullUrl)).toBe(code)

    const decoded = decodeTierShareCode(fullUrl)
    expect(decoded.meta).toEqual({
      boardTitle: '2026 年度动画总结',
      writerName: '测试君',
      summaryNote: '今年佳作频出，体验拉满。',
    })
    expect(decoded.ranklist).toHaveLength(3)
    expect(decoded.ranklist[1].urls[0]).toEqual({
      src: animeCoverUrl(515759),
      title: '葬送的芙莉莲 第二季',
      note: '神回连发',
    })
  })

  it('remains backward compatible with legacy v1 JSON and share codes', () => {
    const legacyPayload = {
      rank: [
        { index: 0, urls: [] },
        { index: 1, name: 'S', color: '#FF595E', urls: [{ src: animeCoverUrl(515759), title: '芙莉莲' }] },
      ],
      sortable: [],
      meta: { boardTitle: '旧版榜单', writerName: '老用户' },
    }
    const legacyCode = LZString.compressToEncodedURIComponent(JSON.stringify(legacyPayload))
    const decoded = decodeTierShareCode(legacyCode)

    expect(decoded.meta.boardTitle).toBe('旧版榜单')
    expect(decoded.meta.writerName).toBe('老用户')
    expect(decoded.ranklist[1].name).toBe('S')
    expect(decoded.ranklist[1].urls[0].title).toBe('芙莉莲')
  })

  it('throws on invalid share code', () => {
    expect(() => decodeTierShareCode('not-a-valid-share-code')).toThrow()
    expect(() => decodeTierShareCode('')).toThrow()
  })
})
