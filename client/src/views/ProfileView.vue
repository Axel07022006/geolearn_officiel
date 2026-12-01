<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import { auth, loadSession, request } from '../auth';
import { locale, t } from '../i18n';
import { studyCategories } from '../composables/useStudyCategory';
import PlayerAvatar from '../components/PlayerAvatar.vue';
import {
  getPlayerProfile,
  getPlayerProgress,
  updatePlayerProfile,
  updatePassword,
  playerError,
} from '../player';

const loading = ref(true);
const loaded = ref(false);
const saving = ref(false);
const error = ref('');
const saveState = ref('idle');
const saveError = ref('');

const progress = ref(null);
const statsLoading = ref(false);
const statsError = ref('');

const changing = ref(false);
const showPassword = ref(false);
const passwordError = ref('');
const passwordNotice = ref('');
const adminMessage = ref('');

const avatars = ['hibiscus', 'hornbill', 'tiger', 'turtle'];

const form = reactive({
  name: '',
  avatar: 'hibiscus',
  favoriteCategory: 'history',
});

const passwords = reactive({
  currentPassword: '',
  newPassword: '',
  confirmation: '',
});

const passwordFields = [
  {
    key: 'currentPassword',
    label: 'current',
    autocomplete: 'current-password',
    min: 1,
  },
  {
    key: 'newPassword',
    label: 'password',
    autocomplete: 'new-password',
    min: 10,
  },
  {
    key: 'confirmation',
    label: 'confirmation',
    autocomplete: 'new-password',
    min: 10,
  },
];

let ready = false;
let disposed = false;
let ownerId = null;
let generation = 0;
let statsGeneration = 0;
let lastSaved = '';
let saveTimer = null;
let inFlight = null;

const texts = {
  fr: {
    title: 'Profil',
    card: 'Carte d’explorateur',
    level: 'Niveau',
    beginner: 'Curieux',
    explorer: 'Explorateur',
    mapper: 'Cartographe',
    nextLevel: 'XP avant le prochain niveau',
    customize: 'Ton identité',
    name: 'Surnom',
    avatar: 'Choisis ton compagnon',
    hibiscus: 'Hibiscus',
    hornbill: 'Calao',
    tiger: 'Tigre',
    turtle: 'Tortue',
    favorite: 'Ton prochain terrain d’exploration',
    pending: 'Modifications en attente…',
    saving: 'Enregistrement…',
    saved: 'Modifications enregistrées.',
    loading: 'Chargement…',
    invalidName: 'Le surnom doit contenir entre 2 et 80 caractères, sans caractères de contrôle.',
    accountChanged: 'La session a changé. Reconnecte-toi ou recharge le profil.',
    security: 'Changer mon mot de passe',
    current: 'Mot de passe actuel',
    password: 'Nouveau mot de passe',
    confirmation: 'Confirmer le nouveau mot de passe',
    hint: 'Entre 10 et 128 caractères.',
    show: 'Afficher les mots de passe',
    change: 'Modifier mon mot de passe',
    changing: 'Modification…',
    mismatch: 'Les nouveaux mots de passe ne correspondent pas.',
    changed: 'Mot de passe modifié. Tes autres sessions ont été fermées.',
    account: 'Ton compte',
    email: 'Adresse e-mail',
    role: 'Rôle',
    admin: 'Administrateur',
    user: 'Joueur',
    adminCheck: 'Vérifier mon accès administrateur',
    adminOk: 'Accès administrateur confirmé.',
    play: 'Explorer ce thème',
    scores: 'Voir mes scores',
    points: 'Chaque bonne réponse dans un quiz enregistré rapporte 10 XP.',
    retry: 'Réessayer',
    signin: 'Se connecter',
    statsUnavailable: 'Les statistiques sont momentanément indisponibles.',
    google: 'Connexion Google',
    googleInfo: 'Ce compte utilise Google. Ton mot de passe se gère depuis ton compte Google.',
  },
  en: {
    title: 'Profile',
    card: 'Explorer card',
    level: 'Level',
    beginner: 'Curious',
    explorer: 'Explorer',
    mapper: 'Mapmaker',
    nextLevel: 'XP to the next level',
    customize: 'Your identity',
    name: 'Nickname',
    avatar: 'Choose your companion',
    hibiscus: 'Hibiscus',
    hornbill: 'Hornbill',
    tiger: 'Tiger',
    turtle: 'Turtle',
    favorite: 'Your next field of exploration',
    pending: 'Changes pending…',
    saving: 'Saving…',
    saved: 'Changes saved.',
    loading: 'Loading…',
    invalidName: 'Your nickname must contain 2 to 80 characters, without control characters.',
    accountChanged: 'Your session changed. Sign in again or reload your profile.',
    security: 'Change my password',
    current: 'Current password',
    password: 'New password',
    confirmation: 'Confirm new password',
    hint: 'Between 10 and 128 characters.',
    show: 'Show passwords',
    change: 'Change my password',
    changing: 'Changing…',
    mismatch: 'The new passwords do not match.',
    changed: 'Password changed. Your other sessions were signed out.',
    account: 'Your account',
    email: 'Email address',
    role: 'Role',
    admin: 'Administrator',
    user: 'Player',
    adminCheck: 'Check my administrator access',
    adminOk: 'Administrator access confirmed.',
    play: 'Explore this topic',
    scores: 'See my scores',
    points: 'Each correct answer in a saved quiz earns 10 XP.',
    retry: 'Try again',
    signin: 'Sign in',
    statsUnavailable: 'Statistics are temporarily unavailable.',
    google: 'Google sign-in',
    googleInfo: 'This account uses Google. Manage your password through your Google account.',
  },
};

const copy = computed(() => texts[locale.value] || texts.en);
const hasStats = computed(() => Boolean(progress.value?.summary));
const xp = computed(() => Number(progress.value?.summary.xp) || 0);
const level = computed(() => Number(progress.value?.summary.level) || 1);
const canChangePassword = ref(true);

const rank = computed(() =>
  xp.value < 100 ? copy.value.beginner
    : xp.value < 500 ? copy.value.explorer : copy.value.mapper
);

const saveFailed = computed(() =>
  ['invalid', 'error'].includes(saveState.value)
);

const saveMessage = computed(() => {
  if (saveState.value === 'invalid') return copy.value.invalidName;
  if (saveState.value === 'error') return saveError.value;
  return copy.value[saveState.value] || '';
});

const categoryName = key =>
  key === 'nature' ? 'Nature' : t(`tab.${key}`);

const isCurrent = (run, owner) =>
  !disposed && run === generation && owner === auth.user?.id;

function snapshot() {
  return {
    name: form.name.trim(),
    avatar: form.avatar,
    favoriteCategory: form.favoriteCategory,
  };
}

function nameIsValid() {
  const name = form.name.trim();

  return name.length >= 2 &&
    name.length <= 80 &&
    !/[\u0000-\u001f\u007f]/.test(form.name);
}

async function loadStats() {
  const run = generation;
  const owner = ownerId;
  const statsRun = ++statsGeneration;

  statsLoading.value = true;
  statsError.value = '';

  try {
    const data = await getPlayerProgress();

    if (isCurrent(run, owner) && statsRun === statsGeneration) {
      progress.value = data;
    }
  } catch (err) {
    if (isCurrent(run, owner) && statsRun === statsGeneration) {
      statsError.value = playerError(err);
    }
  } finally {
    if (isCurrent(run, owner) && statsRun === statsGeneration) {
      statsLoading.value = false;
    }
  }
}

async function load() {
  const run = ++generation;
  const owner = auth.user?.id;

  clearTimeout(saveTimer);
  ownerId = owner;
  ready = false;
  loaded.value = false;
  loading.value = Boolean(owner);
  saving.value = false;
  progress.value = null;
  statsError.value = '';
  statsLoading.value = false;
  saveState.value = 'idle';
  saveError.value = '';
  adminMessage.value = '';
  error.value = '';

  if (!owner) {
    error.value = copy.value.accountChanged;
    return;
  }

  loadStats();

  try {
    const account = await getPlayerProfile();
    if (!isCurrent(run, owner)) return;

    Object.assign(form, {
      name: account.user.name,
      avatar: avatars.includes(account.profile.avatar)
        ? account.profile.avatar : 'hibiscus',
      favoriteCategory: studyCategories.includes(
        account.profile.favorite_category
      ) ? account.profile.favorite_category : 'history',
    });

    canChangePassword.value = account.user.has_password !== false &&
      account.user.has_password !== 0;

    lastSaved = JSON.stringify(snapshot());
    loaded.value = true;
    ready = true;
  } catch (err) {
    if (isCurrent(run, owner)) error.value = playerError(err);
  } finally {
    if (isCurrent(run, owner)) loading.value = false;
  }
}

async function drainSaves(run, owner) {
  saving.value = true;

  try {
    while (isCurrent(run, owner)) {
      if (!nameIsValid()) {
        saveState.value = 'invalid';
        return false;
      }

      const value = snapshot();
      const serialized = JSON.stringify(value);

      if (serialized === lastSaved) {
        if (saveState.value !== 'idle') saveState.value = 'saved';
        return true;
      }

      saveState.value = 'saving';
      saveError.value = '';

      await updatePlayerProfile(value);
      if (!isCurrent(run, owner)) return false;

      lastSaved = serialized;

      try {
        await loadSession(true);
      } catch {
        // Le profil est déjà enregistré ; l'actualisation peut être réessayée.
      }
    }

    return false;
  } catch (err) {
    if (isCurrent(run, owner)) {
      saveState.value = 'error';
      saveError.value = playerError(err);
    }

    return false;
  } finally {
    if (isCurrent(run, owner)) saving.value = false;
  }
}

function save() {
  clearTimeout(saveTimer);

  if (!ready || disposed || ownerId !== auth.user?.id) {
    return Promise.resolve(false);
  }

  if (inFlight?.run === generation) return inFlight.promise;

  const job = { run: generation, promise: null };
  inFlight = job;

  job.promise = drainSaves(job.run, ownerId).finally(() => {
    if (inFlight === job) inFlight = null;
  });

  return job.promise;
}

function scheduleSave() {
  if (!ready) return;
  clearTimeout(saveTimer);

  if (JSON.stringify(snapshot()) === lastSaved && !saving.value) {
    saveState.value = 'idle';
    return;
  }

  saveState.value = nameIsValid() ? 'pending' : 'invalid';

  if (nameIsValid()) {
    saveTimer = setTimeout(save, 600);
  }
}

async function changePassword() {
  if (changing.value || !canChangePassword.value) return;

  passwordError.value = '';
  passwordNotice.value = '';

  if (passwords.newPassword !== passwords.confirmation) {
    passwordError.value = copy.value.mismatch;
    return;
  }

  const run = generation;
  const owner = ownerId;
  changing.value = true;

  try {
    await updatePassword({
      currentPassword: passwords.currentPassword,
      newPassword: passwords.newPassword,
    });

    if (!isCurrent(run, owner)) return;

    Object.assign(passwords, {
      currentPassword: '',
      newPassword: '',
      confirmation: '',
    });

    showPassword.value = false;
    passwordNotice.value = copy.value.changed;
  } catch (err) {
    if (isCurrent(run, owner)) {
      passwordError.value = playerError(err);
    }
  } finally {
    if (isCurrent(run, owner)) changing.value = false;
  }
}

async function checkAdmin() {
  const run = generation;
  const owner = ownerId;
  adminMessage.value = '';

  try {
    await request('/api/admin/overview');

    if (isCurrent(run, owner)) {
      adminMessage.value = copy.value.adminOk;
    }
  } catch (err) {
    if (isCurrent(run, owner)) {
      adminMessage.value = playerError(err);
    }
  }
}

watch(() => auth.user?.id, () => {
  Object.assign(passwords, {
    currentPassword: '',
    newPassword: '',
    confirmation: '',
  });

  passwordError.value = '';
  passwordNotice.value = '';
  showPassword.value = false;
  changing.value = false;

  load();
}, { immediate: true });

onBeforeRouteLeave(async () => {
  clearTimeout(saveTimer);

  if (ready && ownerId === auth.user?.id && nameIsValid()) {
    await save();
  }

  return true;
});

onBeforeUnmount(() => {
  disposed = true;
  ready = false;
  clearTimeout(saveTimer);
  generation++;
  statsGeneration++;
});
</script>

<template>
  <div class="profile-page">
    <header class="profile-heading">
      <h1>{{ copy.title }}</h1>
    </header>

    <p v-if="loading" role="status">{{ copy.loading }}</p>

    <div v-if="error" class="profile-message" role="alert">
      <p>{{ error }}</p>
      <button
        v-if="auth.user"
        type="button"
        class="btn"
        @click="load"
      >
        {{ copy.retry }}
      </button>
      <router-link
        v-else
        to="/login?redirect=/profile"
        class="btn"
      >
        {{ copy.signin }}
      </router-link>
    </div>

    <div v-if="!loading && loaded" class="profile-grid">
      <aside class="explorer-card">
        <span class="card-label">{{ copy.card }}</span>
        <PlayerAvatar :kind="form.avatar" :size="130" />
        <h2>{{ form.name || auth.user?.name }}</h2>

        <template v-if="hasStats">
          <span class="card-rank">
            {{ rank }} · {{ copy.level }} {{ level }}
          </span>
          <p>{{ xp }} XP</p>
          <progress
            :value="xp % 100"
            max="100"
            :aria-label="copy.level"
          />
          <small>{{ 100 - xp % 100 }} {{ copy.nextLevel }}</small>
          <p class="card-note">{{ copy.points }}</p>
        </template>

        <p
          v-if="statsLoading"
          class="card-note"
          role="status"
        >
          {{ copy.loading }}
        </p>

        <div
          v-else-if="statsError"
          class="card-note"
          role="status"
        >
          <p>{{ copy.statsUnavailable }}</p>
          <button
            type="button"
            class="text-button"
            @click="loadStats"
          >
            {{ copy.retry }}
          </button>
        </div>

        <router-link to="/scores" class="card-link">
          {{ copy.scores }} →
        </router-link>
      </aside>

      <div class="profile-forms">
        <section class="profile-panel">
          <h2>{{ copy.customize }}</h2>

          <label>
            {{ copy.name }}
            <input
              v-model="form.name"
              autocomplete="nickname"
              required
              minlength="2"
              maxlength="80"
              :aria-invalid="saveState === 'invalid'"
              aria-describedby="profile-save-status"
              @input="scheduleSave"
              @blur="save"
              @keydown.enter.prevent="save"
            />
          </label>

          <fieldset>
            <legend>{{ copy.avatar }}</legend>

            <div class="avatar-picker">
              <button
                v-for="avatar in avatars"
                :key="avatar"
                type="button"
                :aria-pressed="form.avatar === avatar"
                @click="form.avatar = avatar; save()"
              >
                <PlayerAvatar :kind="avatar" :size="58" />
                <span>{{ copy[avatar] }}</span>
              </button>
            </div>
          </fieldset>

          <div class="favorite-block">
            <label>
              {{ copy.favorite }}
              <select v-model="form.favoriteCategory" @change="save">
                <option
                  v-for="category in studyCategories"
                  :key="category"
                  :value="category"
                >
                  {{ categoryName(category) }}
                </option>
              </select>
            </label>

            <router-link
              :to="{
                path: '/discover',
                query: { theme: form.favoriteCategory },
              }"
              class="btn"
            >
              {{ copy.play }} ↗
            </router-link>
          </div>

          <p
            id="profile-save-status"
            class="save-status"
            :class="{ 'is-error': saveFailed }"
            :role="saveFailed ? 'alert' : 'status'"
          >{{ saveMessage }}</p>

          <button
            v-if="saveState === 'error'"
            type="button"
            class="btn"
            :disabled="saving"
            @click="save"
          >
            {{ copy.retry }}
          </button>
        </section>

        <form
          v-if="canChangePassword"
          class="profile-panel"
          @submit.prevent="changePassword"
        >
          <h2>{{ copy.security }}</h2>

          <fieldset class="password-fields" :disabled="changing">
            <label v-for="field in passwordFields" :key="field.key">
              {{ copy[field.label] }}
              <input
                v-model="passwords[field.key]"
                :type="showPassword ? 'text' : 'password'"
                :autocomplete="field.autocomplete"
                :minlength="field.min"
                maxlength="128"
                required
              />
              <small v-if="field.key === 'newPassword'">
                {{ copy.hint }}
              </small>
            </label>

            <label class="show-password">
              <input v-model="showPassword" type="checkbox" />
              {{ copy.show }}
            </label>
          </fieldset>

          <p
            v-if="passwordError"
            class="profile-message"
            role="alert"
          >
            {{ passwordError }}
          </p>

          <p
            v-if="passwordNotice"
            class="profile-success"
            role="status"
          >
            {{ passwordNotice }}
          </p>

          <button type="submit" class="btn" :disabled="changing">
            {{ changing ? copy.changing : copy.change }}
          </button>
        </form>

        <section v-else class="profile-panel">
          <h2>{{ copy.google }}</h2>
          <p>{{ copy.googleInfo }}</p>
        </section>

        <section class="profile-panel">
          <h2>{{ copy.account }}</h2>

          <dl>
            <dt>{{ copy.email }}</dt>
            <dd>{{ auth.user?.email }}</dd>
            <dt>{{ copy.role }}</dt>
            <dd>
              {{ auth.user?.role === 'admin' ? copy.admin : copy.user }}
            </dd>
          </dl>

          <template v-if="auth.user?.role === 'admin'">
            <button type="button" class="btn" @click="checkAdmin">
              {{ copy.adminCheck }}
            </button>
            <p v-if="adminMessage" role="status">{{ adminMessage }}</p>
          </template>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.profile-page{max-width:1100px;margin:auto}
.profile-heading{margin-bottom:28px}
.profile-heading h1{color:var(--gold);font-family:var(--font-display,Georgia,serif);font-size:clamp(40px,5vw,64px);line-height:1.1}
.profile-grid{display:grid;grid-template-columns:minmax(220px,300px) minmax(0,1fr);align-items:start;gap:28px}
.explorer-card{display:flex;align-items:center;flex-direction:column;gap:12px;padding:28px 22px;border:1px solid #bca06d;border-radius:18px;background:#e9ddc1;box-shadow:0 5px 0 #c9b48c;text-align:center}
.card-label{color:#8a662d;font-size:.67rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
.explorer-card h2{max-width:100%;font-size:1.75rem;overflow-wrap:anywhere}
.explorer-card p{margin:0}
.explorer-card progress{width:100%;accent-color:#284b39}
.explorer-card small,.card-note{color:#75603b;font-size:.78rem;line-height:1.6}
.card-rank{padding:5px 10px;border-radius:20px;background:#284b39;color:#fff5df;font-size:.75rem}
.card-link,.text-button{color:#725223;text-decoration:underline;text-underline-offset:4px}
.card-link{margin-top:10px;font-size:.85rem}
.text-button{padding:0;border:0;background:none;font:inherit;cursor:pointer}
.profile-forms{display:grid;min-width:0;gap:24px}
.profile-panel{display:grid;gap:20px;padding:24px;border:1px solid #d8c7a7;border-radius:16px;background:var(--card,#fffbf2)}
.profile-panel h2{margin:0;font-size:1.45rem}
.profile-panel label{display:grid;gap:7px;font-size:.9rem;font-weight:700}
.profile-panel input:not([type="checkbox"]),.profile-panel select{box-sizing:border-box;width:100%;min-width:0;padding:12px;border:1px solid #bda986;border-radius:8px;background:#fffdf6;color:var(--forest);font:inherit}
.profile-panel small{color:#79684e;font-size:.75rem;font-weight:400}
.profile-panel fieldset{min-width:0;margin:0;padding:0;border:0}
.profile-panel legend{margin-bottom:10px;font-size:.9rem;font-weight:700}
.password-fields{display:grid;gap:20px}
.avatar-picker{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
.avatar-picker button{display:flex;align-items:center;flex-direction:column;gap:5px;padding:8px 3px;border:1px solid #d6c3a0;border-radius:10px;background:#f5ebd5;color:#6e5734;font-size:.7rem;cursor:pointer}
.avatar-picker button[aria-pressed="true"]{border-color:#92702f;background:#e8d29d;box-shadow:0 0 0 2px #92702f}
.avatar-picker button:focus-visible,.text-button:focus-visible{outline:3px solid #79531f;outline-offset:4px}
.profile-panel .btn{justify-self:start}
.favorite-block{display:grid;gap:14px}
.favorite-block>.btn{justify-self:end}
.save-status{margin:0;color:#557044;font-size:.8rem}
.save-status:empty{display:none}
.save-status.is-error{color:#9a442e}
.profile-panel .show-password{display:flex;align-items:center;font-weight:400}
.show-password input{accent-color:#92702f}
.profile-message,.profile-success{margin:0;padding:12px;border:1px solid;border-radius:8px;line-height:1.6}
.profile-message{border-color:#c3916f;background:#fff0e0}
.profile-message>p{margin-top:0}
.profile-success{border-color:#aabd99;background:#e1ebdb}
dl{display:grid;gap:7px;margin:0}
dt{color:#79684e;font-size:.75rem}
dd{margin:0 0 10px;overflow-wrap:anywhere}
@media(max-width:750px){.profile-grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:420px){.avatar-picker{grid-template-columns:repeat(2,minmax(0,1fr))}.profile-panel{padding:18px}.favorite-block>.btn{justify-self:stretch}}
</style>