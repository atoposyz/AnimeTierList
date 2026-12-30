<template>
  <div class="image-rank-row">
    <div
      class="rank-badge"
      :style="{
        backgroundColor: store.ranklist[index].color,
        color: contrastColor,
      }"
    >
      <div
        ref="nameEditor"
        class="rank-name"
        contenteditable="plaintext-only"
        role="textbox"
        aria-label="分级名称"
        aria-multiline="true"
        spellcheck="false"
        @input="onNameInput"
        @compositionstart="composingName = true"
        @compositionend="finishComposition"
        @blur="finishNameEdit"
      ></div>
      <span v-if="itemCount > 0" class="tier-count" aria-hidden="true">{{ itemCount }}</span>
    </div>

    <ImageListZone
      class="image-list"
      :index="index"
      :key="index"
      @change-event="emit_change_event"
      @inspect-poster="$emit('inspect-poster', $event)"
    />

    <div class="row-controls">
      <button
        type="button"
        class="row-ctrl-btn"
        :disabled="index <= 1"
        title="上移一行"
        aria-label="上移一行"
        @click="store.moveUp(index)"
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>
      <button
        type="button"
        class="row-ctrl-btn settings"
        title="编辑当前分级"
        aria-label="编辑当前分级"
        @click="opensettingbox(index)"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="17" height="17" fill="currentColor">
          <path d="M12 1L21.5 6.5V17.5L12 23L2.5 17.5V6.5L12 1ZM12 3.311L4.5 7.65311V16.3469L12 20.689L19.5 16.3469V7.65311L12 3.311ZM12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12C16 14.2091 14.2091 16 12 16ZM12 14C13.1046 14 14 13.1046 14 12C14 10.8954 13.1046 10 12 10C10.8954 10 10 10.8954 10 12C10 13.1046 10.8954 14 12 14Z"></path>
        </svg>
      </button>
      <button
        type="button"
        class="row-ctrl-btn"
        :disabled="index >= store.ranklist.length - 1"
        title="下移一行"
        aria-label="下移一行"
        @click="store.moveDown(index)"
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </div>
  </div>
</template>

<script>
import ImageListZone from './ImageListZone.vue';
import { getContrastTextColor, store } from '@/utils/store.js';

export default {
  components: {
    ImageListZone,
  },
  props: ['index'],
  emits: ['change-event', 'opensettingbox', 'inspect-poster'],
  data() {
    return {
      store,
      composingName: false,
    };
  },
  computed: {
    rankName() {
      return this.store.ranklist[this.index]?.name || '';
    },
    itemCount() {
      return this.store.ranklist[this.index]?.urls?.length || 0;
    },
    contrastColor() {
      return getContrastTextColor(this.store.ranklist[this.index]?.color);
    },
  },
  watch: {
    rankName() {
      if (document.activeElement !== this.$refs.nameEditor) this.syncName();
    },
  },
  mounted() {
    this.syncName();
  },
  methods: {
    emit_change_event(data) {
      this.$emit('change-event', data);
    },
    opensettingbox(index) {
      this.$emit('opensettingbox', index);
    },
    syncName() {
      const editor = this.$refs.nameEditor;
      if (editor && editor.innerText !== this.rankName) editor.textContent = this.rankName;
    },
    onNameInput(event) {
      if (this.composingName || event.isComposing) return;
      const rank = this.store.ranklist[this.index];
      if (rank) rank.name = event.currentTarget.innerText.trim();
    },
    finishComposition(event) {
      this.composingName = false;
      this.onNameInput(event);
    },
    finishNameEdit(event) {
      this.finishComposition(event);
      this.syncName();
    },
  },
};
</script>

<style scoped>
.image-rank-row {
  display: grid;
  grid-template-columns: 112px minmax(260px, 1fr) 32px;
  gap: 6px;
  min-height: 112px;
  margin-bottom: 3px;
  padding: 4px 5px;
  border: 1px solid rgba(31, 41, 55, 0.08);
  border-radius: 9px;
  background: #fbfcfd;
  box-shadow: 0 2px 8px rgba(31, 41, 55, 0.04);
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.image-rank-row:hover {
  border-color: rgba(35, 111, 134, 0.18);
  box-shadow: 0 6px 16px rgba(31, 41, 55, 0.06);
}

.image-rank-row:nth-child(even) {
  background: #f6f9fb;
}

.rank-badge {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 102px;
  border-radius: 7px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.36);
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}

.rank-badge:focus-within {
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, 0.72),
    0 6px 16px rgba(31, 41, 55, 0.12);
}

.rank-name {
  width: 100%;
  padding: 10px 10px 14px;
  font-size: 18px;
  font-weight: 900;
  line-height: 1.24;
  text-align: center;
  word-break: break-word;
  outline: none;
}

.tier-count {
  position: absolute;
  right: 6px;
  bottom: 5px;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.18);
  color: inherit;
  font-size: 11px;
  font-weight: 800;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

.image-list {
  min-width: 0;
}

.row-controls {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-self: stretch;
  justify-content: space-between;
}

.row-ctrl-btn {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  min-height: 28px;
  padding: 0;
  border: 1px solid rgba(31, 41, 55, 0.08);
  border-radius: 7px;
  background: #ffffff;
  color: #667085;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;
}

.row-ctrl-btn:hover:not(:disabled) {
  color: var(--ranking-accent);
  background: #eef7f8;
  border-color: rgba(35, 111, 134, 0.24);
}

.row-ctrl-btn:disabled {
  opacity: 0.32;
  cursor: not-allowed;
}

@media (max-width: 680px) {
  .image-rank-row {
    grid-template-columns: 70px minmax(0, 1fr) 28px;
    gap: 4px;
    padding: 3px 4px;
    margin-bottom: 3px;
  }

  .rank-name {
    font-size: 15px;
    padding: 8px 6px 12px;
  }

  .row-ctrl-btn {
    width: 28px;
  }
}
</style>
