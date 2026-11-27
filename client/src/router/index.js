import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../views/HomeView.vue';
import DiscoverView from '../views/DiscoverView.vue';
import QuizView from '../views/QuizView.vue';
import PassportView from '../views/PassportView.vue';
import AuthView from '../views/AuthView.vue';
import ProfileView from '../views/ProfileView.vue';
import ScoresView from '../views/ScoresView.vue';
import AdminView from '../views/AdminView.vue';
import { auth, loadSession } from '../auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/discover', name: 'discover', component: DiscoverView },
    { path: '/discover/:slug', name: 'discover-state', component: DiscoverView },
    { path: '/quiz', name: 'quiz', component: QuizView },
    { path: '/quiz/:slug', name: 'quiz-state', component: QuizView },
    { path: '/passport', name: 'passport', component: PassportView },
    {
      path: '/scores',
      component: ScoresView,
      meta: { titleKey: 'title.scores', requiresAuth: true },
    },
    {
      path: '/profile',
      component: ProfileView,
      meta: { requiresAuth: true },
    },
    {
      path: '/admin',
      name: 'admin',
      component: AdminView,
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    { path: '/login', component: AuthView },
    { path: '/register', component: AuthView },
  ],
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(async to => {
  try {
    await loadSession(Boolean(to.meta.requiresAuth));
  } catch {
    // Les pages concernées affichent les erreurs du serveur.
  }

  if (to.meta.requiresAuth && !auth.user) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }

  if (to.meta.requiresAdmin && auth.user?.role !== 'admin') {
    return '/';
  }

  if (['/login', '/register'].includes(to.path) && auth.user) {
    return '/profile';
  }
});

export default router;