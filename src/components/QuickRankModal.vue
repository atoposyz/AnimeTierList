<template>
  <Teleport to="body">
    <div class="quick-backdrop" @click.self="dismiss">
      <div class="quick-modal" role="dialog" aria-modal="true" aria-labelledby="quick-rank-title">
        <header class="quick-head">
          <div class="quick-head-title">
            <h2 id="quick-rank-title">快速分档</h2>
            <span class="quick-progress-pill">
              剩余 {{ poolPosters.length }} 部 · 本次已分 {{ rankedCount }} 部
            </span>
          </div>
          <button type="button" class="close-icon" aria-label="关闭" @click="dismiss">×</button>
        </header>

        <div v-if="poolPosters.length === 0" class="quick-done">
          <div class="done-badge" aria-hidden="true">✓</div>
          <h3>全部待排动画已分级完成！</h3>
          <p>你可以继续微调顺序，或直接生成长图 / 文字总结分享给朋友。</p>
          <div class="done-actions">
            <button type="button" class="btn-soft" @click="dismiss">查看榜单</button>
            <button type="button" class="btn-primary" @click="goExport">去导出图片</button>
          </div>
        </div>

        <div v-else-if="!currentEntry" class="quick-done">
          <h3>本轮已跳过全部剩余动画</h3>
          <p>还有 {{ poolPosters.length }} 部动画在待排序区，可以重新逐一查看。</p>
          <div class="done-actions">
            <button type="button" class="btn-soft" @click="dismiss">返回榜单</button>
            <button type="button" class="btn-primary" @click="resetSkipped">重新浏览跳过项</button>
          </div>
        </div>

        <div v-else class="quick-body">
          <div class="quick-card">
            <div class="quick-poster">
              <img :src="displaySrc" :alt="currentPoster.title || '动画海报'" @error="fallbackCover = true">
            </div>
            <div class="quick-info">
              <div class="quick-title-row">
                <h3>{{ currentPoster.title || '加载片名中…' }}</h3>
                <a
                  v-if="bgmUrl"
                  :href="bgmUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="bgm-ext-link"
                >BGM #{{ subjectId }} ↗</a>
              </div>
              <label class="quick-note-field">
                <span class="sr-only">一句话短评</span>
                <input
                  v-model="draftNote"
                  type="text"
                  maxlength="120"
                  placeholder="顺手写一句短评（可选）…"
                  @keydown.enter.prevent="blurInput"
                >
              </label>
              <p class="shortcut-hint">键盘快捷操作：按数字键 1–{{ Math.min(9, tierRows.length) }} 直接分档，Space 跳过，Z 撤销</p>
            </div>
          </div>

          <div class="tier-choices" role="group" aria-label="选择目标档位">
            <button
              v-for="(tier, idx) in tierRows"
              :key="tier.index"
              type="button"
              class="tier-choice-btn"
              :style="{
                '--tier-color': tier.color,
                '--tier-fg': getContrastTextColor(tier.color),
              }"
              @click="assignToTier(tier.index)"
            >
              <span v-if="idx < 9" class="key-cap">{{ idx + 1 }}</span>
              <span class="tier-swatch" :style="{ backgroundColor: tier.color }"></span>
              <span class="tier-text">{{ tier.name || '未命名' }}</span>
              <span class="tier-num">{{ tier.urls.length }}</span>
            </button>
          </div>

          <footer class="quick-footer">
            <div class="quick-utils">
              <button
                type="button"
                class="btn-soft btn-sm"
                :disabled="!localHistory.length"
                @click="undoLast"
              >撤销上一个 [Z]</button>
              <button type="button" class="btn-soft btn-sm" @click="skipCurrent">跳过 [Space]</button>
              <button type="button" class="btn-danger-soft btn-sm" @click="removeCurrent">移除 [Del]</button>
            </div>
            <button type="button" class="btn-primary btn-sm" @click="dismiss">完成</button>
          </footer>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { animeCoverSubjectId, fetchAnimeTitle, upgradeAnimeCover } from '@/utils/animeApi.js'
import { getContrastTextColor, store } from '@/utils/store.js'
import { showToast } from '@/utils/toast.js'

const emit = defineEmits(['close', 'open-export'])

const skippedSet = reactive(new Set())
const localHistory = reactive([])
const rankedCount = ref(0)
const draftNote = ref('')
const fallbackCover = ref(false)

const poolPosters = computed(() => store.ranklist[0]?.urls || [])
const tierRows = computed(() => store.ranklist.slice(1))

const currentEntry = computed(() => {
  const list = poolPosters.value
  for (let i = 0; i < list.length; i++) {
    if (!skippedSet.has(list[i])) {
      return { poster: list[i], index: i }
    }
  }
  return null
})

const currentPoster = computed(() => currentEntry.value?.poster || null)
const subjectId = computed(() => (currentPoster.value ? animeCoverSubjectId(currentPoster.value.src) : undefined))
const bgmUrl = computed(() => (subjectId.value ? `https://bgm.tv/subject/${subjectId.value}` : ''))
const displaySrc = computed(() => {
  if (!currentPoster.value) return ''
  return fallbackCover.value ? currentPoster.value.src : upgradeAnimeCover(currentPoster.value.src)
})

watch(
  currentPoster,
  poster => {
    fallbackCover.value = false
    draftNote.value = poster?.note || ''
    if (poster && !poster.title) {
      const id = animeCoverSubjectId(poster.src)
      if (id) {
        fetchAnimeTitle(id)
          .then(title => {
            if (title && !poster.title) poster.title = title
          })
          .catch(() => {})
      }
    }
  },
  { immediate: true },
)

function blurInput(event) {
  event.target?.blur()
}

function assignToTier(targetRow) {
  const entry = currentEntry.value
  if (!entry) return
  const poster = entry.poster
  const noteBefore = poster.note || ''
  const nextNote = draftNote.value.trim()
  store.updatePoster(0, entry.index, { note: nextNote })
  if (store.movePoster(0, entry.index, targetRow)) {
    localHistory.push({ type: 'move', poster, toRow: targetRow, noteBefore })
    rankedCount.value++
  }
}

function skipCurrent() {
  if (!currentEntry.value) return
  skippedSet.add(currentEntry.value.poster)
}

function removeCurrent() {
  const entry = currentEntry.value
  if (!entry) return
  const removed = store.removePoster(0, entry.index)
  if (removed) {
    localHistory.push({ type: 'remove', poster: removed, index: entry.index })
    showToast(`已移除「${removed.title || '动画海报'}」`, 'info')
  }
}

function undoLast() {
  const last = localHistory.pop()
  if (!last) return
  if (last.type === 'move') {
    const rowUrls = store.ranklist[last.toRow]?.urls
    const idx = rowUrls ? rowUrls.indexOf(last.poster) : -1
    if (idx !== -1) {
      store.movePoster(last.toRow, idx, 0, 0)
      store.updatePoster(0, 0, { note: last.noteBefore })
    }
    skippedSet.delete(last.poster)
    rankedCount.value = Math.max(0, rankedCount.value - 1)
    showToast('已撤回上一部动画到待排序区', 'info')
    return
  }
  if (last.type === 'remove') {
    store.ranklist[0].urls.splice(Math.min(last.index, store.ranklist[0].urls.length), 0, last.poster)
    skippedSet.delete(last.poster)
    showToast('已恢复移除的海报', 'info')
  }
}

function resetSkipped() {
  skippedSet.clear()
}

function dismiss() {
  emit('close')
}

function goExport() {
  emit('open-export')
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    dismiss()
    return
  }
  const active = document.activeElement
  if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
    return
  }
  if (!currentEntry.value) return

  if (/^[1-9]$/.test(event.key)) {
    const idx = Number(event.key) - 1
    const tier = tierRows.value[idx]
    if (tier) {
      event.preventDefault()
      assignToTier(tier.index)
    }
    return
  }
  if (event.code === 'Space') {
    event.preventDefault()
    skipCurrent()
    return
  }
  if (event.key.toLowerCase() === 'z' && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    undoLast()
    return
  }
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    removeCurrent()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.quick-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1040;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.68);
  backdrop-filter: blur(8px);
}

.quick-modal {
  width: min(620px, 100%);
  max-height: calc(100dvh - 32px);
  overflow: auto;
  padding: 20px 22px;
  border-radius: 18px;
  background: #ffffff;
  color: #192638;
  box-shadow: 0 24px 70px rgba(15, 23, 42, 0.34);
}

.quick-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.quick-head-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.quick-head-title h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
}

.quick-progress-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: #eaf5f7;
  color: #19596d;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.close-icon {
  display: grid;
  place-items: center;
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

.close-icon:hover {
  background: #eef2f6;
}

.quick-body {
  display: grid;
  gap: 16px;
}

.quick-card {
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 16px;
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #f8fafc;
}

.quick-poster {
  width: 140px;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  border-radius: 10px;
  background: #e2e8f0;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.16);
}

.quick-poster img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.quick-info {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  min-width: 0;
}

.quick-title-row {
  display: grid;
  gap: 4px;
}

.quick-title-row h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.bgm-ext-link {
  width: fit-content;
  color: #236f86;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
}

.bgm-ext-link:hover {
  text-decoration: underline;
}

.quick-note-field input {
  box-sizing: border-box;
  width: 100%;
  padding: 9px 11px;
  border: 1px solid #cbd5e1;
  border-radius: 9px;
  background: #ffffff;
  color: #192638;
  font: inherit;
  font-size: 13px;
  outline: none;
}

.quick-note-field input:focus {
  border-color: #236f86;
  box-shadow: 0 0 0 3px rgb(35 111 134 / 12%);
}

.shortcut-hint {
  margin: 0;
  color: #64748b;
  font-size: 12px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.tier-choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 9px;
}

.tier-choice-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 6px 12px;
  border: 1.5px solid #e2e8f0;
  border-left: 5px solid var(--tier-color);
  border-radius: 10px;
  background: #ffffff;
  color: #192638;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease, background-color 0.14s ease, box-shadow 0.14s ease;
}

.tier-choice-btn:hover {
  transform: translateY(-1px);
  border-color: var(--tier-color);
  background: #f8fbfc;
  box-shadow: 0 6px 14px rgba(15, 23, 42, 0.08);
}

.key-cap {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex: none;
  border-radius: 5px;
  background: #eef2f6;
  color: #475569;
  font-size: 11px;
  font-weight: 800;
}

.tier-swatch {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex: none;
}

.tier-text {
  flex: 1;
  min-width: 0;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tier-num {
  color: #64748b;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.quick-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid #e2e8f0;
}

.quick-utils {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.quick-done {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 28px 16px 16px;
  text-align: center;
}

.done-badge {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: #dcfce7;
  color: #15803d;
  font-size: 26px;
  font-weight: 800;
}

.quick-done h3 {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
}

.quick-done p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
}

.done-actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}

.btn-primary,
.btn-soft,
.btn-danger-soft {
  min-height: 38px;
  padding: 0 15px;
  border-radius: 9px;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.btn-sm {
  min-height: 34px;
  padding: 0 11px;
  font-size: 13px;
}

.btn-primary {
  border: 0;
  background: var(--ranking-accent, #236f86);
  color: #ffffff;
}

.btn-primary:hover {
  background: var(--ranking-accent-hover, #19596d);
}

.btn-soft {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #192638;
}

.btn-soft:hover:not(:disabled) {
  background: #eef4f7;
}

.btn-danger-soft {
  border: 1px solid rgba(194, 65, 12, 0.2);
  background: #fff3ed;
  color: #9a3412;
}

.btn-danger-soft:hover:not(:disabled) {
  background: #ffe4d6;
}

button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (max-width: 540px) {
  .quick-card {
    grid-template-columns: 96px minmax(0, 1fr);
    gap: 12px;
  }

  .quick-poster {
    width: 96px;
  }

  .shortcut-hint {
    display: none;
  }
}
</style>
