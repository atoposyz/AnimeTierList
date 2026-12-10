<template>
    <draggable v-model="store.ranklist[index].urls" :key="index" :item-key="posterKey"
        :options="{ animation: 200 }" :disabled="selectable" class="image-list" group="anime" @change="on_drag_end">
        <template #item="{ element, index: itemIndex }">
            <component :is="selectable ? 'button' : 'div'" class="image-item"
                :class="{ 'is-selectable': selectable }" :type="selectable ? 'button' : undefined"
                :aria-label="selectable ? '第 ' + (itemIndex + 1) + ' 张待排序海报' : undefined"
                :aria-pressed="selectable ? selectedPosters.has(element) : undefined"
                @click="selectable && $emit('toggle-selection', element)">
                <img :src="upgradeAnimeCover(element.src)" :alt="selectable ? '' : '动画海报'" crossorigin="anonymous"
                    loading="lazy" :draggable="selectable ? 'false' : undefined" @error="restoreCover($event, element.src)">
                <span v-if="selectable" class="selection-marker" aria-hidden="true">✓</span>
            </component>
        </template>
    </draggable>
</template>

<script>
import draggable from 'vuedraggable';
import { store } from '@/utils/store.js';
import { upgradeAnimeCover } from '@/utils/animeApi.js';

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
    methods: {
        upgradeAnimeCover,
        restoreCover(event, source) {
            const image = event.currentTarget;
            if (source && image.getAttribute('src') !== source) image.src = source;
        },
        posterKey(poster) {
            if (!posterKeys.has(poster)) posterKeys.set(poster, ++nextPosterKey);
            return posterKeys.get(poster);
        },
        emit_change_event(data) {
            this.$emit("change-event", data);
        },
        on_drag_end(data) {
            this.emit_change_event(data);
        }
    },
};
</script>

<style scoped>
.image-list {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 8px;
    width: 100%;
    min-height: 100px;
    padding: 2px;
}

.image-list:empty {
    border: 1px dashed rgba(31, 41, 55, 0.12);
    border-radius: 8px;
    background: repeating-linear-gradient(
        -45deg,
        rgba(35, 111, 134, 0.035),
        rgba(35, 111, 134, 0.035) 8px,
        rgba(35, 111, 134, 0.06) 8px,
        rgba(35, 111, 134, 0.06) 16px
    );
}

.image-item {
    width: 92px;
    height: 128px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: 8px;
    background: #e5e7eb;
    box-shadow: 0 8px 18px rgba(31, 41, 55, 0.10);
    cursor: grab;
    transition: box-shadow 0.18s ease, transform 0.18s ease;
}

.image-item:hover {
    box-shadow: 0 12px 24px rgba(31, 41, 55, 0.16);
    transform: translateY(-3px);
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

.image-item.is-selectable {
    position: relative;
    padding: 0;
    border: 0;
    cursor: pointer;
}

.image-item.is-selectable[aria-pressed="true"] {
    outline: 2px solid var(--ranking-accent);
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
    border: 1px solid #fff;
    border-radius: 50%;
    background: rgb(25 38 56 / 78%);
    color: transparent;
    font-size: 14px;
    font-weight: 800;
}

[aria-pressed="true"] .selection-marker {
    background: var(--ranking-accent-hover);
    color: #fff;
}

@media (max-width: 680px) {
    .image-item {
        width: 72px;
        height: 100px;
    }
}
</style>
