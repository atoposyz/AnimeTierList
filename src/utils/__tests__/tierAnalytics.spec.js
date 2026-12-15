import { describe, expect, it } from 'vitest'
import { animeCoverUrl } from '../animeApi.js'
import { computeTierSummary } from '../tierAnalytics.js'

describe('tierAnalytics', () => {
  it('handles empty boards gracefully', () => {
    const summary = computeTierSummary({
      ranklist: [
        { index: 0, urls: [{ src: animeCoverUrl(1), title: '待排' }] },
        { index: 1, name: '年度最爱', color: '#FF6B4A', urls: [] },
        { index: 2, name: '喜欢', color: '#FFD166', urls: [] },
      ],
    })
    expect(summary.rankedTotal).toBe(0)
    expect(summary.waitingTotal).toBe(1)
    expect(summary.mvpPosters).toEqual([])
    expect(summary.tasteProfile.badge).toBe('READY')
  })

  it('computes MVP top 3, percentages, noted items, and taste verdicts', () => {
    const makeItems = (start, count, withNote = false) =>
      Array.from({ length: count }, (_, idx) => ({
        src: animeCoverUrl(start + idx),
        title: `动画 ${start + idx}`,
        ...(withNote ? { note: `短评 ${start + idx}` } : {}),
      }))

    const strictSummary = computeTierSummary({
      ranklist: [
        { index: 0, urls: [] },
        { index: 1, name: 'S', color: '#FF595E', urls: makeItems(100, 1, true) },
        { index: 2, name: 'A', color: '#FF924C', urls: makeItems(200, 3) },
        { index: 3, name: 'B', color: '#FFCA3A', urls: makeItems(300, 6) },
      ],
    })
    expect(strictSummary.rankedTotal).toBe(10)
    expect(strictSummary.topTierShare).toBe(10)
    expect(strictSummary.tasteProfile.badge).toBe('STRICT')
    expect(strictSummary.mvpPosters.map(p => p.rank)).toEqual([1, 2, 3])
    expect(strictSummary.mvpPosters[0].tierName).toBe('S')
    expect(strictSummary.mvpPosters[1].tierName).toBe('A')
    expect(strictSummary.notedItems).toHaveLength(1)

    const loverSummary = computeTierSummary({
      ranklist: [
        { index: 0, urls: [] },
        { index: 1, name: 'S', color: '#FF595E', urls: makeItems(100, 4) },
        { index: 2, name: 'A', color: '#FF924C', urls: makeItems(200, 3) },
        { index: 3, name: 'B', color: '#FFCA3A', urls: makeItems(300, 1) },
      ],
    })
    expect(loverSummary.tasteProfile.badge).toBe('LOVER')

    const prolificSummary = computeTierSummary({
      ranklist: [
        { index: 0, urls: [] },
        { index: 1, name: 'S', color: '#FF595E', urls: makeItems(100, 6) },
        { index: 2, name: 'A', color: '#FF924C', urls: makeItems(200, 10) },
        { index: 3, name: 'B', color: '#FFCA3A', urls: makeItems(300, 16) },
      ],
    })
    expect(prolificSummary.tasteProfile.badge).toBe('PROLIFIC')
  })
})
