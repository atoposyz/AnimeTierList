import { describe, expect, it } from 'vitest'
import { getPosterLabelSize, visualLength } from '../posterTitle.js'

describe('posterTitle typography metrics', () => {
  it('computes visual length with CJK wider than ASCII and whitespace', () => {
    expect(visualLength('')).toBe(0)
    expect(visualLength('ABC')).toBeLessThan(visualLength('一二三'))
    expect(visualLength('a b')).toBeLessThan(visualLength('abc'))
  })

  it('assigns adaptive size tiers without modifying original titles', () => {
    expect(getPosterLabelSize('超辉夜姬！')).toBe('lg')
    expect(getPosterLabelSize('无职转生 第三季')).toBe('lg')
    expect(getPosterLabelSize('葬送的芙莉莲 第二季')).toBe('md')
    expect(getPosterLabelSize('Re:从零开始的异世界生活 第三季')).toBe('sm')
    expect(getPosterLabelSize('恶女不才，请多关照 ～雏宫蝶鼠互换传～')).toBe('sm')
    expect(getPosterLabelSize('进击的巨人 The Final Season 完结篇 后篇')).toBe('sm')
    expect(getPosterLabelSize('我们不可能成为恋人！绝对不行。 (※似乎可行？) 〜再次闪耀！〜')).toBe('xs')
    expect(getPosterLabelSize('BanG Dream! Ave Mujica / YumeMita 梦限大MewType')).toBe('xs')
  })
})
