const express = require('express');
const { randomBytes } = require('node:crypto');
const {
  hashPassword,
  verifyPassword,
  tokenHash,
  validate,
} = require('./security');
const { createGoogleRouter } = require('./google');

const COOKIE = 'geolearn_session';
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function createAuth(db, { origins, secure = false } = {}) {
  const router = express.Router();

  const allowedOrigins = new Set(origins || [
    'http://localhost:5173',
    'http://localhost:3001',
  ]);

  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
  };

  const attempts = new Map();

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');

    if (
      !['GET', 'HEAD'].includes(req.method) &&
      !allowedOrigins.has(req.get('Origin'))
    ) {
      return res.status(403).json({ code: 'ORIGIN_REJECTED' });
    }

    next();
  });

  function limit(req, res, next) {
    const now = Date.now();

    for (const [key, value] of attempts) {
      if (value.until <= now) attempts.delete(key);
    }

    const key = req.ip;
    const entry = attempts.get(key) || {
      count: 0,
      until: now + 15 * 60 * 1000,
    };

    entry.count++;

    if (
      entry.count > 30 ||
      (!attempts.has(key) && attempts.size >= 10000)
    ) {
      res.set('Retry-After', '900');
      return res.status(429).json({ code: 'RATE_LIMIT' });
    }

    attempts.set(key, entry);
    next();
  }

  function getToken(req) {
    const cookie = (req.headers.cookie || '')
      .split(';')
      .map(value => value.trim())
      .find(value => value.startsWith(`${COOKIE}=`));

    const value = cookie?.slice(COOKIE.length + 1);
    return /^[a-f0-9]{64}$/.test(value || '') ? value : null;
  }

  async function removeSession(req) {
    const token = getToken(req);

    if (token) {
      await db.execute(
        'DELETE FROM sessions WHERE token_hash = ?',
        [tokenHash(token)]
      );
    }
  }

  async function issueSession(req, res, userId) {
    await removeSession(req);

    await db.execute(
      'DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP()'
    );

    const token = randomBytes(32).toString('hex');

    await db.execute(
      `INSERT INTO sessions (token_hash, user_id, expires_at)
       VALUES (?, ?, ?)`,
      [
        tokenHash(token),
        userId,
        new Date(Date.now() + SESSION_DURATION),
      ]
    );

    res.cookie(COOKIE, token, {
      ...cookieOptions,
      maxAge: SESSION_DURATION,
    });
  }

  const requireUser = asyncRoute(async (req, res, next) => {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({ code: 'UNAUTHENTICATED' });
    }

    const [rows] = await db.execute(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
       (u.password_hash IS NOT NULL) AS has_password
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?
       AND s.expires_at > UTC_TIMESTAMP()`,
      [tokenHash(token)]
    );

    if (!rows.length) {
      return res.status(401).json({ code: 'UNAUTHENTICATED' });
    }

    req.user = {
      ...rows[0],
      has_password: Boolean(rows[0].has_password),
    };

    next();
  });

  function requireAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN' });
    }

    next();
  }

  router.use(
    '/google',
    createGoogleRouter(db, { issueSession, limit, secure })
  );

  router.post('/register', limit, asyncRoute(async (req, res) => {
    const { errors, name, email, password } = validate(req.body, true);

    if (Object.keys(errors).length) {
      return res.status(400).json({
        code: 'VALIDATION',
        fields: errors,
      });
    }

    const passwordHash = await hashPassword(password);
    let result;

    try {
      [result] = await db.execute(
        `INSERT INTO users (name, email, password_hash)
         VALUES (?, ?, ?)`,
        [name, email, passwordHash]
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ code: 'EMAIL_EXISTS' });
      }
      throw error;
    }

    await issueSession(req, res, result.insertId);

    res.status(201).json({
      user: {
        id: result.insertId,
        name,
        email,
        role: 'user',
        has_password: true,
      },
    });
  }));

  const dummyHash = hashPassword(randomBytes(32).toString('hex'));

  router.post('/login', limit, asyncRoute(async (req, res) => {
    const { errors, email, password } = validate(req.body);

    if (Object.keys(errors).length) {
      return res.status(400).json({
        code: 'VALIDATION',
        fields: errors,
      });
    }

    const [rows] = await db.execute(
      `SELECT id, name, email, role, password_hash
       FROM users WHERE email = ?`,
      [email]
    );

    const user = rows[0];

    const valid = await verifyPassword(
      password,
      user?.password_hash || await dummyHash
    );

    if (!valid || !user?.password_hash) {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS' });
    }

    await issueSession(req, res, user.id);

    const { password_hash, ...publicUser } = user;

    res.json({
      user: { ...publicUser, has_password: true },
    });
  }));

  router.get('/me', requireUser, (req, res) => {
    res.json({ user: req.user });
  });

  router.post('/logout', asyncRoute(async (req, res) => {
    await removeSession(req);
    res.clearCookie(COOKIE, cookieOptions);
    res.status(204).end();
  }));

  return { router, requireUser, requireAdmin };
}

module.exports = { createAuth };