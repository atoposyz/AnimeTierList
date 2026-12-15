import { describe, expect, it } from 'vitest'
import { animeCoverUrl } from '../animeApi.js'
import { formatTierAsMarkdown, formatTierAsText } from '../tierTextExport.js'

describe('tierTextExport', () => {
  const sampleState = {
    boardTitle: '2026 年度动画总结',
    writerName: '测试君',
    summaryNote: '神作很多的一年！',
    ranklist: [
      { index: 0, urls: [{ src: animeCoverUrl(999), title: '待排番' }] },
      {
        index: 1,
        name: '年度最爱',
        color: '#FF6B4A',
        urls: [
          { src: animeCoverUrl(515759), title: '葬送的芙莉莲 第二季', note: '作画音乐拉满' },
          { src: animeCoverUrl(604826), title: '超辉夜姬！' },
        ],
      },
      {
        index: 2,
        name: '喜欢',
        color: '#FFD166',
        urls: [],
      },
    ],
  }

  it('formats plain text with summary note, tier counts, and optional notes', () => {
    const text = formatTierAsText(sampleState, { hideEmpty: true, includeNotes: true })
    expect(text).toContain('【2026 年度动画总结】by 测试君（共 2 部）')
    expect(text).toContain('【AI 锐评】\n神作很多的一年！')
    expect(text).toContain('▸ 年度最爱（2）')
    expect(text).toContain('1. 葬送的芙莉莲 第二季 —— 作画音乐拉满')
    expect(text).toContain('2. 超辉夜姬！')
    expect(text).not.toContain('▸ 喜欢')
    expect(text).not.toContain('待排番')

    const withEmptyNoNotes = formatTierAsText(sampleState, { hideEmpty: false, includeNotes: false })
    expect(withEmptyNoNotes).toContain('▸ 喜欢（0）')
    expect(withEmptyNoNotes).not.toContain('作画音乐拉满')
  })

  it('formats Markdown with blockquote summary and optional Bangumi links', () => {
    const md = formatTierAsMarkdown(sampleState, {
      hideEmpty: true,
      includeNotes: true,
      includeLinks: true,
    })
    expect(md).toContain('# 2026 年度动画总结')
    expect(md).toContain('填表人：测试君 · 共收录 2 部动画')
    expect(md).toContain('> **AI 锐评**\n> 神作很多的一年！')
    expect(md).toContain('## 年度最爱 (2)')
    expect(md).toContain('1. **葬送的芙莉莲 第二季** ([BGM](https://bgm.tv/subject/515759)) — 作画音乐拉满')
    expect(md).toContain('2. **超辉夜姬！** ([BGM](https://bgm.tv/subject/604826))')
    expect(md).not.toContain('## 喜欢')
  })
})
