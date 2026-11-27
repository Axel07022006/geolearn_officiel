<script setup>
import { auth } from '../auth';
import { t } from '../i18n';

defineEmits(['dismiss']);
</script>

<template>
  <section v-if="!auth.user" class="join join--inline">
    <div class="join__copy">
      <h2 class="join__title">{{ t('join.title') }}</h2>

      <button type="button" class="join__skip" @click="$emit('dismiss')">
        {{ t('join.skip') }}
      </button>
    </div>

    <div class="join__actions">
      <router-link to="/login" class="btn">
        {{ t('nav.signin') }}
      </router-link>

      <router-link to="/register" class="btn">
        {{ t('join.create') }}
      </router-link>
    </div>
  </section>
</template>

<style scoped>
.join--inline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 18px 24px;
  padding: 24px clamp(16px, 3vw, 32px);
  border: 0;
  border-top: 1px solid #cdbb99;
  border-radius: 0 0 12px 12px;
  background: #e9dfcb;
  text-align: left;
}

.join__copy {
  flex: 1 1 235px;
  min-width: 0;
}

.join__title {
  margin: 0;
  font-size: clamp(20px, 2.4vw, 25px);
}

.join__actions {
  flex: 0 1 350px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.join__actions .btn {
  padding-inline: 10px;
  font-size: 14px;
  text-align: center;
}

.join--inline .join__skip {
  margin-top: 8px;
  padding: 3px 0;
  border: 0;
  background: transparent;
  color: #705325;
  box-shadow: none;
  text-decoration: underline;
  text-underline-offset: 3px;
  transform: none;
}
</style>