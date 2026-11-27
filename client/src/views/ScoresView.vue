<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { auth } from '../auth';
import { locale, t } from '../i18n';
import PlayerAvatar from '../components/PlayerAvatar.vue';
import {
  getPlayerProfile,
  getPlayerProgress,
  clearPlayerProgress,
  playerError,
} from '../player';

const data = ref(null), profile = ref(null);
const loading = ref(true), error = ref('');
const resetting = ref(false), resetError = ref(''), resetDone = ref(false);
let generation = 0, disposed = false;

const texts = {
  fr: {
    title: 'Scores', intro: 'Ton parcours, une réponse à la fois.',
    loading: 'Chargement…', retry: 'Réessayer',
    attempts: 'Quiz terminés', passed: 'Réussis', failed: 'À reprendre',
    threshold: 'Un quiz est réussi à partir de 70 % de bonnes réponses.',
    accuracy: 'Bonnes réponses', errors: 'réponses incorrectes',
    answers: 'réponses correctes', level: 'Niveau',
    chart: 'Tes derniers résultats',
    chartHint: 'Taux de bonnes réponses sur tes 12 derniers quiz. Chaque point représente un quiz.',
    empty: 'Ton carnet de scores commence ici.',
    emptyText: 'Termine un quiz pour découvrir tes résultats et tes pistes de progression.',
    play: 'Commencer un quiz', categories: 'Tes pistes de progression',
    remaining: 'pour atteindre 100 %', notPlayed: 'Pas encore joué',
    history: 'Derniers essais', historyHint: 'Les 20 derniers quiz enregistrés.',
    date: 'Date', category: 'Catégorie', region: 'Région', result: 'Résultat',
    recent: 'Ces 7 derniers jours', quizzes: 'quiz terminés',
    all: 'Tous les États', west: 'Péninsule', east: 'Malaisie orientale',
    reset: 'Réinitialiser ma progression',
    resetConfirm: 'Veux-tu vraiment réinitialiser ta progression ?\n\nTous tes essais, tes statistiques, tes XP et les tampons du passeport seront supprimés. Ton compte et tes préférences seront conservés.',
    resetting: 'Réinitialisation…', resetDone: 'Ta progression a été réinitialisée.',
    session: 'Connecte-toi pour consulter tes scores.', signin: 'Se connecter',
  },
  en: {
    title: 'Scores', intro: 'Your journey, one answer at a time.',
    loading: 'Loading…', retry: 'Try again',
    attempts: 'Completed quizzes', passed: 'Passed', failed: 'To practise',
    threshold: 'A quiz is passed with at least 70% correct answers.',
    accuracy: 'Correct answers', errors: 'incorrect answers',
    answers: 'correct answers', level: 'Level',
    chart: 'Your latest results',
    chartHint: 'Correct-answer rate over your last 12 quizzes. Each point represents one quiz.',
    empty: 'Your score notebook starts here.',
    emptyText: 'Finish a quiz to see your results and opportunities to improve.',
    play: 'Start a quiz', categories: 'Room to grow',
    remaining: 'to reach 100%', notPlayed: 'Not played yet',
    history: 'Latest attempts', historyHint: 'Your last 20 saved quizzes.',
    date: 'Date', category: 'Category', region: 'Region', result: 'Result',
    recent: 'Over the last 7 days', quizzes: 'completed quizzes',
    all: 'All states', west: 'Peninsula', east: 'East Malaysia',
    reset: 'Reset my progress',
    resetConfirm: 'Are you sure you want to reset your progress?\n\nAll attempts, statistics, XP and passport stamps will be deleted. Your account and preferences will be kept.',
    resetting: 'Resetting…', resetDone: 'Your progress has been reset.',
    session: 'Sign in to see your scores.', signin: 'Sign in',
  },
};

const copy = computed(() => texts[locale.value] || texts.en);
const summary = computed(() => data.value?.summary);
const history = computed(() => data.value?.history || []);
const categories = computed(() => data.value?.categories || []);
const stats = computed(() => summary.value ? [
  { key: 'attempts', value: summary.value.attempts },
  { key: 'passed', value: summary.value.passed },
  { key: 'failed', value: summary.value.failed },
  { key: 'accuracy', value: summary.value.accuracy, suffix: '%' },
] : []);

const categoryName = key => key === 'nature' ? 'Nature' : t(`tab.${key}`);
const gapToPerfect = accuracy => Math.round((100 - Number(accuracy)) * 10) / 10;
const isCurrent = (run, owner) =>
  !disposed && run === generation && owner === auth.user?.id;

function regionName(key) {
  if (['all', 'west', 'east'].includes(key)) return copy.value[key];
  return String(key || '').split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function date(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(locale.value === 'fr' ? 'fr-FR' : 'en-GB', {
    dateStyle: 'short', timeStyle: 'short',
  }).format(parsed);
}

const chart = computed(() => history.value.slice(0, 12).reverse().map((item, i, items) => ({
  ...item,
  x: items.length === 1 ? 331 : 42 + i * 578 / (items.length - 1),
  y: 168 - item.percentage * 1.5,
  number: (summary.value?.attempts || 0) - items.length + i + 1,
})));
const line = computed(() => chart.value.map(point => `${point.x},${point.y}`).join(' '));

async function readScores(run, owner) {
  try {
    const result = await getPlayerProgress();
    if (isCurrent(run, owner)) data.value = result;
  } catch (err) {
    if (isCurrent(run, owner)) error.value = playerError(err);
  } finally {
    if (isCurrent(run, owner)) loading.value = false;
  }
}

async function load() {
  const run = ++generation, owner = auth.user?.id;
  data.value = null;
  profile.value = null;
  error.value = '';
  loading.value = Boolean(owner);
  if (!owner) return;

  getPlayerProfile().then(account => {
    if (isCurrent(run, owner)) profile.value = account.profile;
  }).catch(() => {});

  await readScores(run, owner);
}

async function reset() {
  if (resetting.value || !auth.user) return;
  if (!window.confirm(copy.value.resetConfirm)) return;

  const run = ++generation, owner = auth.user.id;
  resetting.value = true;
  resetError.value = '';
  resetDone.value = false;
  error.value = '';

  try {
    await clearPlayerProgress();
    if (!isCurrent(run, owner)) return;

    data.value = null;
    resetDone.value = true;
    loading.value = true;
    await readScores(run, owner);
  } catch (err) {
    if (isCurrent(run, owner)) resetError.value = playerError(err);
  } finally {
    if (isCurrent(run, owner)) resetting.value = false;
  }
}

watch(() => auth.user?.id, () => {
  resetting.value = false;
  resetError.value = '';
  resetDone.value = false;
  load();
}, { immediate: true });

onBeforeUnmount(() => {
  disposed = true;
  generation++;
});
</script>

<template>
  <div class="player-page">
    <header class="player-heading">
      <div><h1>{{ copy.title }}</h1><p>{{ copy.intro }}</p></div>
      <router-link to="/quiz" class="btn">{{ copy.play }} ↗</router-link>
    </header>

    <p v-if="!auth.user">
      {{ copy.session }}
      <router-link to="/login?redirect=/scores">{{ copy.signin }}</router-link>
    </p>
    <p v-if="loading" role="status">{{ copy.loading }}</p>
    <p v-if="resetDone" class="player-success" role="status">{{ copy.resetDone }}</p>
    <div v-if="error" class="player-message" role="alert">
      <p>{{ error }}</p>
      <button type="button" class="btn" :disabled="resetting" @click="load">{{ copy.retry }}</button>
    </div>

    <template v-if="summary && !loading">
      <section class="player-card">
        <PlayerAvatar v-if="profile?.avatar" :kind="profile.avatar" :size="76"/>
        <div>
          <strong>{{ auth.user?.name }}</strong>
          <span>{{ copy.level }} {{ summary.level }} · {{ summary.xp }} XP</span>
        </div>
        <div class="recent-activity">
          <strong>{{ copy.recent }}</strong>
          <span>{{ summary.recentCount }} {{ copy.quizzes }}</span>
        </div>
      </section>

      <div class="score-stats">
        <article v-for="item in stats" :key="item.key">
          <span>{{ copy[item.key] }}</span>
          <strong>{{ item.value }}<small v-if="item.suffix">{{ item.suffix }}</small></strong>
        </article>
      </div>
      <p class="player-muted">
        {{ copy.threshold }}
        {{ summary.correct }} {{ copy.answers }} · {{ summary.wrong }} {{ copy.errors }}.
      </p>

      <section v-if="!summary.attempts" class="player-panel empty-state">
        <h2>{{ copy.empty }}</h2><p>{{ copy.emptyText }}</p>
      </section>

      <section v-if="chart.length" class="player-panel">
        <h2>{{ copy.chart }}</h2>
        <p class="player-muted">{{ copy.chartHint }}</p>
        <svg class="score-chart" viewBox="0 0 640 205" role="img" :aria-label="copy.chartHint">
          <g v-for="tick in [0, 25, 50, 75, 100]" :key="tick">
            <line x1="42" x2="620" :y1="168 - tick * 1.5" :y2="168 - tick * 1.5" stroke="#ddd1b9"/>
            <text x="32" :y="172 - tick * 1.5" text-anchor="end">{{ tick }}%</text>
          </g>
          <polyline v-if="chart.length > 1" :points="line" fill="none" stroke="#9a742e" stroke-width="3" stroke-linejoin="round"/>
          <g v-for="point in chart" :key="point.id">
            <circle :cx="point.x" :cy="point.y" r="5" :fill="point.passed ? '#284b39' : '#b47c2d'">
              <title>{{ date(point.created_at) }} · {{ point.percentage }}%</title>
            </circle>
            <text :x="point.x" y="193" text-anchor="middle">#{{ point.number }}</text>
          </g>
        </svg>
      </section>

      <section class="player-panel">
        <h2>{{ copy.categories }}</h2>
        <div v-for="item in categories" :key="item.category" class="category-progress">
          <div>
            <strong>{{ categoryName(item.category) }}</strong>
            <span>{{ item.accuracy == null ? copy.notPlayed : `${item.accuracy}% · ${gapToPerfect(item.accuracy)}% ${copy.remaining}` }}</span>
          </div>
          <progress :value="item.accuracy ?? 0" max="100" :aria-label="categoryName(item.category)"/>
          <small v-if="item.total">{{ item.correct }} / {{ item.total }} {{ copy.answers }}</small>
        </div>
      </section>

      <section v-if="history.length" class="player-panel">
        <h2>{{ copy.history }}</h2>
        <p class="player-muted">{{ copy.historyHint }}</p>
        <div class="table-scroll">
          <table>
            <caption class="sr-only">{{ copy.history }}</caption>
            <thead>
              <tr>
                <th scope="col">{{ copy.date }}</th>
                <th scope="col">{{ copy.category }}</th>
                <th scope="col">{{ copy.region }}</th>
                <th scope="col">{{ copy.result }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in history" :key="item.id">
                <td>{{ date(item.created_at) }}</td>
                <td>{{ categoryName(item.category) }}</td>
                <td>{{ regionName(item.region) }}</td>
                <td>
                  <span class="result-badge" :class="{ 'is-passed': item.passed }">
                    {{ item.correct }}/{{ item.total }} · {{ item.percentage }}%
                    · {{ item.passed ? copy.passed : copy.failed }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="player-reset">
        <button type="button" class="btn" :disabled="resetting" @click="reset">
          {{ resetting ? copy.resetting : copy.reset }}
        </button>
        <p v-if="resetError" class="player-message" role="alert">{{ resetError }}</p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.player-page{max-width:1160px;margin:auto}
.player-heading{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:20px;margin-bottom:28px}
.player-heading h1{color:var(--gold);font-family:var(--font-display,Georgia,serif);font-size:clamp(40px,5vw,64px);line-height:1.1}
.player-heading p,.player-muted{color:#75664d;line-height:1.6}
.player-card{display:flex;align-items:center;gap:18px;margin-bottom:24px;padding:22px;border:1px solid #c8b188;border-radius:16px;background:#ebe0c7}
.player-card>div{display:grid;gap:5px;min-width:0}
.player-card strong{font-size:1.15rem;overflow-wrap:anywhere}
.player-card span{color:#75603b}
.recent-activity{margin-left:auto}
.recent-activity strong,.recent-activity span{font-size:.85rem}
.score-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.score-stats article{display:grid;gap:9px;padding:20px;border:1px solid #d8c7a7;border-radius:12px;background:var(--card,#fffbf2)}
.score-stats span{color:#75664d;font-size:.8rem}
.score-stats strong{font-family:var(--font-display,Georgia,serif);font-size:2.4rem;line-height:1.1}
.score-stats small{font-size:1.1rem}
.player-panel{margin-top:24px;padding:24px;border:1px solid #d8c7a7;border-radius:16px;background:var(--card,#fffbf2)}
.player-panel h2{margin-top:0;font-size:1.5rem}
.score-chart{display:block;width:100%;max-height:330px;margin-top:20px;overflow:visible}
.score-chart text{fill:#79684d;font-size:10px}
.category-progress{display:grid;gap:6px;margin-top:22px}
.category-progress>div{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px}
.category-progress span,.category-progress small{color:#75664d;font-size:.8rem}
.category-progress progress{width:100%;height:10px;accent-color:#9a742e}
.table-scroll{overflow-x:auto;margin-top:18px}
table{width:100%;border-collapse:collapse;text-align:left;font-size:.85rem}
th,td{padding:13px 10px;border-bottom:1px solid #e6dac4}
th{color:#7c623a}
.result-badge{display:inline-block;padding:4px 8px;border-radius:5px;background:#f0dfbc;white-space:nowrap}
.result-badge.is-passed{background:#dde8d8}
.player-message,.player-success{padding:16px;border:1px solid;border-radius:10px;line-height:1.6}
.player-message{border-color:#c3916f;background:#fff0e0}
.player-message>p{margin-top:0}
.player-success{border-color:#aabd99;background:#e1ebdb;color:#284b39}
.empty-state{padding:35px;text-align:center}
.player-reset{margin-top:24px}
.player-reset .player-message{margin-top:16px}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
@media(max-width:650px){
  .score-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
  .player-card{flex-wrap:wrap}
  .recent-activity{width:100%;margin-left:0}
  .player-panel{padding:18px}
}
</style>