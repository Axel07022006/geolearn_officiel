<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { locale, t } from '../i18n';
import { studyCategories } from '../composables/useStudyCategory';

const props = defineProps({
  title: { type: String, required: true },
  category: { type: String, default: '' },
  mode: { type: String, default: 'discover' },
  filter: { type: String, required: true },
  regionTitle: { type: String, required: true },
  regionOptions: { type: Array, required: true },
  regionLabel: { type: String, required: true },
  counts: { type: Object, default: () => ({}) },
});

defineEmits(['change-region', 'select-category', 'back']);

const chooserHeading = ref(null);
const pageHeading = ref(null);

const copy = computed(() =>
  locale.value === 'fr'
    ? {
        choose: 'À toi de choisir le terrain.',
        intro: 'Choisis une catégorie pour commencer.',
        back: 'Toutes les catégories',
        cards: 'flashcards',
        questions: 'questions',
      }
    : {
        choose: 'Choose your next direction.',
        intro: 'Pick a category to get started.',
        back: 'All categories',
        cards: 'flashcards',
        questions: 'questions',
      }
);

const illustrations = import.meta.glob(
  '../assets/discover/*-{en,fr}.webp',
  {
    eager: true,
    import: 'default',
    query: '?url',
  }
);

function categoryName(theme) {
  return theme === 'nature' ? 'Nature' : t(`tab.${theme}`);
}

function illustrationFor(theme) {
  return illustrations[
    `../assets/discover/${theme}-${locale.value}.webp`
  ];
}

function countLabel(theme) {
  const count = props.counts[theme] ?? 0;

  const unit = props.mode === 'quiz'
    ? copy.value.questions
    : copy.value.cards;

  return `${count} ${unit}`;
}

watch(
  () => props.category,
  async () => {
    await nextTick();

    const heading = props.category
      ? pageHeading.value
      : chooserHeading.value;

    heading?.focus();
  }
);
</script>

<template>
  <div class="study-picker">
    <header class="study-top">
      <h1
        ref="pageHeading"
        class="study-top__title"
        tabindex="-1"
      >
        {{ title }}
      </h1>

      <label class="study-region">
        <span>{{ regionLabel }}</span>

        <select
          class="nav-link"
          :value="filter"
          @change="$emit('change-region', $event.target.value)"
        >
          <option
            v-for="option in regionOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </label>
    </header>

    <section
      v-if="!category"
      class="study-chooser"
      aria-labelledby="category-choice-title"
    >
      <div class="study-chooser__intro">
        <h2
          id="category-choice-title"
          ref="chooserHeading"
          tabindex="-1"
        >
          {{ copy.choose }}
        </h2>

        <p>{{ copy.intro }}</p>
      </div>

      <div class="study-gallery">
        <button
          v-for="theme in studyCategories"
          :key="theme"
          type="button"
          class="study-tile"
          :aria-label="`${categoryName(theme)} — ${countLabel(theme)}`"
          @click="$emit('select-category', theme)"
        >
          <span class="study-tile__image">
            <img
              :src="illustrationFor(theme)"
              alt=""
              width="480"
              height="640"
            />
          </span>

          <span class="study-tile__footer">
            <span>{{ countLabel(theme) }}</span>

            <span
              class="study-tile__arrow"
              aria-hidden="true"
            >
              ↗
            </span>
          </span>
        </button>
      </div>
    </section>

    <section v-else class="study-room">
      <button
        type="button"
        class="study-back"
        @click="$emit('back')"
      >
        <span aria-hidden="true">←</span>
        {{ copy.back }}
      </button>

      <div class="study-room__layout">
        <aside class="study-cover" aria-hidden="true">
          <img
            :src="illustrationFor(category)"
            alt=""
            width="480"
            height="640"
          />
        </aside>

        <div class="study-room__content">
          <slot />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.study-picker {
  container-type: inline-size;
  max-width: 1160px;
  margin: 0 auto;
}

.study-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
  padding-bottom: 24px;
  margin-bottom: 28px;
  border-bottom: 1px solid #d9ccb6;
}

.study-top__title {
  margin: 0;
  color: var(--gold);
  font-family: var(--font-display, Georgia, serif);
  font-size: clamp(42px, 5.2vw, 68px);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.035em;
  overflow-wrap: anywhere;
}

.study-region {
  display: grid;
  gap: 6px;
  max-width: 100%;
  color: #6e5b40;
  font-size: 0.8rem;
  font-weight: 700;
}

.study-region select {
  width: 230px;
  max-width: 100%;
  padding: 10px 30px 10px 12px;
  cursor: pointer;
}

.study-chooser__intro {
  margin: 0 0 24px;
}

.study-chooser__intro h2 {
  font-size: clamp(23px, 3vw, 30px);
}

.study-chooser__intro p {
  margin: 7px 0 0;
  color: #746851;
}

.study-gallery {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 18px;
  padding-bottom: 14px;
}

.study-tile {
  display: grid;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid #8d704b;
  border-radius: 12px;
  background: #f8efde;
  box-shadow: 0 5px 0 #2f241b;
  color: #49351f;
  text-align: left;
  transition: transform 0.18s, box-shadow 0.18s;
}

.study-tile__image {
  display: block;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background: #674e37;
}

.study-tile img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.35s;
}

.study-tile__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 10px;
  font-size: 0.74rem;
  font-weight: 750;
}

.study-tile__arrow {
  display: grid;
  place-items: center;
  width: 23px;
  height: 23px;
  flex: none;
  border: 1px solid #b89a6c;
  border-radius: 50%;
}

.study-back {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 24px;
  padding: 5px 0;
  border: 0;
  background: transparent;
  color: #725223;
  font-size: 0.9rem;
  font-weight: 750;
}

.study-back:hover {
  color: #173d2e;
  text-decoration: underline;
  text-underline-offset: 5px;
}

.study-room__layout {
  display: grid;
  grid-template-columns:
    minmax(170px, 240px)
    minmax(0, 1fr);
  align-items: start;
  gap: clamp(22px, 4vw, 42px);
}

.study-cover {
  overflow: hidden;
  margin: 0;
  border: 1px solid #92774f;
  border-radius: 12px;
  background: #f2e4c9;
  box-shadow: 0 5px 0 #c5b08b;
}

.study-cover img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 4;
  object-fit: cover;
}

.study-room__content {
  min-width: 0;
}

@media (hover: hover) and (pointer: fine) {
  .study-tile:hover {
    transform: translateY(-7px);
    box-shadow:
      0 10px 0 #2f241b,
      0 18px 26px #2f241b30;
  }

  .study-tile:hover img {
    transform: scale(1.035);
  }
}

.study-tile:active {
  transform: translateY(3px);
  box-shadow: 0 2px 0 #2f241b;
}

@container (max-width: 900px) {
  .study-gallery {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 22px;
  }
}

@container (max-width: 620px) {
  .study-room__layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .study-cover {
    height: 108px;
    background: #e7d4ae;
  }

  .study-cover img {
    width: 100%;
    height: 108px;
    object-position: center 37%;
  }

  .study-top {
    align-items: flex-start;
  }
}

@container (max-width: 400px) {
  .study-gallery {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
  }

  .study-region {
    width: 100%;
  }

  .study-region select {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .study-tile,
  .study-tile img {
    transition: none;
  }
}
</style>