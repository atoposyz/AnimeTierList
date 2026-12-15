import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import {
  animeCoverUrl,
  getAnimeBrowseFilters,
  movieYearRange,
  parseBangumiSubjectId,
  parseBangumiUsername,
} from '../animeApi.js'
import { createDefaultRanklist, mapRatingToTierIndex, store } from '../store.js'
import { canRedo, canUndo, initTierHistory, redo, resetHistory, undo } from '../tierHistory.js'

describe('animeApi parsers', () => {
  it('parses Bangumi subject IDs from numbers, prefixes, and URLs', () => {
    expect(parseBangumiSubjectId('515759')).toBe(515759)
    expect(parseBangumiSubjectId('bgm:515759')).toBe(515759)
    expect(parseBangumiSubjectId('#515759')).toBe(515759)
    expect(parseBangumiSubjectId('https://bgm.tv/subject/515759')).toBe(515759)
    expect(parseBangumiSubjectId('https://bangumi.tv/subject/604826/characters')).toBe(604826)
    expect(parseBangumiSubjectId('http://chii.in/subject/443831?tab=1')).toBe(443831)
    expect(parseBangumiSubjectId('葬送的芙莉莲')).toBeUndefined()
    expect(parseBangumiSubjectId('')).toBeUndefined()
  })

  it('parses Bangumi usernames from handles and profile URLs', () => {
    expect(parseBangumiUsername('atoposyz')).toBe('atoposyz')
    expect(parseBangumiUsername('@atoposyz')).toBe('atoposyz')
    expect(parseBangumiUsername('https://bgm.tv/user/123456')).toBe('123456')
    expect(parseBangumiUsername('https://bangumi.tv/user/sai/collections')).toBe('sai')
    expect(parseBangumiUsername('   ')).toBe('')
  })

  it('uses a two-year movie window for both current and past browse years', () => {
    expect(movieYearRange(2026)).toEqual([2025, 2026])
    expect(movieYearRange(2025)).toEqual([2024, 2025])
    expect(movieYearRange(2024)).toEqual([2023, 2024])
    expect(getAnimeBrowseFilters(2025).find(f => f.id === 'movies')?.title).toBe('2024–2025 年剧场版')
    expect(getAnimeBrowseFilters(2024).find(f => f.id === 'movies')?.title).toBe('2023–2024 年剧场版')
  })
})

describe('store and rating mapping', () => {
  beforeEach(() => {
    store.boardTitle = '动画分组'
    store.writerName = ''
    store.summaryNote = ''
    store.ranklist = createDefaultRanklist('default')
  })

  it('maps Bangumi ratings 1..10 proportionally across tier rows', () => {
    expect(mapRatingToTierIndex(0, 5)).toBe(0)
    expect(mapRatingToTierIndex(10, 5)).toBe(1)
    expect(mapRatingToTierIndex(9, 5)).toBe(1)
    expect(mapRatingToTierIndex(8, 5)).toBe(2)
    expect(mapRatingToTierIndex(6, 5)).toBe(3)
    expect(mapRatingToTierIndex(2, 5)).toBe(5)
    expect(mapRatingToTierIndex(1, 5)).toBe(5)
    expect(mapRatingToTierIndex(1, 6)).toBe(6)
  })

  it('moves, updates, removes posters, and tracks existing subject IDs', () => {
    store.AddNewAnime(animeCoverUrl(515759), '葬送的芙莉莲 第二季')
    store.AddNewAnime(animeCoverUrl(604826), '超辉夜姬！', '剧场体验超棒', 1)

    expect(store.getAllSubjectIds()).toEqual(new Set([515759, 604826]))
    expect(store.movePoster(0, 0, 2)).toBe(true)
    expect(store.ranklist[0].urls).toHaveLength(0)
    expect(store.ranklist[2].urls[0].title).toBe('葬送的芙莉莲 第二季')

    expect(store.updatePoster(2, 0, { note: '年度必看' })).toBe(true)
    expect(store.ranklist[2].urls[0].note).toBe('年度必看')

    const removed = store.removePoster(1, 0)
    expect(removed?.title).toBe('超辉夜姬！')
    expect(store.ranklist[1].urls).toHaveLength(0)
  })

  it('preserves posters when applying presets and moves overflow rows to pool', () => {
    store.AddNewAnime(animeCoverUrl(101), '六档作品', '', 5)
    store.applyPreset('sabcd') // 6 tiers
    expect(store.ranklist).toHaveLength(7)
    expect(store.ranklist[1].name).toBe('S')
    expect(store.ranklist[5].urls[0].title).toBe('六档作品')

    store.AddNewAnime(animeCoverUrl(102), '第六档作品', '', 6)
    store.applyPreset('hang') // 5 tiers
    expect(store.ranklist).toHaveLength(6)
    expect(store.ranklist[1].name).toBe('夯')
    expect(store.ranklist[0].urls.some(item => item.title === '第六档作品')).toBe(true)
  })
})

describe('tierHistory undo/redo', () => {
  beforeEach(() => {
    store.boardTitle = '初始榜单'
    store.ranklist = createDefaultRanklist('default')
    initTierHistory()
    resetHistory()
  })

  it('records changes after debounce and supports undo/redo', async () => {
    store.AddNewAnime(animeCoverUrl(515759), '芙莉莲', '', 1)
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 400))

    expect(canUndo.value).toBe(true)
    expect(store.ranklist[1].urls).toHaveLength(1)

    expect(undo()).toBe(true)
    expect(store.ranklist[1].urls).toHaveLength(0)
    expect(canRedo.value).toBe(true)

    expect(redo()).toBe(true)
    expect(store.ranklist[1].urls).toHaveLength(1)
    expect(store.ranklist[1].urls[0].title).toBe('芙莉莲')
  })
})
