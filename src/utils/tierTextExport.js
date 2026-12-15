import { animeCoverSubjectId } from './animeApi.js'

export function formatTierAsText(state, { hideEmpty = true, includeNotes = true } = {}) {
  const ranklist = Array.isArray(state?.ranklist) ? state.ranklist : []
  const tiers = ranklist.slice(1)
  const hasRankedItems = tiers.some(row => (row.urls?.length || 0) > 0)
  const rankedTotal = tiers.reduce((sum, row) => sum + (row.urls?.length || 0), 0)

  const lines = []
  const title = (state?.boardTitle || '动画分组').trim() || '动画分组'
  const writer = (state?.writerName || '').trim()
  const header = writer ? `【${title}】by ${writer}（共 ${rankedTotal} 部）` : `【${title}】（共 ${rankedTotal} 部）`
  lines.push(header)

  const summary = (state?.summaryNote || '').trim()
  if (summary) {
    lines.push('', '【AI 锐评】', summary)
  }

  for (const tier of tiers) {
    const items = tier.urls || []
    if (hideEmpty && hasRankedItems && !items.length) continue
    lines.push('', `▸ ${tier.name || '未命名'}（${items.length}）`)
    items.forEach((item, idx) => {
      const name = (item?.title || '').trim() || '未命名动画'
      const note = includeNotes ? (item?.note || '').trim() : ''
      lines.push(note ? `${idx + 1}. ${name} —— ${note}` : `${idx + 1}. ${name}`)
    })
  }

  return lines.join('\n').trim()
}

export function formatTierAsMarkdown(state, { hideEmpty = true, includeNotes = true, includeLinks = false } = {}) {
  const ranklist = Array.isArray(state?.ranklist) ? state.ranklist : []
  const tiers = ranklist.slice(1)
  const hasRankedItems = tiers.some(row => (row.urls?.length || 0) > 0)
  const rankedTotal = tiers.reduce((sum, row) => sum + (row.urls?.length || 0), 0)

  const lines = []
  const title = (state?.boardTitle || '动画分组').trim() || '动画分组'
  const writer = (state?.writerName || '').trim()
  lines.push(`# ${title}`, '')

  const metaParts = []
  if (writer) metaParts.push(`填表人：${writer}`)
  metaParts.push(`共收录 ${rankedTotal} 部动画`)
  lines.push(metaParts.join(' · '))

  const summary = (state?.summaryNote || '').trim()
  if (summary) {
    lines.push('', '> **AI 锐评**', ...summary.split(/\r?\n/).map(line => `> ${line}`))
  }

  for (const tier of tiers) {
    const items = tier.urls || []
    if (hideEmpty && hasRankedItems && !items.length) continue
    lines.push('', `## ${tier.name || '未命名'} (${items.length})`, '')
    items.forEach((item, idx) => {
      const name = (item?.title || '').trim() || '未命名动画'
      const note = includeNotes ? (item?.note || '').trim() : ''
      const subjectId = includeLinks ? animeCoverSubjectId(item?.src) : undefined
      let line = `${idx + 1}. **${name}**`
      if (subjectId) line += ` ([BGM](https://bgm.tv/subject/${subjectId}))`
      if (note) line += ` — ${note}`
      lines.push(line)
    })
  }

  return lines.join('\n').trim()
}
