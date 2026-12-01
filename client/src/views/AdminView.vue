<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { auth, request } from '../auth';
import { locale } from '../i18n';
import { playerError } from '../player';
import QuizCreator from '../components/QuizCreator.vue';

const data = ref(null);
const loading = ref(false);
const error = ref('');
const page = ref(1);
let version = 0;
let disposed = false;

const isAdmin = computed(() => auth.user?.role === 'admin');

const texts = {
  fr: {
    title: 'Administration',
    refresh: 'Actualiser', loading: 'Chargement…', retry: 'Réessayer',
    users: 'Comptes inscrits', admins: 'Administrateurs',
    attempts: 'Quiz terminés', successRate: 'Quiz réussis',
    accounts: 'Comptes utilisateurs',
    name: 'Surnom', email: 'Adresse e-mail', role: 'Rôle',
    date: 'Inscription', quizzes: 'Quiz terminés',
    admin: 'Administrateur', user: 'Joueur', you: 'Toi',
    empty: 'Aucun compte à afficher.',
    previous: 'Précédente', next: 'Suivante', page: 'Page', of: 'sur',
    forbidden: 'Cet espace est réservé aux administrateurs.',
    home: 'Retour à l’accueil',
  },
  en: {
    title: 'Administration',
    refresh: 'Refresh', loading: 'Loading…', retry: 'Try again',
    users: 'Registered accounts', admins: 'Administrators',
    attempts: 'Completed quizzes', successRate: 'Quizzes passed',
    accounts: 'User accounts',
    name: 'Nickname', email: 'Email address', role: 'Role',
    date: 'Registered', quizzes: 'Completed quizzes',
    admin: 'Administrator', user: 'Player', you: 'You',
    empty: 'No accounts to display.',
    previous: 'Previous', next: 'Next', page: 'Page', of: 'of',
    forbidden: 'This area is reserved for administrators.',
    home: 'Back to home',
  },
};

const copy = computed(() => texts[locale.value] || texts.en);

const cards = computed(() => data.value ? [
  { key: 'users', value: data.value.summary.users },
  { key: 'admins', value: data.value.summary.admins },
  { key: 'attempts', value: data.value.summary.attempts },
  {
    key: 'successRate',
    value: data.value.summary.successRate,
    suffix: '%',
  },
] : []);

function date(value) {
  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleDateString(
    locale.value === 'fr' ? 'fr-FR' : 'en-GB'
  );
}

async function load(requestedPage = page.value) {
  if (!isAdmin.value) return;

  const run = ++version;
  const owner = auth.user.id;
  loading.value = true;
  error.value = '';
  data.value = null;

  try {
    const result = await request(
      `/api/admin/overview?page=${requestedPage}`
    );

    if (
      disposed || run !== version ||
      auth.user?.id !== owner || !isAdmin.value
    ) return;

    data.value = result;
    page.value = result.pagination.page;
  } catch (err) {
    if (
      !disposed && run === version &&
      auth.user?.id === owner && isAdmin.value
    ) {
      error.value = err.status === 403
        ? copy.value.forbidden : playerError(err);
    }
  } finally {
    if (!disposed && run === version) loading.value = false;
  }
}

watch([() => auth.user?.id, () => auth.user?.role], () => {
  version++;
  data.value = null;
  error.value = '';
  page.value = 1;
  loading.value = false;
  if (isAdmin.value) load(1);
}, { immediate: true });

onBeforeUnmount(() => {
  disposed = true;
  version++;
});
</script>

<template>
  <div class="admin-page">
    <header class="admin-heading">
      <h1>{{ copy.title }}</h1>
      <button
        v-if="isAdmin"
        type="button"
        class="btn"
        :disabled="loading"
        @click="load()"
      >
        {{ copy.refresh }} ↻
      </button>
    </header>

    <section v-if="!isAdmin" class="admin-panel">
      <p>{{ copy.forbidden }}</p>
      <router-link to="/" class="btn">{{ copy.home }}</router-link>
    </section>

    <template v-else>
      <p v-if="loading" role="status">{{ copy.loading }}</p>

      <div v-if="error" class="admin-error" role="alert">
        <p>{{ error }}</p>
        <button type="button" class="btn" @click="load()">
          {{ copy.retry }}
        </button>
      </div>

      <template v-if="data && !loading">
        <div class="admin-stats">
          <article v-for="card in cards" :key="card.key">
            <span>{{ copy[card.key] }}</span>
            <strong>
              {{ card.value }}<small v-if="card.suffix">{{ card.suffix }}</small>
            </strong>
          </article>
        </div>

        <section class="admin-panel">
          <h2>{{ copy.accounts }}</h2>
          <p v-if="!data.users.length">{{ copy.empty }}</p>

          <div v-else class="admin-table">
            <table>
              <caption class="sr-only">{{ copy.accounts }}</caption>
              <thead>
                <tr>
                  <th scope="col">{{ copy.name }}</th>
                  <th scope="col">{{ copy.email }}</th>
                  <th scope="col">{{ copy.role }}</th>
                  <th scope="col">{{ copy.date }}</th>
                  <th scope="col">{{ copy.quizzes }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="user in data.users" :key="user.id">
                  <td>
                    <strong>{{ user.name }}</strong>
                    <small
                      v-if="user.id === auth.user?.id"
                      class="admin-you"
                    >
                      {{ copy.you }}
                    </small>
                  </td>
                  <td>{{ user.email }}</td>
                  <td>
                    <span
                      class="role-badge"
                      :class="{ 'is-admin': user.role === 'admin' }"
                    >
                      {{ user.role === 'admin' ? copy.admin : copy.user }}
                    </span>
                  </td>
                  <td>{{ date(user.created_at) }}</td>
                  <td>{{ user.attempts }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <nav
            v-if="data.pagination.totalPages > 1"
            class="admin-pagination"
            :aria-label="copy.accounts"
          >
            <button
              type="button"
              class="btn"
              :disabled="page <= 1 || loading"
              @click="load(page - 1)"
            >
              ← {{ copy.previous }}
            </button>
            <span>
              {{ copy.page }} {{ page }} {{ copy.of }}
              {{ data.pagination.totalPages }}
            </span>
            <button
              type="button"
              class="btn"
              :disabled="page >= data.pagination.totalPages || loading"
              @click="load(page + 1)"
            >
              {{ copy.next }} →
            </button>
          </nav>
        </section>
      </template>

      <QuizCreator :key="auth.user.id" />
    </template>
  </div>
</template>

<style scoped>
.admin-page{max-width:1160px;margin:auto;color:var(--forest,#173d2e)}
.admin-heading{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:20px;margin-bottom:30px}
.admin-heading h1{margin:0;color:var(--gold,#8a6a14);font:600 clamp(36px,5vw,64px)/1.1 var(--font-display,Georgia,serif);overflow-wrap:anywhere}
.admin-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.admin-stats article{display:grid;gap:14px;padding:24px;border:1px solid #d8c7a7;border-radius:13px;background:var(--card,#fffbf2);box-shadow:0 4px 0 #c9b999}
.admin-stats article>span{color:#75664d;font-size:13px}
.admin-stats strong{font:600 40px/1.1 var(--font-display,Georgia,serif)}
.admin-stats small{margin-left:3px;font-size:22px}
.admin-panel{margin-top:26px;padding:26px;border:1px solid #d8c7a7;border-radius:16px;background:var(--card,#fffbf2)}
.admin-panel h2{margin:0;font-size:26px}
.admin-table{overflow-x:auto;margin-top:20px}
table{width:100%;border-collapse:collapse;text-align:left;font-size:14px}
th,td{padding:15px 12px;border-bottom:1px solid #e6dac4;vertical-align:middle}
th{color:#7c623a;font-size:12px}
td:first-child{min-width:130px}
td:nth-child(2){overflow-wrap:anywhere}
.role-badge{display:inline-block;padding:5px 9px;border:1px solid #d1b988;border-radius:20px;background:#f3e7cf;color:#71552b;font-size:11px;white-space:nowrap}
.role-badge.is-admin{border-color:#42634d;background:#284b39;color:#fff1ca}
.admin-you{display:inline-block;margin-left:7px;color:#8a6a14;font-size:11px}
.admin-pagination{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:15px;margin-top:24px}
.admin-pagination>span{color:#75664d;font-size:13px}
.admin-error{padding:18px;border:1px solid #c3916f;border-radius:10px;background:#fff0e0}
.admin-error p{margin-top:0}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
@media(max-width:800px){.admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:500px){.admin-panel{padding:18px}.admin-stats article{padding:18px}.admin-stats strong{font-size:32px}.admin-pagination{justify-content:center}}
</style>