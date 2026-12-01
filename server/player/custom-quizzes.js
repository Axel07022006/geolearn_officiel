const express = require('express');
const { randomUUID } = require('node:crypto');
const states = require('../data/states');

const categories = [
  'history', 'nature', 'geography', 'culture', 'states', 'figures',
];
const regions = new Set([
  'all', 'west', 'east', ...states.map(state => state.slug),
]);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const fail = (code, status = 400) =>
  Object.assign(new Error(code), { code, status });

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function cleanText(value, min, max) {
  if (typeof value !== 'string') throw fail('VALIDATION');
  const result = value.trim();

  if (
    result.length < min || result.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(result)
  ) {
    throw fail('VALIDATION');
  }

  return result;
}

function parseQuestions(value) {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

function publicQuestion(question, quiz) {
  const state = states.find(item => item.slug === quiz.region);
  const bilingual = value => ({ fr: value, en: value });

  return {
    id: question.id,
    category: quiz.category,
    state: state?.slug || null,
    area: state
      ? (state.region === 'East Malaysia' ? 'east' : 'west')
      : ['west', 'east'].includes(quiz.region) ? quiz.region : 'both',
    scope: quiz.region === 'all' ? 'national' : 'regional',
    front: bilingual(question.front),
    back: bilingual(question.back),
    options: question.options.map(bilingual),
  };
}

async function loadCustomQuiz(db, id) {
  if (typeof id !== 'string' || !uuid.test(id)) {
    throw fail('VALIDATION');
  }

  const [rows] = await db.execute(
    `SELECT id, title, category, region, questions
     FROM custom_quizzes WHERE id = ?`,
    [id]
  );

  if (!rows.length) throw fail('QUIZ_NOT_FOUND', 404);

  return {
    ...rows[0],
    questions: parseQuestions(rows[0].questions),
  };
}

function createCustomQuizRouter(db, auth) {
  const router = express.Router();

  // Comme les quiz Discover existants, ces données sont publiques.
  router.get('/', asyncRoute(async (req, res) => {
    const [rows] = await db.query(
      `SELECT id, title, category, region, questions
       FROM custom_quizzes
       ORDER BY created_at DESC, id DESC`
    );

    res.json({
      quizzes: rows.map(quiz => ({
        id: quiz.id,
        title: quiz.title,
        category: quiz.category,
        region: quiz.region,
        questions: parseQuestions(quiz.questions)
          .map(question => publicQuestion(question, quiz)),
      })),
    });
  }));

  router.post(
    '/',
    auth.requireUser,
    auth.requireAdmin,
    asyncRoute(async (req, res) => {
      const body = req.body;

      if (
        !body ||
        !categories.includes(body.category) ||
        !regions.has(body.region) ||
        !Array.isArray(body.questions) ||
        body.questions.length < 1 ||
        body.questions.length > 15
      ) {
        throw fail('VALIDATION');
      }

      const id = randomUUID();
      const title = cleanText(body.title, 3, 100);

      const questions = body.questions.map((question, index) => {
        if (
          !question ||
          !Array.isArray(question.options) ||
          question.options.length !== 4 ||
          !Number.isInteger(question.correctIndex) ||
          question.correctIndex < 0 ||
          question.correctIndex > 3
        ) {
          throw fail('VALIDATION');
        }

        const options = question.options
          .map(option => cleanText(option, 1, 100));

        if (
          new Set(options.map(option => option.toLowerCase())).size !== 4
        ) {
          throw fail('VALIDATION');
        }

        // La bonne réponse est stockée en premier, comme les quiz existants.
        return {
          id: `custom-${id}-${index + 1}`,
          front: cleanText(question.front, 3, 200),
          back: cleanText(question.back, 1, 300),
          options: [
            options[question.correctIndex],
            ...options.filter((_, position) =>
              position !== question.correctIndex
            ),
          ],
        };
      });

      await db.execute(
        `INSERT INTO custom_quizzes
         (id, title, category, region, questions, created_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          id,
          title,
          body.category,
          body.region,
          JSON.stringify(questions),
          req.user.id,
        ]
      );

      res.status(201).json({ id, title });
    })
  );

  router.use((error, req, res, next) => {
    if (!error.status) return next(error);
    res.status(error.status).json({ code: error.code });
  });

  return router;
}

module.exports = { createCustomQuizRouter, loadCustomQuiz };