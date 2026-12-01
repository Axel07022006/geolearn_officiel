const express = require('express');
const { randomBytes } = require('node:crypto');
const {
  hashPassword, verifyPassword, tokenHash,
} = require('../auth/security');
const {
  defaults, fail, validateProfile, transaction,
  saveAttempt, resetProgress, readProgress,
} = require('./service');
const { readPassport } = require('./passport');
const { createCustomQuizRouter } = require('./custom-quizzes');

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function createPlayerRouter(db, auth, { origins, secure = false }) {
  const router = express.Router();
  const allowed = new Set(origins);
  const attempts = new Map();

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');

    if (
      !['GET', 'HEAD'].includes(req.method) &&
      !allowed.has(req.get('Origin'))
    ) {
      return res.status(403).json({ code: 'ORIGIN_REJECTED' });
    }

    next();
  });

  router.use('/quizzes', createCustomQuizRouter(db, auth));

  router.use(auth.requireUser);

  router.get('/profile', asyncRoute(async (req, res) => {
    const [rows] = await db.execute(
      `SELECT avatar, favorite_category, progress_epoch
       FROM player_profiles WHERE user_id = ?`,
      [req.user.id]
    );

    res.json({
      user: req.user,
      profile: { ...defaults, ...rows[0] },
    });
  }));

  router.put('/profile', asyncRoute(async (req, res) => {
    const profile = validateProfile(req.body);

    await transaction(db, async connection => {
      await connection.execute(
        'UPDATE users SET name = ? WHERE id = ?',
        [profile.name, req.user.id]
      );

      await connection.execute(
        `INSERT INTO player_profiles
         (user_id, avatar, favorite_category)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
         avatar = VALUES(avatar),
         favorite_category = VALUES(favorite_category)`,
        [req.user.id, profile.avatar, profile.favoriteCategory]
      );
    });

    res.json({ ok: true });
  }));

  router.post('/password', asyncRoute(async (req, res) => {
    const now = Date.now();

    for (const [key, entry] of attempts) {
      if (entry.until <= now) attempts.delete(key);
    }

    const key = `${req.user.id}:${req.ip}`;
    const entry = attempts.get(key) || {
      count: 0,
      until: now + 15 * 60 * 1000,
    };

    entry.count++;

    if (
      entry.count > 10 ||
      (!attempts.has(key) && attempts.size >= 10000)
    ) {
      res.set('Retry-After', '900');
      throw fail('RATE_LIMIT', 429);
    }

    attempts.set(key, entry);

    const { currentPassword, newPassword } = req.body || {};

    if (
      typeof currentPassword !== 'string' ||
      currentPassword.length < 1 ||
      currentPassword.length > 128 ||
      typeof newPassword !== 'string' ||
      newPassword.length < 10 ||
      newPassword.length > 128
    ) {
      throw fail('VALIDATION');
    }

    if (newPassword === currentPassword) throw fail('SAME_PASSWORD');

    const token = randomBytes(32).toString('hex');
    const duration = 7 * 24 * 60 * 60 * 1000;
    const expires = new Date(Date.now() + duration);

    await transaction(db, async connection => {
      const [rows] = await connection.execute(
        'SELECT password_hash FROM users WHERE id = ? FOR UPDATE',
        [req.user.id]
      );

      if (
        !rows.length ||
        !rows[0].password_hash ||
        !await verifyPassword(currentPassword, rows[0].password_hash)
      ) {
        throw fail('WRONG_PASSWORD', 400);
      }

      const hash = await hashPassword(newPassword);

      await connection.execute(
        'UPDATE users SET password_hash = ? WHERE id = ?',
        [hash, req.user.id]
      );

      await connection.execute(
        'DELETE FROM sessions WHERE user_id = ?',
        [req.user.id]
      );

      await connection.execute(
        `INSERT INTO sessions (token_hash, user_id, expires_at)
         VALUES (?, ?, ?)`,
        [tokenHash(token), req.user.id, expires]
      );
    });

    res.cookie('geolearn_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: duration,
    });

    res.json({ ok: true });
  }));

  router.get('/passport', asyncRoute(async (req, res) => {
    res.json(await readPassport(db, req.user.id));
  }));

  router.get('/progress', asyncRoute(async (req, res) => {
    res.json(await readProgress(db, req.user.id));
  }));

  router.post('/attempts', asyncRoute(async (req, res) => {
    res.json(await saveAttempt(db, req.user.id, req.body));
  }));

  router.delete('/progress', asyncRoute(async (req, res) => {
    if (req.body?.confirmation !== 'RESET') throw fail('CONFIRM_RESET');
    res.json(await resetProgress(db, req.user.id));
  }));

  router.use((error, req, res, next) => {
    if (!error.status) return next(error);
    res.status(error.status).json({ code: error.code });
  });

  return router;
}

module.exports = { createPlayerRouter };