<template>
  <Teleport to="body">
    <div v-if="poster" class="poster-modal-backdrop" @click.self="dismiss">
      <div class="poster-modal-card" role="dialog" aria-modal="true" aria-labelledby="poster-action-title">
        <div class="poster-modal-head">
          <h2 id="poster-action-title">动画详情与快捷操作</h2>
          <button type="button" class="close-icon" aria-label="关闭" @click="dismiss">×</button>
        </div>

        <div class="poster-overview">
          <div class="poster-thumb">
            <img :src="displaySrc" :alt="draftTitle || '动画海报'" @error="onImgError">
          </div>
          <div class="poster-fields">
            <label class="field-group">
              <span>动画片名</span>
              <input
                v-model="draftTitle"
                type="text"
                placeholder="输入动画名称"
                @input="saveFields"
              >
              <span
                v-if="shortPreview && shortPreview !== draftTitle.trim()"
                class="short-title-preview"
              >海报显示为：{{ shortPreview }}</span>
            </label>
            <div v-if="bgmUrl" class="bgm-link-row">
              <a :href="bgmUrl" target="_blank" rel="noopener noreferrer">在番组计划查看条目 #{{ subjectId }} ↗</a>
            </div>
          </div>
        </div>

        <label class="field-group note-field">
          <div class="field-label-row">
            <span>一句话短评</span>
            <span class="char-count">{{ draftNote.length }} / 120</span>
          </div>
          <textarea
            v-model="draftNote"
            maxlength="120"
            rows="2"
            placeholder="写一句感想、吐槽或推荐理由，导出长图时可一并展示…"
            @input="saveFields"
          ></textarea>
        </label>

        <div class="quick-move-section">
          <span class="section-label">快捷移至档位</span>
          <div class="tier-pill-grid">
            <button
              v-for="tier in tierRows"
              :key="tier.index"
              type="button"
              class="tier-target-btn"
              :class="{ active: tier.index === rowIndex }"
              :style="{
                '--tier-bg': tier.color,
                '--tier-fg': getContrastTextColor(tier.color),
              }"
              @click="moveTo(tier.index)"
            >
              <span class="tier-dot" :style="{ backgroundColor: tier.color }"></span>
              <span class="tier-label">{{ tier.name || '未命名' }}</span>
            </button>
            <button
              v-if="rowIndex > 0"
              type="button"
              class="tier-target-btn return-pool-btn"
              @click="moveTo(0)"
            >
              <span>↩ 退回待排序区</span>
            </button>
          </div>
        </div>

        <div class="poster-modal-footer">
          <button type="button" class="btn-danger-soft" @click="deleteCurrent">移除这张海报</button>
          <button type="button" class="btn-primary" @click="dismiss">完成</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { animeCoverSubjectId, fetchAnimeTitle, upgradeAnimeCover } from '@/utils/animeApi.js'
import { formatPosterTitle } from '@/utils/posterTitle.js'
import { getContrastTextColor, store } from '@/utils/store.js'
import { showToast } from '@/utils/toast.js'

const props = defineProps({
  rowIndex: { type: Number, required: true },
  posterIndex: { type: Number, required: true },
})

const emit = defineEmits(['close'])

const poster = computed(() => store.ranklist[props.rowIndex]?.urls?.[props.posterIndex] || null)
const tierRows = computed(() => store.ranklist.slice(1))
const subjectId = computed(() => (poster.value ? animeCoverSubjectId(poster.value.src) : undefined))
const bgmUrl = computed(() => (subjectId.value ? `https://bgm.tv/subject/${subjectId.value}` : ''))

const draftTitle = ref('')
const draftNote = ref('')
const fallbackCover = ref(false)
const shortPreview = computed(() => formatPosterTitle(draftTitle.value))

const displaySrc = computed(() => {
  if (!poster.value) return ''
  return fallbackCover.value ? poster.value.src : upgradeAnimeCover(poster.value.src)
})

function syncDraft() {
  fallbackCover.value = false
  if (!poster.value) return
  draftTitle.value = poster.value.title || ''
  draftNote.value = poster.value.note || ''
  if (!draftTitle.value && subjectId.value) {
    const id = subjectId.value
    fetchAnimeTitle(id)
      .then(title => {
        if (title && poster.value && !poster.value.title) {
          store.updatePoster(props.rowIndex, props.posterIndex, { title })
          draftTitle.value = title
        }
      })
      .catch(() => {})
  }
}

watch(() => [props.rowIndex, props.posterIndex, poster.value], syncDraft, { immediate: true })

function onImgError() {
  fallbackCover.value = true
}

function saveFields() {
  store.updatePoster(props.rowIndex, props.posterIndex, {
    title: draftTitle.value,
    note: draftNote.value,
  })
}

function moveTo(targetRow) {
  saveFields()
  if (targetRow === props.rowIndex) {
    dismiss()
    return
  }
  const ok = store.movePoster(props.rowIndex, props.posterIndex, targetRow)
  if (ok) {
    const label = targetRow === 0 ? '待排序区' : store.ranklist[targetRow]?.name || '目标档位'
    showToast(`已移至「${label}」`, 'success')
  }
  dismiss()
}

function deleteCurrent() {
  const removed = store.removePoster(props.rowIndex, props.posterIndex)
  if (removed) {
    showToast(`已移除「${removed.title || '动画海报'}」`, 'info')
  }
  dismiss()
}

function dismiss() {
  saveFields()
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape') dismiss()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.poster-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.62);
  backdrop-filter: blur(8px);
}

.poster-modal-card {
  width: min(500px, 100%);
  max-height: calc(100dvh - 32px);
  overflow: auto;
  padding: 20px 22px;
  border-radius: 16px;
  background: #ffffff;
  color: #192638;
  box-shadow: 0 24px 70px rgba(15, 23, 42, 0.28);
}

.poster-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.poster-modal-head h2 {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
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

.poster-overview {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 14px;
  margin-bottom: 14px;
}

.poster-thumb {
  width: 88px;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  border-radius: 9px;
  background: #e5e7eb;
  box-shadow: 0 4px 12px rgba(25, 38, 56, 0.14);
}

.poster-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.poster-fields {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  min-width: 0;
}

.field-group {
  display: grid;
  gap: 6px;
}

.field-group span,
.section-label {
  color: #344054;
  font-size: 13px;
  font-weight: 800;
}

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.char-count {
  color: #64748b;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.field-group input,
.field-group textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 9px 11px;
  border: 1px solid rgba(31, 41, 55, 0.14);
  border-radius: 9px;
  background: #f8fafc;
  color: #192638;
  font: inherit;
  font-size: 14px;
  outline: none;
  resize: vertical;
}

.field-group input:focus,
.field-group textarea:focus {
  border-color: rgba(35, 111, 134, 0.5);
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(35, 111, 134, 0.1);
}

.short-title-preview {
  color: #64748b;
  font-size: 12px;
  font-weight: 600;
}

.bgm-link-row a {
  color: #236f86;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
}

.bgm-link-row a:hover {
  text-decoration: underline;
}

.note-field {
  margin-bottom: 16px;
}

.quick-move-section {
  display: grid;
  gap: 8px;
  margin-bottom: 18px;
}

.tier-pill-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tier-target-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid rgba(31, 41, 55, 0.12);
  border-radius: 9px;
  background: #f8fafc;
  color: #1f2937;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease, background-color 0.14s ease;
}

.tier-target-btn:hover {
  transform: translateY(-1px);
  border-color: rgba(35, 111, 134, 0.4);
  background: #eef7f8;
}

.tier-target-btn.active {
  border-color: transparent;
  background: var(--tier-bg);
  color: var(--tier-fg);
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
}

.tier-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex: none;
}

.tier-target-btn.active .tier-dot {
  box-shadow: 0 0 0 1.5px currentColor;
}

.return-pool-btn {
  border-style: dashed;
  color: #475569;
}

.poster-modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid rgba(31, 41, 55, 0.08);
}

.btn-primary,
.btn-danger-soft {
  min-height: 38px;
  padding: 0 15px;
  border-radius: 9px;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.btn-primary {
  border: 0;
  background: var(--ranking-accent, #236f86);
  color: #ffffff;
}

.btn-primary:hover {
  background: var(--ranking-accent-hover, #19596d);
}

.btn-danger-soft {
  border: 1px solid rgba(194, 65, 12, 0.2);
  background: #fff3ed;
  color: #9a3412;
}

.btn-danger-soft:hover {
  background: #ffe4d6;
}
</style>
