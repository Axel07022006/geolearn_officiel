<script setup>
defineProps({ kind: { type: String, default: 'hibiscus' }, size: { type: Number, default: 80 } });
</script>
<template>
  <svg viewBox="0 0 80 80" :width="size" :height="size" fill="none" aria-hidden="true">
    <circle cx="40" cy="40" r="38" fill="#efe3c8" />
    <g v-if="kind === 'tiger'">
      <circle cx="21" cy="24" r="10" fill="#b47c2d"/><circle cx="59" cy="24" r="10" fill="#b47c2d"/>
      <path d="M16 38C16 11 64 11 64 38V49C64 73 16 73 16 49Z" fill="#e3b254"/>
      <path d="m27 25 5 7m21-7-5 7M18 40l12 4m32-4-12 4M20 51l10 2m30-2-10 2M40 19v12" stroke="#284b39" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="32" cy="54" rx="10" ry="8" fill="#fff8e8"/><ellipse cx="48" cy="54" rx="10" ry="8" fill="#fff8e8"/>
      <circle cx="31" cy="39" r="2.5" fill="#284b39"/><circle cx="49" cy="39" r="2.5" fill="#284b39"/>
      <path d="m35 49 5 5 5-5Z" fill="#284b39"/>
    </g>
    <g v-else-if="kind === 'hornbill'">
      <path d="M26 31C24 12 48 10 51 28L60 58H22Z" fill="#284b39"/>
      <path d="M44 27C57 17 69 24 71 36L48 38Z" fill="#e3b254"/>
      <path d="M46 25C48 12 62 11 63 23Z" fill="#b47c2d"/>
      <path d="M24 45C35 42 43 44 48 57L55 65H22Z" fill="#fff8e8"/>
      <path d="m22 57-7 12h26l-1-10" fill="#284b39"/>
      <circle cx="42" cy="28" r="2.4" fill="#fff8e8"/>
    </g>
    <g v-else-if="kind === 'turtle'">
      <ellipse cx="40" cy="20" rx="8" ry="10" fill="#84a783"/>
      <path d="M24 32 9 27l5 18 11 2m31-15 15-5-5 18-11 2M25 54 17 67l14-4m24-9 8 13-14-4" fill="#84a783"/>
      <ellipse cx="40" cy="44" rx="23" ry="27" fill="#284b39"/>
      <path d="m40 28 11 8v15L40 59l-11-8V36Zm0-10v10m-21 7 10 1m22 0 10-1M20 55l9-4m22 0 9 4M40 59v11" stroke="#d9c083" stroke-width="2"/>
      <circle cx="37" cy="17" r="1.3" fill="#284b39"/><circle cx="43" cy="17" r="1.3" fill="#284b39"/>
    </g>
    <g v-else>
      <path d="M28 58C14 51 11 61 12 69C25 72 31 65 32 59" fill="#84a783"/>
      <g fill="#d9a84c" stroke="#b47c2d" stroke-width="1">
        <path v-for="angle in [0,72,144,216,288]" :key="angle" :transform="`rotate(${angle} 40 39)`" d="M40 39C30 34 22 25 27 17C32 9 44 13 46 21C54 13 63 23 56 30C52 35 45 38 40 39Z"/>
      </g>
      <circle cx="40" cy="39" r="6" fill="#8c542c"/>
      <path d="M40 39 58 18" stroke="#fff8e8" stroke-width="3" stroke-linecap="round"/>
      <circle cx="58" cy="18" r="3" fill="#fff8e8"/>
    </g>
  </svg>
</template>
