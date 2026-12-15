<template>
  <div class="app-root">
    <RankingBackdrop :first-row="route.meta.grid ? 1 : 0" :mode="backdropMode" />
    <header class="ranking-shell ranking-hero">
      <div class="hero-top-bar">
        <nav class="ranking-nav" aria-label="动画排行工具">
          <RouterLink :to="{ name: 'tier' }">
            <ToolIcon name="tier" :size="18" />
            <span>动画分组</span>
          </RouterLink>
          <RouterLink :to="{ name: lastGridMode }" aria-current-value="location">
            <ToolIcon name="grid" :size="18" />
            <span>动画格子</span>
          </RouterLink>
        </nav>

        <div class="hero-top-actions">
          <button
            type="button"
            class="bg-mode-btn"
            title="查看使用技巧与快捷键"
            @click="helpOpen = true"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>使用技巧</span>
          </button>

          <button
            type="button"
            class="bg-mode-btn"
            :title="'切换背景：' + backdropModeLabel"
            @click="cycleBackdropMode"
          >
            <svg v-if="backdropMode === 'dynamic'" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            <svg v-else-if="backdropMode === 'static'" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
            <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
            </svg>
            <span>{{ backdropModeLabel }}</span>
          </button>
        </div>
      </div>
      <div class="ranking-hero-content">
        <div class="hero-title-group">
          <span class="hero-icon-badge" aria-hidden="true">
            <ToolIcon :name="route.meta.grid ? 'grid' : 'tier'" :size="28" />
          </span>
          <h1>{{ route.meta.title }}</h1>
        </div>
        <div v-if="!route.meta.grid" class="header-stats">
          <span class="stat-pill">
            <strong>{{ rankedCount }}</strong>
            <span>已分级</span>
          </span>
          <span class="stat-pill">
            <strong>{{ waitingCount }}</strong>
            <span>待排序</span>
          </span>
          <span class="stat-pill">
            <strong>{{ tierCount }}</strong>
            <span>档位</span>
          </span>
        </div>
      </div>
    </header>

    <RouterView v-slot="{ Component }">
      <KeepAlive>
        <component :is="Component" />
      </KeepAlive>
    </RouterView>

    <AppFooter @storage-settings="openStorageSettings" />
    <HelpGuideModal v-if="helpOpen" @close="helpOpen = false" />
    <StorageConsent v-if="storageSettingsOpen" />
    <ToastContainer />
    <PosterTooltip />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppFooter from './components/Footer.vue'
import HelpGuideModal from './components/HelpGuideModal.vue'
import PosterTooltip from './components/PosterTooltip.vue'
import RankingBackdrop from './components/RankingBackdrop.vue'
import StorageConsent from './components/StorageConsent.vue'
import ToastContainer from './components/ToastContainer.vue'
import ToolIcon from './components/ToolIcon.vue'
import { openStorageSettings, readBrowserData, saveBrowserData, storageAllowed, storageSettingsOpen } from './utils/browserStorage.js'
import { store } from './utils/store.js'
import { useTierStorage } from './utils/tierStorage.js'

useTierStorage()

const backdropModes = [
  { id: 'dynamic', label: '动态背景' },
  { id: 'static', label: '静态背景' },
  { id: 'minimal', label: '纯净背景' },
]
const backdropModeKey = 'animetierlist:bg-mode:v1'

function loadBackdropMode() {
  const saved = readBrowserData(backdropModeKey)
  return backdropModes.some(m => m.id === saved) ? saved : 'dynamic'
}

const backdropMode = ref(loadBackdropMode())
const backdropModeLabel = computed(() => backdropModes.find(m => m.id === backdropMode.value)?.label || '动态背景')

function cycleBackdropMode() {
  const idx = backdropModes.findIndex(m => m.id === backdropMode.value)
  const next = backdropModes[(idx + 1) % backdropModes.length].id
  backdropMode.value = next
  saveBrowserData(backdropModeKey, next)
}

watch(storageAllowed, allowed => {
  if (allowed) {
    const saved = readBrowserData(backdropModeKey)
    if (backdropModes.some(m => m.id === saved)) backdropMode.value = saved
  }
})

const route = useRoute()
const helpOpen = ref(false)
const lastGridMode = ref('favorites')
watch(() => route.name, name => {
  if (route.meta.grid) lastGridMode.value = name
}, { immediate: true })

const rankedCount = computed(() => store.ranklist.slice(1).reduce((sum, item) => sum + (item.urls?.length || 0), 0))
const waitingCount = computed(() => store.ranklist[0]?.urls?.length || 0)
const tierCount = computed(() => Math.max(0, store.ranklist.length - 1))
</script>

<style scoped>
.app-root {
  min-height: 100vh;
  padding-bottom: 32px;
}

.hero-top-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.hero-top-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.hero-title-group {
  display: flex;
  align-items: center;
  gap: 14px;
}

.hero-icon-badge {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: 14px;
  border: 1px solid rgb(255 255 255 / 24%);
  background: rgb(15 24 39 / 76%);
  backdrop-filter: blur(12px);
  color: #f8fafc;
  box-shadow:
    0 10px 26px rgb(6 10 18 / 32%),
    inset 0 1px 0 rgb(255 255 255 / 18%);
}

.bg-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 13px;
  border: 1px solid rgb(255 255 255 / 22%);
  border-radius: 12px;
  background: rgb(15 24 39 / 76%);
  backdrop-filter: blur(12px);
  color: #dde7f3;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 8px 24px rgb(6 10 18 / 24%);
  transition: color 0.16s ease, background 0.16s ease, border-color 0.16s ease;
}

.bg-mode-btn:hover {
  color: #ffffff;
  background: rgb(30 45 68 / 88%);
  border-color: rgb(255 255 255 / 36%);
}

.header-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 13px;
  border: 1px solid rgb(255 255 255 / 22%);
  border-radius: 999px;
  background: rgb(15 24 39 / 82%);
  backdrop-filter: blur(10px);
  color: #dbeafe;
  font-size: 13px;
  font-weight: 600;
}

.stat-pill strong {
  color: #ffffff;
  font-size: 15px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
</style>
