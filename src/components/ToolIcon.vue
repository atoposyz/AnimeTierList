<template>
  <svg
    v-if="name === 'tier'"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="tool-icon"
    aria-hidden="true"
  >
    <!-- Row 1: S Tier -->
    <rect x="2.25" y="3" width="5.5" height="4.8" rx="1.5" fill="#FF6B4A" />
    <rect x="9.25" y="3" width="12.5" height="4.8" rx="1.5" fill="currentColor" fill-opacity="0.18" />
    <rect x="10.5" y="4.1" width="3.2" height="2.6" rx="0.7" fill="currentColor" fill-opacity="0.85" />
    <rect x="14.7" y="4.1" width="3.2" height="2.6" rx="0.7" fill="currentColor" fill-opacity="0.6" />
    <circle cx="19.8" cy="5.4" r="1.05" fill="#FFD166" />

    <!-- Row 2: A Tier -->
    <rect x="2.25" y="9.6" width="5.5" height="4.8" rx="1.5" fill="#FF9F1C" />
    <rect x="9.25" y="9.6" width="12.5" height="4.8" rx="1.5" fill="currentColor" fill-opacity="0.18" />
    <rect x="10.5" y="10.7" width="3.2" height="2.6" rx="0.7" fill="currentColor" fill-opacity="0.85" />
    <rect x="14.7" y="10.7" width="3.2" height="2.6" rx="0.7" fill="currentColor" fill-opacity="0.6" />

    <!-- Row 3: B Tier -->
    <rect x="2.25" y="16.2" width="5.5" height="4.8" rx="1.5" fill="#2EC4B6" />
    <rect x="9.25" y="16.2" width="12.5" height="4.8" rx="1.5" fill="currentColor" fill-opacity="0.18" />
    <rect x="10.5" y="17.3" width="3.2" height="2.6" rx="0.7" fill="currentColor" fill-opacity="0.85" />
  </svg>

  <svg
    v-else
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="tool-icon"
    aria-hidden="true"
  >
    <!-- Outer frame -->
    <rect x="2.25" y="2.25" width="19.5" height="19.5" rx="3.5" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.2" />

    <!-- 3x3 Poster Grid -->
    <rect x="4.5" y="4.5" width="4.2" height="4.2" rx="1.1" fill="#38BDF8" />
    <rect x="9.9" y="4.5" width="4.2" height="4.2" rx="1.1" fill="currentColor" fill-opacity="0.75" />
    <rect x="15.3" y="4.5" width="4.2" height="4.2" rx="1.1" fill="currentColor" fill-opacity="0.45" />

    <rect x="4.5" y="9.9" width="4.2" height="4.2" rx="1.1" fill="currentColor" fill-opacity="0.55" />
    <rect x="9.9" y="9.9" width="4.2" height="4.2" rx="1.1" fill="#FF6B4A" />
    <rect x="15.3" y="9.9" width="4.2" height="4.2" rx="1.1" fill="currentColor" fill-opacity="0.75" />

    <rect x="4.5" y="15.3" width="4.2" height="4.2" rx="1.1" fill="currentColor" fill-opacity="0.75" />
    <rect x="9.9" y="15.3" width="4.2" height="4.2" rx="1.1" fill="currentColor" fill-opacity="0.45" />
    <rect x="15.3" y="15.3" width="4.2" height="4.2" rx="1.1" fill="#FFD166" />

    <!-- Sparkle accent on center favorite cell -->
    <path d="M12 10.65L12.35 11.65L13.35 12L12.35 12.35L12 13.35L11.65 12.35L10.65 12L11.65 11.65L12 10.65Z" fill="#FFFFFF" />
  </svg>
</template>

<script setup>
defineProps({
  name: {
    type: String,
    required: true,
    validator: value => value === 'tier' || value === 'grid',
  },
  size: {
    type: [Number, String],
    default: 18,
  },
})
</script>

<style scoped>
.tool-icon {
  display: block;
  flex: none;
}
</style>
