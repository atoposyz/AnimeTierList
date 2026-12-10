<template>
  <main class="ranking-shell ranking-surface grid-workspace">
    <nav class="ranking-tabs" aria-label="格子模式">
      <RouterLink :to="{ name: 'favorites' }">个人喜好</RouterLink>
      <RouterLink :to="{ name: 'top20' }">年度 Top 20</RouterLink>
      <RouterLink :to="{ name: 'custom' }">自定义</RouterLink>
    </nav>
    <RouterView v-slot="{ Component, route }">
      <KeepAlive>
        <component :is="Component" :key="route.name" />
      </KeepAlive>
    </RouterView>
  </main>
</template>

<script setup>
import '@/assets/anime-grid.css'
</script>
