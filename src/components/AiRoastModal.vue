<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="ai-roast-dialog"
      aria-labelledby="ai-roast-title"
      @cancel.prevent="dismiss"
      @click.self="dismiss"
    >
      <div class="ai-roast-shell">
        <header class="roast-header">
          <div>
            <h2 id="ai-roast-title">✦ AI 锐评</h2>
            <p>支持 Gemini、DeepSeek 或任意 OpenAI 格式接口，根据你的分级生成锐评</p>
          </div>
          <button type="button" class="close-btn" aria-label="关闭" @click="dismiss">×</button>
        </header>

        <div class="roast-body">
          <div class="provider-tabs" role="tablist" aria-label="模型接口类型">
            <button
              v-for="item in providerList"
              :key="item.id"
              type="button"
              role="tab"
              class="provider-tab"
              :class="{ active: activeProvider === item.id }"
              :aria-selected="activeProvider === item.id"
              @click="selectProvider(item.id)"
            >
              {{ item.label }}
            </button>
          </div>

          <section class="config-card">
            <div class="config-card-head">
              <strong>{{ currentProvider.label }} 接口配置</strong>
              <button
                type="button"
                class="config-toggle-btn"
                :aria-expanded="configExpanded"
                @click="configExpanded = !configExpanded"
              >
                {{ configExpanded ? '收起配置' : '展开配置' }}
              </button>
            </div>

            <div v-if="!configExpanded" class="config-summary">
              <span>模型：<strong>{{ activeProfile.model || currentProvider.defaultModel }}</strong></span>
              <span v-if="activeProfile.apiKey">· 已填写 Key</span>
              <span v-else class="warn-text">· 尚未填写 Key</span>
            </div>

            <div v-else class="config-fields">
              <label class="field-item">
                <span>
                  {{ activeProvider === 'custom' ? 'API 地址（OpenAI 格式 Base URL）' : '接口地址（可留空使用官方默认）' }}
                </span>
                <input
                  v-model="activeProfile.baseUrl"
                  type="url"
                  :placeholder="currentProvider.defaultBaseUrl || 'https://api.openai.com/v1 或兼容地址'"
                  autocomplete="off"
                >
                <span v-if="resolvedEndpointHint" class="endpoint-hint">将请求：{{ resolvedEndpointHint }}</span>
              </label>

              <div class="field-item">
                <div class="field-label-row">
                  <span>API Key</span>
                  <div class="key-actions">
                    <button
                      type="button"
                      class="text-mini-btn"
                      @click="showKey = !showKey"
                    >{{ showKey ? '隐藏' : '显示' }}</button>
                    <button
                      v-if="activeProfile.apiKey"
                      type="button"
                      class="text-mini-btn"
                      @click="clearApiKey"
                    >清除</button>
                  </div>
                </div>
                <input
                  v-model="activeProfile.apiKey"
                  :type="showKey ? 'text' : 'password'"
                  :placeholder="currentProvider.placeholderKey"
                  autocomplete="off"
                >
              </div>

              <div class="field-item">
                <div class="field-label-row">
                  <span>模型名称</span>
                  <button
                    v-if="activeProvider !== 'gemini'"
                    type="button"
                    class="text-mini-btn"
                    :disabled="loadingModels"
                    @click="loadModels"
                  >{{ loadingModels ? '拉取中…' : '拉取可用模型' }}</button>
                </div>
                <input
                  v-model="activeProfile.model"
                  type="text"
                  :list="datalistId"
                  :placeholder="currentProvider.defaultModel"
                  autocomplete="off"
                >
                <datalist :id="datalistId">
                  <option v-for="m in modelChoices" :key="m" :value="m" />
                </datalist>
                <div class="preset-model-chips">
                  <button
                    v-for="m in modelChoices.slice(0, 6)"
                    :key="m"
                    type="button"
                    class="mini-chip"
                    :class="{ active: activeProfile.model === m }"
                    @click="activeProfile.model = m"
                  >{{ m }}</button>
                </div>
              </div>

              <div class="config-footer-row">
                <label class="remember-toggle">
                  <input v-model="rememberKey" type="checkbox">
                  <span>在当前浏览器记住 Key</span>
                </label>
                <span class="privacy-note">请求直连你的 API，不经本站中转</span>
              </div>
            </div>
          </section>

          <section class="style-section">
            <span class="section-label">锐评风格</span>
            <div class="style-grid" role="group" aria-label="锐评风格">
              <button
                v-for="style in ROAST_STYLES"
                :key="style.id"
                type="button"
                class="style-card"
                :class="{ active: styleId === style.id }"
                @click="styleId = style.id"
              >
                <strong>{{ style.label }}</strong>
                <span>{{ style.desc }}</span>
              </button>
            </div>
          </section>

          <section class="result-section">
            <div class="result-head">
              <span class="section-label">锐评正文（可自由修改后应用）</span>
              <div class="generate-wrap">
                <button
                  v-if="generating"
                  type="button"
                  class="btn-soft btn-sm"
                  @click="cancelGenerate"
                >停止生成</button>
                <button
                  v-else
                  type="button"
                  class="btn-primary btn-sm"
                  :disabled="!rankedTotal"
                  @click="runGenerate"
                >✦ {{ draftText.trim() ? '重新生成锐评' : '生成 AI 锐评' }}</button>
              </div>
            </div>

            <div v-if="!rankedTotal" class="hint-banner">
              当前还没有已分级的动画，请先拖拽至少 1 部动画到档位行后再生成锐评。
            </div>

            <div v-if="errorMsg" class="error-banner" role="alert">
              {{ errorMsg }}
            </div>

            <textarea
              v-model="draftText"
              class="roast-textarea"
              rows="5"
              maxlength="800"
              placeholder="点击右上角「生成 AI 锐评」，AI 将根据你的档位和短评生成专属锐评；也可以直接手动润色。"
            ></textarea>
            <div class="textarea-meta">
              <span>支持自动写入导出长图、年度报告和 Markdown 总结</span>
              <span>{{ draftText.length }} / 800</span>
            </div>
          </section>
        </div>

        <footer class="roast-footer">
          <button type="button" class="btn-soft" @click="dismiss">取消</button>
          <button
            type="button"
            class="btn-primary"
            :disabled="!draftText.trim() && !store.summaryNote"
            @click="applyToBoard"
          >应用到榜单</button>
        </footer>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  AI_PROVIDERS,
  ROAST_STYLES,
  fetchOpenAiModels,
  generateAiRoast,
  normalizeGeminiEndpoint,
  normalizeOpenAiEndpoint,
} from '@/utils/aiRoast.js'
import { readBrowserData, saveBrowserData, storageAllowed } from '@/utils/browserStorage.js'
import { store } from '@/utils/store.js'
import { showToast } from '@/utils/toast.js'

const AI_CONFIG_KEY = 'animetierlist:ai-config:v1'

const emit = defineEmits(['close', 'applied'])

const dialog = ref(null)
const providerList = Object.values(AI_PROVIDERS)
const activeProvider = ref('gemini')
const styleId = ref('sharp')
const rememberKey = ref(true)
const showKey = ref(false)
const configExpanded = ref(true)
const loadingModels = ref(false)
const generating = ref(false)
const errorMsg = ref('')
const draftText = ref(store.summaryNote || '')
const fetchedModels = reactive({
  deepseek: [],
  custom: [],
})

const profiles = reactive({
  gemini: { baseUrl: '', apiKey: '', model: AI_PROVIDERS.gemini.defaultModel },
  deepseek: { baseUrl: '', apiKey: '', model: AI_PROVIDERS.deepseek.defaultModel },
  custom: { baseUrl: '', apiKey: '', model: AI_PROVIDERS.custom.defaultModel },
})

let abortController = null

function loadSavedConfig() {
  try {
    const raw = readBrowserData(AI_CONFIG_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      if (AI_PROVIDERS[parsed.provider]) activeProvider.value = parsed.provider
      if (ROAST_STYLES.some(s => s.id === parsed.styleId)) styleId.value = parsed.styleId
      if (typeof parsed.rememberKey === 'boolean') rememberKey.value = parsed.rememberKey
      for (const id of Object.keys(profiles)) {
        const saved = parsed.profiles?.[id]
        if (!saved || typeof saved !== 'object') continue
        if (typeof saved.baseUrl === 'string') profiles[id].baseUrl = saved.baseUrl
        if (typeof saved.model === 'string' && saved.model.trim()) profiles[id].model = saved.model
        if (rememberKey.value && typeof saved.apiKey === 'string') profiles[id].apiKey = saved.apiKey
      }
    }
  } catch {
    // Ignore malformed saved AI config.
  }
}

function persistConfig() {
  if (!storageAllowed.value) return
  const payload = {
    provider: activeProvider.value,
    styleId: styleId.value,
    rememberKey: rememberKey.value,
    profiles: Object.fromEntries(
      Object.entries(profiles).map(([id, cfg]) => [
        id,
        {
          baseUrl: cfg.baseUrl,
          model: cfg.model,
          ...(rememberKey.value ? { apiKey: cfg.apiKey } : {}),
        },
      ]),
    ),
  }
  saveBrowserData(AI_CONFIG_KEY, JSON.stringify(payload))
}

loadSavedConfig()

const currentProvider = computed(() => AI_PROVIDERS[activeProvider.value] || AI_PROVIDERS.gemini)
const activeProfile = computed(() => profiles[activeProvider.value])
const datalistId = computed(() => `ai-model-list-${activeProvider.value}`)
const rankedTotal = computed(() => store.ranklist.slice(1).reduce((sum, r) => sum + (r.urls?.length || 0), 0))

const modelChoices = computed(() => {
  const presets = currentProvider.value.modelPresets || []
  const remote = fetchedModels[activeProvider.value] || []
  return Array.from(new Set([...remote, ...presets]))
})

const resolvedEndpointHint = computed(() => {
  const base = activeProfile.value.baseUrl?.trim() || currentProvider.value.defaultBaseUrl
  if (!base) return ''
  try {
    if (currentProvider.value.protocol === 'gemini') {
      return normalizeGeminiEndpoint(base, activeProfile.value.model || currentProvider.value.defaultModel)
    }
    return normalizeOpenAiEndpoint(base)
  } catch {
    return ''
  }
})

watch(
  () => [activeProvider.value, styleId.value, rememberKey.value, JSON.stringify(profiles)],
  persistConfig,
)

function selectProvider(id) {
  if (!AI_PROVIDERS[id]) return
  activeProvider.value = id
  errorMsg.value = ''
  const cfg = profiles[id]
  const hasNeededBase = id !== 'custom' || Boolean(cfg.baseUrl?.trim())
  configExpanded.value = !(cfg.apiKey?.trim() && hasNeededBase)
}

function clearApiKey() {
  activeProfile.value.apiKey = ''
  persistConfig()
}

async function loadModels() {
  const base = activeProfile.value.baseUrl?.trim() || currentProvider.value.defaultBaseUrl
  if (!base) {
    errorMsg.value = '请先填写 OpenAI 格式 API 地址，再拉取模型列表'
    return
  }
  errorMsg.value = ''
  loadingModels.value = true
  try {
    const models = await fetchOpenAiModels({
      baseUrl: base,
      apiKey: activeProfile.value.apiKey,
    })
    if (!models.length) {
      showToast('接口未返回可用模型列表，可手动输入模型名', 'info')
      return
    }
    fetchedModels[activeProvider.value] = models
    if (!activeProfile.value.model?.trim()) {
      activeProfile.value.model = models[0]
    }
    showToast(`已拉取 ${models.length} 个模型`, 'success')
  } catch (err) {
    errorMsg.value = err?.message || '拉取模型列表失败，可直接手动填写模型名'
  } finally {
    loadingModels.value = false
  }
}

async function runGenerate() {
  if (generating.value) return
  errorMsg.value = ''
  abortController?.abort()
  abortController = new AbortController()
  generating.value = true
  try {
    const text = await generateAiRoast({
      provider: activeProvider.value,
      baseUrl: activeProfile.value.baseUrl,
      apiKey: activeProfile.value.apiKey,
      model: activeProfile.value.model,
      styleId: styleId.value,
      state: store,
      signal: abortController.signal,
    })
    draftText.value = text
    configExpanded.value = false
    showToast('AI 锐评已生成', 'success')
  } catch (err) {
    if (err?.name === 'AbortError') return
    const msg = err?.message || '生成失败'
    errorMsg.value = msg === 'Failed to fetch' ? '网络请求失败或目标接口未开启浏览器跨域（CORS），请检查接口地址' : msg
    configExpanded.value = true
  } finally {
    generating.value = false
  }
}

function cancelGenerate() {
  abortController?.abort()
  generating.value = false
}

function applyToBoard() {
  store.summaryNote = draftText.value.trim()
  persistConfig()
  showToast(store.summaryNote ? 'AI 锐评已写入榜单' : '已清空榜单锐评', 'success')
  emit('applied', store.summaryNote)
  dismiss()
}

function dismiss() {
  cancelGenerate()
  dialog.value?.close()
  emit('close')
}

onMounted(() => {
  dialog.value?.showModal()
  const cfg = activeProfile.value
  const hasBase = activeProvider.value !== 'custom' || Boolean(cfg.baseUrl?.trim())
  if (cfg.apiKey?.trim() && hasBase) {
    configExpanded.value = false
  }
})

onBeforeUnmount(() => {
  cancelGenerate()
  dialog.value?.close()
})
</script>

<style scoped>
:global(html:has(.ai-roast-dialog[open])) {
  overflow: hidden;
}

.ai-roast-dialog {
  box-sizing: border-box;
  width: min(680px, calc(100% - 28px));
  max-width: none;
  max-height: min(820px, calc(100dvh - 28px));
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: var(--ranking-radius, 18px);
  background: var(--ranking-panel, #f7f9fc);
  color: var(--ranking-ink, #192638);
  box-shadow: 0 24px 70px rgb(10 16 28 / 42%);
}

.ai-roast-dialog::backdrop {
  background: rgb(10 16 28 / 72%);
  backdrop-filter: blur(5px);
}

.ai-roast-dialog[open] {
  display: flex;
  flex-direction: column;
  max-height: min(820px, calc(100dvh - 28px));
}

.ai-roast-shell {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
  max-height: 100%;
  overflow: hidden;
}

.roast-header {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px 14px;
  border-bottom: 1px solid var(--ranking-line, #dce4eb);
  background: #ffffff;
}

.roast-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
}

.roast-header p {
  margin: 3px 0 0;
  color: #5b6b7f;
  font-size: 13px;
}

.close-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border: 0;
  border-radius: 8px;
  background: #eef2f6;
  color: #425268;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.close-btn:hover {
  background: #e3edf3;
}

.roast-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  padding: 16px 22px;
  display: grid;
  gap: 14px;
  align-content: start;
}

.provider-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 11px;
  background: #eef2f6;
}

.provider-tab {
  min-height: 36px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #475569;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.provider-tab.active {
  background: #ffffff;
  color: #19596d;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
}

.config-card {
  padding: 13px 15px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 12px;
  background: #ffffff;
  display: grid;
  gap: 10px;
}

.config-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
}

.config-toggle-btn,
.text-mini-btn {
  border: 0;
  padding: 2px 8px;
  border-radius: 6px;
  background: #eef7f8;
  color: #19596d;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.config-toggle-btn:hover,
.text-mini-btn:hover:not(:disabled) {
  background: #dff0f2;
}

.text-mini-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.config-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  color: #5b6b7f;
  font-size: 12px;
}

.warn-text {
  color: #b45309;
  font-weight: 700;
}

.config-fields {
  display: grid;
  gap: 11px;
}

.field-item {
  display: grid;
  gap: 5px;
}

.field-item span {
  color: #344054;
  font-size: 12px;
  font-weight: 700;
}

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.key-actions {
  display: flex;
  gap: 5px;
}

.field-item input {
  box-sizing: border-box;
  width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 9px;
  background: #f8fafc;
  color: #192638;
  font: inherit;
  font-size: 13px;
  outline: none;
}

.field-item input:focus {
  border-color: var(--ranking-accent, #236f86);
  background: #ffffff;
  box-shadow: 0 0 0 3px rgb(35 111 134 / 10%);
}

.endpoint-hint {
  color: #64748b !important;
  font-size: 11px !important;
  font-weight: 500 !important;
  overflow-wrap: anywhere;
}

.preset-model-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}

.mini-chip {
  min-height: 24px;
  padding: 0 9px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 999px;
  background: #f8fafc;
  color: #475569;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.mini-chip.active {
  border-color: var(--ranking-accent, #236f86);
  background: #e3f3f6;
  color: #19596d;
}

.config-footer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 4px;
}

.remember-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #425268;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.privacy-note {
  color: #64748b;
  font-size: 11px;
}

.style-section,
.result-section {
  display: grid;
  gap: 8px;
}

.section-label {
  color: #344054;
  font-size: 13px;
  font-weight: 800;
}

.style-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.style-card {
  display: grid;
  gap: 2px;
  padding: 9px 11px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 10px;
  background: #ffffff;
  color: #192638;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.14s ease, background-color 0.14s ease;
}

.style-card:hover {
  border-color: rgba(35, 111, 134, 0.35);
}

.style-card.active {
  border-color: var(--ranking-accent, #236f86);
  background: #eaf5f7;
}

.style-card strong {
  font-size: 13px;
  font-weight: 800;
}

.style-card span {
  color: #5b6b7f;
  font-size: 11px;
  line-height: 1.35;
}

.result-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.hint-banner,
.error-banner {
  padding: 9px 12px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 600;
}

.hint-banner {
  border: 1px dashed #cbd5e1;
  background: #ffffff;
  color: #64748b;
}

.error-banner {
  border: 1px solid #fecaca;
  background: #fff5f5;
  color: #991b1b;
}

.roast-textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 11px 12px;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 10px;
  background: #ffffff;
  color: #192638;
  font: inherit;
  font-size: 14px;
  line-height: 1.6;
  resize: vertical;
  outline: none;
}

.roast-textarea:focus {
  border-color: var(--ranking-accent, #236f86);
  box-shadow: 0 0 0 3px rgb(35 111 134 / 10%);
}

.textarea-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: #64748b;
  font-size: 11px;
}

.roast-footer {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 22px;
  border-top: 1px solid var(--ranking-line, #dce4eb);
  background: #ffffff;
}

.btn-primary,
.btn-soft {
  min-height: 38px;
  padding: 0 15px;
  border-radius: 9px;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.btn-sm {
  min-height: 32px;
  padding: 0 12px;
  font-size: 13px;
}

.btn-primary {
  border: 0;
  background: var(--ranking-accent, #236f86);
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--ranking-accent-hover, #19596d);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-soft {
  border: 1px solid var(--ranking-line, #dce4eb);
  background: #f8fafc;
  color: #192638;
}

.btn-soft:hover {
  background: #eef4f7;
}

@media (max-width: 560px) {
  .roast-header,
  .roast-body,
  .roast-footer {
    padding-inline: 14px;
  }

  .style-grid,
  .provider-tabs {
    grid-template-columns: 1fr;
  }
}
</style>
