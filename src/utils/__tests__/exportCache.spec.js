import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearExportCache,
  computeExportFingerprint,
  getCachedExport,
  getCachedPosterDataUrl,
  setCachedExport,
  setCachedPosterDataUrl,
} from '../exportCache.js'

describe('exportCache', () => {
  beforeEach(() => {
    clearExportCache()
  })

  it('caches and returns rendered variants when board fingerprint matches', () => {
    const state = {
      boardTitle: '2026 动画',
      writerName: '测试君',
      summaryNote: '锐评内容',
      compactMode: false,
      ranklist: [{ index: 0, urls: [] }, { index: 1, name: 'S', color: '#FF6B4A', urls: [{ src: 'a.jpg', title: 'A' }] }],
    }
    const fp = computeExportFingerprint(state, true)

    setCachedExport(fp, 'image:light:standard', 'data:image/png;base64,LIGHT')
    setCachedExport(fp, 'image:dark:standard', 'data:image/png;base64,DARK')
    setCachedExport(fp, 'report:dark:w1:n1', 'data:image/png;base64,REPORT')

    expect(getCachedExport(fp, 'image:light:standard')).toBe('data:image/png;base64,LIGHT')
    expect(getCachedExport(fp, 'image:dark:standard')).toBe('data:image/png;base64,DARK')
    expect(getCachedExport(fp, 'report:dark:w1:n1')).toBe('data:image/png;base64,REPORT')

    // Editing board invalidates old rendered exports cleanly
    const nextFp = computeExportFingerprint({ ...state, summaryNote: '改了一句话' }, true)
    expect(nextFp).not.toBe(fp)
    expect(getCachedExport(nextFp, 'image:light:standard')).toBe('')
  })

  it('ignores waiting pool changes in fingerprint and caches poster Base64 URLs', () => {
    const baseState = {
      boardTitle: '榜单',
      writerName: '',
      summaryNote: '',
      compactMode: false,
      ranklist: [{ index: 0, urls: [{ src: 'p1.jpg', title: '待排1' }] }, { index: 1, name: 'S', urls: [] }],
    }
    const fp1 = computeExportFingerprint(baseState, false)
    const fp2 = computeExportFingerprint(
      {
        ...baseState,
        ranklist: [{ index: 0, urls: [{ src: 'p2.jpg', title: '待排2' }] }, { index: 1, name: 'S', urls: [] }],
      },
      false,
    )
    expect(fp1).toBe(fp2)

    setCachedPosterDataUrl('https://img.example/1.jpg', 'data:image/jpeg;base64,111')
    expect(getCachedPosterDataUrl('https://img.example/1.jpg')).toBe('data:image/jpeg;base64,111')
  })

  it('evicts oldest rendered variants beyond LRU capacity', () => {
    const fp = 'same-fp'
    for (let i = 0; i < 26; i++) {
      setCachedExport(fp, `variant-${i}`, `data:${i}`)
    }
    expect(getCachedExport(fp, 'variant-0')).toBe('')
    expect(getCachedExport(fp, 'variant-1')).toBe('')
    expect(getCachedExport(fp, 'variant-2')).toBe('data:2')
    expect(getCachedExport(fp, 'variant-25')).toBe('data:25')
  })
})
