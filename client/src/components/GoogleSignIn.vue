<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { authenticate, request } from '../auth';
import { loadGoogle } from '../google';
import { locale } from '../i18n';

const props = defineProps({
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['signed-in', 'busy']);

const container = ref(null);
const loading = ref(true);
const busy = ref(false);
const error = ref('');

let disposed = false;
let generation = 0;

const copy = computed(() => locale.value === 'fr' ? {
  loading: 'Chargement de Google…',
  waiting: 'Connexion…',
  retry: 'Réessayer Google',
  NETWORK: 'Connexion au serveur impossible.',
  RATE_LIMIT: 'Trop de tentatives. Réessaie plus tard.',
  GOOGLE_DISABLED: 'La connexion Google n’est pas encore configurée.',
  GOOGLE_INVALID: 'La connexion Google n’a pas pu être vérifiée.',
  GOOGLE_EXPIRED: 'La tentative a expiré. Réessaie.',
  GOOGLE_EMAIL_UNVERIFIED: 'Google doit vérifier ton adresse e-mail.',
  EMAIL_EXISTS_GOOGLE:
    'Un compte GeoLearn utilise déjà cette adresse. Connecte-toi avec son mot de passe.',
  fallback: 'Connexion Google indisponible. Réessaie.',
} : {
  loading: 'Loading Google…',
  waiting: 'Signing in…',
  retry: 'Try Google again',
  NETWORK: 'Could not connect to the server.',
  RATE_LIMIT: 'Too many attempts. Try again later.',
  GOOGLE_DISABLED: 'Google sign-in has not been configured yet.',
  GOOGLE_INVALID: 'Google sign-in could not be verified.',
  GOOGLE_EXPIRED: 'This sign-in attempt expired. Try again.',
  GOOGLE_EMAIL_UNVERIFIED: 'Google must verify your email address.',
  EMAIL_EXISTS_GOOGLE:
    'A GeoLearn account already uses this email. Sign in with its password.',
  fallback: 'Google sign-in is unavailable. Try again.',
});

const message = computed(() =>
  copy.value[error.value] || copy.value.fallback
);

async function receive(response, run) {
  if (
    disposed ||
    run !== generation ||
    busy.value ||
    props.disabled
  ) return;

  busy.value = true;
  error.value = '';
  emit('busy', true);

  try {
    await authenticate('google', {
      credential: response.credential,
    });

    if (!disposed && run === generation) {
      emit('signed-in');
    }
  } catch (err) {
    if (!disposed && run === generation) {
      error.value = err.code || 'GOOGLE_UNAVAILABLE';
      container.value?.replaceChildren();
    }
  } finally {
    if (!disposed) {
      busy.value = false;
      emit('busy', false);
    }
  }
}

async function initialize() {
  if (busy.value || props.disabled) return;

  const run = ++generation;
  loading.value = true;
  error.value = '';
  container.value?.replaceChildren();

  try {
    const client = await loadGoogle();
    if (disposed || run !== generation) return;

    const config = await request('/api/auth/google/challenge', {
      method: 'POST',
    });

    if (disposed || run !== generation) return;

    client.initialize({
      client_id: config.clientId,
      nonce: config.nonce,
      auto_select: false,
      callback: response => receive(response, run),
    });

    client.renderButton(container.value, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      width: 280,
      locale: locale.value === 'fr' ? 'fr' : 'en',
    });
  } catch (err) {
    if (!disposed && run === generation) {
      error.value = err.code || 'GOOGLE_UNAVAILABLE';
    }
  } finally {
    if (!disposed && run === generation) {
      loading.value = false;
    }
  }
}

onMounted(initialize);

onBeforeUnmount(() => {
  disposed = true;
  generation++;
});
</script>

<template>
  <div class="google-signin" :aria-busy="loading || busy">
    <p v-if="loading" role="status">{{ copy.loading }}</p>

    <div
      ref="container"
      class="google-signin__button"
      :inert="disabled || busy"
    />

    <p v-if="busy" role="status">{{ copy.waiting }}</p>

    <template v-if="error">
      <p class="auth-error" role="alert">{{ message }}</p>
      <button
        type="button"
        class="btn btn--outline"
        :disabled="disabled || busy"
        @click="initialize"
      >
        {{ copy.retry }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.google-signin{display:grid;justify-items:center;gap:12px}
.google-signin p{margin:0;font-size:13px;text-align:center}
.google-signin__button{max-width:100%}
</style>