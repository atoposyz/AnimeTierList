<template>
    <div class="image-list-wrapper" :class="{ 'is-empty': !posters.length && index > 0 }">
        <draggable
            v-model="store.ranklist[index].urls"
            :key="index"
            :item-key="posterKey"
            :animation="180"
            ghost-class="poster-ghost"
            chosen-class="poster-chosen"
            :disabled="selectable"
            class="image-list"
            :class="{ 'is-compact': store.compactMode }"
            group="anime"
            @start="onDragStart"
            @end="onDragEnd"
            @change="on_drag_end"
        >
            <template #item="{ element, index: itemIndex }">
                <component
                    :is="selectable ? 'button' : 'div'"
                    class="image-item"
                    :class="{
                        'is-selectable': selectable,
                        'is-compact': store.compactMode,
                        'has-title': store.showTitles,
                        'is-filtered-out': isFilteredOut(element),
                    }"
                    :type="selectable ? 'button' : undefined"
                    :data-title="element.title || ''"
                    :data-note="element.note || ''"
                    :aria-label="selectable ? '第 ' + (itemIndex + 1) + ' 张待排序海报' : undefined"
                    :aria-pressed="selectable ? selectedPosters.has(element) : undefined"
                    @pointerenter="onPosterEnter(element, $event)"
                    @pointermove="onPosterMove(element, $event)"
                    @pointerleave="onPosterLeave(element)"
                    @pointerdown="onPosterLeave(element)"
                    @focus="loadPosterTitle(element)"
                    @click="handlePosterClick(element, itemIndex)"
                >
                    <div class="poster-media">
                        <img
                            :src="upgradeAnimeCover(element.src)"
                            :alt="selectable ? '' : element.title || '动画海报'"
                            crossorigin="anonymous"
                            loading="lazy"
                            :draggable="selectable ? 'false' : undefined"
                            @error="restoreCover($event, element.src)"
                        >
                        <span v-if="!selectable && element.note" class="poster-note-badge" title="含短评" aria-hidden="true">评</span>
                        <div v-if="!selectable" class="poster-quick-actions">
                            <button
                                v-if="index > 0"
                                type="button"
                                class="poster-micro-btn"
                                title="退回待排序区"
                                aria-label="退回待排序区"
                                @pointerdown.stop
                                @click.stop="returnToPool(itemIndex)"
                            >↩</button>
                            <button
                                type="button"
                                class="poster-micro-btn danger"
                                title="移除动画"
                                aria-label="移除动画"
                                @pointerdown.stop
                                @click.stop="removeItem(itemIndex)"
                            >×</button>
                        </div>
                        <span v-if="selectable" class="selection-marker" aria-hidden="true">✓</span>
                    </div>
                    <span
                        v-if="store.showTitles && element.title"
                        class="poster-label"
                        :class="'is-title-' + getPosterLabelSize(element.title)"
                    >{{ element.title }}</span>
                </component>
            </template>
        </draggable>
    </div>
</template>

<script>
import draggable from 'vuedraggable';
import { store } from '@/utils/store.js';
import { animeCoverSubjectId, fetchAnimeTitle, upgradeAnimeCover } from '@/utils/animeApi.js';
import {
    hidePosterTooltip,
    showPosterTooltip,
    updatePosterTooltipPosition,
    updatePosterTooltipText,
} from '@/utils/posterTooltip.js';
import { getPosterLabelSize } from '@/utils/posterTitle.js';
import { showToast } from '@/utils/toast.js';

const posterKeys = new WeakMap();
let nextPosterKey = 0;

export default {
    components: {
        draggable,
    },
    props: {
        index: { type: Number, required: true },
        selectable: Boolean,
        selectedPosters: Set,
        filterQuery: { type: String, default: '' },
    },
    emits: ['change-event', 'toggle-selection', 'inspect-poster'],
    data() {
        return {
            store,
            isDragging: false,
            justDragged: false,
            dragCooldownTimer: null,
        };
    },
    computed: {
        posters() {
            return this.store.ranklist[this.index]?.urls || [];
        },
    },
    watch: {
        'store.showTitles'(visible) {
            if (visible) this.preloadTitles();
        },
        posters: {
            handler() {
                if (this.store.showTitles) this.preloadTitles();
            },
            deep: false,
        },
    },
    mounted() {
        if (this.store.showTitles) this.preloadTitles();
    },
    beforeUnmount() {
        clearTimeout(this.dragCooldownTimer);
        hidePosterTooltip();
    },
    methods: {
        upgradeAnimeCover,
        getPosterLabelSize,
        isFilteredOut(poster) {
            const term = (this.filterQuery || '').trim().toLowerCase();
            if (!term) return false;
            const title = (poster?.title || '').toLowerCase();
            const note = (poster?.note || '').toLowerCase();
            return !title.includes(term) && !note.includes(term);
        },
        onDragStart() {
            this.isDragging = true;
            this.justDragged = false;
            clearTimeout(this.dragCooldownTimer);
            hidePosterTooltip();
        },
        onDragEnd() {
            this.isDragging = false;
            this.justDragged = true;
            clearTimeout(this.dragCooldownTimer);
            this.dragCooldownTimer = setTimeout(() => {
                this.justDragged = false;
            }, 160);
        },
        handlePosterClick(poster, itemIndex) {
            if (this.selectable) {
                this.$emit('toggle-selection', poster);
                return;
            }
            if (this.isDragging || this.justDragged) return;
            hidePosterTooltip(poster);
            this.$emit('inspect-poster', { rowIndex: this.index, posterIndex: itemIndex });
        },
        returnToPool(itemIndex) {
            const ok = store.movePoster(this.index, itemIndex, 0);
            if (ok) {
                hidePosterTooltip();
                showToast('已退回待排序区', 'info');
            }
        },
        removeItem(itemIndex) {
            const removed = store.removePoster(this.index, itemIndex);
            if (removed) {
                hidePosterTooltip();
                showToast(`已移除「${removed.title || '动画海报'}」`, 'info');
            }
        },
        onPosterEnter(poster, event) {
            if (event.pointerType === 'touch' || this.isDragging) return;
            showPosterTooltip(poster, poster.title, event.clientX, event.clientY, poster.note);
            if (!poster.title) this.loadPosterTitle(poster);
        },
        onPosterMove(poster, event) {
            if (event.pointerType === 'touch' || this.isDragging) return;
            updatePosterTooltipPosition(poster, poster.title, event.clientX, event.clientY, poster.note);
        },
        onPosterLeave(poster) {
            hidePosterTooltip(poster);
        },
        preloadTitles() {
            for (const poster of this.posters) {
                if (!poster.title) this.loadPosterTitle(poster);
            }
        },
        async loadPosterTitle(poster) {
            if (poster.title) return;
            const id = animeCoverSubjectId(poster.src);
            if (!id) return;
            try {
                const title = await fetchAnimeTitle(id);
                if (title && !poster.title) {
                    poster.title = title;
                    updatePosterTooltipText(poster, title);
                }
            } catch {
                // A failed title lookup should not affect the poster or sorting.
            }
        },
        restoreCover(event, source) {
            const image = event.currentTarget;
            if (source && image.getAttribute('src') !== source) image.src = source;
        },
        posterKey(poster) {
            if (!posterKeys.has(poster)) posterKeys.set(poster, ++nextPosterKey);
            return posterKeys.get(poster);
        },
        emit_change_event(data) {
            this.$emit('change-event', data);
        },
        on_drag_end(data) {
            this.emit_change_event(data);
        },
    },
};
</script>

<style scoped>
.image-list-wrapper {
    position: relative;
    min-width: 0;
    width: 100%;
    display: flex;
    align-items: stretch;
}

.image-list {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    align-content: flex-start;
    gap: 5px 5px;
    width: 100%;
    min-height: 102px;
    padding: 1px 0;
    border-radius: 8px;
    transition: background-color 0.18s ease, border-color 0.18s ease;
}

.image-list.is-compact {
    gap: 4px 4px;
    min-height: 86px;
}

.image-list:empty {
    border: 1.5px dashed rgba(35, 111, 134, 0.18);
    background: repeating-linear-gradient(
        -45deg,
        rgba(35, 111, 134, 0.025),
        rgba(35, 111, 134, 0.025) 8px,
        rgba(35, 111, 134, 0.05) 8px,
        rgba(35, 111, 134, 0.05) 16px
    );
}

.empty-row-hint {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: rgba(83, 100, 123, 0.56);
    font-size: 13px;
    font-weight: 600;
    pointer-events: none;
    user-select: none;
}

.image-item {
    position: relative;
    width: 110px;
    height: 154px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 8px;
    background: #e5e7eb;
    box-shadow: 0 4px 12px rgba(25, 38, 56, 0.12);
    cursor: grab;
    transition: box-shadow 0.18s ease, transform 0.18s ease, opacity 0.18s ease;
}

.image-item.is-compact {
    width: 88px;
    height: 122px;
    border-radius: 7px;
}

.poster-media {
    position: relative;
    width: 100%;
    height: 100%;
    flex: none;
    overflow: hidden;
    background: #e5e7eb;
}

.image-item.has-title {
    width: 118px;
    height: auto;
    background: #ffffff;
    border: 1px solid rgba(31, 41, 55, 0.1);
}

.image-item.has-title .poster-media {
    height: 164px;
}

.image-item.has-title.is-compact {
    width: 96px;
    height: auto;
}

.image-item.has-title.is-compact .poster-media {
    height: 134px;
}

.image-item:hover {
    box-shadow: 0 10px 22px rgba(25, 38, 56, 0.18);
    transform: translateY(-2px);
}

.image-item:active {
    cursor: grabbing;
}

.image-item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.poster-label {
    display: block;
    width: 100%;
    padding: 5px 5px 6px;
    background: #ffffff;
    color: #192638;
    font-weight: 700;
    text-align: center;
    word-break: break-word;
    overflow-wrap: anywhere;
    text-wrap: balance;
    pointer-events: none;
}

.poster-label.is-title-lg {
    font-size: 11px;
    line-height: 1.28;
}

.poster-label.is-title-md {
    font-size: 10px;
    line-height: 1.24;
}

.poster-label.is-title-sm {
    font-size: 9.5px;
    line-height: 1.2;
}

.poster-label.is-title-xs {
    font-size: 9px;
    line-height: 1.18;
    padding: 4px 4px 5px;
}

.image-item.is-compact .poster-label {
    padding: 4px 4px 5px;
}

.image-item.is-compact .poster-label.is-title-lg {
    font-size: 10px;
}

.image-item.is-compact .poster-label.is-title-md {
    font-size: 9.5px;
}

.image-item.is-compact .poster-label.is-title-sm {
    font-size: 9px;
}

.image-item.is-compact .poster-label.is-title-xs {
    font-size: 8.5px;
}

:deep(.poster-ghost) {
    opacity: 0.35;
    transform: scale(0.95);
    outline: 2px dashed var(--ranking-accent);
    outline-offset: 1px;
}

:deep(.poster-chosen) {
    box-shadow: 0 14px 28px rgba(25, 38, 56, 0.25);
}

.image-item.is-selectable {
    padding: 0;
    border: 0;
    cursor: pointer;
}

.image-item.is-selectable[aria-pressed="true"] {
    outline: 2.5px solid var(--ranking-accent);
    outline-offset: 2px;
}

.selection-marker {
    position: absolute;
    top: 5px;
    right: 5px;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 1.5px solid #fff;
    border-radius: 50%;
    background: rgb(25 38 56 / 72%);
    color: transparent;
    font-size: 13px;
    font-weight: 800;
    transition: background-color 0.15s ease, color 0.15s ease;
}

[aria-pressed="true"] .selection-marker {
    background: var(--ranking-accent);
    color: #fff;
}

.image-item.is-filtered-out {
    display: none !important;
}

.poster-note-badge {
    position: absolute;
    left: 4px;
    top: 4px;
    display: inline-grid;
    place-items: center;
    padding: 1px 5px;
    border-radius: 5px;
    background: rgba(15, 23, 42, 0.78);
    color: #fde68a;
    font-size: 10px;
    font-weight: 800;
    line-height: 1.35;
    pointer-events: none;
}

.poster-quick-actions {
    position: absolute;
    top: 4px;
    right: 4px;
    display: flex;
    gap: 3px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
}

.image-item:hover .poster-quick-actions,
.image-item:focus-within .poster-quick-actions {
    opacity: 1;
    pointer-events: auto;
}

.poster-micro-btn {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 1px solid rgba(255, 255, 255, 0.35);
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.84);
    color: #ffffff;
    font-size: 12px;
    font-weight: 800;
    line-height: 1;
    cursor: pointer;
    transition: background-color 0.14s ease, transform 0.14s ease;
}

.poster-micro-btn:hover {
    background: #236f86;
    transform: scale(1.06);
}

.poster-micro-btn.danger:hover {
    background: #dc2626;
}

@media (pointer: coarse) {
    .poster-quick-actions {
        display: none;
    }
}

@media (max-width: 680px) {
    .image-item {
        width: 82px;
        height: 114px;
    }

    .image-item.is-compact {
        width: 68px;
        height: 94px;
    }

    .image-item.has-title {
        width: 92px;
        height: auto;
    }

    .image-item.has-title .poster-media {
        height: 128px;
    }

    .image-item.has-title.is-compact {
        width: 76px;
        height: auto;
    }

    .image-item.has-title.is-compact .poster-media {
        height: 106px;
    }
}
</style>
