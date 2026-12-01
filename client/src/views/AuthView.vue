<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { authenticate } from '../auth';
import { t } from '../auth-i18n';
import { locale } from '../i18n';
import GoogleSignIn from '../components/GoogleSignIn.vue';

const route = useRoute();
const router = useRouter();

const register = computed(() => route.path === '/register');

const name = ref('');
const email = ref('');
const password = ref('');
const confirm = ref('');
const busy = ref(false);
const googleBusy = ref(false);
const error = ref('');

const waiting = computed(() => busy.value || googleBusy.value);

watch(() => route.path, () => {
  error.value = '';
  password.value = '';
  confirm.value = '';
});

async function finish() {
  const destination = route.query.redirect;

  const safeDestination =
    typeof destination === 'string' &&
    /^\/(?![\\/])/.test(destination) &&
    !destination.includes('\\');

  await router.replace(
    safeDestination ? destination : '/profile'
  );
}

async function submit() {
  if (waiting.value) return;

  error.value = '';

  if (register.value && password.value !== confirm.value) {
    error.value = 'MISMATCH';
    return;
  }

  busy.value = true;

  try {
    await authenticate(
      register.value ? 'register' : 'login',
      {
        name: name.value,
        email: email.value,
        password: password.value,
      }
    );

    await finish();
  } catch (err) {
    const knownErrors = [
      'VALIDATION',
      'EMAIL_EXISTS',
      'INVALID_CREDENTIALS',
      'RATE_LIMIT',
      'NETWORK',
      'ORIGIN_REJECTED',
    ];

    error.value = knownErrors.includes(err.code)
      ? err.code : 'SERVER_ERROR';
  } finally {
    busy.value = false;
    password.value = '';
    confirm.value = '';
  }
}
</script>

<template>
  <section class="auth-page">
    <header class="page-head">
      <p class="auth-eyebrow">GEOLEARN / MALAYSIA</p>
      <h1>{{ t(register ? 'title.register' : 'title.login') }}</h1>
      <p>{{ t('auth.intro') }}</p>
    </header>

    <div class="auth-card">
      <GoogleSignIn
        :disabled="busy"
        @busy="googleBusy = $event"
        @signed-in="finish"
      />

      <p class="auth-divider">
        {{ locale === 'fr'
          ? 'ou avec ton adresse e-mail'
          : 'or with your email' }}
      </p>

      <form :aria-busy="waiting" @submit.prevent="submit">
        <fieldset class="auth-fields" :disabled="waiting">
          <label v-if="register" for="auth-name">
            {{ t('auth.name') }}
            <input
              id="auth-name"
              v-model="name"
              name="name"
              autocomplete="nickname"
              required
              minlength="2"
              maxlength="80"
            />
          </label>

          <label for="auth-email">
            {{ t('auth.email') }}
            <input
              id="auth-email"
              v-model="email"
              name="email"
              type="email"
              autocomplete="email"
              required
              maxlength="254"
            />
          </label>

          <label for="auth-password">
            {{ t('auth.password') }}
            <input
              id="auth-password"
              v-model="password"
              name="password"
              type="password"
              :autocomplete="register ? 'new-password' : 'current-password'"
              required
              minlength="10"
              maxlength="128"
              aria-describedby="password-hint"
            />
          </label>

          <p id="password-hint" class="auth-hint">
            {{ t('auth.hint') }}
          </p>

          <label v-if="register" for="auth-confirm">
            {{ t('auth.confirm') }}
            <input
              id="auth-confirm"
              v-model="confirm"
              name="confirm"
              type="password"
              autocomplete="new-password"
              required
              minlength="10"
              maxlength="128"
            />
          </label>

          <p v-if="error" class="auth-error" role="alert">
            {{ t('error.' + error) }}
          </p>

          <button type="submit" class="btn btn--solid">
            {{ t(
              waiting ? 'auth.wait'
                : register ? 'title.register' : 'title.login'
            ) }}
          </button>
        </fieldset>
      </form>

      <router-link
        class="auth-switch"
        :to="{
          path: register ? '/login' : '/register',
          query: route.query,
        }"
      >
        {{ t(register ? 'auth.loginLink' : 'auth.registerLink') }}
      </router-link>
    </div>
  </section>
</template>

<style scoped>
.auth-fields{display:grid;gap:18px;min-width:0;margin:0;padding:0;border:0}
.auth-fields label{display:grid;gap:8px;font-weight:600}
.auth-fields input{box-sizing:border-box;width:100%;min-width:0;padding:12px;border:1px solid #bda986;border-radius:8px;background:#fffdf6;color:var(--forest,#173d2e);font:inherit}
.auth-fields .auth-hint{margin:0;font-size:13px}
.auth-divider{margin:8px 0;color:var(--muted,#75664d);font-size:13px;text-align:center}
</style>