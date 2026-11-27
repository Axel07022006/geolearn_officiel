import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './assets/main.css';
import './assets/controls.css';
import './i18n';

createApp(App).use(router).mount('#app');
