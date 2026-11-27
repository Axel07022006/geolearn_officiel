import { ref } from 'vue';

const messages = {
  en: {
    'brand.tagline': 'Malaysia learning platform',
    'nav.label': 'Main navigation',
    'nav.home': 'Home', 'nav.discover': 'Discover', 'nav.quiz': 'Quiz',
    'nav.scores': 'Scores', 'nav.profile': 'Profile', 'nav.signin': 'Sign in',
    'home.title': 'Discover Malaysia',
    'home.subtitle': 'Explore the history, culture and heritage of every region.',
    'home.loadError': 'Could not load the states. Check that the server is running.',
    'home.loading': 'Loading the map…',
    'map.label': 'Interactive map of Malaysia. Select a state to read about it.',
    'map.west': 'WEST MALAYSIA', 'map.east': 'EAST MALAYSIA',
    'map.federal': 'Federal territories',
    'card.selected': 'SELECTED STATE',
    'card.choose': 'What do you want to do?',
    'card.discover': 'Discover', 'card.quiz': 'Quiz',
    'region.West Malaysia': 'West Malaysia', 'region.East Malaysia': 'East Malaysia',
    'join.title': 'Join GeoLearn and track your progress!',
    'join.google': 'Continue with Google',
    'join.create': 'Create an account',
    'join.skip': 'or continue without an account',
    'discover.subtitle': 'Learn about the history and heritage of each region.',
    'discover.filters': 'Filter by region',
    'discover.front': 'Front', 'discover.back': 'Back', 'discover.malaysia': 'Malaysia',
    'discover.flip': 'Click to flip',
    'discover.prev': 'Previous', 'discover.next': 'Next card',
    'discover.card': 'Card', 'discover.of': 'of',
    'discover.empty': 'No cards here yet. Try another tab or another region.',
    'filter.all': 'All states', 'filter.west': 'Peninsular Malaysia', 'filter.east': 'East Malaysia',
    'tab.history': 'History', 'tab.culture': 'Culture & Heritage', 'tab.geography': 'Geography',
    'tab.states': 'States & Regions', 'tab.figures': 'Important Figures',
    'source.history': 'Source: national history curriculum', 'source.culture': 'Source: GeoLearn',
    'source.geography': 'Source: GeoLearn', 'source.states': 'Source: GeoLearn', 'source.figures': 'Source: GeoLearn',
    'page.soon': 'This page is coming soon.',
    'page.back': 'Back to home',
    'title.discover': 'Discover', 'title.quiz': 'Quiz', 'title.scores': 'Scores',
    'title.profile': 'Profile', 'title.login': 'Sign in', 'title.register': 'Create an account',
  },
  fr: {
    'brand.tagline': "Plateforme d'apprentissage sur la Malaisie",
    'nav.label': 'Navigation principale',
    'nav.home': 'Accueil', 'nav.discover': 'Découvrir', 'nav.quiz': 'Quiz',
    'nav.scores': 'Scores', 'nav.profile': 'Profil', 'nav.signin': 'Se connecter',
    'home.title': 'Découvrir la Malaisie',
    'home.subtitle': "Explorez l'histoire, la culture et le patrimoine de chaque région.",
    'home.loadError': 'Impossible de charger les États. Vérifiez que le serveur est lancé.',
    'home.loading': 'Chargement de la carte…',
    'map.label': 'Carte interactive de la Malaisie. Sélectionnez un État pour en savoir plus.',
    'map.west': 'MALAISIE OCCIDENTALE', 'map.east': 'MALAISIE ORIENTALE',
    'map.federal': 'Territoires fédéraux',
    'card.selected': 'ÉTAT SÉLECTIONNÉ',
    'card.choose': 'Que voulez-vous faire ?',
    'card.discover': 'Découvrir', 'card.quiz': 'Quiz',
    'region.West Malaysia': 'Malaisie occidentale', 'region.East Malaysia': 'Malaisie orientale',
    'join.title': 'Rejoignez GeoLearn et suivez votre progression !',
    'join.google': 'Continuer avec Google',
    'join.create': 'Créer un compte',
    'join.skip': 'ou continuer sans compte',
    'discover.subtitle': "Apprenez l'histoire et le patrimoine de chaque région.",
    'discover.filters': 'Filtrer par région',
    'discover.front': 'Recto', 'discover.back': 'Verso', 'discover.malaysia': 'Malaisie',
    'discover.flip': 'Cliquez pour retourner',
    'discover.prev': 'Précédent', 'discover.next': 'Carte suivante',
    'discover.card': 'Carte', 'discover.of': 'sur',
    'discover.empty': "Pas encore de cartes ici. Essayez un autre onglet ou une autre région.",
    'filter.all': 'Tous les États', 'filter.west': 'Malaisie péninsulaire', 'filter.east': 'Malaisie orientale',
    'tab.history': 'Histoire', 'tab.culture': 'Culture & patrimoine', 'tab.geography': 'Géographie',
    'tab.states': 'États & régions', 'tab.figures': 'Personnages importants',
    'source.history': "Source : programme national d'histoire", 'source.culture': 'Source : GeoLearn',
    'source.geography': 'Source : GeoLearn', 'source.states': 'Source : GeoLearn', 'source.figures': 'Source : GeoLearn',
    'page.soon': 'Cette page arrive bientôt.',
    'page.back': "Retour à l'accueil",
    'title.discover': 'Découvrir', 'title.quiz': 'Quiz', 'title.scores': 'Scores',
    'title.profile': 'Profil', 'title.login': 'Se connecter', 'title.register': 'Créer un compte',
  },
};

const saved = localStorage.getItem('locale');
export const locale = ref(saved === 'fr' ? 'fr' : 'en');
document.documentElement.lang = locale.value;

export function setLocale(l) {
  locale.value = l;
  localStorage.setItem('locale', l);
  document.documentElement.lang = l;
}

// Lit locale.value : les templates se mettent à jour quand la langue change
export function t(key) {
  return messages[locale.value][key] ?? key;
}