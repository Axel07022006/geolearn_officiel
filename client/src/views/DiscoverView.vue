<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import StudyPicker from '../components/StudyPicker.vue';
import { matchesRegion, useStudyRegion } from '../composables/useStudyRegion';
import { studyCategories, useStudyCategory } from '../composables/useStudyCategory';
import { regionalCards } from '../data/regionalFlashcards';
import foundations from '../data/foundationCards.json';
import { t, locale } from '../i18n';

const studyCards = [...regionalCards, ...foundations];

const { filter, regionTitle, regionOptions, regionLabel, changeRegion, stateName } = useStudyRegion('discover');
const { category, selectCategory, leaveCategory } = useStudyCategory();
const index = ref(0);
const flipped = ref(false);
const tr = (obj) => obj[locale.value] ?? obj.en;
const copy = computed(() => locale.value === 'fr' ? {
  front: 'Recto · Question', back: 'Verso · Réponse',
  prompt: 'Tu le savais ?', remember: 'À garder en mémoire',
  reveal: 'Retourne-moi pour découvrir', return: 'Revoir la question',
  previous: 'Précédente', next: 'Suivante', card: 'Carte', of: 'sur',
  navigation: 'Choisir une flashcard',
} : {
  front: 'Front · Question', back: 'Back · Answer',
  prompt: 'Did you know?', remember: 'One to remember',
  reveal: 'Turn me over to find out', return: 'See the question again',
  previous: 'Previous', next: 'Next', card: 'Card', of: 'of',
  navigation: 'Choose a flashcard',
});
const availableCards = computed(() => studyCards.filter((item) => matchesRegion(item, filter.value)));
const counts = computed(() => Object.fromEntries(studyCategories.map((theme) => [
  theme, availableCards.value.filter((item) => item.category === theme).length,
])));
const deck = ref([]);
const card = computed(() => deck.value[index.value] ?? null);
const counter = computed(() => `${copy.value.card} ${index.value + 1} ${copy.value.of} ${deck.value.length}`);
const place = computed(() => card.value?.scope === 'national' ? (locale.value === 'fr' ? 'Malaisie · Repère national' : 'Malaysia · National foundation') : card.value?.state ? stateName(card.value.state) : regionTitle.value);
const accessibleCard = computed(() => card.value
  ? `${flipped.value ? copy.value.back : copy.value.front}. ${tr(flipped.value ? card.value.back : card.value.front)}. ${flipped.value ? copy.value.return : copy.value.reveal}`
  : '');
const serial = computed(() => `${String(index.value + 1).padStart(2, '0')} / ${String(deck.value.length).padStart(2, '0')}`);
function goTo(position) {
  if (position < 0 || position >= deck.value.length) return;
  index.value = position;
  flipped.value = false;
}
// Shuffle a copy once when the region or theme changes. Language and navigation
// never rebuild the deck, so questions stay in the same order while reading.
function shuffleCards(cards) {
  const result = [...cards];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
watch([filter, category], () => {
  deck.value = shuffleCards(availableCards.value.filter((item) => item.category === category.value));
  index.value = 0;
  flipped.value = false;
}, { immediate: true });
function onKey(event) {
  if (!category.value || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]')) return;
  if (event.key === 'ArrowRight') { event.preventDefault(); goTo(index.value + 1); }
  if (event.key === 'ArrowLeft') { event.preventDefault(); goTo(index.value - 1); }
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="discover-notebook">
    <StudyPicker :title="t('title.discover')" mode="discover" :filter="filter" :region-title="regionTitle"
                 :region-options="regionOptions" :region-label="regionLabel" :category="category" :counts="counts"
                 @change-region="changeRegion" @select-category="selectCategory" @back="leaveCategory">
      <template v-if="card">
        <div class="turn-stage">
          <button :key="`${filter}-${category}-${index}`" type="button" class="turn-card" :class="{ 'is-turned': flipped }"
                  :aria-pressed="flipped" :aria-label="accessibleCard" @click="flipped = !flipped">
            <span class="turn-card__rotor">
              <span class="turn-face turn-face--front" :aria-hidden="flipped">
                <span class="turn-face__top"><span class="turn-face__place">{{ place }}</span><span class="turn-face__serial">{{ serial }}</span></span>
                <span class="turn-face__body"><span class="turn-face__kicker">{{ copy.prompt }}</span><span class="turn-face__question">{{ tr(card.front) }}</span></span>
                <span class="turn-face__foot"><span class="turn-face__seal" aria-hidden="true">?</span><span>{{ copy.reveal }}</span><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M19 11a7 7 0 0 0-12-5L4 9m16 6-3 3a7 7 0 0 1-12-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              </span>
              <span class="turn-face turn-face--back" :aria-hidden="!flipped">
                <span class="turn-face__top"><span class="turn-face__place">{{ place }}</span><span class="turn-face__serial">{{ serial }}</span></span>
                <span class="turn-face__body"><span class="turn-face__kicker">{{ copy.remember }}</span><span class="turn-face__answer">{{ tr(card.back) }}</span></span>
                <span class="turn-face__foot"><span class="turn-face__seal turn-face__seal--answer" aria-hidden="true">✓</span><span>{{ copy.return }}</span><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5-7 7 7 7m-7-7h12a7 7 0 0 1 7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              </span>
            </span>
          </button>
        </div>
        <div class="notebook-nav">
          <button type="button" class="btn" :disabled="index === 0" @click="goTo(index - 1)"><span aria-hidden="true">←</span> {{ copy.previous }}</button>
          <span class="notebook-nav__counter" aria-live="polite">{{ counter }}</span>
          <button type="button" class="btn" :disabled="index >= deck.length - 1" @click="goTo(index + 1)">{{ copy.next }} <span aria-hidden="true">→</span></button>
        </div>
        <nav v-if="deck.length <= 10" class="notebook-dots" :aria-label="copy.navigation">
          <button v-for="(_, position) in deck" :key="position" type="button" :class="{ 'is-current': position === index }"
                  :aria-label="`${copy.card} ${position + 1}`" :aria-current="position === index ? 'step' : undefined" @click="goTo(position)"><span /></button>
        </nav>
        <progress v-else class="notebook-progress" :value="index + 1" :max="deck.length" :aria-label="counter" />
      </template>
      <p v-else class="notice">{{ t('discover.empty') }}</p>
    </StudyPicker>
  </div>
</template>

<style scoped>
.turn-stage { perspective: 1400px; padding-bottom: 9px; }
.turn-card { display: block; width: 100%; padding: 0; border: 0; border-radius: 20px; background: transparent; color: #253c30; text-align: left; -webkit-tap-highlight-color: transparent; }
.turn-card__rotor { display: grid; transform-style: preserve-3d; transition: transform .65s cubic-bezier(.22,.75,.2,1); border-radius: inherit; }
.turn-card.is-turned .turn-card__rotor { transform: rotateY(180deg); }
.turn-face { display: flex; flex-direction: column; grid-area: 1 / 1; min-width: 0; min-height: 350px; padding: clamp(20px, 3vw, 32px); border: 1.5px solid #b89c6a; border-radius: 20px; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 7px 0 #392f22, 0 14px 24px #392f2214; overflow-wrap: anywhere; }
.turn-face--front { background: radial-gradient(ellipse at top right, #ead8ac70, transparent 65%), #fff9eb; }
.turn-face--back { transform: rotateY(180deg); background: radial-gradient(ellipse at bottom left, #3d6552, transparent 75%), #193f30; color: #fff5df; border-color: #a8b89b; }
.turn-face__top { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.turn-face__serial { font-size: .75rem; font-variant-numeric: tabular-nums; opacity: .7; flex: none; }
.turn-face__place { margin: 0; font-family: var(--font-display, Georgia, serif); font-size: clamp(22px, 2.5vw, 30px); line-height: 1.2; color: #806538; font-weight: 700; }
.turn-face--back .turn-face__place { color: #cfdbbd; }
.turn-face__body { display: flex; flex: 1; flex-direction: column; justify-content: center; padding: 26px 0; }
.turn-face__kicker { margin-bottom: 12px; font-size: .67rem; font-weight: 800; text-transform: uppercase; letter-spacing: .13em; color: #9a742e; }
.turn-face--back .turn-face__kicker { color: #edcd89; }
.turn-face__question { max-width: 620px; font-family: var(--font-display, Georgia, serif); font-size: clamp(23px, 2.8vw, 34px); font-weight: 600; line-height: 1.3; text-wrap: pretty; }
.turn-face__answer { max-width: 650px; font-family: var(--font-display, Georgia, serif); font-size: clamp(19px, 2.2vw, 26px); line-height: 1.5; }
.turn-face__foot { display: flex; align-items: center; gap: 10px; padding-top: 16px; border-top: 1px dashed #bea77b; font-size: .78rem; color: #796442; }
.turn-face__foot svg { width: 23px; height: 23px; margin-left: auto; flex: none; }
.turn-face--back .turn-face__foot { border-top-color: #7d987b; color: #dde6d0; }
.turn-face__seal { display: grid; place-items: center; width: 28px; height: 28px; flex: none; border: 1px solid #ac8c54; border-radius: 50%; font-family: Georgia, serif; font-size: 1rem; }
.turn-face__seal--answer { border-color: #ccbb80; color: #efcf87; font-family: inherit; }
.notebook-nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 22px; }
.notebook-nav .btn { min-width: 126px; gap: 9px; font-size: .85rem; }
.notebook-nav__counter { font-size: .8rem; color: #74644a; text-align: center; font-variant-numeric: tabular-nums; }
.notebook-dots { display: flex; justify-content: center; gap: 3px; flex-wrap: wrap; margin-top: 16px; }
.notebook-dots button { display: grid; place-items: center; width: 28px; height: 30px; padding: 0; background: transparent; border: 0; }
.notebook-dots span { display: block; width: 8px; height: 8px; border-radius: 50%; background: #c7b799; transition: width .2s, background .2s; }
.notebook-dots .is-current span { width: 23px; border-radius: 8px; background: #92702f; }
.notebook-progress { display: block; width: 100%; height: 6px; margin-top: 22px; accent-color: #92702f; }
@media (hover: hover) and (pointer: fine) { .turn-card:hover:not(.is-turned) .turn-card__rotor { transform: rotateY(-3deg) rotateX(2deg); } }
@media (max-width: 500px) { .notebook-nav { flex-wrap: wrap; gap: 10px; } .notebook-nav__counter { order: -1; width: 100%; } .notebook-nav .btn { min-width: 0; flex: 1; } .turn-face { min-height: 345px; } }
@media (prefers-reduced-motion: reduce) { .turn-card__rotor, .notebook-dots span { transition: none; } }
</style>
