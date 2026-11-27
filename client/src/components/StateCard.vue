<script setup>
import { t } from '../i18n';

defineProps({
  state: { type: Object, default: null },
});
</script>

<template>
  <aside class="state-card" aria-live="polite">
    <template v-if="state">
      <p class="state-card__eyebrow">{{ t('card.selected') }}</p>
      <h2 class="state-card__name">{{ state.name }}</h2>
      <p class="state-card__text">{{ state.description }}</p>
      <p class="state-card__meta">{{ state.tags.join(', ') }}</p>
      <p class="state-card__choose">{{ t('card.choose') }}</p>

      <div class="state-card__actions">
        <router-link :to="`/discover/${state.slug}`" class="btn">
          {{ t('card.discover') }}
        </router-link>

        <router-link :to="`/quiz/${state.slug}`" class="btn">
          {{ t('card.quiz') }}
        </router-link>
      </div>
    </template>
  </aside>
</template>