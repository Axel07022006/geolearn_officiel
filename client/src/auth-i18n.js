import {
  t as originalT,
  locale,
} from './i18n';

export {
  locale,
  setLocale,
} from './i18n';

const messages = {
  en: {
    'auth.name': 'Display name',
    'auth.email': 'Email address',
    'auth.password': 'Password',
    'auth.confirm': 'Confirm password',
    'auth.hint': 'Use 10 to 128 characters.',
    'auth.intro': 'Continue your journey through Malaysia.',
    'auth.wait': 'Please wait…',
    'auth.logout': 'Sign out',
    'auth.admin': 'Administration',
    'auth.user': 'Learner',
    'auth.welcome': 'Your account',
    'auth.role': 'Role',
    'auth.adminInfo':
      'Your administrator access is active. Content management will be added in the next step.',
    'auth.check': 'Verify administrator access',
    'auth.verified':
      'Administrator access verified by the server.',
    'auth.loginLink':
      'Already have an account? Sign in',
    'auth.registerLink':
      'New here? Create an account',

    'error.VALIDATION':
      'Check the fields: name 2–80 characters, valid email, password 10–128 characters.',
    'error.MISMATCH':
      'Passwords do not match.',
    'error.EMAIL_EXISTS':
      'This email is already registered. Sign in instead.',
    'error.INVALID_CREDENTIALS':
      'Incorrect email or password.',
    'error.RATE_LIMIT':
      'Too many attempts. Try again in 15 minutes.',
    'error.NETWORK':
      'Cannot reach the server. Check that it is running.',
    'error.SERVER_ERROR':
      'The service is unavailable. Please try again.',
    'error.ORIGIN_REJECTED':
      'This address is not allowed. Open http://localhost:5173.',
    'error.FORBIDDEN':
      'Administrator access required.',
  },

  fr: {
    'auth.name': 'Nom affiché',
    'auth.email': 'Adresse e-mail',
    'auth.password': 'Mot de passe',
    'auth.confirm': 'Confirmer le mot de passe',
    'auth.hint': 'Utilise entre 10 et 128 caractères.',
    'auth.intro': 'Continue ton voyage à travers la Malaisie.',
    'auth.wait': 'Patiente…',
    'auth.logout': 'Se déconnecter',
    'auth.admin': 'Administration',
    'auth.user': 'Utilisateur',
    'auth.welcome': 'Ton compte',
    'auth.role': 'Rôle',
    'auth.adminInfo':
      'Ton accès administrateur est actif. La gestion du contenu sera ajoutée à la prochaine étape.',
    'auth.check': 'Vérifier mon accès administrateur',
    'auth.verified':
      'Accès administrateur vérifié par le serveur.',
    'auth.loginLink':
      'Déjà un compte ? Se connecter',
    'auth.registerLink':
      'Nouveau ici ? Créer un compte',

    'error.VALIDATION':
      'Vérifie les champs : nom de 2 à 80 caractères, e-mail valide, mot de passe de 10 à 128 caractères.',
    'error.MISMATCH':
      'Les mots de passe ne correspondent pas.',
    'error.EMAIL_EXISTS':
      'Cette adresse est déjà utilisée. Connecte-toi.',
    'error.INVALID_CREDENTIALS':
      'Adresse e-mail ou mot de passe incorrect.',
    'error.RATE_LIMIT':
      'Trop de tentatives. Réessaie dans 15 minutes.',
    'error.NETWORK':
      'Serveur inaccessible. Vérifie qu’il est lancé.',
    'error.SERVER_ERROR':
      'Le service est indisponible. Réessaie plus tard.',
    'error.ORIGIN_REJECTED':
      'Cette adresse n’est pas autorisée. Ouvre http://localhost:5173.',
    'error.FORBIDDEN':
      'Accès administrateur requis.',
  },
};

export function t(key) {
  return (
    messages[locale.value]?.[key] ??
    originalT(key)
  );
}