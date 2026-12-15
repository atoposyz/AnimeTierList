export function computeTierSummary(state) {
  const ranklist = Array.isArray(state?.ranklist) ? state.ranklist : []
  const waitingTotal = ranklist[0]?.urls?.length || 0
  const tiers = ranklist.slice(1)
  const rankedTotal = tiers.reduce((sum, row) => sum + (row?.urls?.length || 0), 0)

  const tierStats = tiers.map((row, idx) => {
    const urls = Array.isArray(row?.urls) ? row.urls : []
    const count = urls.length
    const share = rankedTotal ? Math.round((count / rankedTotal) * 100) : 0
    return {
      index: row?.index ?? idx + 1,
      name: row?.name || '未命名',
      color: row?.color || '#FFD166',
      count,
      share,
      urls,
    }
  })

  const nonEmptyTiers = tierStats.filter(t => t.count > 0).length
  const topTierShare = tierStats[0]?.share || 0
  const topTwoShare = (tierStats[0]?.share || 0) + (tierStats[1]?.share || 0)

  const mvpPosters = []
  for (const tier of tierStats) {
    for (const poster of tier.urls) {
      if (!poster?.src) continue
      mvpPosters.push({
        rank: mvpPosters.length + 1,
        src: poster.src,
        title: (poster.title || '').trim() || '未命名动画',
        note: (poster.note || '').trim(),
        tierName: tier.name,
        tierColor: tier.color,
      })
      if (mvpPosters.length >= 3) break
    }
    if (mvpPosters.length >= 3) break
  }

  const notedItems = []
  for (const tier of tierStats) {
    for (const poster of tier.urls) {
      const note = typeof poster?.note === 'string' ? poster.note.trim() : ''
      if (!note) continue
      notedItems.push({
        title: (poster.title || '').trim() || '未命名动画',
        note,
        tierName: tier.name,
        tierColor: tier.color,
      })
    }
  }

  let tasteProfile
  if (rankedTotal === 0) {
    tasteProfile = {
      badge: 'READY',
      title: '等待启程',
      subtitle: '把今年看过的动画拖入档位，即可生成你的年度报告',
    }
  } else if (rankedTotal >= 8 && topTierShare <= 15 && (tierStats[0]?.count || 0) > 0) {
    tasteProfile = {
      badge: 'STRICT',
      title: '严苛品鉴官',
      subtitle: '宁缺毋滥，只有真正打动心弦的神作才能登顶',
    }
  } else if (rankedTotal >= 6 && topTwoShare >= 60) {
    tasteProfile = {
      badge: 'LOVER',
      title: '热爱至上派',
      subtitle: '善于发现每部动画的闪光点，追番幸福感拉满',
    }
  } else if (rankedTotal >= 30) {
    tasteProfile = {
      badge: 'PROLIFIC',
      title: '高产追番达人',
      subtitle: '今年阅番无数，动画浓度严重超标',
    }
  } else {
    tasteProfile = {
      badge: 'BALANCED',
      title: '理性平衡派',
      subtitle: '赏罚分明，心中自有一杆清晰的评价标尺',
    }
  }

  return {
    waitingTotal,
    rankedTotal,
    nonEmptyTiers,
    tierStats,
    topTierShare,
    topTwoShare,
    mvpPosters,
    notedItems,
    tasteProfile,
  }
}
