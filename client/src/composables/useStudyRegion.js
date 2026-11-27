import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { fetchStates } from '../api/states';
import { locale, t } from '../i18n';

export function matchesRegion(card, region) {
  if (region === 'all' || card.scope === 'national') return true;
  if (region === 'west' || region === 'east') {
    return card.area === region || card.area === 'both';
  }
  return card.state === region;
}

export function useStudyRegion(page) {
  const route = useRoute();
  const router = useRouter();
  const states = ref([]);

  const humanize = (slug) => slug.split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  const stateName = (slug) =>
    states.value.find((state) => state.slug === slug)?.name ?? humanize(slug);

  const filter = computed(() => {
    if (typeof route.params.slug === 'string') return route.params.slug;
    return ['west', 'east'].includes(route.query.area) ? route.query.area : 'all';
  });

  const regionOptions = computed(() => {
    const options = ['all', 'west', 'east'].map((value) => ({
      value,
      label: t(`filter.${value}`),
    }));
    const available = states.value.map((state) => ({ value: state.slug, label: state.name }));
    if (![...options, ...available].some((option) => option.value === filter.value)) {
      available.push({ value: filter.value, label: stateName(filter.value) });
    }
    return [...options, ...available.sort((a, b) => a.label.localeCompare(b.label, locale.value))];
  });

  const regionTitle = computed(() => filter.value === 'all'
    ? t('discover.malaysia')
    : regionOptions.value.find((option) => option.value === filter.value)?.label
  );
  const regionLabel = computed(() => locale.value === 'fr' ? 'Changer de région' : 'Change region');


  function changeRegion(value) {
    if (value === 'all') return router.push({ name: page });
    if (value === 'west' || value === 'east') {
      return router.push({ name: page, query: { area: value } });
    }
    return router.push({ name: page + '-state', params: { slug: value } });
  }


  onMounted(async () => {
    try {
      states.value = await fetchStates();
    } catch {
      // The current region and the national filters remain available.
    }
  });

  return { filter, regionTitle, regionOptions, regionLabel, stateName, changeRegion };
}
