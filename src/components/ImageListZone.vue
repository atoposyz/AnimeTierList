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
            @change="on_drag_end"
        >
            <template #item="{ element, index: itemIndex }">
                <component
                    :is="selectable ? 'button' : 'div'"
                    class="image-item"
                    :class="{ 'is-selectable': selectable, 'is-compact': store.compactMode }"
                    :type="selectable ? 'button' : undefined"
                    :aria-label="selectable ? '第 ' + (itemIndex + 1) + ' 张待排序海报' : undefined"
                    :aria-pressed="selectable ? selectedPosters.has(element) : undefined"
                    @pointerenter="onPosterEnter(element, $event)"
                    @pointermove="onPosterMove(element, $event)"
                    @pointerleave="onPosterLeave(element)"
                    @pointerdown="onPosterLeave(element)"
                    @focus="loadPosterTitle(element)"
                    @click="selectable && $emit('toggle-selection', element)"
                >
                    <img
                        :src="upgradeAnimeCover(element.src)"
                        :alt="selectable ? '' : element.title || '动画海报'"
                        crossorigin="anonymous"
                        loading="lazy"
                        :draggable="selectable ? 'false' : undefined"
                        @error="restoreCover($event, element.src)"
                    >
                    <span v-if="store.showTitles && element.title" class="poster-label">{{ element.title }}</span>
                    <span v-if="selectable" class="selection-marker" aria-hidden="true">✓</span>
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
    },
    emits: ['change-event', 'toggle-selection'],
    data() {
        return {
            store,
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
        hidePosterTooltip();
    },
    methods: {
        upgradeAnimeCover,
        onPosterEnter(poster, event) {
            if (event.pointerType === 'touch') return;
            showPosterTooltip(poster, poster.title, event.clientX, event.clientY);
            if (!poster.title) this.loadPosterTitle(poster);
        },
        onPosterMove(poster, event) {
            if (event.pointerType === 'touch') return;
            updatePosterTooltipPosition(poster, poster.title, event.clientX, event.clientY);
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
    align-content: flex-start;
    gap: 8px 6px;
    width: 100%;
    min-height: 96px;
    padding: 2px 0;
    border-radius: 8px;
    transition: background-color 0.18s ease, border-color 0.18s ease;
}

.image-list.is-compact {
    gap: 6px 5px;
    min-height: 82px;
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
    width: 92px;
    height: 128px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: 8px;
    background: #e5e7eb;
    box-shadow: 0 4px 12px rgba(25, 38, 56, 0.12);
    cursor: grab;
    transition: box-shadow 0.18s ease, transform 0.18s ease, opacity 0.18s ease;
}

.image-item.is-compact {
    width: 74px;
    height: 104px;
    border-radius: 7px;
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
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 16px 5px 4px;
    background: linear-gradient(180deg, transparent 0%, rgba(12, 18, 28, 0.86) 65%);
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.25;
    text-align: center;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.7);
    pointer-events: none;
}

.image-item.is-compact .poster-label {
    font-size: 10px;
    padding: 12px 4px 3px;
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

@media (max-width: 680px) {
    .image-item {
        width: 72px;
        height: 100px;
    }

    .image-item.is-compact {
        width: 60px;
        height: 84px;
    }
}
</style>
