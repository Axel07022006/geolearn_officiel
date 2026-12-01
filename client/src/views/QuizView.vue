<script setup>
import {
  computed, nextTick, onBeforeUnmount, onMounted, ref, watch,
} from 'vue';
import { useRoute } from 'vue-router';
import {
  matchesRegion, useStudyRegion,
} from '../composables/useStudyRegion';
import {
  studyCategories, useStudyCategory,
} from '../composables/useStudyCategory';
import { quizQuestions } from '../data/quiz';
import { locale, t } from '../i18n';
import { auth, request } from '../auth';
import {
  getPlayerProfile, getPlayerProgress, submitAttempt, playerError,
} from '../player';

const route = useRoute();
const {
  filter, regionTitle, regionOptions, regionLabel, changeRegion, stateName,
} = useStudyRegion('quiz');
const { category, selectCategory, leaveCategory } = useStudyCategory();

const images = import.meta.glob('../assets/discover/*-{en,fr}.webp', {
  eager: true, import: 'default', query: '?url',
});

const image = theme =>
  images[`../assets/discover/${theme}-${locale.value}.webp`] ||
  images[`../assets/discover/${theme}-en.webp`];

const themeName = theme =>
  theme === 'nature' ? 'Nature' : t(`tab.${theme}`);

const translate = value => value?.[locale.value] ?? value?.en ?? '';

const texts = {
  fr: {
    choose: 'Choisis ton défi', questions: 'questions disponibles',
    back: 'Tous les défis', prepare: 'Prépare ton quiz',
    number: 'Nombre de questions', all: 'Tout', start: 'Lancer le quiz',
    random: 'Questions et réponses mélangées, sans répétition.',
    objective: 'Objectif : au moins 70 % de bonnes réponses.',
    recent: 'Meilleur score récent', none: 'Aucun essai récent',
    records: 'Scores parmi tes 20 derniers quiz enregistrés, pour cette région.',
    recordsError: 'Scores récents indisponibles.', loading: 'Chargement…',
    question: 'Question', of: 'sur', answer: 'Choisis une réponse',
    validate: 'Valider', next: 'Question suivante', result: 'Voir le résultat',
    correct: 'Bonne réponse !', wrong: 'Pas cette fois.',
    passed: 'Défi réussi !', failed: 'Encore un peu d’entraînement',
    replay: 'Nouveau tirage', configure: 'Modifier le quiz',
    review: 'À revoir', scores: 'Voir mes scores',
    empty: 'Aucune question disponible.',
    saving: 'Enregistrement…', saved: 'Résultat enregistré.',
    retry: 'Réessayer',
    guest: 'Connecte-toi avant ton prochain quiz pour enregistrer ta progression.',
    signin: 'Se connecter',
    unavailable: 'Rejoue pour préparer un nouvel enregistrement.',
    changed: 'Le compte connecté a changé. Lance un nouveau quiz.',
    stamp: 'Tampon débloqué !', passport: 'Voir mon passeport',
    national: 'Malaisie · Repère national',
    quiz: 'Choisir un quiz', standard: 'Questions Discover',
    published: 'Quiz de l’administrateur',
    quizzesError: 'Les quiz publiés sont momentanément indisponibles.',
  },
  en: {
    choose: 'Choose your challenge', questions: 'questions available',
    back: 'All challenges', prepare: 'Set up your quiz',
    number: 'Number of questions', all: 'All', start: 'Start the quiz',
    random: 'Questions and answers shuffled, without repeats.',
    objective: 'Target: at least 70% correct answers.',
    recent: 'Recent best score', none: 'No recent attempts',
    records: 'Scores from your last 20 saved quizzes, for this region.',
    recordsError: 'Recent scores unavailable.', loading: 'Loading…',
    question: 'Question', of: 'of', answer: 'Choose an answer',
    validate: 'Check answer', next: 'Next question', result: 'See result',
    correct: 'Correct!', wrong: 'Not this time.',
    passed: 'Challenge passed!', failed: 'A little more practice',
    replay: 'New random quiz', configure: 'Change quiz settings',
    review: 'Review your answers', scores: 'See my scores',
    empty: 'No questions available.',
    saving: 'Saving…', saved: 'Result saved.',
    retry: 'Try again',
    guest: 'Sign in before your next quiz to save your progress.',
    signin: 'Sign in',
    unavailable: 'Play again to prepare a new saved attempt.',
    changed: 'The signed-in account changed. Start a new quiz.',
    stamp: 'Stamp unlocked!', passport: 'View my passport',
    national: 'Malaysia · National foundation',
    quiz: 'Choose a quiz', standard: 'Discover questions',
    published: 'Administrator quizzes',
    quizzesError: 'Published quizzes are temporarily unavailable.',
  },
};

const label = computed(() => texts[locale.value] || texts.en);

const heading = ref(null);
const amount = ref(10);
const started = ref(false);
const finished = ref(false);
const questions = ref([]);
const index = ref(0);
const selected = ref(null);
const validated = ref(false);
const score = ref(0);
const answers = ref([]);
const saveStatus = ref('idle');
const saveError = ref('');

const history = ref([]);
const loading = ref(false);
const recordsError = ref(false);

const publishedQuizzes = ref([]);
const selectedQuizId = ref('');
const quizzesLoading = ref(false);
const quizzesError = ref(false);

let version = 0;
let recordsVersion = 0;
let quizzesVersion = 0;
let disposed = false;
let attemptKey = '';
let ownerId = null;
let runQuizId = null;
let runCategory = '';
let runRegion = '';
let epochPromise = Promise.resolve(null);

const regional = computed(() =>
  quizQuestions.filter(question => matchesRegion(question, filter.value))
);

const standardBank = computed(() =>
  regional.value.filter(question => question.category === category.value)
);

const availableQuizzes = computed(() =>
  publishedQuizzes.value.filter(quiz =>
    quiz.category === category.value && quiz.region === filter.value
  )
);

const selectedQuiz = computed(() =>
  availableQuizzes.value.find(quiz => quiz.id === selectedQuizId.value)
);

const bank = computed(() =>
  selectedQuiz.value ? selectedQuiz.value.questions : standardBank.value
);

const counts = computed(() => Object.fromEntries(
  studyCategories.map(theme => [
    theme,
    regional.value.filter(question => question.category === theme).length +
    publishedQuizzes.value
      .filter(quiz => quiz.category === theme && quiz.region === filter.value)
      .reduce((total, quiz) => total + quiz.questions.length, 0),
  ])
));

const validAmount = computed(() =>
  Number.isInteger(amount.value) &&
  amount.value >= 1 &&
  amount.value <= bank.value.length
);

const shortcuts = computed(() =>
  [...new Set([5, 10, 15, 20, 40, bank.value.length])]
    .filter(number => number > 0 && number <= bank.value.length)
);

const current = computed(() => questions.value[index.value]);
const last = computed(() => index.value === questions.value.length - 1);
const answered = computed(() => index.value + Number(validated.value));

const percentage = computed(() => questions.value.length
  ? Math.round(score.value / questions.value.length * 1000) / 10 : 0
);

const passed = computed(() =>
  questions.value.length > 0 &&
  score.value * 100 >= questions.value.length * 70
);

const localState = computed(() =>
  !['all', 'west', 'east'].includes(runRegion)
);

const mistakes = computed(() =>
  questions.value.filter((question, position) =>
    answers.value[position]?.optionIndex > 0
  )
);

const place = computed(() => {
  if (current.value?.scope === 'national') return label.value.national;
  return current.value?.state
    ? stateName(current.value.state) : regionTitle.value;
});

const records = computed(() => Object.fromEntries(
  studyCategories.map(theme => {
    const values = history.value
      .filter(attempt =>
        attempt.category === theme &&
        attempt.region === filter.value &&
        Number(attempt.total) > 0
      )
      .map(attempt => Number(attempt.correct) / Number(attempt.total) * 100);

    return [
      theme,
      values.length ? Math.round(Math.max(...values) * 10) / 10 : null,
    ];
  })
));

function shuffle(items) {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function resetAnswer() {
  selected.value = null;
  validated.value = false;
}

function configure() {
  version++;
  started.value = false;
  finished.value = false;
  questions.value = [];
  index.value = 0;
  score.value = 0;
  answers.value = [];
  saveStatus.value = 'idle';
  saveError.value = '';
  resetAnswer();
}

function chooseDefaultQuiz() {
  selectedQuizId.value = standardBank.value.length
    ? '' : availableQuizzes.value[0]?.id || '';
}

function start() {
  if (
    !validAmount.value ||
    saveStatus.value === 'saving' ||
    (started.value && !finished.value)
  ) return;

  version++;
  ownerId = auth.user?.id ?? null;
  attemptKey = crypto.randomUUID();
  runQuizId = selectedQuiz.value?.id || null;
  runCategory = category.value;
  runRegion = filter.value;
  index.value = 0;
  score.value = 0;
  answers.value = [];
  finished.value = false;
  resetAnswer();

  saveStatus.value = ownerId ? 'idle' : 'guest';
  saveError.value = '';

  epochPromise = ownerId
    ? getPlayerProfile()
      .then(data => Number(data.profile.progress_epoch))
      .catch(() => null)
    : Promise.resolve(null);

  questions.value = shuffle(bank.value)
    .slice(0, amount.value)
    .map(question => ({
      ...question,
      options: shuffle(question.options.map((text, answerIndex) => ({
        text, answerIndex,
      }))),
    }));

  started.value = true;
}

function advance() {
  if (!selected.value || !current.value || finished.value) return;

  if (!validated.value) {
    validated.value = true;
    if (selected.value.answerIndex === 0) score.value++;

    answers.value.push({
      questionId: current.value.id,
      optionIndex: selected.value.answerIndex,
    });
  } else if (last.value) {
    finished.value = true;
    saveResult();
  } else {
    index.value++;
    resetAnswer();
  }
}

async function loadQuizzes() {
  const run = ++quizzesVersion;
  quizzesLoading.value = true;
  quizzesError.value = false;

  try {
    const result = await request('/api/account/quizzes');
    if (disposed || run !== quizzesVersion) return;

    publishedQuizzes.value = result.quizzes || [];

    if (!started.value) {
      if (!standardBank.value.length && !selectedQuiz.value) {
        chooseDefaultQuiz();
      }
      amount.value = Math.min(10, bank.value.length);
    }
  } catch {
    if (!disposed && run === quizzesVersion) quizzesError.value = true;
  } finally {
    if (!disposed && run === quizzesVersion) quizzesLoading.value = false;
  }
}

async function loadRecords() {
  const run = ++recordsVersion;
  const userId = auth.user?.id;

  loading.value = Boolean(userId);
  recordsError.value = false;

  if (!userId) {
    history.value = [];
    return;
  }

  try {
    const data = await getPlayerProgress();

    if (
      !disposed && run === recordsVersion &&
      userId === auth.user?.id
    ) {
      history.value = data.history || [];
    }
  } catch {
    if (
      !disposed && run === recordsVersion &&
      userId === auth.user?.id
    ) {
      recordsError.value = true;
    }
  } finally {
    if (!disposed && run === recordsVersion) loading.value = false;
  }
}

async function saveResult() {
  if (
    !finished.value ||
    ['saving', 'saved'].includes(saveStatus.value)
  ) return;

  if (!ownerId) {
    saveStatus.value = 'guest';
    return;
  }

  if (ownerId !== auth.user?.id) {
    saveStatus.value = 'unavailable';
    saveError.value = label.value.changed;
    return;
  }

  const run = version;
  const payload = {
    attemptKey,
    category: runCategory,
    region: runRegion,
    answers: answers.value.map(answer => ({ ...answer })),
    ...(runQuizId ? { customQuizId: runQuizId } : {}),
  };

  saveStatus.value = 'saving';
  saveError.value = '';

  const epoch = await epochPromise;
  if (disposed || run !== version) return;

  if (!Number.isSafeInteger(epoch) || epoch < 0) {
    saveStatus.value = 'unavailable';
    saveError.value = label.value.unavailable;
    return;
  }

  if (ownerId !== auth.user?.id) {
    saveStatus.value = 'unavailable';
    saveError.value = label.value.changed;
    return;
  }

  try {
    const result = await submitAttempt({ ...payload, epoch });

    if (
      disposed || run !== version ||
      ownerId !== auth.user?.id
    ) return;

    score.value = result.correct;
    saveStatus.value = 'saved';
    loadRecords();
  } catch (error) {
    if (
      disposed || run !== version ||
      ownerId !== auth.user?.id
    ) return;

    saveError.value = playerError(error);
    saveStatus.value = [
      'PROGRESS_RESET', 'UNAUTHENTICATED', 'ATTEMPT_CONFLICT',
    ].includes(error.code) ? 'unavailable' : 'error';
  }
}

watch([filter, category], () => {
  configure();
  chooseDefaultQuiz();
  amount.value = Math.min(10, bank.value.length);
}, { immediate: true });

watch(selectedQuizId, () => {
  configure();
  amount.value = Math.min(10, bank.value.length);
});

watch([category, started, finished, index], async () => {
  await nextTick();
  if (!disposed) heading.value?.focus();
});

watch(() => auth.user?.id, () => {
  history.value = [];
  configure();
  loadRecords();
}, { immediate: true });

onMounted(loadQuizzes);

onBeforeUnmount(() => {
  disposed = true;
  version++;
  recordsVersion++;
  quizzesVersion++;
});
</script>

<template>
  <div class="quiz">
    <header class="quiz__header">
      <h1>Quiz</h1>
      <label class="quiz__region">
        <span>{{ regionLabel }}</span>
        <select
          class="nav-link"
          :value="filter"
          :disabled="saveStatus === 'saving'"
          @change="changeRegion($event.target.value)"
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

    <p v-if="quizzesLoading" class="quiz__muted" role="status">
      {{ label.loading }}
    </p>
    <p v-else-if="quizzesError" class="quiz__muted" role="alert">
      {{ label.quizzesError }}
      <button type="button" class="quiz__link" @click="loadQuizzes">
        {{ label.retry }}
      </button>
    </p>

    <section v-if="!category">
      <div class="quiz__intro">
        <h2 ref="heading" tabindex="-1">{{ label.choose }}</h2>
        <p>{{ regionTitle }} · {{ label.objective }}</p>
      </div>

      <div class="quiz__themes">
        <button
          v-for="theme in studyCategories"
          :key="theme"
          type="button"
          class="quiz__theme"
          :disabled="!counts[theme]"
          @click="selectCategory(theme)"
        >
          <img :src="image(theme)" alt="" width="76" height="96" />
          <span class="quiz__theme-info">
            <strong>{{ themeName(theme) }}</strong>
            <small>{{ counts[theme] }} {{ label.questions }}</small>
            <small
              v-if="auth.user && !loading && !recordsError"
              class="quiz__record"
            >
              {{ records[theme] === null
                ? label.none
                : `${label.recent} : ${records[theme]} %` }}
            </small>
          </span>
          <span class="quiz__arrow" aria-hidden="true">↗</span>
        </button>
      </div>

      <p v-if="loading" class="quiz__muted" role="status">
        {{ label.loading }}
      </p>
      <p v-else-if="recordsError" class="quiz__muted">
        {{ label.recordsError }}
        <button type="button" class="quiz__link" @click="loadRecords">
          {{ label.retry }}
        </button>
      </p>
      <p v-else-if="auth.user" class="quiz__muted">{{ label.records }}</p>
    </section>

    <template v-else>
      <div class="quiz__navigation">
        <button
          type="button"
          class="quiz__link"
          :disabled="saveStatus === 'saving'"
          @click="leaveCategory"
        >
          ← {{ label.back }}
        </button>
        <span>{{ themeName(category) }} · {{ regionTitle }}</span>
      </div>

      <label
        v-if="!started && availableQuizzes.length"
        class="quiz__count-label"
      >
        {{ label.quiz }}
        <select v-model="selectedQuizId" class="quiz__custom-select">
          <option value="" :disabled="!standardBank.length">
            {{ label.standard }}
          </option>
          <optgroup :label="label.published">
            <option
              v-for="quiz in availableQuizzes"
              :key="quiz.id"
              :value="quiz.id"
            >
              {{ quiz.title }} ({{ quiz.questions.length }})
            </option>
          </optgroup>
        </select>
      </label>

      <section v-if="!bank.length" class="quiz__panel">
        <p>{{ label.empty }}</p>
      </section>

      <form
        v-else-if="!started"
        class="quiz__panel"
        @submit.prevent="start"
      >
        <div class="quiz__setup-heading">
          <img :src="image(category)" alt="" width="64" height="80" />
          <div>
            <h2 ref="heading" tabindex="-1">{{ label.prepare }}</h2>
            <p class="quiz__muted">{{ label.objective }}</p>
            <p v-if="selectedQuiz" class="quiz__muted">
              {{ selectedQuiz.title }}
            </p>
          </div>
        </div>

        <label class="quiz__count-label" for="quiz-count">
          {{ label.number }}
        </label>
        <div class="quiz__counts">
          <button
            v-for="number in shortcuts"
            :key="number"
            type="button"
            class="btn"
            :aria-pressed="amount === number"
            @click="amount = number"
          >
            {{ number === bank.length
              ? `${label.all} (${number})` : number }}
          </button>
        </div>
        <input
          id="quiz-count"
          v-model.number="amount"
          class="quiz__input"
          type="number"
          min="1"
          :max="bank.length"
          step="1"
          required
        />
        <p class="quiz__muted">
          1 – {{ bank.length }} · {{ label.random }}
        </p>
        <button type="submit" class="btn" :disabled="!validAmount">
          {{ label.start }} →
        </button>
      </form>

      <section v-else-if="finished" class="quiz__panel">
        <div class="quiz__result-heading">
          <strong class="quiz__percentage">{{ percentage }} %</strong>
          <div>
            <h2 ref="heading" tabindex="-1">
              {{ passed ? label.passed : label.failed }}
            </h2>
            <p>{{ score }} / {{ questions.length }}</p>
          </div>
        </div>

        <p v-if="saveStatus === 'saving'" role="status">{{ label.saving }}</p>
        <p v-if="saveStatus === 'saved'" role="status">✓ {{ label.saved }}</p>
        <p v-if="saveStatus === 'guest'">
          {{ label.guest }}
          <router-link
            :to="{ path: '/login', query: { redirect: route.fullPath } }"
          >
            {{ label.signin }}
          </router-link>
        </p>
        <p v-if="saveError" role="alert">{{ saveError }}</p>

        <p
          v-if="saveStatus === 'saved' && passed && localState"
          class="quiz__stamp"
        >
          ✓ {{ label.stamp }}
          <router-link
            :to="{ name: 'passport', query: { state: filter } }"
          >
            {{ label.passport }} →
          </router-link>
        </p>

        <div class="quiz__counts">
          <button
            v-if="saveStatus === 'error'"
            type="button"
            class="btn"
            @click="saveResult"
          >
            {{ label.retry }}
          </button>
          <button
            type="button"
            class="btn"
            :disabled="saveStatus === 'saving'"
            @click="start"
          >
            {{ label.replay }}
          </button>
          <button
            type="button"
            class="btn"
            :disabled="saveStatus === 'saving'"
            @click="configure"
          >
            {{ label.configure }}
          </button>
          <router-link
            v-if="saveStatus === 'saved'"
            to="/scores"
            class="btn"
          >
            {{ label.scores }}
          </router-link>
        </div>

        <div v-if="mistakes.length" class="quiz__review">
          <h3>{{ label.review }} · {{ mistakes.length }}</h3>
          <details v-for="question in mistakes" :key="question.id">
            <summary>{{ translate(question.front) }}</summary>
            <p>{{ translate(question.back) }}</p>
          </details>
        </div>
      </section>

      <section v-else-if="current" class="quiz__arena">
        <header class="quiz__arena-top">
          <span>{{ themeName(category) }}</span>
          <strong>
            {{ label.question }} {{ index + 1 }}
            {{ label.of }} {{ questions.length }}
          </strong>
          <progress
            :value="answered"
            :max="questions.length"
            :aria-label="label.question"
          />
        </header>

        <form class="quiz__question" @submit.prevent="advance">
          <p class="quiz__place">{{ place }}</p>
          <h2 ref="heading" tabindex="-1">{{ translate(current.front) }}</h2>

          <fieldset :key="`${attemptKey}-${index}`" :disabled="validated">
            <legend class="quiz__sr-only">{{ label.answer }}</legend>
            <label
              v-for="(option, position) in current.options"
              :key="option.answerIndex"
              class="quiz__option"
              :class="{
                picked: selected === option,
                correct: validated && option.answerIndex === 0,
                wrong: validated && selected === option && option.answerIndex !== 0,
              }"
            >
              <input
                v-model="selected"
                type="radio"
                name="answer"
                :value="option"
              />
              <b aria-hidden="true">{{ 'ABCD'[position] }}</b>
              <span>{{ translate(option.text) }}</span>
              <strong
                v-if="validated && option.answerIndex === 0"
                aria-hidden="true"
              >✓</strong>
              <strong
                v-else-if="validated && selected === option"
                aria-hidden="true"
              >×</strong>
            </label>
          </fieldset>

          <div v-if="validated" class="quiz__feedback" role="status">
            <strong>
              {{ selected?.answerIndex === 0 ? label.correct : label.wrong }}
            </strong>
            <p>{{ translate(current.back) }}</p>
          </div>

          <div class="quiz__actions">
            <span>{{ answered }} / {{ questions.length }}</span>
            <button type="submit" class="btn" :disabled="!selected">
              {{ !validated ? label.validate : last ? label.result : label.next }} →
            </button>
          </div>
        </form>
      </section>
    </template>
  </div>
</template>

<style scoped>
.quiz{max-width:1160px;margin:auto;color:var(--forest,#173d2e)}
.quiz__header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:20px;margin-bottom:28px;padding-bottom:24px;border-bottom:1px solid #d9ccb6}
.quiz__header h1{margin:0;color:var(--gold,#8a6a14);font:600 clamp(42px,5.2vw,68px)/1.1 var(--font-display,Georgia,serif);letter-spacing:-.035em}
.quiz__region{display:grid;gap:6px;font-size:13px;font-weight:700;color:#79684e}
.quiz__region select{width:230px;max-width:100%;padding:10px 12px}
.quiz__intro{margin-bottom:25px}
.quiz__intro h2{margin:0;font-size:28px}
.quiz__intro p,.quiz__muted{color:#79684e;font-size:13px;line-height:1.6}
.quiz__themes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}
.quiz__theme{display:flex;align-items:center;gap:18px;min-width:0;padding:16px;border:1px solid #ad9166;border-radius:13px;background:var(--card,#fffbf2);box-shadow:0 5px 0 #2f241b;text-align:left;cursor:pointer;transition:transform .18s,box-shadow .18s}
.quiz__theme img,.quiz__setup-heading img{display:block;flex:none;object-fit:cover;border-radius:8px;border:1px solid #b69a71}
.quiz__theme-info{display:grid;gap:8px;min-width:0}
.quiz__theme-info>strong{font:600 23px/1.2 var(--font-display,Georgia,serif);color:var(--forest);overflow-wrap:anywhere}
.quiz__theme-info small{font-size:12px;color:#79684e}
.quiz__theme-info .quiz__record{color:#876323;font-weight:700}
.quiz__arrow{display:grid;place-items:center;flex:none;width:30px;height:30px;margin-left:auto;border:1px solid #bd9b5a;border-radius:50%;background:#f1dfb9;color:#79531f;font-size:21px}
.quiz__theme:disabled{opacity:.5;cursor:default}
.quiz__theme:active:enabled{transform:translateY(3px);box-shadow:0 2px 0 #2f241b}
.quiz__navigation{display:flex;justify-content:space-between;flex-wrap:wrap;gap:14px;margin-bottom:24px;font-size:13px;color:#79684e}
.quiz__link{padding:0;border:0;background:none;color:#725223;font:inherit;font-weight:700;cursor:pointer}
.quiz__link:hover{text-decoration:underline;text-underline-offset:4px}
.quiz__panel{padding:clamp(22px,4vw,38px);border:1px solid #cdb994;border-radius:16px;background:var(--card,#fffbf2);box-shadow:0 5px 0 #d1c2a5}
.quiz__setup-heading,.quiz__result-heading{display:flex;align-items:center;gap:22px;margin-bottom:25px}
.quiz__setup-heading h2,.quiz__result-heading h2{margin:0;font-size:28px}
.quiz__count-label{display:block;margin-bottom:14px;font-weight:700}
.quiz__counts{display:flex;flex-wrap:wrap;gap:13px;margin:20px 0;padding:3px}
.quiz__counts .btn[aria-pressed=true]{outline:3px solid var(--forest);outline-offset:3px}
.quiz__input{box-sizing:border-box;width:150px;max-width:100%;padding:11px 14px;border:1px solid #bda986;border-radius:8px;background:#fffdf6;color:var(--forest);font-family:inherit;font-size:20px;font-weight:700}
.quiz__custom-select{display:block;width:100%;margin-top:10px;padding:12px;border:1px solid #bda986;border-radius:8px;background:#fffdf6;color:var(--forest);font:inherit}
.quiz__arena{overflow:hidden;border:1px solid #bba078;border-radius:18px;background:var(--card,#fffbf2);box-shadow:0 7px 0 #2f241b}
.quiz__arena-top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:15px;padding:22px 28px;background:var(--forest,#173d2e);color:#f7ead0;font-size:13px}
.quiz__arena-top>span{color:#e9c878;font:600 21px var(--font-display,Georgia,serif)}
.quiz__arena-top progress{display:block;width:100%;height:9px;accent-color:#e9c878}
.quiz__question{padding:clamp(22px,4vw,40px)}
.quiz__place{text-align:center;color:#8b6c36;font-size:14px;font-weight:700}
.quiz__question h2{max-width:850px;margin:12px auto 35px;text-align:center;font:600 clamp(24px,3.2vw,38px)/1.35 var(--font-display,Georgia,serif)}
.quiz__question fieldset{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:17px;min-width:0;margin:0;padding:0;border:0}
.quiz__option{position:relative;display:flex;align-items:center;gap:13px;min-width:0;min-height:78px;box-sizing:border-box;padding:17px;border:1px solid #bda783;border-radius:10px;background:#f7eddb;box-shadow:0 4px 0 #bcab8b;color:#332319;cursor:pointer;transition:transform .16s,box-shadow .16s}
.quiz__option input,.quiz__sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.quiz__option>b{display:grid;place-items:center;flex:none;width:32px;height:32px;border:1px solid #bda783;border-radius:8px;background:#fffbf2;color:#806538;font-size:13px}
.quiz__option>span{font-size:15px;line-height:1.5;overflow-wrap:anywhere}
.quiz__option>strong{margin-left:auto;font-size:22px}
.quiz__option.picked{transform:translateY(-3px);border-color:#8a6a14;background:#f1d792;box-shadow:0 7px 0 #3e3020}
.quiz__option.correct{transform:none;background:#e0ebdd;border-color:#52764b;box-shadow:0 4px 0 #7f9c75}
.quiz__option.wrong{transform:none;background:#f5ddd3;border-color:#a7523e;box-shadow:0 4px 0 #be907f}
fieldset:disabled .quiz__option{cursor:default}
.quiz__option:focus-within,.quiz__theme:focus-visible,.quiz__link:focus-visible{outline:3px solid #79531f;outline-offset:4px}
.quiz__feedback{margin-top:25px;padding:17px 20px;border-left:4px solid var(--gold);border-radius:6px;background:#f3ead7;line-height:1.6}
.quiz__feedback p{margin:7px 0 0;font-size:14px}
.quiz__actions{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-top:28px}
.quiz__actions>span{color:#79684e;font-size:12px}
.quiz__percentage{color:var(--gold);font:600 clamp(35px,5vw,60px) var(--font-display,Georgia,serif);white-space:nowrap}
.quiz__result-heading p{margin-bottom:0;font-weight:700}
.quiz__stamp{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:15px;border:1px solid #b5c3a7;border-radius:9px;background:#e8eddf;color:#284b39}
.quiz__stamp a{margin-left:auto}
.quiz__panel a:not(.btn){color:#725223;text-decoration:underline;text-underline-offset:3px}
.quiz__review{margin-top:30px;padding-top:20px;border-top:1px solid #dccdb4}
.quiz__review details{margin-top:12px;padding:15px;border:1px solid #d5c5a7;border-radius:8px;background:#f8f0e0}
.quiz__review summary{font-weight:700;line-height:1.6;cursor:pointer}
.quiz__review p{color:#79684e;font-size:14px;line-height:1.7}
.quiz h2:focus{outline:none}
@media(hover:hover) and (pointer:fine){.quiz__theme:hover:enabled{transform:translateY(-5px);box-shadow:0 10px 0 #2f241b,0 16px 24px #2f241b20}.quiz__question fieldset:not(:disabled) .quiz__option:not(.picked):hover{transform:translateY(-3px);box-shadow:0 7px 0 #bcab8b}}
@media(max-width:750px){.quiz__themes{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.quiz__question fieldset{grid-template-columns:minmax(0,1fr)}.quiz__theme{gap:13px}.quiz__theme-info>strong{font-size:21px}.quiz__result-heading{align-items:flex-start;flex-direction:column;gap:12px}.quiz__actions{flex-wrap:wrap}.quiz__actions .btn{margin-left:auto}.quiz__stamp a{margin-left:0}.quiz__navigation>span{width:100%}}
@media(max-width:400px){.quiz__region,.quiz__region select{width:100%}.quiz__theme img{width:60px;height:80px}.quiz__theme{padding:12px}.quiz__arrow{width:25px;height:25px}}
@media(prefers-reduced-motion:reduce){.quiz__theme,.quiz__option{transition:none}}
</style>