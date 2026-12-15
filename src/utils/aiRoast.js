import { computeTierSummary } from './tierAnalytics.js'

export const AI_PROVIDERS = {
  gemini: {
    id: 'gemini',
    label: 'Gemini',
    protocol: 'gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    defaultModel: 'gemini-2.5-flash',
    modelPresets: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    placeholderKey: 'AIza...',
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    protocol: 'openai',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    modelPresets: ['deepseek-chat', 'deepseek-reasoner'],
    placeholderKey: 'sk-...',
  },
  custom: {
    id: 'custom',
    label: '自定义 OpenAI API',
    protocol: 'openai',
    defaultBaseUrl: '',
    defaultModel: 'gpt-4o-mini',
    modelPresets: ['gpt-4o-mini', 'gpt-4.1-mini', 'claude-sonnet-4-20250514', 'Qwen/Qwen2.5-72B-Instruct'],
    placeholderKey: 'sk-...（本地接口可留空）',
  },
}

export const ROAST_STYLES = [
  {
    id: 'sharp',
    label: '毒舌老二次元',
    desc: '犀利幽默、精准吐槽审美反差与成分，结尾赠封号',
  },
  {
    id: 'warm',
    label: '温暖漫评人',
    desc: '真诚提炼你的情感共鸣与年度观番气质',
  },
  {
    id: 'academic',
    label: '正经漫评家',
    desc: '从叙事美学与题材光谱给出有质感的短评',
  },
  {
    id: 'abstract',
    label: '群聊乐子人',
    desc: '脑洞大开、节目效果拉满，适合发群整活',
  },
]

export function normalizeOpenAiEndpoint(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '')
  if (!/^https?:\/\/\S+/i.test(trimmed)) {
    throw new Error('请输入有效的 http:// 或 https:// 接口地址')
  }
  if (/\/chat\/completions$/i.test(trimmed)) {
    return trimmed
  }
  const url = new URL(trimmed)
  const pathname = url.pathname.replace(/\/+$/, '')
  if (!pathname || pathname === '') {
    return `${url.origin}/v1/chat/completions`
  }
  return `${url.origin}${pathname}/chat/completions`
}

export function normalizeOpenAiModelsEndpoint(rawUrl) {
  const chatEndpoint = normalizeOpenAiEndpoint(rawUrl)
  return chatEndpoint.replace(/\/chat\/completions$/i, '/models')
}

export function normalizeGeminiEndpoint(baseUrl, model) {
  const cleanModel = String(model || AI_PROVIDERS.gemini.defaultModel).trim()
  if (!cleanModel) {
    throw new Error('请填写 Gemini 模型名称')
  }
  const base = String(baseUrl || AI_PROVIDERS.gemini.defaultBaseUrl).trim().replace(/\/+$/, '')
  if (!/^https?:\/\/\S+/i.test(base)) {
    throw new Error('请输入有效的 Gemini 接口地址')
  }
  if (/:generateContent$/i.test(base)) {
    return base
  }
  if (/\/v1(?:beta)?$/i.test(base)) {
    return `${base}/models/${encodeURIComponent(cleanModel)}:generateContent`
  }
  return `${base}/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent`
}

export function stripThinkingTags(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim()
}

export function extractOpenAiContent(json) {
  const msg = json?.choices?.[0]?.message
  if (!msg) return ''
  const raw = msg.content
  if (typeof raw === 'string') {
    return stripThinkingTags(raw)
  }
  if (Array.isArray(raw)) {
    const joined = raw
      .map(part => (typeof part === 'string' ? part : part?.text || ''))
      .join('')
    return stripThinkingTags(joined)
  }
  return ''
}

export function extractGeminiContent(json) {
  const parts = json?.candidates?.[0]?.content?.parts
  if (!Array.isArray(parts)) return ''
  const joined = parts
    .filter(part => !part?.thought && typeof part?.text === 'string')
    .map(part => part.text)
    .join('')
  return stripThinkingTags(joined)
}

export function buildRoastPrompt(state, styleId = 'sharp') {
  const summary = computeTierSummary(state)
  const style = ROAST_STYLES.find(s => s.id === styleId) || ROAST_STYLES[0]
  const boardTitle = (state?.boardTitle || '年度动画分组').trim() || '年度动画分组'
  const writerName = (state?.writerName || '').trim()

  const styleToneMap = {
    sharp: '语气像混迹动画圈多年的毒舌吐槽役老二次元：一针见血、风趣辛辣、抓准上下档反差吐槽，但带点惺惺相惜的善意，不要恶毒人身攻击。',
    warm: '语气像温柔细腻的漫评挚友：挖掘用户偏好的题材与情绪共鸣，总结这段追番时光里最珍贵的心动瞬间。',
    academic: '语气像资深动画专栏评论家：点出作品在作画、演出、叙事气质与题材光谱上的取向，言辞凝练有质感。',
    abstract: '语气像极度有梗的二次元群聊整活高手：节奏轻快、反差梗密集、适合直接截图发群讨论。',
  }

  const systemPrompt = [
    '你是一位资深动画评论者，正在根据用户的动画分级榜单撰写「年度/季度 AI 锐评」。',
    styleToneMap[style.id] || styleToneMap.sharp,
    '写作要求：',
    '1. 必须直接引用榜单里实际出现的动画片名、档位分布反差或用户写的单番短评，切忌空泛套话。',
    '2. 全文控制在 140～240 个汉字左右，分 2 个紧凑自然段，最后单独一行给出一个精炼有梗的「年度成分鉴定：……」封号。',
    '3. 直接输出纯文本锐评正文，不要输出 Markdown 标题、代码框、引号包裹或多余寒暄。',
  ].join('\n')

  const tierLines = summary.tierStats
    .filter(tier => tier.count > 0)
    .map(tier => {
      const itemsText = tier.urls
        .map(item => {
          const title = (item?.title || '').trim() || '未命名动画'
          const note = (item?.note || '').trim()
          return note ? `${title}（用户短评：${note}）` : title
        })
        .join('、')
      return `- 【${tier.name}】(${tier.count}部, ${tier.share}%): ${itemsText}`
    })

  const userLines = [
    `榜单标题：${boardTitle}`,
    ...(writerName ? [`填表人：${writerName}`] : []),
    `已分级作品总数：${summary.rankedTotal} 部（共 ${summary.nonEmptyTiers} 个非空档位，系统倾向标签：${summary.tasteProfile.title}）`,
    '',
    '各档位清单（从高到低）：',
    ...tierLines,
  ]

  return {
    systemPrompt,
    userPrompt: userLines.join('\n'),
  }
}

function mapHttpError(status, bodyText = '') {
  if (status === 401 || status === 403) {
    return 'API Key 无效、过期或没有权限，请检查后重试'
  }
  if (status === 404) {
    return '接口地址或模型名称不存在（404），请检查 Base URL 与模型名'
  }
  if (status === 429) {
    return '请求过于频繁或额度不足（429），请稍后再试'
  }
  const snippet = bodyText.slice(0, 120).trim()
  return snippet ? `接口返回错误 (${status})：${snippet}` : `接口请求失败（HTTP ${status}）`
}

export async function generateAiRoast({
  provider = 'gemini',
  baseUrl = '',
  apiKey = '',
  model = '',
  styleId = 'sharp',
  state,
  signal,
}) {
  const summary = computeTierSummary(state)
  if (!summary.rankedTotal) {
    throw new Error('请先至少将 1 部动画放入分级行，再生成 AI 锐评')
  }

  const providerSpec = AI_PROVIDERS[provider] || AI_PROVIDERS.custom
  const cleanKey = String(apiKey || '').trim()
  const cleanModel = String(model || providerSpec.defaultModel || '').trim()
  if (!cleanModel) {
    throw new Error('请填写模型名称')
  }

  const effectiveBaseUrl = String(baseUrl || providerSpec.defaultBaseUrl || '').trim()
  const isLocalhost = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(effectiveBaseUrl)
  if (!cleanKey && !(providerSpec.id === 'custom' && isLocalhost)) {
    throw new Error('请先填写 API Key')
  }

  const { systemPrompt, userPrompt } = buildRoastPrompt(state, styleId)

  if (providerSpec.protocol === 'gemini') {
    const endpoint = normalizeGeminiEndpoint(effectiveBaseUrl, cleanModel)
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.85,
          maxOutputTokens: 700,
        },
      }),
      signal,
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      throw new Error(mapHttpError(response.status, errText))
    }

    const json = await response.json()
    const content = extractGeminiContent(json)
    if (!content) {
      throw new Error('模型返回内容为空，请重试或更换模型')
    }
    return content
  }

  if (!effectiveBaseUrl) {
    throw new Error('请填写 OpenAI 兼容 API 地址')
  }
  const endpoint = normalizeOpenAiEndpoint(effectiveBaseUrl)
  const headers = { 'Content-Type': 'application/json' }
  if (cleanKey) {
    headers.Authorization = `Bearer ${cleanKey}`
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: cleanModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.85,
      max_tokens: 700,
    }),
    signal,
  })

  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new Error(mapHttpError(response.status, errText))
  }

  const json = await response.json()
  const content = extractOpenAiContent(json)
  if (!content) {
    throw new Error('模型返回内容为空，请重试或更换模型')
  }
  return content
}

export async function fetchOpenAiModels({ baseUrl, apiKey = '', signal } = {}) {
  const endpoint = normalizeOpenAiModelsEndpoint(baseUrl)
  const headers = {}
  const cleanKey = String(apiKey || '').trim()
  if (cleanKey) {
    headers.Authorization = `Bearer ${cleanKey}`
  }
  const response = await fetch(endpoint, { method: 'GET', headers, signal })
  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new Error(mapHttpError(response.status, errText))
  }
  const json = await response.json()
  const list = Array.isArray(json?.data) ? json.data : []
  return list
    .map(item => String(item?.id || '').trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .slice(0, 80)
}
