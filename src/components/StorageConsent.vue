<template>
  <dialog ref="dialog" class="storage-dialog" aria-labelledby="storage-title"
    aria-describedby="storage-description" @cancel.prevent="closeStorageSettings">
    <h2 id="storage-title">允许在浏览器中保存？</h2>
    <p id="storage-description">
      允许后，动画分组和格子会自动保存在这台设备的浏览器中，搜索结果也会缓存。
      选择不允许时，新的编辑和搜索结果只在当前页面使用。
    </p>
    <p class="storage-note">浏览器会记住你的选择。你可以随时在页脚的「存储设置」中修改。</p>
    <div class="storage-actions">
      <button type="button" autofocus @click="chooseStorage(false)">不允许</button>
      <button type="button" class="allow-button" @click="chooseStorage(true)">允许保存</button>
    </div>
  </dialog>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { chooseStorage, closeStorageSettings } from '@/utils/browserStorage.js'

const dialog = ref(null)
onMounted(() => dialog.value.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>

<style scoped>
.storage-dialog {
  width: min(440px, calc(100% - 32px));
  max-width: none;
  max-height: calc(100dvh - 32px);
  padding: 24px;
  border: 1px solid var(--ranking-line);
  border-radius: var(--ranking-radius);
  background: #fff;
  color: var(--ranking-ink);
  box-shadow: 0 24px 70px rgb(10 16 28 / 40%);
}

.storage-dialog::backdrop {
  background: rgb(10 16 28 / 68%);
}

.storage-dialog h2 {
  margin: 0 0 10px;
  font-size: 22px;
  font-weight: 800;
  line-height: 1.3;
}

.storage-dialog p {
  margin: 0 0 12px;
}

.storage-note {
  color: #526278;
  font-size: 13px;
}

.storage-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;
}

.storage-actions button {
  min-height: 42px;
  padding: 0 12px;
  border: 1px solid var(--ranking-line);
  border-radius: 8px;
  background: #fff;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.storage-actions .allow-button {
  border-color: var(--ranking-accent);
  background: var(--ranking-accent);
  color: #fff;
}
</style>
