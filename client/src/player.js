import { request } from './auth';
import { locale } from './i18n';

const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
export const getPlayerProfile = () => request('/api/account/profile');
export const getPlayerProgress = () => request('/api/account/progress');
export const updatePlayerProfile = (body) => request('/api/account/profile', json('PUT', body));
export const updatePassword = (body) => request('/api/account/password', json('POST', body));
export const submitAttempt = (body) => request('/api/account/attempts', json('POST', body));
export const clearPlayerProgress = () => request('/api/account/progress', json('DELETE', { confirmation: 'RESET' }));
export function playerError(error) {
  const messages = {
    fr: {
      NETWORK: 'Serveur inaccessible. Vérifie qu’il est lancé.',
      UNAUTHENTICATED: 'Ta session a expiré. Reconnecte-toi.',
      VALIDATION: 'Vérifie les champs du formulaire.',
      WRONG_PASSWORD: 'Le mot de passe actuel est incorrect.',
      SAME_PASSWORD: 'Choisis un mot de passe différent de l’ancien.',
      RATE_LIMIT: 'Trop de tentatives. Réessaie dans 15 minutes.',
      PROGRESS_RESET: 'La progression a été réinitialisée depuis le début de ce quiz. Rejoue pour enregistrer un nouveau résultat.',
      INCOMPLETE_QUIZ: 'Le quiz doit être terminé avant son enregistrement.',
      ATTEMPT_CONFLICT: 'Ce quiz a déjà été enregistré avec un autre résultat.',
      SERVER_ERROR: 'Impossible de terminer l’opération. Vérifie le serveur et la migration de la base.',
    },
    en: {
      NETWORK: 'Cannot reach the server. Check that it is running.',
      UNAUTHENTICATED: 'Your session expired. Sign in again.',
      VALIDATION: 'Check the form fields.',
      WRONG_PASSWORD: 'Your current password is incorrect.',
      SAME_PASSWORD: 'Choose a password different from your old one.',
      RATE_LIMIT: 'Too many attempts. Try again in 15 minutes.',
      PROGRESS_RESET: 'Progress was reset after this quiz started. Play again to save a new result.',
      INCOMPLETE_QUIZ: 'Finish the quiz before saving it.',
      ATTEMPT_CONFLICT: 'This quiz was already saved with a different result.',
      SERVER_ERROR: 'The operation could not be completed. Check the server and database migration.',
    },
  };
  const dictionary = messages[locale.value] || messages.en;
  return dictionary[error?.code] || dictionary.SERVER_ERROR;
}
