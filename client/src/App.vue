<script setup>
import SideBar from './components/SideBar.vue';
</script>

<template>
  <div class="app">
    <SideBar />
    <main class="app__main">
      <router-view />
    </main>
  </div>
</template>
