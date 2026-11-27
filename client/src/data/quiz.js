import { regionalCards } from './regionalFlashcards';
import alternatives from './regionalQuizOptions.json';
import foundations from './foundationCards.json';

// Correct choice first; the Quiz view shuffles choices for every new game.
const wording = {
  'region-perlis-culture-2': { fr: 'Quel mode de cuisson désigne l’ikan bakar à Kuala Perlis ?', en: 'Which cooking method does ikan bakar refer to in Kuala Perlis?' },
  'region-labuan-culture-4': { fr: 'Quel dessert de Labuan est un pudding à la noix de coco ?', en: 'Which Labuan dessert is a coconut-based pudding?' },
};
export const quizQuestions = [...regionalCards.map(card => ({
  ...card,
  front: wording[card.id] || card.front,
  options: [card.back, ...alternatives[card.id]],
})), ...foundations];
