<template>
  <Teleport to="body">
    <div class="export-backdrop" @click.self="dismiss">
      <div class="export-modal" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
        <div class="modal-header">
          <div class="header-tabs">
            <h2 id="export-modal-title" class="sr-only">导出与总结分享</h2>
            <div class="tab-switcher" role="tablist" aria-label="导出格式">
              <button
                type="button"
                role="tab"
                class="tab-pill"
                :class="{ active: activeTab === 'image' }"
                :aria-selected="activeTab === 'image'"
                @click="activeTab = 'image'"
              >导出长图</button>
              <button
                type="button"
                role="tab"
                class="tab-pill"
                :class="{ active: activeTab === 'text' }"
                :aria-selected="activeTab === 'text'"
                @click="activeTab = 'text'"
              >文字 / Markdown</button>
            </div>
          </div>
          <button type="button" class="close-btn" aria-label="关闭" @click="dismiss">×</button>
        </div>

        <template v-if="activeTab === 'image'">
          <div class="export-controls-bar">
            <div class="export-bar-row">
              <div class="export-theme-bar" role="group" aria-label="导出图片风格">
                <button
                  v-for="theme in exportThemeList"
                  :key="theme.id"
                  type="button"
                  class="export-theme-pill"
                  :class="{ active: exportTheme === theme.id }"
                  :aria-pressed="exportTheme === theme.id"
                  @click="selectTheme(theme.id)"
                >
                  <span
                    class="export-theme-swatch"
                    :style="{ backgroundColor: theme.bg, borderColor: theme.rowBorder }"
                  ></span>
                  <span>{{ theme.label }}</span>
                </button>
              </div>

              <div class="layout-switcher" role="group" aria-label="版式宽度">
                <button
                  type="button"
                  class="layout-pill"
                  :class="{ active: exportLayout === 'standard' }"
                  @click="selectLayout('standard')"
                >标准宽版</button>
                <button
                  type="button"
                  class="layout-pill"
                  :class="{ active: exportLayout === 'mobile' }"
                  @click="selectLayout('mobile')"
                >手机竖图</button>
              </div>
            </div>

            <div class="export-options-row" role="group" aria-label="导出内容选项">
              <label class="export-check">
                <input v-model="exportHideEmpty" type="checkbox" @change="scheduleRender">
                <span>隐藏空档位</span>
              </label>
              <label class="export-check">
                <input v-model="exportShowStats" type="checkbox" @change="scheduleRender">
                <span>统计摘要</span>
              </label>
              <label class="export-check">
                <input v-model="exportShowTitles" type="checkbox" @change="scheduleRender">
                <span>显示片名</span>
              </label>
              <label v-if="hasExportNotes" class="export-check">
                <input v-model="exportShowNotes" type="checkbox" @change="scheduleRender">
                <span>附带总结与短评</span>
              </label>
            </div>
          </div>

          <div
            class="export-preview-frame"
            :class="{
              'is-dark-preview': exportTheme === 'dark' || exportTheme === 'twilight',
              'is-mobile-preview': exportLayout === 'mobile',
            }"
          >
            <img v-if="exportedImageUrl" :src="exportedImageUrl" alt="导出的动画分组榜单">
            <div v-else class="export-loading-placeholder">正在生成榜单长图…</div>
            <div v-if="exportingImage && exportedImageUrl" class="export-rendering-overlay" role="status">
              <span>正在重新渲染…</span>
            </div>
          </div>

          <div class="export-modal-actions">
            <button type="button" class="btn btn-soft" :disabled="!exportedImageUrl" @click="copyExportedImage">
              复制图片
            </button>
            <button type="button" class="btn btn-primary" :disabled="!exportedImageUrl" @click="downloadExportedImage">
              下载 PNG
            </button>
          </div>
        </template>

        <template v-else>
          <div class="text-controls-bar">
            <div class="layout-switcher" role="group" aria-label="文本格式">
              <button
                type="button"
                class="layout-pill"
                :class="{ active: textFormat === 'plain' }"
                @click="textFormat = 'plain'"
              >纯文本（群聊/动态）</button>
              <button
                type="button"
                class="layout-pill"
                :class="{ active: textFormat === 'markdown' }"
                @click="textFormat = 'markdown'"
              >Markdown（专栏/日志）</button>
            </div>
            <div class="export-options-row">
              <label class="export-check">
                <input v-model="textHideEmpty" type="checkbox">
                <span>隐藏空档位</span>
              </label>
              <label class="export-check">
                <input v-model="textIncludeNotes" type="checkbox">
                <span>包含短评</span>
              </label>
              <label v-if="textFormat === 'markdown'" class="export-check">
                <input v-model="textIncludeLinks" type="checkbox">
                <span>附 BGM 链接</span>
              </label>
            </div>
          </div>

          <textarea
            class="text-export-area"
            readonly
            :value="formattedText"
            @focus="$event.target.select()"
          ></textarea>

          <div class="export-modal-actions">
            <button type="button" class="btn btn-soft" @click="downloadTextFile">
              下载 {{ textFormat === 'markdown' ? '.md' : '.txt' }}
            </button>
            <button type="button" class="btn btn-primary" @click="copyFormattedText">
              复制文字总结
            </button>
          </div>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { toPng } from 'html-to-image'
import { animeCoverSubjectId, animeCoverUrl } from '@/utils/animeApi.js'
import { store } from '@/utils/store.js'
import { formatTierAsMarkdown, formatTierAsText } from '@/utils/tierTextExport.js'
import { showToast } from '@/utils/toast.js'

const EXPORT_THEMES = {
  light: {
    id: 'light',
    label: '简约白',
    bg: '#ffffff',
    rowBg: '#f9fbfd',
    rowAltBg: '#f4f7fa',
    rowBorder: '#e2e8f0',
    title: '#192638',
    muted: '#5b6b7f',
    watermark: '#94a3b8',
  },
  warm: {
    id: 'warm',
    label: '暖纸感',
    bg: '#fbf7ef',
    rowBg: '#f6f0e4',
    rowAltBg: '#f1e9da',
    rowBorder: '#e2d6c3',
    title: '#2c2319',
    muted: '#6e5e4b',
    watermark: '#9a8b76',
  },
  dark: {
    id: 'dark',
    label: '暗夜画廊',
    bg: '#121926',
    rowBg: '#192336',
    rowAltBg: '#1e2a40',
    rowBorder: '#2a3952',
    title: '#f8fafc',
    muted: '#94a3b8',
    watermark: '#64748b',
  },
  twilight: {
    id: 'twilight',
    label: '星夜画报',
    bg: 'linear-gradient(155deg, #131c31 0%, #1a2440 52%, #111827 100%)',
    bgColor: '#141d33',
    rowBg: 'rgba(30, 41, 66, 0.88)',
    rowAltBg: 'rgba(38, 52, 82, 0.88)',
    rowBorder: '#33476d',
    title: '#f1f5f9',
    muted: '#a5b4fc',
    watermark: '#818cf8',
  },
}

const props = defineProps({
  targetElement: { type: Object, default: null },
  showWriter: Boolean,
})

const emit = defineEmits(['close'])

const activeTab = ref('image')
const exportTheme = ref('light')
const exportLayout = ref('standard')
const exportHideEmpty = ref(true)
const exportShowStats = ref(true)
const exportShowTitles = ref(Boolean(store.showTitles))
const exportShowNotes = ref(true)
const exportingImage = ref(false)
const exportedImageUrl = ref('')

const textFormat = ref('plain')
const textHideEmpty = ref(true)
const textIncludeNotes = ref(true)
const textIncludeLinks = ref(false)

const exportThemeList = Object.values(EXPORT_THEMES)
const imageDataCache = new Map()
let renderSeq = 0
let queuedRender = false

const hasExportNotes = computed(() => {
  if (store.summaryNote?.trim()) return true
  return store.ranklist.slice(1).some(row => row.urls.some(item => item?.note?.trim()))
})

const formattedText = computed(() => {
  const opts = {
    hideEmpty: textHideEmpty.value,
    includeNotes: textIncludeNotes.value,
    includeLinks: textIncludeLinks.value,
  }
  return textFormat.value === 'markdown' ? formatTierAsMarkdown(store, opts) : formatTierAsText(store, opts)
})

function selectTheme(id) {
  if (!EXPORT_THEMES[id] || exportTheme.value === id) return
  exportTheme.value = id
  scheduleRender()
}

function selectLayout(mode) {
  if (exportLayout.value === mode) return
  exportLayout.value = mode
  scheduleRender()
}

function scheduleRender() {
  if (exportingImage.value) {
    queuedRender = true
    return
  }
  renderImage()
}

async function fetchAsDataUrl(url) {
  const response = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), {
    cache: 'no-cache',
    mode: 'cors',
  })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

async function renderImage() {
  const element = props.targetElement
  if (!element) return
  const seq = ++renderSeq
  const isInitialOpen = !exportedImageUrl.value
  const theme = EXPORT_THEMES[exportTheme.value] || EXPORT_THEMES.light
  const isMobileLayout = exportLayout.value === 'mobile'
  const renderWidth = isMobileLayout ? 540 : Math.max(880, element.offsetWidth || 960)
  exportingImage.value = true
  queuedRender = false

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready
  }

  const clone = element.cloneNode(true)
  const container = document.createElement('div')
  Object.assign(container.style, {
    position: 'fixed',
    top: '-10000px',
    left: '-10000px',
    width: `${renderWidth}px`,
    zIndex: '-1',
    background: theme.bg,
  })
  container.appendChild(clone)
  document.body.appendChild(container)

  try {
    Object.assign(clone.style, {
      background: theme.bg,
      border: 'none',
      borderRadius: '0',
      boxShadow: 'none',
      padding: isMobileLayout ? '22px 18px 16px' : '28px 32px 20px',
    })

    const tableHeading = clone.querySelector('.table-heading')
    if (tableHeading) {
      tableHeading.style.marginBottom = isMobileLayout ? '12px' : '16px'
      if (isMobileLayout) {
        tableHeading.style.flexDirection = 'column'
        tableHeading.style.alignItems = 'flex-start'
        tableHeading.style.gap = '6px'
      }
    }

    clone
      .querySelectorAll(
        '.row-controls, .settings, .empty-row-hint, .add-tier-row, .poster-quick-actions, .poster-note-badge, .summary-note-editor',
      )
      .forEach(el => {
        el.style.display = 'none'
      })

    if (!exportShowStats.value) {
      clone.querySelectorAll('.tier-count').forEach(el => {
        el.style.display = 'none'
      })
    }

    const allRows = Array.from(clone.querySelectorAll('.image-rank-row'))
    const hasAnyNonEmptyRow = allRows.some(row => row.querySelectorAll('.image-item').length > 0)
    let visibleRowIdx = 0
    allRows.forEach(row => {
      const isEmpty = row.querySelectorAll('.image-item').length === 0
      if (exportHideEmpty.value && hasAnyNonEmptyRow && isEmpty) {
        row.style.display = 'none'
        return
      }
      Object.assign(row.style, {
        gridTemplateColumns: isMobileLayout ? '88px 1fr' : '132px 1fr',
        background: visibleRowIdx % 2 === 0 ? theme.rowBg : theme.rowAltBg,
        borderColor: theme.rowBorder,
        boxShadow: 'none',
        marginBottom: '8px',
        minHeight: isMobileLayout ? '88px' : '110px',
      })
      if (isMobileLayout) {
        const badge = row.querySelector('.rank-badge')
        const rankName = row.querySelector('.rank-name')
        if (badge) badge.style.minHeight = '76px'
        if (rankName) {
          rankName.style.fontSize = '15px'
          rankName.style.padding = '8px 6px 12px'
        }
      }
      visibleRowIdx++
    })

    clone.querySelectorAll('.image-list').forEach(list => {
      if (!list.children.length) {
        list.style.border = 'none'
        list.style.background = 'transparent'
      }
      if (isMobileLayout) {
        list.style.gap = '6px 5px'
        list.style.minHeight = '76px'
      }
    })

    clone.querySelectorAll('.image-item').forEach(card => {
      if (isMobileLayout) {
        card.style.width = store.compactMode ? '64px' : '74px'
        card.style.height = store.compactMode ? '90px' : '104px'
      }
      const existingLabel = card.querySelector('.poster-label')
      if (exportShowTitles.value) {
        const title = card.dataset.title || ''
        if (title && !existingLabel) {
          const span = document.createElement('span')
          span.textContent = title
          Object.assign(span.style, {
            position: 'absolute',
            left: '0',
            right: '0',
            bottom: '0',
            padding: store.compactMode || isMobileLayout ? '12px 4px 3px' : '16px 5px 4px',
            background: 'linear-gradient(180deg, transparent 0%, rgba(12, 18, 28, 0.86) 65%)',
            color: '#ffffff',
            fontSize: store.compactMode || isMobileLayout ? '10px' : '11px',
            fontWeight: '700',
            lineHeight: '1.25',
            textAlign: 'center',
            overflow: 'hidden',
            display: '-webkit-box',
            webkitLineClamp: '2',
            webkitBoxOrient: 'vertical',
            textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
          })
          card.appendChild(span)
        }
      } else if (existingLabel) {
        existingLabel.style.display = 'none'
      }
    })

    const titleInput = clone.querySelector('.board-title-input')
    const rankedTotal = store.ranklist.slice(1).reduce((sum, r) => sum + (r.urls?.length || 0), 0)
    const nonEmptyTiers = store.ranklist.slice(1).filter(r => (r.urls?.length || 0) > 0).length
    if (titleInput) {
      const titleWrap = document.createElement('div')
      const heading = document.createElement('h2')
      heading.textContent = store.boardTitle?.trim() || '动画分组'
      Object.assign(heading.style, {
        margin: '0',
        color: theme.title,
        fontSize: isMobileLayout ? '22px' : '26px',
        fontWeight: '800',
        lineHeight: '1.28',
        letterSpacing: '-0.01em',
      })
      titleWrap.appendChild(heading)
      if (exportShowStats.value && rankedTotal > 0) {
        const stats = document.createElement('div')
        stats.textContent = `共收录 ${rankedTotal} 部动画 · ${nonEmptyTiers} 个档位`
        Object.assign(stats.style, {
          marginTop: '4px',
          color: theme.muted,
          fontSize: '12px',
          fontWeight: '600',
        })
        titleWrap.appendChild(stats)
      }
      titleInput.replaceWith(titleWrap)
    }

    const writerEl = clone.querySelector('.writer')
    const writerName = store.writerName?.trim() || ''
    if (writerEl) {
      if (!props.showWriter || !writerName) {
        writerEl.style.display = 'none'
      } else {
        writerEl.style.display = 'flex'
        writerEl.style.color = theme.muted
        if (isMobileLayout) writerEl.style.justifyContent = 'flex-start'
        const writerInput = writerEl.querySelector('input')
        if (writerInput) {
          const span = document.createElement('span')
          span.textContent = writerName
          Object.assign(span.style, {
            color: theme.title,
            fontWeight: '700',
            fontSize: '15px',
          })
          writerInput.replaceWith(span)
        }
      }
    }

    if (exportShowNotes.value && hasExportNotes.value) {
      const summaryText = store.summaryNote?.trim() || ''
      const notedItems = []
      for (const tier of store.ranklist.slice(1)) {
        for (const item of tier.urls || []) {
          if (item?.note?.trim()) {
            notedItems.push({
              tierColor: tier.color || '#236f86',
              title: item.title || '未命名动画',
              note: item.note.trim(),
            })
          }
        }
      }
      if (summaryText || notedItems.length) {
        const notesBox = document.createElement('div')
        Object.assign(notesBox.style, {
          marginTop: '14px',
          padding: '14px 16px',
          borderRadius: '11px',
          background: theme.rowBg,
          border: `1px solid ${theme.rowBorder}`,
        })
        if (summaryText) {
          const p = document.createElement('p')
          p.textContent = summaryText
          Object.assign(p.style, {
            margin: notedItems.length ? '0 0 10px' : '0',
            color: theme.title,
            fontSize: '13px',
            fontWeight: '600',
            lineHeight: '1.6',
            whiteSpace: 'pre-wrap',
          })
          notesBox.appendChild(p)
        }
        if (notedItems.length) {
          const list = document.createElement('div')
          Object.assign(list.style, {
            display: 'grid',
            gridTemplateColumns: isMobileLayout ? '1fr' : 'repeat(2, minmax(0, 1fr))',
            gap: '6px 14px',
          })
          for (const entry of notedItems) {
            const line = document.createElement('div')
            Object.assign(line.style, {
              display: 'flex',
              alignItems: 'baseline',
              gap: '6px',
              fontSize: '12px',
              lineHeight: '1.45',
              color: theme.muted,
            })
            const dot = document.createElement('span')
            Object.assign(dot.style, {
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: entry.tierColor,
              flexShrink: '0',
              transform: 'translateY(-1px)',
            })
            const textSpan = document.createElement('span')
            const titleStrong = document.createElement('strong')
            titleStrong.textContent = `${entry.title}：`
            titleStrong.style.color = theme.title
            textSpan.append(titleStrong, document.createTextNode(entry.note))
            line.append(dot, textSpan)
            list.appendChild(line)
          }
          notesBox.appendChild(list)
        }
        clone.appendChild(notesBox)
      }
    }

    const footer = document.createElement('div')
    Object.assign(footer.style, {
      marginTop: '14px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: '11px',
      fontWeight: '500',
      color: theme.watermark,
    })
    const now = new Date()
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const leftMark = document.createElement('span')
    leftMark.textContent = '动画信息来自番组计划'
    const rightMark = document.createElement('span')
    rightMark.textContent = dateStr
    footer.append(leftMark, rightMark)
    clone.appendChild(footer)

    const images = clone.querySelectorAll('img')
    const tasks = Array.from(images).map(async img => {
      const src = img.src
      if (!src || src.startsWith('data:')) return
      const cached = imageDataCache.get(src)
      if (cached) {
        img.removeAttribute('srcset')
        img.src = cached
        return
      }
      img.removeAttribute('srcset')
      img.setAttribute('loading', 'eager')
      try {
        const base64Url = await fetchAsDataUrl(src)
        imageDataCache.set(src, base64Url)
        img.src = base64Url
      } catch {
        const id = animeCoverSubjectId(src)
        const fallbackUrl = id ? animeCoverUrl(id) : ''
        if (fallbackUrl && fallbackUrl !== src) {
          try {
            const fallbackBase64 = await fetchAsDataUrl(fallbackUrl)
            imageDataCache.set(src, fallbackBase64)
            img.src = fallbackBase64
          } catch (err) {
            console.warn('图片转为 Base64 失败，将尝试使用原链接:', src, err)
          }
        }
      }
    })

    await Promise.all(tasks)

    const dataUrl = await toPng(clone, {
      backgroundColor: theme.bgColor || theme.bg,
      pixelRatio: Math.min(2, window.devicePixelRatio || 2),
      skipAutoScale: true,
      cacheBust: true,
    })

    if (seq === renderSeq) {
      exportedImageUrl.value = dataUrl
      if (isInitialOpen) {
        showToast('图片已生成，可预览、下载或复制', 'success')
      }
    }
  } catch (e) {
    console.error('导出图片失败:', e)
    showToast('导出失败：请检查网络或图片跨域设置', 'error', 4000)
  } finally {
    document.body.removeChild(container)
    exportingImage.value = false
    if (queuedRender) {
      queuedRender = false
      renderImage()
    }
  }
}

function downloadExportedImage() {
  if (!exportedImageUrl.value) return
  const safeTitle = (store.boardTitle || '年度动画分级').replace(/[\\/:*?"<>|]/g, '_')
  const link = document.createElement('a')
  link.href = exportedImageUrl.value
  link.download = `${safeTitle}_${Date.now()}.png`
  link.click()
  showToast('已开始下载 PNG 图片', 'success')
}

async function copyExportedImage() {
  if (!exportedImageUrl.value) return
  try {
    const response = await fetch(exportedImageUrl.value)
    const blob = await response.blob()
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })])
    showToast('图片已复制到剪贴板', 'success')
  } catch {
    showToast('当前浏览器不支持复制图片，请点击下载', 'warning')
  }
}

function copyFormattedText() {
  navigator.clipboard
    .writeText(formattedText.value)
    .then(() => showToast('文字总结已复制到剪贴板', 'success'))
    .catch(() => showToast('复制失败，请手动选中复制', 'warning'))
}

function downloadTextFile() {
  const isMd = textFormat.value === 'markdown'
  const safeTitle = (store.boardTitle || '年度动画分级').replace(/[\\/:*?"<>|]/g, '_')
  const blob = new Blob([formattedText.value], { type: isMd ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${safeTitle}.${isMd ? 'md' : 'txt'}`
  link.click()
  URL.revokeObjectURL(url)
  showToast(`已下载 ${isMd ? 'Markdown' : '纯文本'} 文件`, 'success')
}

function dismiss() {
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape') dismiss()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  nextTick(renderImage)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
.export-backdrop {
  position: fixed;
  inset: 0;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.58);
  backdrop-filter: blur(8px);
}

.export-modal {
  width: min(820px, 100%);
  max-height: calc(100dvh - 40px);
  overflow: auto;
  padding: 22px;
  border-radius: 16px;
  background: #ffffff;
  color: #192638;
  box-shadow: 0 24px 70px rgba(15, 23, 42, 0.28);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 14px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.tab-switcher {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: 11px;
  background: #eef2f6;
}

.tab-pill {
  min-height: 34px;
  padding: 0 14px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #475569;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tab-pill.active {
  background: #ffffff;
  color: #19596d;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
}

.close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid rgba(31, 41, 55, 0.08);
  border-radius: 8px;
  background: #f8fafc;
  color: #475467;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.close-btn:hover {
  background: #eef2f6;
}

.export-controls-bar,
.text-controls-bar {
  display: grid;
  gap: 10px;
  margin-bottom: 12px;
}

.export-bar-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.export-theme-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.export-theme-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 999px;
  background: #ffffff;
  color: #425268;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.export-theme-pill:hover {
  background: #f2f7f9;
  border-color: rgba(35, 111, 134, 0.35);
}

.export-theme-pill.active {
  border-color: var(--ranking-accent, #236f86);
  background: #e3f3f6;
  color: var(--ranking-accent-hover, #19596d);
}

.export-theme-swatch {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  border: 1.5px solid #cbd5e1;
  flex: none;
}

.layout-switcher {
  display: inline-flex;
  width: fit-content;
  padding: 3px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 10px;
  background: #f8fafc;
  gap: 3px;
}

.layout-pill {
  min-height: 28px;
  padding: 0 11px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #475569;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.layout-pill.active {
  background: #ffffff;
  color: #19596d;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
}

.export-options-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
}

.export-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #344054;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.export-preview-frame {
  position: relative;
  padding: 10px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 12px;
  background: #f8fafc;
  max-height: 58dvh;
  overflow: auto;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.export-preview-frame.is-dark-preview {
  background: #0b111c;
  border-color: #1e293b;
}

.export-preview-frame img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 8px;
}

.export-preview-frame.is-mobile-preview img {
  max-width: 440px;
  margin-inline: auto;
}

.export-loading-placeholder {
  display: grid;
  place-items: center;
  min-height: 220px;
  color: #64748b;
  font-size: 14px;
  font-weight: 600;
}

.export-rendering-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.36);
  backdrop-filter: blur(2px);
  color: #ffffff;
  font-size: 14px;
  font-weight: 700;
}

.text-export-area {
  box-sizing: border-box;
  width: 100%;
  min-height: 300px;
  padding: 14px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 12px;
  background: #f8fafc;
  color: #192638;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  line-height: 1.6;
  resize: vertical;
}

.export-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 14px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 38px;
  padding: 0 15px;
  border: 1px solid transparent;
  border-radius: 9px;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--ranking-accent, #236f86);
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--ranking-accent-hover, #19596d);
}

.btn-soft {
  border-color: rgba(35, 111, 134, 0.18);
  background: #eef7f8;
  color: #19596d;
}

.btn-soft:hover:not(:disabled) {
  background: #dff0f2;
}
</style>
