<script setup>
defineProps({ name: { type: String, required: true }, size: { type: Number, default: 18 } });

const icons = {
  'map-mark': [
    'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z',
    'M9 3v15M15 6v15',
    'M11.5 11h1',
  ],
  shuffle: [
    'M3 6h3c5 0 7 12 12 12h3M17 14l4 4-4 4',
    'M3 18h3c1.4 0 2.6-1 3.6-2.5M14.4 8.5C15.4 7 16.6 6 18 6h3M17 2l4 4-4 4',
  ],
  leaf: ['M5 19c0-8 5-14 15-14 0 10-6 15-14 15', 'M5 19l7-7'],
  home: ['M3 11l9-8 9 8', 'M5 10v10h14V10', 'M10 20v-6h4v6'],
  discover: ['M4 4h16v12H9l-5 4z'],
  quiz: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0', 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7', 'M12 17h.01'],
  passport: ['M5 3h13a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2', 'M7 3v18', 'M17 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0', 'M11 16h6'],
  scores: ['M6 20v-8', 'M12 20V5', 'M18 20v-9'],
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M4 21c0-4 4-6 8-6s8 2 8 6'],
};
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path v-for="d in icons[name]" :key="d" :d="d" />
  </svg>
</template>
