<template>
  <div class="sortable-image-list" :class="{ 'is-editing': editing }">
    <ImageListZone
      ref="imageListZone"
      class="pool-list"
      :index="0"
      :selectable="editing"
      :selected-posters="selectedPosters"
      :filter-query="filterQuery"
      @toggle-selection="$emit('toggle-selection', $event)"
      @inspect-poster="$emit('inspect-poster', $event)"
      @change-event="emit_change_event"
    />
    <button v-if="!editing" type="button" class="add-image" @click="addImage" aria-label="添加动画">
      <span class="add-plus">+</span>
      <span class="add-label">添加动画</span>
    </button>
  </div>
</template>

<script>
import ImageListZone from './ImageListZone.vue';

export default {
  components: {
    ImageListZone,
  },
  props: {
    editing: Boolean,
    selectedPosters: Set,
    filterQuery: { type: String, default: '' },
  },
  emits: ['change-event', 'opensearchbox', 'toggle-selection', 'inspect-poster'],
  methods: {
    emit_change_event(data) {
      this.$emit('change-event', data);
    },
    addImage() {
      this.$emit('opensearchbox');
    },
  },
};
</script>

<style scoped>
.sortable-image-list {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) 104px;
  gap: 10px;
  min-height: 128px;
}

.pool-list {
  min-width: 0;
}

.sortable-image-list.is-editing {
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
}

.add-image {
  width: 104px;
  min-height: 128px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 2px dashed rgba(35, 111, 134, 0.3);
  border-radius: 10px;
  background: #f2fafb;
  color: #236f86;
  cursor: pointer;
  transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease, border-color 0.16s ease;
}

.add-plus {
  font-size: 32px;
  font-weight: 500;
  line-height: 1;
}

.add-label {
  font-size: 12px;
  font-weight: 700;
}

.add-image:hover {
  transform: translateY(-2px);
  border-color: var(--ranking-accent);
  background: #e3f4f6;
  box-shadow: 0 10px 22px rgba(35, 111, 134, 0.14);
}

@media (max-width: 680px) {
  .sortable-image-list {
    grid-template-columns: minmax(220px, 1fr) 82px;
    min-height: 100px;
  }

  .add-image {
    width: 82px;
    min-height: 100px;
  }
}
</style>
