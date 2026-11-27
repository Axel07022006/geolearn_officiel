<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { auth, logout } from '../auth';
import { t, locale, setLocale } from '../i18n';
import Icon from './Icon.vue';

const router = useRouter();
const busy = ref(false), logoutError = ref(false);
const fr = computed(() => locale.value === 'fr');
const signOutLabel = computed(() => fr.value ? 'Se déconnecter' : 'Sign out');

const links = computed(() => [
  { to: '/', key: 'nav.home', icon: 'home' },
  { to: '/discover', key: 'nav.discover', icon: 'discover' },
  { to: '/quiz', key: 'nav.quiz', icon: 'quiz' },
  { to: '/passport', key: 'passport', icon: 'passport' },
  { to: '/scores', key: 'nav.scores', icon: 'scores' },
  { to: '/profile', key: 'nav.profile', icon: 'user' },
  ...(auth.user?.role === 'admin'
    ? [{ to: '/admin', key: 'admin' }]
    : []),
]);

function label(link) {
  if (link.key === 'passport') return fr.value ? 'Passeport' : 'Passport';
  if (link.key === 'admin') return 'Administration';
  return t(link.key);
}

async function signout() {
  if (busy.value) return;
  busy.value = true;
  logoutError.value = false;

  try {
    await logout();
    await router.push('/');
  } catch {
    logoutError.value = true;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <aside class="sidebar">
    <router-link to="/" class="brand">
      <span class="brand__row">
        <span class="brand__mark" aria-hidden="true">
          <svg class="hibiscus-logo" viewBox="0 0 64 64" width="34" height="34" fill="none">
            <path d="M24 47C14 43 7 48 7 58C17 60 24 55 26 48" fill="#84a783"/>
            <path d="M11 55 26 44" stroke="#284b39" stroke-width="2" stroke-linecap="round"/>
            <g fill="#edc777" stroke="#d0a451" stroke-width="1.2" stroke-linejoin="round">
              <path
                v-for="angle in [0,72,144,216,288]"
                :key="angle"
                :transform="`rotate(${angle} 32 32)`"
                d="M32 32C26 27 20 21 22 14C24 7 35 5 40 12C46 20 38 29 32 32Z"
              />
            </g>
            <circle cx="32" cy="32" r="5" fill="#8c542c"/>
            <path d="M32 32C38 29 42 23 47 15" stroke="#fff0c6" stroke-width="2.8" stroke-linecap="round"/>
            <g fill="#fff0c6">
              <circle cx="47" cy="14" r="2.6"/>
              <circle cx="43" cy="17" r="1.8"/>
              <circle cx="48" cy="19" r="1.8"/>
            </g>
          </svg>
        </span>
        <span class="brand__name">Geo<em>Learn</em></span>
      </span>
    </router-link>

    <nav class="sidebar__nav" :aria-label="t('nav.label')">
      <router-link
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        custom
        v-slot="{ href, navigate, isActive, isExactActive }"
      >
        <a
          :href="href"
          class="nav-link"
          :class="{ 'is-active': link.to === '/' ? isExactActive : isActive }"
          :aria-current="(link.to === '/' ? isExactActive : isActive) ? 'page' : null"
          @click="navigate"
        >
          <svg
            v-if="link.key === 'admin'"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/>
            <path d="m8 12 3 3 5-6"/>
          </svg>
          <Icon v-else :name="link.icon"/>
          <span>{{ label(link) }}</span>
        </a>
      </router-link>
    </nav>

    <div class="sidebar__footer">
      <button
        v-if="auth.user"
        type="button"
        class="nav-link logout-button"
        :aria-label="signOutLabel"
        :disabled="busy"
        @click="signout"
      >
        <Icon name="user"/>
        <span>{{ signOutLabel }}</span>
      </button>

      <p v-if="logoutError" role="alert">
        {{ fr ? 'Impossible de se déconnecter. Réessaie.' : 'Could not sign out. Try again.' }}
      </p>

      <router-link v-if="!auth.user" to="/login" class="nav-link" :aria-label="t('nav.signin')">
        <Icon name="user"/>
        <span>{{ t('nav.signin') }}</span>
      </router-link>

      <div class="lang" role="group" aria-label="Language">
        <button type="button" :class="{ 'is-active': locale === 'en' }" :aria-pressed="locale === 'en'" @click="setLocale('en')">EN</button>
        <button type="button" :class="{ 'is-active': locale === 'fr' }" :aria-pressed="locale === 'fr'" @click="setLocale('fr')">FR</button>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.brand__mark{width:44px;height:44px;background:#284b39;border-color:#b8aa71;border-radius:12px}
.hibiscus-logo{display:block}
.sidebar__footer .lang{justify-content:center;padding-inline:0}
</style>