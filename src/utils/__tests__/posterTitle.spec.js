import { describe, expect, it } from 'vitest'
import { formatPosterTitle, getPosterLabelSize, visualLength } from '../posterTitle.js'

describe('posterTitle', () => {
  it('shortens long titles with wave-dash subtitles while keeping seasons', () => {
    expect(formatPosterTitle('无职转生 第三季 ～到了异世界就拿出真本事～')).toBe('无职转生 第三季')
    expect(formatPosterTitle('无职转生 ～到了异世界就拿出真本事～')).toBe('无职转生')
  })

  it('applies curated short aliases cleanly', () => {
    expect(formatPosterTitle('Re:从零开始的异世界生活 第三季')).toBe('Re:0 第三季')
    expect(formatPosterTitle('Re：从零开始的异世界生活 第三季 袭击篇')).toBe('Re:0 第三季')
    expect(formatPosterTitle('恶女不才，请多关照 ～雏宫蝶鼠互换传～')).toBe('恶女不才')
    expect(formatPosterTitle('关于我转生变成史莱姆这档事 第三季')).toBe('转生史莱姆 第三季')
    expect(formatPosterTitle('在地下城寻求邂逅是否搞错了什么 第五季')).toBe('地错 第五季')
  })

  it('strips parenthetical notes and splits long clauses', () => {
    expect(formatPosterTitle('我们不可能成为恋人！绝对不行。 (※似乎可行？) 〜再次闪耀！〜')).toBe(
      '我们不可能成为恋人',
    )
    expect(formatPosterTitle('上伊那牡丹，酒醉身姿似百合花般')).toBe('上伊那牡丹')
  })

  it('preserves concise and non-spaced dash titles', () => {
    expect(formatPosterTitle('地。-关于地球的运动-')).toBe('地。-关于地球的运动-')
    expect(formatPosterTitle('葬送的芙莉莲 第二季')).toBe('葬送的芙莉莲 第二季')
    expect(formatPosterTitle('Fate/strange Fake')).toBe('Fate/strange Fake')
  })

  it('handles empty input and computes adaptive size tiers', () => {
    expect(formatPosterTitle('')).toBe('')
    expect(formatPosterTitle('   ')).toBe('')
    expect(getPosterLabelSize('无职转生')).toBe('lg')
    expect(getPosterLabelSize('葬送的芙莉莲 第二季')).toBe('md')
    expect(getPosterLabelSize('这是一个没有任何标点符号并且非常非常长的动画标题名称')).toBe('sm')
    expect(visualLength('ABC')).toBeLessThan(visualLength('一二三'))
  })
})
