const {
  scrypt,
  randomBytes,
  timingSafeEqual,
  createHash,
} = require('node:crypto');

const { promisify } = require('node:util');

const derive = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt, 64);

  return `scrypt$${salt}$${hash.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const [algorithm, salt, hex] = stored.split('$');

  if (algorithm !== 'scrypt' || !salt || !hex) {
    return false;
  }

  const hash = await derive(password, salt, 64);
  const expected = Buffer.from(hex, 'hex');

  return (
    expected.length === hash.length &&
    timingSafeEqual(hash, expected)
  );
}

function tokenHash(token) {
  return createHash('sha256')
    .update(token)
    .digest('hex');
}

function validate(body, register = false) {
  const errors = {};

  const email =
    typeof body?.email === 'string'
      ? body.email.trim().toLowerCase()
      : '';

  const name =
    typeof body?.name === 'string'
      ? body.name.trim()
      : '';

  const password = body?.password;

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    errors.email = 'email';
  }

  if (
    typeof password !== 'string' ||
    password.length < 10 ||
    password.length > 128
  ) {
    errors.password = 'password';
  }

  if (
    register &&
    (name.length < 2 || name.length > 80)
  ) {
    errors.name = 'name';
  }

  return {
    errors,
    email,
    name,
    password,
  };
}

module.exports = {
  hashPassword,
  verifyPassword,
  tokenHash,
  validate,
};