<template>
  <div>
    <template v-if="mode === 'custom'">
      <button class="ui-btn diy-title" type="button" :aria-expanded="editing"
        aria-controls="grid-tags" @click="editing = !editing">
        展开或折叠标签列表
      </button>
      <div v-show="editing" id="grid-tags">
        <form class="diy-form" @submit.prevent="addTag">
          <input v-model="tagInput" type="text" aria-label="添加标签" placeholder="回车添加标签，点击标签移除">
        </form>
        <div class="tag-list">
          <button v-for="tag in tags" :key="tag" class="diy-block" type="button"
            :aria-label="'移除标签 ' + tag" @click="tags = tags.filter(item => item !== tag)">
            {{ tag }}
          </button>
        </div>
        <button class="ui-btn tag-done" type="button" @click="generateCustomGrid">生成格子</button>
      </div>
    </template>
    <div ref="canvasRoot" class="anime-grid-box"></div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import AnimeGrid from '@/utils/animeGrid.js'
import { storageAllowed } from '@/utils/browserStorage.js'

const props = defineProps({
  mode: { type: String, required: true },
})
const favorites = [
  '入坑作', '最喜欢', '看最多次', '最想安利',
  '最佳剧情', '最佳画面', '最佳配乐', '最佳配音',
  '最治愈', '最感动', '最虐心', '最被低估',
  '最过誉', '最离谱', '最讨厌',
]
const canvasRoot = ref(null)
const tags = ref([...favorites])
const tagInput = ref('')
const editing = ref(true)
let grid

function renderGrid(options) {
  grid?.closeOverlays()
  grid = new AnimeGrid({ el: canvasRoot.value, ...options, initialBangumis: grid?.bangumis, edited: grid?.edited })
}

function addTag() {
  const tag = tagInput.value.trim()
  if (!tag || tags.value.includes(tag)) return
  tags.value.push(tag)
  tagInput.value = ''
}

function generateCustomGrid() {
  const count = tags.value.length
  const columns = count === 4 || count === 8 ? 4
    : count <= 9 ? 3
    : count <= 16 && count !== 10 && count !== 15 ? 4 : 5
  const rows = Math.max(1, Math.ceil(count / columns))
  const labels = [...tags.value, ...Array(rows * columns - count).fill('空')]
  renderGrid({
    title: '动画个人喜好表',
    key: 'diy-animes-grid',
    types: labels,
    col: columns,
    row: rows,
    aninum: count,
    copyRight: '我的个人喜好动画表',
  })
  editing.value = false
}

onMounted(() => {
  if (props.mode === 'favorites') {
    renderGrid({
      title: '动画生涯个人喜好表',
      key: 'margiconch-animes-grid',
      types: favorites,
      col: 5,
      row: 3,
      aninum: 15,
    })
  }
  if (props.mode === 'top20') {
    renderGrid({
      title: '本年度最喜欢的20部动画',
      key: 'margiconch-animes-grid-ex',
      types: Array.from({ length: 20 }, (_, i) => String(i + 1)),
      col: 5,
      row: 4,
      aninum: 20,
      copyRight: '我的年度动画榜单',
    })
  }
})

watch(storageAllowed, allowed => {
  if (allowed) grid?.resumeStorage()
})

onDeactivated(() => grid?.closeOverlays())
onBeforeUnmount(() => grid?.closeOverlays())
</script>
