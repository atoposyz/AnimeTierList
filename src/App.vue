<template>
  <div class="app-root">
    <RankingBackdrop :first-row="route.meta.grid ? 1 : 0" />
    <header class="ranking-shell ranking-hero">
      <nav class="ranking-nav" aria-label="动画排行工具">
        <RouterLink :to="{ name: 'tier' }">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="4" rx="1" />
            <rect x="3" y="10" width="18" height="4" rx="1" />
            <rect x="3" y="16" width="18" height="4" rx="1" />
          </svg>
          <span>动画分组</span>
        </RouterLink>
        <RouterLink :to="{ name: lastGridMode }" aria-current-value="location">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
          <span>动画格子</span>
        </RouterLink>
      </nav>
      <div class="ranking-hero-content">
        <div>
          <h1>{{ route.meta.title }}</h1>
          <p>{{ route.meta.description }}</p>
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
    <StorageConsent v-if="storageSettingsOpen" />
    <ToastContainer />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppFooter from './components/Footer.vue'
import RankingBackdrop from './components/RankingBackdrop.vue'
import StorageConsent from './components/StorageConsent.vue'
import ToastContainer from './components/ToastContainer.vue'
import { openStorageSettings, storageSettingsOpen } from './utils/browserStorage.js'
import { store } from './utils/store.js'
import { useTierStorage } from './utils/tierStorage.js'

useTierStorage()

const route = useRoute()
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
