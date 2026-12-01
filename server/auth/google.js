const express = require('express');
const { randomBytes } = require('node:crypto');
const { OAuth2Client } = require('google-auth-library');

const NONCE_COOKIE = 'geolearn_google_nonce';
const DURATION = 5 * 60 * 1000;

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function createGoogleRouter(db, { issueSession, limit, secure }) {
  const router = express.Router();
  const client = new OAuth2Client();
  const challenges = new Map();

  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/api/auth/google',
  };

  const clientId = () => process.env.GOOGLE_CLIENT_ID?.trim();

  function cleanChallenges() {
    const now = Date.now();

    for (const [nonce, expires] of challenges) {
      if (expires <= now) challenges.delete(nonce);
    }
  }

  function cookieNonce(req) {
    return (req.headers.cookie || '')
      .split(';')
      .map(value => value.trim())
      .find(value => value.startsWith(`${NONCE_COOKIE}=`))
      ?.slice(NONCE_COOKIE.length + 1);
  }

  function publicUser(user) {
    const { password_hash, ...result } = user;

    return {
      ...result,
      has_password: Boolean(password_hash),
    };
  }

  async function findByGoogle(sub) {
    const [rows] = await db.execute(
      `SELECT id, name, email, role, password_hash
       FROM users WHERE google_sub = ?`,
      [sub]
    );

    return rows[0];
  }

  router.post('/challenge', limit, (req, res) => {
    if (!clientId()) {
      return res.status(503).json({ code: 'GOOGLE_DISABLED' });
    }

    cleanChallenges();

    const previous = cookieNonce(req);
    if (previous) challenges.delete(previous);

    if (challenges.size >= 10000) {
      return res.status(503).json({ code: 'GOOGLE_UNAVAILABLE' });
    }

    const nonce = randomBytes(32).toString('hex');
    challenges.set(nonce, Date.now() + DURATION);

    res.cookie(NONCE_COOKIE, nonce, {
      ...cookieOptions,
      maxAge: DURATION,
    });

    res.json({
      clientId: clientId(),
      nonce,
    });
  });

  router.post('/', limit, asyncRoute(async (req, res) => {
    if (!clientId()) {
      return res.status(503).json({ code: 'GOOGLE_DISABLED' });
    }

    const credential = req.body?.credential;
    const nonce = cookieNonce(req);

    cleanChallenges();

    if (
      typeof credential !== 'string' ||
      credential.length < 1 ||
      credential.length > 12000 ||
      !nonce ||
      !challenges.has(nonce)
    ) {
      return res.status(400).json({ code: 'GOOGLE_EXPIRED' });
    }

    challenges.delete(nonce);
    res.clearCookie(NONCE_COOKIE, cookieOptions);

    let payload;

    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId(),
      });

      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ code: 'GOOGLE_INVALID' });
    }

    if (
      !payload ||
      payload.nonce !== nonce ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      payload.sub.length > 255
    ) {
      return res.status(401).json({ code: 'GOOGLE_INVALID' });
    }

    if (
      payload.email_verified !== true ||
      typeof payload.email !== 'string'
    ) {
      return res.status(400).json({
        code: 'GOOGLE_EMAIL_UNVERIFIED',
      });
    }

    let user = await findByGoogle(payload.sub);

    if (!user) {
      const email = payload.email.trim().toLowerCase();

      if (!email || email.length > 254) {
        return res.status(400).json({ code: 'GOOGLE_INVALID' });
      }

      const [existing] = await db.execute(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      // Pas de fusion automatique avec un compte local existant.
      if (existing.length) {
        return res.status(409).json({
          code: 'EMAIL_EXISTS_GOOGLE',
        });
      }

      const proposedName = typeof payload.name === 'string'
        ? payload.name : 'Google player';

      const cleanedName = proposedName
        .replace(/[\u0000-\u001f\u007f]/g, '')
        .trim()
        .slice(0, 80);

      const name = cleanedName.length >= 2
        ? cleanedName : 'Google player';

      try {
        await db.execute(
          `INSERT INTO users
           (name, email, password_hash, google_sub, role)
           VALUES (?, ?, NULL, ?, 'user')`,
          [name, email, payload.sub]
        );
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY') throw error;

        user = await findByGoogle(payload.sub);

        if (!user) {
          return res.status(409).json({
            code: 'EMAIL_EXISTS_GOOGLE',
          });
        }
      }

      if (!user) user = await findByGoogle(payload.sub);
    }

    await issueSession(req, res, user.id);
    res.json({ user: publicUser(user) });
  }));

  return router;
}

module.exports = { createGoogleRouter };