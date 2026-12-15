import { describe, expect, it } from 'vitest'
import { animeCoverUrl } from '../animeApi.js'
import {
  buildRoastPrompt,
  extractGeminiContent,
  extractOpenAiContent,
  normalizeGeminiEndpoint,
  normalizeOpenAiEndpoint,
  normalizeOpenAiModelsEndpoint,
} from '../aiRoast.js'

describe('aiRoast helpers', () => {
  it('normalizes OpenAI-compatible chat and models endpoints', () => {
    expect(normalizeOpenAiEndpoint('https://api.deepseek.com')).toBe(
      'https://api.deepseek.com/v1/chat/completions',
    )
    expect(normalizeOpenAiEndpoint('https://api.deepseek.com/v1/')).toBe(
      'https://api.deepseek.com/v1/chat/completions',
    )
    expect(normalizeOpenAiEndpoint('https://custom.example.com/openai/v1/chat/completions')).toBe(
      'https://custom.example.com/openai/v1/chat/completions',
    )
    expect(normalizeOpenAiModelsEndpoint('https://api.openai.com/v1')).toBe(
      'https://api.openai.com/v1/models',
    )
  })

  it('normalizes Gemini endpoints with official and proxy base URLs', () => {
    expect(normalizeGeminiEndpoint('', 'gemini-2.5-flash')).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    )
    expect(normalizeGeminiEndpoint('https://my-proxy.dev/v1beta', 'gemini-2.5-pro')).toBe(
      'https://my-proxy.dev/v1beta/models/gemini-2.5-pro:generateContent',
    )
    expect(
      normalizeGeminiEndpoint(
        'https://my-proxy.dev/v1beta/models/gemini-2.0-flash:generateContent',
        'gemini-2.5-flash',
      ),
    ).toBe('https://my-proxy.dev/v1beta/models/gemini-2.0-flash:generateContent')
  })

  it('extracts OpenAI and Gemini content while stripping thinking tags', () => {
    expect(
      extractOpenAiContent({
        choices: [{ message: { content: '<think>reasoning...</think>\n这就是锐评正文！' } }],
      }),
    ).toBe('这就是锐评正文！')

    expect(
      extractOpenAiContent({
        choices: [
          {
            message: {
              content: [
                { type: 'text', text: '第一段。' },
                { type: 'text', text: '第二段。' },
              ],
            },
          },
        ],
      }),
    ).toBe('第一段。第二段。')

    expect(
      extractGeminiContent({
        candidates: [
          {
            content: {
              parts: [
                { thought: true, text: 'internal thought' },
                { text: 'Gemini 锐评内容' },
              ],
            },
          },
        ],
      }),
    ).toBe('Gemini 锐评内容')
  })

  it('builds structured prompt from ranked tiers and excludes waiting pool', () => {
    const { systemPrompt, userPrompt } = buildRoastPrompt(
      {
        boardTitle: '2026 年度动画',
        writerName: '测试君',
        ranklist: [
          { index: 0, urls: [{ src: animeCoverUrl(999), title: '待排番剧' }] },
          {
            index: 1,
            name: '年度最爱',
            color: '#FF6B4A',
            urls: [{ src: animeCoverUrl(515759), title: '葬送的芙莉莲 第二季', note: '神回不断' }],
          },
          { index: 2, name: '未入选分组', color: '#FFD166', urls: [] },
        ],
      },
      'sharp',
    )

    expect(systemPrompt).toContain('毒舌')
    expect(userPrompt).toContain('2026 年度动画')
    expect(userPrompt).toContain('填表人：测试君')
    expect(userPrompt).toContain('葬送的芙莉莲 第二季（用户短评：神回不断）')
    expect(userPrompt).not.toContain('待排番剧')
    expect(userPrompt).not.toContain('未入选分组')
  })
})
