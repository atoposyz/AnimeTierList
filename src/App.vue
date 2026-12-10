<template>
  <div class="app-root">
    <RankingBackdrop :first-row="route.meta.grid ? 1 : 0" />
    <header class="ranking-shell ranking-hero">
      <nav class="ranking-nav" aria-label="动画排行工具">
        <RouterLink :to="{ name: 'tier' }">动画分组</RouterLink>
        <RouterLink :to="{ name: lastGridMode }" aria-current-value="location">动画格子</RouterLink>
      </nav>
      <div class="ranking-hero-content">
        <div>
          <h1>{{ route.meta.title }}</h1>
          <p>{{ route.meta.description }}</p>
        </div>
        <div v-if="!route.meta.grid" class="header-stats">
          <span>{{ rankedCount }} 已分级</span>
          <span>{{ waitingCount }} 待排序</span>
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
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppFooter from './components/Footer.vue'
import RankingBackdrop from './components/RankingBackdrop.vue'
import StorageConsent from './components/StorageConsent.vue'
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
</script>

<style scoped>
.app-root {
  min-height: 100vh;
  padding-bottom: 32px;
}

.header-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.header-stats span {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid rgb(255 255 255 / 24%);
  border-radius: 999px;
  background: rgb(15 24 39 / 92%);
  color: #eff6ff;
  font-size: 13px;
  font-weight: 700;
}
</style>
