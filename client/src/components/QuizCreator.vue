<script setup>
import { computed, reactive, ref } from 'vue';
import { locale, t } from '../i18n';
import { studyCategories } from '../composables/useStudyCategory';

const blankQuestion = () => ({
  front: '',
  back: '',
  options: ['', '', '', ''],
  correctIndex: 0,
});

const form = reactive({
  title: '',
  category: 'history',
  region: 'all',
  questions: [blankQuestion()],
});

const saving = ref(false);
const error = ref('');
const notice = ref('');

const regions = [
  ['all', 'All states', 'Tous les États'],
  ['west', 'Peninsula', 'Péninsule'],
  ['east', 'East Malaysia', 'Malaisie orientale'],
  ...[
    'johor', 'kedah', 'kelantan', 'kuala-lumpur', 'labuan', 'melaka',
    'negeri-sembilan', 'pahang', 'penang', 'perak', 'perlis',
    'putrajaya', 'sabah', 'sarawak', 'selangor', 'terengganu',
  ].map(slug => {
    const name = slug.split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    return [slug, name, name];
  }),
];

const copy = computed(() => locale.value === 'fr' ? {
  title: 'Créer un quiz',
  name: 'Titre du quiz',
  topic: 'Thème',
  region: 'Région',
  question: 'Question',
  explanation: 'Explication',
  option: 'Réponse',
  correct: 'Bonne réponse',
  add: 'Ajouter une question',
  remove: 'Supprimer',
  publish: 'Publier le quiz',
  saving: 'Publication…',
  success: 'Quiz publié ! Il est disponible dans son thème et sa région.',
  invalid: 'Vérifie les champs. Les quatre réponses doivent être différentes.',
  failed: 'Publication impossible. Vérifie ta connexion et réessaie.',
  forbidden: 'La publication est réservée aux administrateurs connectés.',
  tooLarge: 'Le formulaire est trop volumineux. Réduis la longueur des textes.',
} : {
  title: 'Create a quiz',
  name: 'Quiz title',
  topic: 'Topic',
  region: 'Region',
  question: 'Question',
  explanation: 'Explanation',
  option: 'Answer',
  correct: 'Correct answer',
  add: 'Add a question',
  remove: 'Remove',
  publish: 'Publish quiz',
  saving: 'Publishing…',
  success: 'Quiz published! It is available in its topic and region.',
  invalid: 'Check the fields. All four answers must be different.',
  failed: 'Could not publish. Check your connection and try again.',
  forbidden: 'Only signed-in administrators can publish quizzes.',
  tooLarge: 'The form is too large. Shorten the question and answer text.',
});

const themeName = theme =>
  theme === 'nature' ? 'Nature' : t(`tab.${theme}`);

async function publish() {
  if (saving.value) return;

  error.value = '';
  notice.value = '';

  const questions = form.questions.map(question => ({
    front: question.front.trim(),
    back: question.back.trim(),
    options: question.options.map(option => option.trim()),
    correctIndex: question.correctIndex,
  }));

  if (
    form.title.trim().length < 3 ||
    questions.some(question =>
      question.front.length < 3 ||
      !question.back ||
      question.options.some(option => !option) ||
      new Set(
        question.options.map(option => option.toLowerCase())
      ).size !== 4
    )
  ) {
    error.value = copy.value.invalid;
    return;
  }

  saving.value = true;

  try {
    const response = await fetch('/api/account/quizzes', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title.trim(),
        category: form.category,
        region: form.region,
        questions,
      }),
    });

    if (!response.ok) {
      error.value = [401, 403].includes(response.status)
        ? copy.value.forbidden
        : response.status === 400 ? copy.value.invalid
        : response.status === 413 ? copy.value.tooLarge
        : copy.value.failed;
      return;
    }

    form.title = '';
    form.questions = [blankQuestion()];
    notice.value = copy.value.success;
  } catch {
    error.value = copy.value.failed;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <section class="creator">
    <h2>{{ copy.title }}</h2>

    <form @submit.prevent="publish">
      <fieldset :disabled="saving">
        <label>
          {{ copy.name }}
          <input
            v-model="form.title"
            minlength="3"
            maxlength="100"
            required
          />
        </label>

        <div class="creator__row">
          <label>
            {{ copy.topic }}
            <select v-model="form.category">
              <option
                v-for="theme in studyCategories"
                :key="theme"
                :value="theme"
              >
                {{ themeName(theme) }}
              </option>
            </select>
          </label>

          <label>
            {{ copy.region }}
            <select v-model="form.region">
              <option
                v-for="region in regions"
                :key="region[0]"
                :value="region[0]"
              >
                {{ locale === 'fr' ? region[2] : region[1] }}
              </option>
            </select>
          </label>
        </div>

        <section
          v-for="(question, index) in form.questions"
          :key="index"
          class="creator__question"
        >
          <header>
            <h3>{{ copy.question }} {{ index + 1 }}</h3>
            <button
              v-if="form.questions.length > 1"
              type="button"
              class="btn"
              @click="form.questions.splice(index, 1)"
            >
              {{ copy.remove }}
            </button>
          </header>

          <label>
            {{ copy.question }}
            <textarea
              v-model="question.front"
              minlength="3"
              maxlength="200"
              rows="2"
              required
            />
          </label>

          <div class="creator__row">
            <label
              v-for="(_, position) in question.options"
              :key="position"
            >
              {{ copy.option }} {{ 'ABCD'[position] }}
              <input
                v-model="question.options[position]"
                maxlength="100"
                required
              />
            </label>
          </div>

          <label>
            {{ copy.correct }}
            <select v-model.number="question.correctIndex">
              <option
                v-for="position in 4"
                :key="position"
                :value="position - 1"
              >
                {{ copy.option }} {{ 'ABCD'[position - 1] }}
              </option>
            </select>
          </label>

          <label>
            {{ copy.explanation }}
            <textarea
              v-model="question.back"
              maxlength="300"
              rows="3"
              required
            />
          </label>
        </section>

        <div class="creator__actions">
          <button
            type="button"
            class="btn"
            :disabled="form.questions.length >= 15"
            @click="form.questions.push(blankQuestion())"
          >
            + {{ copy.add }} ({{ form.questions.length }}/15)
          </button>

          <button type="submit" class="btn">
            {{ saving ? copy.saving : copy.publish }}
          </button>
        </div>
      </fieldset>

      <p v-if="error" class="creator__error" role="alert">
        {{ error }}
      </p>
      <p v-if="notice" role="status">{{ notice }}</p>
    </form>
  </section>
</template>

<style scoped>
.creator{margin-top:26px;padding:26px;border:1px solid #d8c7a7;border-radius:16px;background:var(--card,#fffbf2)}
.creator h2{margin:0 0 22px;font-size:26px}
.creator fieldset{display:grid;gap:20px;min-width:0;margin:0;padding:0;border:0}
.creator label{display:grid;gap:7px;min-width:0;font-size:14px;font-weight:700}
.creator input,.creator select,.creator textarea{box-sizing:border-box;width:100%;min-width:0;padding:11px;border:1px solid #bda986;border-radius:8px;background:#fffdf6;color:var(--forest);font:inherit}
.creator textarea{resize:vertical}
.creator__row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.creator__question{display:grid;gap:16px;padding:20px;border:1px solid #d8c7a7;border-radius:12px;background:#f5eddd}
.creator__question header,.creator__actions{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px}
.creator__question h3{margin:0}
.creator__error{color:#9a442e}
@media(max-width:600px){.creator{padding:18px}.creator__row{grid-template-columns:minmax(0,1fr)}}
</style>