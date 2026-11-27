<script setup>
import { ref } from 'vue';
import { regions, territories, viewBox } from '../data/mapShapes';
import { t } from '../i18n';

const props = defineProps({
  states: { type: Array, default: () => [] },
  selected: { type: String, default: '' },
});

const emit = defineEmits(['select']);
const tooltip = ref(null);

function nameOf(slug) {
  return props.states.find((state) => state.slug === slug)?.name ?? slug;
}

function pick(slug) {
  emit('select', slug);
}

function moveTooltip(event, slug) {
  if (event.pointerType === 'touch') return;

  const { clientX: x, clientY: y } = event;
  const alignRight = x > window.innerWidth / 2;
  const alignBottom = window.innerHeight - y < 64;

  tooltip.value = {
    slug,
    style: {
      left: alignRight ? 'auto' : `${x + 14}px`,
      right: alignRight ? `${window.innerWidth - x + 14}px` : 'auto',
      top: alignBottom ? 'auto' : `${y + 14}px`,
      bottom: alignBottom ? `${window.innerHeight - y + 14}px` : 'auto',
    },
  };
}

function hideTooltip() {
  tooltip.value = null;
}
</script>

<template>
  <div class="map-card">
    <svg
      class="map"
      :viewBox="viewBox.join(' ')"
      role="group"
      :aria-label="t('map.label')"
    >
      <path
        v-for="region in regions"
        :key="region.slug"
        :d="region.d"
        class="map__state"
        :class="{ 'is-selected': region.slug === selected }"
        tabindex="0"
        role="button"
        :aria-pressed="region.slug === selected"
        :aria-label="nameOf(region.slug)"
        @pointerenter="moveTooltip($event, region.slug)"
        @pointermove="moveTooltip($event, region.slug)"
        @pointerleave="hideTooltip"
        @pointercancel="hideTooltip"
        @click="pick(region.slug)"
        @keydown.enter.prevent="pick(region.slug)"
        @keydown.space.prevent="pick(region.slug)"
      />

      <circle
        v-for="territory in territories"
        :key="territory.slug"
        :cx="territory.x"
        :cy="territory.y"
        :r="territory.r"
        class="map__dot"
        :class="{ 'is-selected': territory.slug === selected }"
        tabindex="0"
        role="button"
        :aria-pressed="territory.slug === selected"
        :aria-label="nameOf(territory.slug)"
        @pointerenter="moveTooltip($event, territory.slug)"
        @pointermove="moveTooltip($event, territory.slug)"
        @pointerleave="hideTooltip"
        @pointercancel="hideTooltip"
        @click="pick(territory.slug)"
        @keydown.enter.prevent="pick(territory.slug)"
        @keydown.space.prevent="pick(territory.slug)"
      />
    </svg>

    <p class="map__legend">
      <span class="map__legend-dot" aria-hidden="true"></span>
      {{ t('map.federal') }}
    </p>

    <Teleport to="body">
      <span
        v-if="tooltip"
        class="map-name-tooltip"
        :style="tooltip.style"
        aria-hidden="true"
      >
        {{ nameOf(tooltip.slug) }}
      </span>
    </Teleport>
  </div>
</template>

<style scoped>
.map-card {
  background-color: var(--forest);
  background-image: radial-gradient(
    ellipse at 26% 18%,
    #2a5141,
    transparent 68%
  );
}

.map__legend {
  color: #efe5d1;
}

.map-name-tooltip {
  position: fixed;
  z-index: 1000;
  pointer-events: none;
  max-width: min(210px, calc(50vw - 20px));
  padding: 5px 9px;
  border: 1px solid #cab99d;
  border-radius: 5px;
  background: #faf4e8;
  color: #30251c;
  box-shadow: 0 3px 10px #0003;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.map__state:focus,
.map__dot:focus {
  outline: none;
}

.map__state:focus-visible,
.map__dot:focus-visible {
  stroke: var(--dot);
  stroke-width: 3;
}

@media (hover: hover) and (pointer: fine) {
  .map__state,
  .map__dot {
    transition:
      transform 160ms ease-out,
      filter 160ms ease-out,
      fill 160ms ease-out;
  }

  .map__state:hover,
  .map__dot:hover {
    transform: translateY(-2px);
    filter: drop-shadow(0 3px 2px rgba(23, 61, 46, 0.28));
  }
}

@media (prefers-reduced-motion: reduce) {
  .map__state:hover,
  .map__dot:hover {
    transform: none;
    transition: none;
  }
}
</style>