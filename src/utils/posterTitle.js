const SEASON_REGEX = /(?:第[一二三四五六七八九十百\d]+[季期部]|Season\s*\d+|\bS\d+\b)/gi
const PART_REGEX = /(?:前篇|后篇|上篇|下篇|完结篇|中篇)/g
const TRAILING_NUM_REGEX = /\s+([2-9])$/

const CHINESE_NUM_MAP = {
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
}

const SHORT_ALIASES = [
  [/^Re[:：]\s*从零开始的异世界生活/i, 'Re:0'],
  [/^无职转生/, '无职转生'],
  [/^恶女不才[，,、\s]*请多关照/, '恶女不才'],
  [/^关于我转生变成史莱姆这档事/, '转生史莱姆'],
  [/^在地下城寻求邂逅是否搞错了什么/, '地错'],
  [/^为美好的世界献上祝福[!！]?/, '美好世界'],
  [/^辉夜大小姐想让我告白/, '辉夜大小姐'],
  [/^我的青春恋爱物语果然有问题/, '春物'],
  [/^某科学的超电磁炮/, '超电磁炮'],
  [/^魔法禁书目录/, '魔禁'],
  [/^青春猪头少年不会梦到/, '青春猪头少年'],
  [/^不时用俄语小声说真心话的邻桌艾莉同学/, '邻桌艾莉同学'],
  [/^想要成为影之实力者/, '影之实力者'],
  [/^我心里危险的东西/, '我心危'],
  [/^【我推的孩子】/, '我推的孩子'],
  [/^我们不可能成为恋人/, '我们不可能成为恋人'],
  [/^欢迎来到实力至上主义的教室/, '实教'],
  [/^转生成为了只有乙女游戏破灭Flag的邪恶大小姐/i, '转生恶役'],
  [/^盾之勇者成名录/, '盾之勇者'],
  [/^回复术士的重启人生/, '回复术士'],
  [/^因为太怕痛就全点防御力了/, '怕痛点满防御'],
]

function isFullWidth(char) {
  const code = char.charCodeAt(0)
  return (
    (code >= 0x1100 && code <= 0x115f) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe10 && code <= 0xfe6f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6)
  )
}

export function visualLength(text) {
  if (!text) return 0
  let total = 0
  for (const ch of String(text)) {
    if (/\s/.test(ch)) {
      total += 0.35
    } else if (isFullWidth(ch)) {
      total += 1
    } else {
      total += 0.58
    }
  }
  return total
}

function parseChineseNumber(raw) {
  if (/^\d+$/.test(raw)) return Number(raw)
  if (CHINESE_NUM_MAP[raw] !== undefined) return CHINESE_NUM_MAP[raw]
  if (raw.startsWith('十') && raw.length === 2 && CHINESE_NUM_MAP[raw[1]]) {
    return 10 + CHINESE_NUM_MAP[raw[1]]
  }
  return null
}

function compactSeasonTag(suffix) {
  return suffix.replace(/第([一二三四五六七八九十\d]+)季/g, (match, num) => {
    const parsed = parseChineseNumber(num)
    return parsed ? `S${parsed}` : match
  })
}

function cleanTrailingPunct(text) {
  // Preserve balanced trailing hyphen/dash when paired with an earlier one (e.g. "地。-关于地球的运动-")
  let cleaned = text.replace(/[，,、：:；;～〜~\s]+$/g, '').trim()
  if (/[-—–]$/.test(cleaned)) {
    const dashes = cleaned.match(/[-—–]/g) || []
    if (dashes.length < 2) {
      cleaned = cleaned.replace(/[-—–]+$/g, '').trim()
    }
  }
  return cleaned
}

function extractSeasonParts(title) {
  const tokens = []
  const seen = new Set()
  const addToken = raw => {
    const trimmed = raw.trim()
    if (!trimmed) return
    const key = trimmed.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      tokens.push(trimmed)
    }
  }

  for (const m of title.matchAll(SEASON_REGEX)) {
    addToken(m[0])
  }
  for (const m of title.matchAll(PART_REGEX)) {
    addToken(m[0])
  }

  if (!tokens.length) {
    const numMatch = TRAILING_NUM_REGEX.exec(title)
    if (numMatch) addToken(numMatch[1])
  }

  return tokens
}

export function formatPosterTitle(rawTitle) {
  const title = String(rawTitle ?? '').replace(/\s+/g, ' ').trim()
  if (!title) return ''

  const hasWaveDash = /[～〜~]/.test(title)
  if (visualLength(title) <= 9 && !hasWaveDash) {
    return title
  }

  const seasonTokens = extractSeasonParts(title)
  let main = title

  // Strip wave-dash subtitles (e.g. ～到了异世界就拿出真本事～)
  main = main.replace(/\s*[～〜~][^～〜~]{2,}[～〜~]?\s*/g, ' ').trim()

  // Strip bracketed side notes when enough main title remains
  main = main.replace(/\s*[（(][^）)]{2,}[）)]\s*/g, match => {
    const candidate = cleanTrailingPunct(main.replace(match, ' '))
    return visualLength(candidate) >= 4 ? ' ' : match
  })
  main = main.replace(/\s+/g, ' ').trim()

  // Strip angle-bracket subtitles only when title is still long
  if (visualLength(main) > 11) {
    const stripped = cleanTrailingPunct(main.replace(/\s*[〈《<][^〉》>]{3,}[〉》>]\s*/g, ' '))
    if (visualLength(stripped) >= 4) {
      main = stripped
    }
  }

  // Apply curated high-recognition short aliases
  let matchedAlias = false
  for (const [pattern, shortName] of SHORT_ALIASES) {
    if (pattern.test(main)) {
      main = shortName
      matchedAlias = true
      break
    }
  }

  // Fallback smart truncation rules when not matched by an alias
  if (!matchedAlias && visualLength(main) > 11) {
    // Strip leading "剧场版 " if enough title remains
    const withoutMoviePrefix = main.replace(/^剧场版\s+/, '').trim()
    if (withoutMoviePrefix !== main && visualLength(withoutMoviePrefix) >= 4) {
      main = withoutMoviePrefix
    }

    // Dash subtitle split (requires surrounding spaces so "地。-关于地球的运动-" stays intact)
    if (visualLength(main) > 11) {
      const dashParts = main.split(/\s+[-—–]\s+/)
      if (dashParts.length > 1 && visualLength(dashParts[0].trim()) >= 4) {
        main = dashParts[0].trim()
      }
    }

    // First-clause split on sentence/clause punctuation
    if (visualLength(main) > 11) {
      const firstClause = main.split(/[！!？?。：:，,]/)[0]?.trim() || ''
      const clauseLen = visualLength(firstClause)
      if (firstClause && firstClause !== main && clauseLen >= 4 && clauseLen <= 11) {
        main = firstClause
      }
    }
  }

  main = cleanTrailingPunct(main)
  if (!main) {
    main = title
  }

  // Re-attach extracted season/part identifiers without duplicating existing ones
  let combined = main
  const missingTokens = seasonTokens.filter(token => !combined.toLowerCase().includes(token.toLowerCase()))
  if (missingTokens.length) {
    // Avoid attaching a standalone trailing digit to an alias that already ends nicely if not needed
    const toAppend = missingTokens.join(' ')
    combined = `${combined} ${toAppend}`.trim()
  }

  if (visualLength(combined) > 13) {
    combined = compactSeasonTag(combined)
  }

  return combined
}

export function getPosterLabelSize(formattedTitle) {
  const len = visualLength(formattedTitle)
  if (len <= 7) return 'lg'
  if (len <= 13) return 'md'
  return 'sm'
}
