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
                @click="switchTab('image')"
              >分组长图</button>
              <button
                type="button"
                role="tab"
                class="tab-pill"
                :class="{ active: activeTab === 'report' }"
                :aria-selected="activeTab === 'report'"
                @click="switchTab('report')"
              >年度报告</button>
              <button
                type="button"
                role="tab"
                class="tab-pill"
                :class="{ active: activeTab === 'text' }"
                :aria-selected="activeTab === 'text'"
                @click="switchTab('text')"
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
                    :style="{ background: theme.swatch || theme.bg, borderColor: theme.swatchBorder || theme.rowBorder }"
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
                <span>附带 AI 锐评与短评</span>
              </label>
            </div>
          </div>

          <div class="export-preview-stage">
            <div
              class="export-preview-frame"
              :class="{
                'is-dark-preview': displayedImageMeta.theme === 'dark',
                'is-twilight-preview': displayedImageMeta.theme === 'twilight',
                'is-mobile-preview': displayedImageMeta.layout === 'mobile',
              }"
            >
              <img v-if="exportedImageUrl" :src="exportedImageUrl" alt="导出的动画分组榜单">
              <div v-else class="export-loading-placeholder">正在生成榜单长图…</div>
            </div>
            <div v-if="exportingImage && exportedImageUrl" class="export-rendering-pill" role="status">
              <span class="mini-spinner" aria-hidden="true"></span>
              <span>正在生成新样式…</span>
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

        <template v-else-if="activeTab === 'report'">
          <div class="export-controls-bar">
            <div class="export-bar-row">
              <div class="export-theme-bar" role="group" aria-label="报告配色主题">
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
                    :style="{ background: theme.swatch || theme.bg, borderColor: theme.swatchBorder || theme.rowBorder }"
                  ></span>
                  <span>{{ theme.label }}</span>
                </button>
              </div>
            </div>

            <div class="export-options-row" role="group" aria-label="年度报告内容选项">
              <label class="export-check">
                <input v-model="reportShowWall" type="checkbox" @change="scheduleRender">
                <span>显示完整片单墙</span>
              </label>
              <label v-if="hasExportNotes" class="export-check">
                <input v-model="reportShowNotes" type="checkbox" @change="scheduleRender">
                <span>显示短评精选</span>
              </label>
            </div>
          </div>

          <div class="export-preview-stage">
            <div
              class="export-preview-frame is-mobile-preview"
              :class="{
                'is-dark-preview': displayedReportMeta.theme === 'dark',
                'is-twilight-preview': displayedReportMeta.theme === 'twilight',
              }"
            >
              <img v-if="exportedReportUrl" :src="exportedReportUrl" alt="年度动画总结报告">
              <div v-else class="export-loading-placeholder">正在生成年度报告长图…</div>
            </div>
            <div v-if="exportingImage && exportedReportUrl" class="export-rendering-pill" role="status">
              <span class="mini-spinner" aria-hidden="true"></span>
              <span>正在生成新样式…</span>
            </div>
          </div>

          <div class="export-modal-actions">
            <button type="button" class="btn btn-soft" :disabled="!exportedReportUrl" @click="copyActiveImage">
              复制报告图片
            </button>
            <button type="button" class="btn btn-primary" :disabled="!exportedReportUrl" @click="downloadActiveImage">
              下载报告 PNG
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
import { animeCoverSubjectId, animeCoverUrl, upgradeAnimeCover } from '@/utils/animeApi.js'
import { readBrowserData, saveBrowserData } from '@/utils/browserStorage.js'
import {
  computeExportFingerprint,
  getCachedExport,
  getCachedPosterDataUrl,
  setCachedExport,
  setCachedPosterDataUrl,
} from '@/utils/exportCache.js'
import { store } from '@/utils/store.js'
import { getPosterLabelSize } from '@/utils/posterTitle.js'
import { computeTierSummary } from '@/utils/tierAnalytics.js'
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
    cardBg: '#ffffff',
    cardBorder: '#e2e8f0',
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
    cardBg: '#fffdf8',
    cardBorder: '#e2d6c3',
    title: '#2c2319',
    muted: '#6e5e4b',
    watermark: '#9a8b76',
  },
  dark: {
    id: 'dark',
    label: '暗夜画廊',
    bg: '#0c0d10',
    bgColor: '#0c0d10',
    swatch: '#111216',
    swatchBorder: '#3f414a',
    rowBg: '#16171b',
    rowAltBg: '#1c1d22',
    rowBorder: '#2c2e36',
    cardBg: '#1f2026',
    cardBorder: '#32343d',
    title: '#f5f5f4',
    muted: '#a1a1aa',
    watermark: '#71717a',
  },
  twilight: {
    id: 'twilight',
    label: '星空画报',
    starfield: true,
    bg: 'radial-gradient(circle at 14% 8%, rgba(56, 189, 248, 0.24) 0%, transparent 42%), radial-gradient(circle at 88% 16%, rgba(192, 132, 252, 0.28) 0%, transparent 44%), radial-gradient(circle at 74% 88%, rgba(244, 114, 182, 0.16) 0%, transparent 46%), linear-gradient(155deg, #070b24 0%, #171242 48%, #0e1b40 100%)',
    bgColor: '#0b1030',
    swatch: 'linear-gradient(135deg, #38bdf8 0%, #7c3aed 52%, #f472b6 100%)',
    swatchBorder: '#a78bfa',
    rowBg: 'rgba(20, 18, 56, 0.72)',
    rowAltBg: 'rgba(30, 24, 74, 0.72)',
    rowBorder: 'rgba(167, 139, 250, 0.42)',
    cardBg: 'rgba(26, 22, 68, 0.92)',
    cardBorder: 'rgba(167, 139, 250, 0.38)',
    title: '#fefce8',
    accent: '#fde68a',
    muted: '#c4b5fd',
    watermark: '#93c5fd',
  },
}

const props = defineProps({
  targetElement: { type: Object, default: null },
  showWriter: Boolean,
  initialTab: { type: String, default: 'image' },
})

const emit = defineEmits(['close'])

const EXPORT_PREFS_KEY = 'animetierlist:export-prefs:v1'

function loadExportPrefs() {
  try {
    const raw = readBrowserData(EXPORT_PREFS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

const savedPrefs = loadExportPrefs()
const activeTab = ref(['image', 'report', 'text'].includes(props.initialTab) ? props.initialTab : 'image')
const exportTheme = ref(EXPORT_THEMES[savedPrefs?.theme] ? savedPrefs.theme : 'light')
const exportLayout = ref(savedPrefs?.layout === 'mobile' ? 'mobile' : 'standard')
const exportHideEmpty = ref(true)
const exportShowStats = ref(true)
const exportShowTitles = ref(Boolean(store.showTitles))
const exportShowNotes = ref(true)
const reportShowWall = ref(true)
const reportShowNotes = ref(true)
const exportingImage = ref(false)
const exportedImageUrl = ref('')
const exportedReportUrl = ref('')
const displayedImageMeta = ref({ theme: 'light', layout: 'standard' })
const displayedReportMeta = ref({ theme: 'light', layout: 'mobile' })

const textFormat = ref('plain')
const textHideEmpty = ref(true)
const textIncludeNotes = ref(true)
const textIncludeLinks = ref(false)

const exportThemeList = Object.values(EXPORT_THEMES)
let renderSeq = 0
let queuedRender = false
let starSvgCounter = 0

function createPrng(seed) {
  let state = (seed >>> 0) || 1
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function appendStarfieldLayer(rootEl) {
  const svgNs = 'http://www.w3.org/2000/svg'
  const width = Math.max(rootEl.scrollWidth, rootEl.offsetWidth, 540)
  const height = Math.max(rootEl.scrollHeight, rootEl.offsetHeight, 360)

  rootEl.style.position = 'relative'
  rootEl.style.overflow = 'hidden'
  Array.from(rootEl.children).forEach(child => {
    if (child.style?.display === 'none') return
    if (!child.style.position) child.style.position = 'relative'
    child.style.zIndex = '1'
  })

  const svg = document.createElementNS(svgNs, 'svg')
  svg.setAttribute('width', String(width))
  svg.setAttribute('height', String(height))
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  svg.setAttribute('aria-hidden', 'true')
  Object.assign(svg.style, {
    position: 'absolute',
    top: '0',
    left: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '0',
  })

  const uid = ++starSvgCounter
  const defs = document.createElementNS(svgNs, 'defs')
  const streaks = [
    { x1: width * 0.86, y1: 18, x2: width * 0.72, y2: 72 },
    { x1: width * 0.24, y1: height - 92, x2: width * 0.11, y2: height - 38 },
  ]
  streaks.forEach((line, idx) => {
    const grad = document.createElementNS(svgNs, 'linearGradient')
    grad.setAttribute('id', `star-shoot-${uid}-${idx}`)
    grad.setAttribute('gradientUnits', 'userSpaceOnUse')
    grad.setAttribute('x1', String(line.x1))
    grad.setAttribute('y1', String(line.y1))
    grad.setAttribute('x2', String(line.x2))
    grad.setAttribute('y2', String(line.y2))
    const stopStart = document.createElementNS(svgNs, 'stop')
    stopStart.setAttribute('offset', '0%')
    stopStart.setAttribute('stop-color', '#e0f2fe')
    stopStart.setAttribute('stop-opacity', '0')
    const stopEnd = document.createElementNS(svgNs, 'stop')
    stopEnd.setAttribute('offset', '100%')
    stopEnd.setAttribute('stop-color', '#ffffff')
    stopEnd.setAttribute('stop-opacity', '0.9')
    grad.append(stopStart, stopEnd)
    defs.appendChild(grad)
  })
  svg.appendChild(defs)

  const rand = createPrng(Math.round(width * 31 + height * 17))
  const starColors = ['#ffffff', '#e0f2fe', '#ddd6fe', '#fef08a']
  const dotCount = Math.min(130, Math.max(76, Math.round((width * height) / 7200)))

  for (let i = 0; i < dotCount; i++) {
    const cx = rand() * width
    const cy = rand() * height
    const r = (0.6 + rand() * 1.15).toFixed(2)
    const opacity = (0.32 + rand() * 0.62).toFixed(2)
    const dot = document.createElementNS(svgNs, 'circle')
    dot.setAttribute('cx', cx.toFixed(1))
    dot.setAttribute('cy', cy.toFixed(1))
    dot.setAttribute('r', r)
    dot.setAttribute('fill', starColors[i % starColors.length])
    dot.setAttribute('fill-opacity', opacity)
    svg.appendChild(dot)
  }

  const sparkleAnchors = [
    [width * 0.08, 28, 7.5],
    [width * 0.91, 34, 9],
    [width * 0.62, 22, 5.5],
    [width * 0.94, height * 0.36, 7],
    [width * 0.05, height * 0.52, 6.5],
    [width * 0.89, height * 0.72, 8],
    [width * 0.14, height - 34, 7],
  ]
  for (let i = 0; i < 5; i++) {
    sparkleAnchors.push([
      width * (0.04 + rand() * 0.92),
      height * (0.06 + rand() * 0.88),
      4.5 + rand() * 4,
    ])
  }

  sparkleAnchors.forEach(([cx, cy, size], idx) => {
    const color = idx % 3 === 0 ? '#fde68a' : idx % 2 === 0 ? '#bae6fd' : '#ffffff'
    const halo = document.createElementNS(svgNs, 'circle')
    halo.setAttribute('cx', cx.toFixed(1))
    halo.setAttribute('cy', cy.toFixed(1))
    halo.setAttribute('r', (size * 1.35).toFixed(1))
    halo.setAttribute('fill', color)
    halo.setAttribute('fill-opacity', '0.16')
    svg.appendChild(halo)

    const inner = size * 0.24
    const path = document.createElementNS(svgNs, 'path')
    path.setAttribute(
      'd',
      `M ${cx.toFixed(1)} ${(cy - size).toFixed(1)} ` +
      `L ${(cx + inner).toFixed(1)} ${(cy - inner).toFixed(1)} ` +
      `L ${(cx + size).toFixed(1)} ${cy.toFixed(1)} ` +
      `L ${(cx + inner).toFixed(1)} ${(cy + inner).toFixed(1)} ` +
      `L ${cx.toFixed(1)} ${(cy + size).toFixed(1)} ` +
      `L ${(cx - inner).toFixed(1)} ${(cy + inner).toFixed(1)} ` +
      `L ${(cx - size).toFixed(1)} ${cy.toFixed(1)} ` +
      `L ${(cx - inner).toFixed(1)} ${(cy - inner).toFixed(1)} Z`,
    )
    path.setAttribute('fill', color)
    path.setAttribute('fill-opacity', '0.9')
    svg.appendChild(path)
  })

  streaks.forEach((line, idx) => {
    const streak = document.createElementNS(svgNs, 'line')
    streak.setAttribute('x1', String(line.x1))
    streak.setAttribute('y1', String(line.y1))
    streak.setAttribute('x2', String(line.x2))
    streak.setAttribute('y2', String(line.y2))
    streak.setAttribute('stroke', `url(#star-shoot-${uid}-${idx})`)
    streak.setAttribute('stroke-width', '1.6')
    streak.setAttribute('stroke-linecap', 'round')
    svg.appendChild(streak)

    const tip = document.createElementNS(svgNs, 'circle')
    tip.setAttribute('cx', String(line.x2))
    tip.setAttribute('cy', String(line.y2))
    tip.setAttribute('r', '2.1')
    tip.setAttribute('fill', '#ffffff')
    tip.setAttribute('fill-opacity', '0.95')
    svg.appendChild(tip)
  })

  rootEl.prepend(svg)
}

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

function currentVariantKey(tab = activeTab.value) {
  if (tab === 'report') {
    return `report:${exportTheme.value}:w${reportShowWall.value ? 1 : 0}:n${reportShowNotes.value ? 1 : 0}`
  }
  return `image:${exportTheme.value}:${exportLayout.value}:e${exportHideEmpty.value ? 1 : 0}:s${exportShowStats.value ? 1 : 0}:t${exportShowTitles.value ? 1 : 0}:n${exportShowNotes.value ? 1 : 0}`
}

function applyCachedPreview(tab, dataUrl, theme = exportTheme.value, layout = exportLayout.value) {
  if (tab === 'report') {
    exportedReportUrl.value = dataUrl
    displayedReportMeta.value = { theme, layout: 'mobile' }
  } else {
    exportedImageUrl.value = dataUrl
    displayedImageMeta.value = { theme, layout }
  }
}

function switchTab(tab) {
  if (activeTab.value === tab) return
  activeTab.value = tab
  if (tab === 'image' || tab === 'report') {
    scheduleRender()
  }
}

function saveExportPrefs() {
  saveBrowserData(
    EXPORT_PREFS_KEY,
    JSON.stringify({
      theme: exportTheme.value,
      layout: exportLayout.value,
    }),
  )
}

function selectTheme(id) {
  if (!EXPORT_THEMES[id] || exportTheme.value === id) return
  exportTheme.value = id
  saveExportPrefs()
  scheduleRender()
}

function selectLayout(mode) {
  if (exportLayout.value === mode) return
  exportLayout.value = mode
  saveExportPrefs()
  scheduleRender()
}

function scheduleRender() {
  const tab = activeTab.value
  if (tab === 'text') return
  const fingerprint = computeExportFingerprint(store, props.showWriter)
  const variantKey = currentVariantKey(tab)
  const cached = getCachedExport(fingerprint, variantKey)
  if (cached) {
    renderSeq++
    queuedRender = false
    applyCachedPreview(tab, cached, exportTheme.value, exportLayout.value)
    return
  }
  if (exportingImage.value) {
    queuedRender = true
    return
  }
  if (tab === 'report') {
    renderReportImage(fingerprint, variantKey)
  } else {
    renderImage(fingerprint, variantKey)
  }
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

async function convertImagesToBase64(rootEl) {
  const images = rootEl.querySelectorAll('img')
  const tasks = Array.from(images).map(async img => {
    const src = img.src
    if (!src || src.startsWith('data:')) return
    const cached = getCachedPosterDataUrl(src)
    if (cached) {
      img.removeAttribute('srcset')
      img.src = cached
      return
    }
    img.removeAttribute('srcset')
    img.setAttribute('loading', 'eager')
    try {
      const base64Url = await fetchAsDataUrl(src)
      setCachedPosterDataUrl(src, base64Url)
      img.src = base64Url
    } catch {
      const id = animeCoverSubjectId(src)
      const fallbackUrl = id ? animeCoverUrl(id) : ''
      if (fallbackUrl && fallbackUrl !== src) {
        try {
          const fallbackBase64 = await fetchAsDataUrl(fallbackUrl)
          setCachedPosterDataUrl(src, fallbackBase64)
          img.src = fallbackBase64
        } catch (err) {
          console.warn('图片转为 Base64 失败，将尝试使用原链接:', src, err)
        }
      }
    }
  })
  await Promise.all(tasks)
}

async function renderReportImage(
  fingerprint = computeExportFingerprint(store, props.showWriter),
  variantKey = currentVariantKey('report'),
) {
  const seq = ++renderSeq
  const isInitialOpen = !exportedReportUrl.value
  const themeId = exportTheme.value
  const theme = EXPORT_THEMES[themeId] || EXPORT_THEMES.light
  const summary = computeTierSummary(store)
  exportingImage.value = true
  queuedRender = false

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready
  }

  const card = document.createElement('div')
  Object.assign(card.style, {
    boxSizing: 'border-box',
    width: '580px',
    padding: '28px 26px 22px',
    background: theme.bg,
    color: theme.title,
    fontFamily: 'Inter, "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
  })

  const container = document.createElement('div')
  Object.assign(container.style, {
    position: 'fixed',
    top: '-10000px',
    left: '-10000px',
    width: '580px',
    zIndex: '-1',
    background: theme.bg,
  })
  container.appendChild(card)
  document.body.appendChild(container)

  try {
    // 1. Masthead
    const masthead = document.createElement('div')
    Object.assign(masthead.style, {
      paddingBottom: '16px',
      borderBottom: `1px solid ${theme.rowBorder}`,
    })
    const eyebrow = document.createElement('div')
    eyebrow.textContent = 'ANIME YEAR IN REVIEW'
    Object.assign(eyebrow.style, {
      color: theme.accent || theme.watermark,
      fontSize: '10px',
      fontWeight: '800',
      letterSpacing: '0.14em',
      marginBottom: '6px',
    })
    const titleEl = document.createElement('h2')
    titleEl.textContent = store.boardTitle?.trim() || '动画年度总结'
    Object.assign(titleEl.style, {
      margin: '0',
      color: theme.title,
      fontSize: '26px',
      fontWeight: '900',
      lineHeight: '1.25',
      ...(theme.starfield ? { textShadow: '0 0 18px rgba(196, 181, 253, 0.45)' } : {}),
    })
    masthead.append(eyebrow, titleEl)

    const writerName = props.showWriter ? store.writerName?.trim() : ''
    const now = new Date()
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const subMeta = document.createElement('div')
    subMeta.textContent = writerName ? `填表人：${writerName} · ${dateStr}` : dateStr
    Object.assign(subMeta.style, {
      marginTop: '6px',
      color: theme.muted,
      fontSize: '12px',
      fontWeight: '600',
    })
    masthead.appendChild(subMeta)
    card.appendChild(masthead)

    // 2. KPI Strip
    const kpiGrid = document.createElement('div')
    Object.assign(kpiGrid.style, {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: '10px',
      marginTop: '16px',
    })
    const kpis = [
      { label: '已盘点动画', value: `${summary.rankedTotal} 部` },
      { label: '最高档占比', value: `${summary.topTierShare}%` },
      { label: '短评记录', value: `${summary.notedItems.length} 条` },
    ]
    for (const kpi of kpis) {
      const box = document.createElement('div')
      Object.assign(box.style, {
        padding: '11px 12px',
        borderRadius: '11px',
        background: theme.rowBg,
        border: `1px solid ${theme.rowBorder}`,
      })
      const valEl = document.createElement('div')
      valEl.textContent = kpi.value
      Object.assign(valEl.style, {
        fontSize: '20px',
        fontWeight: '900',
        color: theme.title,
        lineHeight: '1.2',
      })
      const lblEl = document.createElement('div')
      lblEl.textContent = kpi.label
      Object.assign(lblEl.style, {
        marginTop: '3px',
        fontSize: '11px',
        fontWeight: '700',
        color: theme.muted,
      })
      box.append(valEl, lblEl)
      kpiGrid.appendChild(box)
    }
    card.appendChild(kpiGrid)

    // 3. Taste Verdict
    const verdict = document.createElement('div')
    Object.assign(verdict.style, {
      marginTop: '12px',
      padding: '12px 14px',
      borderRadius: '11px',
      background: theme.rowAltBg,
      border: `1px solid ${theme.rowBorder}`,
      borderLeft: `4px solid ${summary.tierStats[0]?.color || '#236f86'}`,
    })
    const verdictHead = document.createElement('div')
    verdictHead.textContent = `观影倾向 · ${summary.tasteProfile.title}`
    Object.assign(verdictHead.style, {
      fontSize: '14px',
      fontWeight: '800',
      color: theme.title,
    })
    const verdictSub = document.createElement('div')
    verdictSub.textContent = summary.tasteProfile.subtitle
    Object.assign(verdictSub.style, {
      marginTop: '3px',
      fontSize: '12px',
      color: theme.muted,
      lineHeight: '1.45',
    })
    verdict.append(verdictHead, verdictSub)
    card.appendChild(verdict)

    // 4. MVP Top 3
    if (summary.mvpPosters.length) {
      const mvpSec = document.createElement('div')
      mvpSec.style.marginTop = '18px'
      const secTitle = document.createElement('div')
      secTitle.textContent = '年度精选 TOP ' + summary.mvpPosters.length
      Object.assign(secTitle.style, {
        fontSize: '13px',
        fontWeight: '800',
        color: theme.muted,
        marginBottom: '10px',
        letterSpacing: '0.04em',
      })
      mvpSec.appendChild(secTitle)

      const mvpGrid = document.createElement('div')
      Object.assign(mvpGrid.style, {
        display: 'grid',
        gridTemplateColumns: `repeat(${summary.mvpPosters.length}, minmax(0, 1fr))`,
        gap: '10px',
      })
      for (const item of summary.mvpPosters) {
        const mvpCard = document.createElement('div')
        Object.assign(mvpCard.style, {
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: '10px',
          background: theme.rowBg,
          border: `1px solid ${theme.rowBorder}`,
        })
        const coverWrap = document.createElement('div')
        Object.assign(coverWrap.style, {
          position: 'relative',
          width: '100%',
          aspectRatio: '2 / 3',
          background: theme.rowAltBg,
          overflow: 'hidden',
        })
        const img = document.createElement('img')
        img.src = upgradeAnimeCover(item.src)
        img.crossOrigin = 'anonymous'
        Object.assign(img.style, {
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        })
        const ribbon = document.createElement('span')
        ribbon.textContent = `#${item.rank}`
        Object.assign(ribbon.style, {
          position: 'absolute',
          top: '6px',
          left: '6px',
          padding: '2px 7px',
          borderRadius: '999px',
          background: item.tierColor,
          color: '#ffffff',
          fontSize: '11px',
          fontWeight: '900',
          boxShadow: '0 2px 8px rgba(0,0,0,0.28)',
        })
        coverWrap.append(img, ribbon)

        const meta = document.createElement('div')
        Object.assign(meta.style, {
          padding: '8px 9px 9px',
          display: 'grid',
          gap: '4px',
        })
        const nameEl = document.createElement('div')
        const mvpSize = getPosterLabelSize(item.title)
        nameEl.textContent = item.title
        Object.assign(nameEl.style, {
          fontSize: mvpSize === 'xs' ? '10.5px' : mvpSize === 'sm' ? '11px' : '12px',
          fontWeight: '800',
          color: theme.title,
          lineHeight: '1.3',
          textWrap: 'balance',
          wordBreak: 'break-word',
          overflowWrap: 'anywhere',
          overflow: 'visible',
          display: 'block',
        })
        const tierTag = document.createElement('div')
        tierTag.textContent = item.tierName
        Object.assign(tierTag.style, {
          fontSize: '11px',
          fontWeight: '700',
          color: theme.muted,
        })
        meta.append(nameEl, tierTag)
        mvpCard.append(coverWrap, meta)
        mvpGrid.appendChild(mvpCard)
      }
      mvpSec.appendChild(mvpGrid)
      card.appendChild(mvpSec)
    }

    // 5. Tier Distribution Chart
    const chartTiers = summary.rankedTotal > 0 ? summary.tierStats.filter(t => t.count > 0) : summary.tierStats
    if (chartTiers.length) {
      const distSec = document.createElement('div')
      Object.assign(distSec.style, {
        marginTop: '16px',
        padding: '13px 14px',
        borderRadius: '11px',
        background: theme.rowBg,
        border: `1px solid ${theme.rowBorder}`,
      })
      const distHead = document.createElement('div')
      distHead.textContent = '档位分布一览'
      Object.assign(distHead.style, {
        fontSize: '13px',
        fontWeight: '800',
        color: theme.title,
        marginBottom: '10px',
      })
      distSec.appendChild(distHead)

      const maxCount = Math.max(1, ...chartTiers.map(t => t.count))
      for (const t of chartTiers) {
        const row = document.createElement('div')
        Object.assign(row.style, {
          display: 'grid',
          gridTemplateColumns: '86px 1fr 56px',
          alignItems: 'center',
          gap: '8px',
          marginTop: '6px',
          fontSize: '12px',
        })
        const lbl = document.createElement('span')
        lbl.textContent = t.name
        Object.assign(lbl.style, {
          fontWeight: '700',
          color: theme.title,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        })
        const track = document.createElement('div')
        Object.assign(track.style, {
          height: '10px',
          borderRadius: '999px',
          background: theme.rowBorder,
          overflow: 'hidden',
        })
        const fill = document.createElement('div')
        Object.assign(fill.style, {
          height: '100%',
          width: `${Math.max(t.count ? 8 : 0, Math.round((t.count / maxCount) * 100))}%`,
          borderRadius: '999px',
          backgroundColor: t.color,
        })
        track.appendChild(fill)
        const num = document.createElement('span')
        num.textContent = `${t.count} · ${t.share}%`
        Object.assign(num.style, {
          textAlign: 'right',
          fontWeight: '700',
          color: theme.muted,
          fontVariantNumeric: 'tabular-nums',
        })
        row.append(lbl, track, num)
        distSec.appendChild(row)
      }
      card.appendChild(distSec)
    }

    // 6. Summary Quote & Noted Highlights
    const summaryText = store.summaryNote?.trim() || ''
    const notesSlice = reportShowNotes.value ? summary.notedItems.slice(0, 8) : []
    if (summaryText || notesSlice.length) {
      const notesSec = document.createElement('div')
      Object.assign(notesSec.style, {
        marginTop: '14px',
        padding: '13px 14px',
        borderRadius: '11px',
        background: theme.rowBg,
        border: `1px solid ${theme.rowBorder}`,
      })
      if (summaryText) {
        const roastLabel = document.createElement('div')
        roastLabel.textContent = '✦ AI 锐评'
        Object.assign(roastLabel.style, {
          fontSize: '11px',
          fontWeight: '800',
          color: theme.accent || theme.muted,
          marginBottom: '4px',
        })
        const quote = document.createElement('p')
        quote.textContent = summaryText
        Object.assign(quote.style, {
          margin: notesSlice.length ? '0 0 10px' : '0',
          color: theme.title,
          fontSize: '13px',
          fontWeight: '600',
          lineHeight: '1.6',
          whiteSpace: 'pre-wrap',
        })
        notesSec.append(roastLabel, quote)
      }
      if (notesSlice.length) {
        const list = document.createElement('div')
        Object.assign(list.style, {
          display: 'grid',
          gap: '6px',
        })
        for (const entry of notesSlice) {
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
          const txt = document.createElement('span')
          const strong = document.createElement('strong')
          strong.textContent = `${entry.title}：`
          strong.style.color = theme.title
          txt.append(strong, document.createTextNode(entry.note))
          line.append(dot, txt)
          list.appendChild(line)
        }
        notesSec.appendChild(list)
      }
      card.appendChild(notesSec)
    }

    // 7. Full Poster Wall
    if (reportShowWall.value && summary.rankedTotal > 0) {
      const wallSec = document.createElement('div')
      wallSec.style.marginTop = '16px'
      const wallTitle = document.createElement('div')
      wallTitle.textContent = '完整分级片单墙'
      Object.assign(wallTitle.style, {
        fontSize: '13px',
        fontWeight: '800',
        color: theme.muted,
        marginBottom: '8px',
      })
      wallSec.appendChild(wallTitle)

      for (const tier of summary.tierStats) {
        if (!tier.count) continue
        const group = document.createElement('div')
        Object.assign(group.style, {
          marginBottom: '8px',
          padding: '8px 10px',
          borderRadius: '10px',
          background: theme.rowBg,
          border: `1px solid ${theme.rowBorder}`,
        })
        const groupHead = document.createElement('div')
        Object.assign(groupHead.style, {
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          marginBottom: '6px',
          fontSize: '12px',
          fontWeight: '800',
          color: theme.title,
        })
        const pill = document.createElement('span')
        Object.assign(pill.style, {
          width: '10px',
          height: '10px',
          borderRadius: '3px',
          backgroundColor: tier.color,
        })
        groupHead.append(pill, document.createTextNode(`${tier.name} (${tier.count})`))
        group.appendChild(groupHead)

        const strip = document.createElement('div')
        Object.assign(strip.style, {
          display: 'flex',
          flexWrap: 'wrap',
          gap: '5px',
        })
        for (const item of tier.urls) {
          const thumb = document.createElement('img')
          thumb.src = upgradeAnimeCover(item.src)
          thumb.crossOrigin = 'anonymous'
          Object.assign(thumb.style, {
            width: '46px',
            height: '65px',
            objectFit: 'cover',
            borderRadius: '5px',
            display: 'block',
          })
          strip.appendChild(thumb)
        }
        group.appendChild(strip)
        wallSec.appendChild(group)
      }
      card.appendChild(wallSec)
    }

    // 8. Footer
    const footer = document.createElement('div')
    Object.assign(footer.style, {
      marginTop: '14px',
      paddingTop: '10px',
      borderTop: `1px solid ${theme.rowBorder}`,
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: '11px',
      color: theme.watermark,
    })
    footer.append(
      Object.assign(document.createElement('span'), { textContent: 'AnimeTierList · 动画信息来自番组计划' }),
      Object.assign(document.createElement('span'), { textContent: dateStr }),
    )
    card.appendChild(footer)

    if (theme.starfield) {
      appendStarfieldLayer(card)
    }

    await convertImagesToBase64(card)

    const dataUrl = await toPng(card, {
      backgroundColor: theme.bgColor || theme.bg,
      pixelRatio: Math.min(2, window.devicePixelRatio || 2),
      skipAutoScale: true,
      cacheBust: true,
    })

    setCachedExport(fingerprint, variantKey, dataUrl)
    if (seq === renderSeq) {
      applyCachedPreview('report', dataUrl, themeId, 'mobile')
      if (isInitialOpen) {
        showToast('年度报告已生成，可复制或下载保存', 'success')
      }
    }
  } catch (e) {
    console.error('生成年度报告失败:', e)
    showToast('年度报告生成失败，请检查网络后重试', 'error', 4000)
  } finally {
    document.body.removeChild(container)
    exportingImage.value = false
    if (queuedRender) {
      queuedRender = false
      scheduleRender()
    }
  }
}

async function renderImage(
  fingerprint = computeExportFingerprint(store, props.showWriter),
  variantKey = currentVariantKey('image'),
) {
  const element = props.targetElement
  if (!element) return
  const seq = ++renderSeq
  const isInitialOpen = !exportedImageUrl.value
  const themeId = exportTheme.value
  const layoutMode = exportLayout.value
  const theme = EXPORT_THEMES[themeId] || EXPORT_THEMES.light
  const isMobileLayout = layoutMode === 'mobile'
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
      padding: isMobileLayout ? '18px 14px 14px' : '22px 24px 16px',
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
        '.row-controls, .settings, .empty-row-hint, .add-tier-row, .poster-quick-actions, .poster-note-badge, .summary-note-editor, .tier-dist-bar',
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
        gridTemplateColumns: isMobileLayout ? '76px 1fr' : '114px 1fr',
        gap: '6px',
        padding: '4px 5px',
        background: visibleRowIdx % 2 === 0 ? theme.rowBg : theme.rowAltBg,
        borderColor: theme.rowBorder,
        boxShadow: 'none',
        marginBottom: '4px',
        minHeight: isMobileLayout ? '84px' : '108px',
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
      list.style.alignItems = 'flex-start'
      list.style.gap = isMobileLayout || store.compactMode ? '4px' : '5px'
      if (!list.children.length) {
        list.style.border = 'none'
        list.style.background = 'transparent'
      }
      if (isMobileLayout) {
        list.style.minHeight = '76px'
      }
    })

    clone.querySelectorAll('.image-item').forEach(card => {
      const media = card.querySelector('.poster-media')
      const existingLabel = card.querySelector('.poster-label')
      const isTight = store.compactMode || isMobileLayout

      if (exportShowTitles.value) {
        const cardWidth = isMobileLayout
          ? store.compactMode
            ? '76px'
            : '92px'
          : store.compactMode
            ? '96px'
            : '118px'
        const mediaHeight = isMobileLayout
          ? store.compactMode
            ? '106px'
            : '128px'
          : store.compactMode
            ? '134px'
            : '164px'

        Object.assign(card.style, {
          display: 'flex',
          flexDirection: 'column',
          width: cardWidth,
          height: 'auto',
          background: theme.cardBg,
          border: `1px solid ${theme.cardBorder}`,
          borderRadius: isTight ? '7px' : '8px',
          overflow: 'hidden',
        })
        if (media) {
          Object.assign(media.style, {
            width: '100%',
            height: mediaHeight,
            flex: 'none',
            overflow: 'hidden',
          })
        }

        const title = card.dataset.title || existingLabel?.textContent || ''
        if (title) {
          const sizeTier = getPosterLabelSize(title)
          const labelStyleMap = {
            lg: {
              fontSize: isTight ? '10px' : '11px',
              lineHeight: '1.28',
              padding: isTight ? '4px 4px 5px' : '5px 5px 6px',
            },
            md: {
              fontSize: isTight ? '9.5px' : '10px',
              lineHeight: '1.24',
              padding: isTight ? '4px 4px 5px' : '5px 5px 6px',
            },
            sm: {
              fontSize: isTight ? '9px' : '9.5px',
              lineHeight: '1.2',
              padding: isTight ? '4px 4px 5px' : '5px 4px 6px',
            },
            xs: {
              fontSize: isTight ? '8.5px' : '9px',
              lineHeight: '1.18',
              padding: isTight ? '4px 3px 5px' : '4px 4px 5px',
            },
          }
          const span = existingLabel || document.createElement('span')
          span.textContent = title
          Object.assign(span.style, {
            position: 'static',
            display: 'block',
            width: '100%',
            background: 'transparent',
            color: theme.title,
            fontWeight: '700',
            textAlign: 'center',
            textWrap: 'balance',
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
            overflow: 'visible',
            textShadow: 'none',
            webkitLineClamp: 'unset',
            webkitBoxOrient: 'initial',
            ...labelStyleMap[sizeTier],
          })
          if (!existingLabel) card.appendChild(span)
        }
      } else {
        const cardWidth = isMobileLayout
          ? store.compactMode
            ? '68px'
            : '82px'
          : store.compactMode
            ? '88px'
            : '110px'
        const cardHeight = isMobileLayout
          ? store.compactMode
            ? '94px'
            : '114px'
          : store.compactMode
            ? '122px'
            : '154px'
        Object.assign(card.style, {
          width: cardWidth,
          height: cardHeight,
          border: 'none',
          background: '#e5e7eb',
        })
        if (media) {
          media.style.height = '100%'
        }
        if (existingLabel) {
          existingLabel.style.display = 'none'
        }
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
        ...(theme.starfield ? { textShadow: '0 0 18px rgba(196, 181, 253, 0.45)' } : {}),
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
          const roastLabel = document.createElement('div')
          roastLabel.textContent = '✦ AI 锐评'
          Object.assign(roastLabel.style, {
            fontSize: '11px',
            fontWeight: '800',
            color: theme.accent || theme.muted,
            marginBottom: '4px',
          })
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
          notesBox.append(roastLabel, p)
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

    if (theme.starfield) {
      appendStarfieldLayer(clone)
    }

    await convertImagesToBase64(clone)

    const dataUrl = await toPng(clone, {
      backgroundColor: theme.bgColor || theme.bg,
      pixelRatio: Math.min(2, window.devicePixelRatio || 2),
      skipAutoScale: true,
      cacheBust: true,
    })

    setCachedExport(fingerprint, variantKey, dataUrl)
    if (seq === renderSeq) {
      applyCachedPreview('image', dataUrl, themeId, layoutMode)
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
      scheduleRender()
    }
  }
}

function activeDataUrl() {
  return activeTab.value === 'report' ? exportedReportUrl.value : exportedImageUrl.value
}

function downloadExportedImage() {
  downloadActiveImage()
}

function downloadActiveImage() {
  const url = activeDataUrl()
  if (!url) return
  const safeTitle = (store.boardTitle || '年度动画分级').replace(/[\\/:*?"<>|]/g, '_')
  const suffix = activeTab.value === 'report' ? '_年度报告' : ''
  const link = document.createElement('a')
  link.href = url
  link.download = `${safeTitle}${suffix}_${Date.now()}.png`
  link.click()
  showToast('已开始下载 PNG 图片', 'success')
}

async function copyExportedImage() {
  return copyActiveImage()
}

async function copyActiveImage() {
  const url = activeDataUrl()
  if (!url) return
  try {
    const response = await fetch(url)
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
  nextTick(scheduleRender)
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

.export-preview-stage {
  position: relative;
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
  background: #07080a;
  border-color: #27272a;
}

.export-preview-frame.is-twilight-preview {
  background: linear-gradient(155deg, #070b24 0%, #171242 100%);
  border-color: #4c3f8a;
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

.export-rendering-pill {
  position: absolute;
  top: 12px;
  right: 16px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.84);
  backdrop-filter: blur(8px);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.24);
  pointer-events: none;
}

.mini-spinner {
  width: 12px;
  height: 12px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: export-spin 0.75s linear infinite;
}

@keyframes export-spin {
  to {
    transform: rotate(360deg);
  }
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
