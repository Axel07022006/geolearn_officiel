<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { authenticate } from '../auth';
import { t } from '../auth-i18n';

const route = useRoute();
const router = useRouter();

const register = computed(() => route.path === '/register');

const name = ref('');
const email = ref('');
const password = ref('');
const confirm = ref('');
const busy = ref(false);
const error = ref('');

watch(
  () => route.path,
  () => {
    error.value = '';
    password.value = '';
    confirm.value = '';
  }
);

async function submit() {
  if (busy.value) return;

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

    const destination = route.query.redirect;

    const safeDestination =
      typeof destination === 'string' &&
      /^\/(?!\/)/.test(destination);

    await router.replace(
      safeDestination ? destination : '/profile'
    );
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
      ? err.code
      : 'SERVER_ERROR';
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

      <h1>
        {{ t(register ? 'title.register' : 'title.login') }}
      </h1>

      <p>{{ t('auth.intro') }}</p>
    </header>

    <form
      class="auth-card"
      :aria-busy="busy"
      @submit.prevent="submit"
    >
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

      <button
        type="submit"
        class="btn btn--solid"
        :disabled="busy"
      >
        {{
          t(
            busy
              ? 'auth.wait'
              : register
                ? 'title.register'
                : 'title.login'
          )
        }}
      </button>

      <router-link
        class="auth-switch"
        :to="{
          path: register ? '/login' : '/register',
          query: route.query,
        }"
      >
        {{ t(register ? 'auth.loginLink' : 'auth.registerLink') }}
      </router-link>
    </form>
  </section>
</template>