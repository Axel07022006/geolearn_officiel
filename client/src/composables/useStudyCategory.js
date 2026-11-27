import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

export const studyCategories = ['history', 'nature', 'geography', 'culture', 'states', 'figures'];

// Keep the chosen theme in the URL so the browser Back button also works.
export function useStudyCategory() {
  const route = useRoute();
  const router = useRouter();
  const category = computed(() =>
    studyCategories.includes(route.query.theme) ? route.query.theme : ''
  );

  function selectCategory(theme) {
    if (!studyCategories.includes(theme)) return;
    return router.push({ path: route.path, query: { ...route.query, theme } });
  }

  function leaveCategory() {
    const query = { ...route.query };
    delete query.theme;
    return router.push({ path: route.path, query });
  }

  return { category, selectCategory, leaveCategory };
}
