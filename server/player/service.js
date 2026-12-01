const { createHash } = require('node:crypto');
const quizBank = require('./quiz-bank.json');
const states = require('../data/states');
const { loadCustomQuiz } = require('./custom-quizzes');

const categories = [
  'history', 'nature', 'geography', 'culture', 'states', 'figures',
];
const avatars = ['hibiscus', 'hornbill', 'tiger', 'turtle'];
const regions = new Set([
  'all', 'west', 'east', ...states.map(state => state.slug),
]);
const defaults = {
  avatar: 'hibiscus',
  favorite_category: 'history',
  progress_epoch: 0,
};

const fail = (code, status = 400) =>
  Object.assign(new Error(code), { code, status });

function matchesRegion(question, region) {
  if (region === 'all' || question.scope === 'national') return true;
  if (region === 'west' || region === 'east') {
    return question.area === region || question.area === 'both';
  }
  return question.state === region;
}

function validateProfile(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';

  if (
    name.length < 2 || name.length > 80 ||
    /[\u0000-\u001f\u007f]/.test(name) ||
    !avatars.includes(body.avatar) ||
    !categories.includes(body.favoriteCategory)
  ) {
    throw fail('VALIDATION');
  }

  return {
    name,
    avatar: body.avatar,
    favoriteCategory: body.favoriteCategory,
  };
}

function gradeAttempt(body, bank = quizBank) {
  if (
    !body ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.attemptKey || '') ||
    !categories.includes(body.category) ||
    !regions.has(body.region) ||
    !Number.isSafeInteger(body.epoch) ||
    body.epoch < 0 ||
    !Array.isArray(body.answers)
  ) {
    throw fail('VALIDATION');
  }

  const expected = bank.filter(question =>
    question.category === body.category &&
    matchesRegion(question, body.region)
  );

  if (
    !expected.length ||
    body.answers.length < 1 ||
    body.answers.length > expected.length
  ) {
    throw fail('INCOMPLETE_QUIZ');
  }

  const submitted = new Map();

  for (const answer of body.answers) {
    if (
      !answer ||
      typeof answer.questionId !== 'string' ||
      submitted.has(answer.questionId) ||
      !Number.isInteger(answer.optionIndex)
    ) {
      throw fail('VALIDATION');
    }

    submitted.set(answer.questionId, answer.optionIndex);
  }

  const chosen = expected.filter(question => submitted.has(question.id));
  if (chosen.length !== body.answers.length) throw fail('VALIDATION');

  let correct = 0;

  const canonical = chosen.map(question => {
    const answer = submitted.get(question.id);

    if (answer < 0 || answer >= question.optionCount) {
      throw fail('VALIDATION');
    }

    if (answer === question.correctIndex) correct++;
    return [question.id, answer];
  });

  const payload = [body.category, body.region, canonical];

  if (body.customQuizId !== undefined) {
    payload.push(body.customQuizId);
  }

  const payloadHash = createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex');

  return { correct, total: chosen.length, payloadHash };
}

async function transaction(db, work) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function lockProfile(connection, userId) {
  await connection.execute(
    'INSERT IGNORE INTO player_profiles (user_id) VALUES (?)',
    [userId]
  );

  const [rows] = await connection.execute(
    `SELECT progress_epoch FROM player_profiles
     WHERE user_id = ? FOR UPDATE`,
    [userId]
  );

  return Number(rows[0].progress_epoch);
}

function publicAttempt(row) {
  const correct = Number(row.correct);
  const total = Number(row.total);

  return {
    ...row,
    correct,
    total,
    percentage: total ? Math.round(correct / total * 1000) / 10 : 0,
    passed: total > 0 && correct * 100 >= total * 70,
  };
}

async function saveAttempt(db, userId, body) {
  let bank = quizBank;

  if (body?.customQuizId !== undefined) {
    const quiz = await loadCustomQuiz(db, body.customQuizId);

    if (body.category !== quiz.category || body.region !== quiz.region) {
      throw fail('VALIDATION');
    }

    bank = quiz.questions.map(question => ({
      id: question.id,
      category: quiz.category,
      state: quiz.region,
      scope: quiz.region === 'all' ? 'national' : 'regional',
      area: ['west', 'east'].includes(quiz.region) ? quiz.region : 'both',
      optionCount: question.options.length,
      correctIndex: 0,
    }));
  }

  const grade = gradeAttempt(body, bank);

  return transaction(db, async connection => {
    const epoch = await lockProfile(connection, userId);
    if (epoch !== body.epoch) throw fail('PROGRESS_RESET', 409);

    const [existing] = await connection.execute(
      `SELECT id, correct, total, payload_hash FROM quiz_attempts
       WHERE user_id = ? AND progress_epoch = ? AND attempt_key = ?`,
      [userId, epoch, body.attemptKey]
    );

    if (existing.length) {
      if (existing[0].payload_hash !== grade.payloadHash) {
        throw fail('ATTEMPT_CONFLICT', 409);
      }

      const { payload_hash, ...attempt } = existing[0];
      return { ...publicAttempt(attempt), duplicate: true };
    }

    const [inserted] = await connection.execute(
      `INSERT INTO quiz_attempts
       (user_id, attempt_key, progress_epoch, payload_hash,
        category, region, correct, total, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
      [
        userId,
        body.attemptKey,
        epoch,
        grade.payloadHash,
        body.category,
        body.region,
        grade.correct,
        grade.total,
      ]
    );

    return publicAttempt({
      id: inserted.insertId,
      correct: grade.correct,
      total: grade.total,
    });
  });
}

async function resetProgress(db, userId) {
  return transaction(db, async connection => {
    const epoch = await lockProfile(connection, userId);

    await connection.execute(
      'DELETE FROM quiz_attempts WHERE user_id = ?',
      [userId]
    );

    await connection.execute(
      `UPDATE player_profiles
       SET progress_epoch = progress_epoch + 1 WHERE user_id = ?`,
      [userId]
    );

    return { epoch: epoch + 1 };
  });
}

async function readProgress(db, userId) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS attempts,
     COALESCE(SUM(correct), 0) AS correct,
     COALESCE(SUM(total), 0) AS total,
     COALESCE(SUM(
       CASE WHEN correct * 100 >= total * 70 THEN 1 ELSE 0 END
     ), 0) AS passed,
     COALESCE(SUM(
       CASE WHEN created_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY
       THEN 1 ELSE 0 END
     ), 0) AS recentCount
     FROM quiz_attempts WHERE user_id = ?`,
    [userId]
  );

  const summary = Object.fromEntries(
    Object.entries(rows[0]).map(([key, value]) => [key, Number(value)])
  );

  summary.failed = summary.attempts - summary.passed;
  summary.wrong = summary.total - summary.correct;
  summary.accuracy = summary.total
    ? Math.round(summary.correct / summary.total * 100) : 0;
  summary.xp = summary.correct * 10;
  summary.level = Math.floor(summary.xp / 100) + 1;

  const [byCategory] = await db.execute(
    `SELECT category, COUNT(*) AS attempts,
     SUM(correct) AS correct, SUM(total) AS total
     FROM quiz_attempts WHERE user_id = ? GROUP BY category`,
    [userId]
  );

  const [history] = await db.execute(
    `SELECT id, category, region, correct, total, created_at
     FROM quiz_attempts WHERE user_id = ?
     ORDER BY id DESC LIMIT 20`,
    [userId]
  );

  return {
    summary,
    categories: categories.map(category => {
      const row = byCategory.find(item => item.category === category);
      const total = Number(row?.total || 0);
      const correct = Number(row?.correct || 0);

      return {
        category,
        attempts: Number(row?.attempts || 0),
        total,
        correct,
        accuracy: total ? Math.round(correct / total * 100) : null,
      };
    }),
    history: history.map(publicAttempt),
  };
}

module.exports = {
  defaults, categories, avatars, fail, validateProfile, gradeAttempt,
  transaction, saveAttempt, resetProgress, readProgress,
};