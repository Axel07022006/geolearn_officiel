<script setup>
import { ref, computed, onMounted } from 'vue';
import MalaysiaMap from '../components/MalaysiaMap.vue';
import StateCard from '../components/StateCard.vue';
import JoinBanner from '../components/JoinBanner.vue';
import Icon from '../components/Icon.vue';
import { fetchStates } from '../api/states';
import { locale, t } from '../i18n';

const states = ref([]);
const selectedSlug = ref('');
const loading = ref(true);
const failed = ref(false);
const bannerDismissed = ref(false);

const selected = computed(() => states.value.find((s) => s.slug === selectedSlug.value) ?? null);

const sortedStates = computed(() =>
  [...states.value].sort((a, b) => a.name.localeCompare(b.name, locale.value))
);

const stateLabel = computed(() =>
  locale.value === 'fr' ? 'Choisir un État' : 'Choose a state'
);

const otherStates = computed(() =>
  states.value.filter((state) => state.slug !== selectedSlug.value)
);

const randomLabel = computed(() =>
  locale.value === 'fr' ? 'Au hasard' : 'Surprise me'
);

function pickRandomState() {
  const choices = otherStates.value;
  if (!choices.length) return;

  const index = Math.floor(Math.random() * choices.length);
  selectedSlug.value = choices[index].slug;
}

onMounted(async () => {
  try {
    states.value = await fetchStates();
    selectedSlug.value = states.value.find((state) => state.slug === 'melaka')?.slug
      ?? states.value[0]?.slug
      ?? '';
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="home">
    <header class="page-head home__header">
      <div>
        <h1>{{ t('home.title') }}</h1>
        <p>{{ t('home.subtitle') }}</p>
      </div>

      <div class="home__controls">
        <select
          v-model="selectedSlug"
          class="nav-link home__select"
          :aria-label="stateLabel"
          :disabled="sortedStates.length === 0"
        >
          <option v-if="!selected" disabled value="">{{ stateLabel }}</option>
          <option v-for="state in sortedStates" :key="state.slug" :value="state.slug">
            {{ state.name }}
          </option>
        </select>

        <button
          type="button"
          class="nav-link home__random"
          :disabled="otherStates.length === 0"
          @click="pickRandomState"
        >
          <Icon name="shuffle" :size="17" />
          {{ randomLabel }}
        </button>
      </div>
    </header>

    <p v-if="failed" class="notice" role="alert">{{ t('home.loadError') }}</p>
    <p v-if="loading" class="notice">{{ t('home.loading') }}</p>

    <div class="home__grid">
      <MalaysiaMap :states="states" :selected="selectedSlug" @select="selectedSlug = $event" />
      <StateCard :state="selected" />
    </div>

    <JoinBanner v-if="!bannerDismissed" @dismiss="bannerDismissed = true" />
  </div>
</template>

<style scoped>
.home__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 14px 20px;
  margin-bottom: 24px;
}

.home__header p {
  margin-bottom: 0;
}

.home__random {
  justify-content: center;
  gap: 8px;
  text-align: center;
}

.home__controls {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: min(100%, 340px);
  gap: 10px;
  max-width: 100%;
  margin-top: 4px;
  margin-inline-start: auto;
}

.home__select,
.home__random {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 10px 12px;
  font-size: 14px;
}

.home__select {
  display: block;
  padding-inline-end: 26px;
  font-weight: 500;
  cursor: pointer;
}

.home__select option {
  background: #fffbf2;
  color: #2f2117;
}

@media (max-width: 600px) {
  .home__controls {
    margin-inline-start: 0;
  }
}
</style>
