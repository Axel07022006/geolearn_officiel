require('dotenv').config();

const path = require('path');
const fs = require('fs');
const express = require('express');

const db = require('./db');
const { createAuth } = require('./auth/router');
const { createPlayerRouter } = require('./player/router');
const { createAdminRouter } = require('./admin/router');

const app = express();
const PORT = process.env.PORT || 3001;

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

const origins = (
  process.env.APP_ORIGINS ||
  'http://localhost:5173,http://localhost:3001'
)
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

const secure = process.env.NODE_ENV === 'production';
const auth = createAuth(db, { origins, secure });

app.use('/api/auth', auth.router);

app.use(
  '/api/account',
  createPlayerRouter(db, auth, { origins, secure })
);

app.use('/api/admin', createAdminRouter(db, auth));

app.use('/api/states', require('./routes/states'));

app.use('/api', (req, res) => {
  res.status(404).json({ code: 'NOT_FOUND' });
});

const dist = path.join(__dirname, '..', 'client', 'dist');

if (fs.existsSync(dist)) {
  app.use(express.static(dist));

  app.get('*', (req, res) => {
    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 'INVALID_JSON' });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({ code: 'PAYLOAD_TOO_LARGE' });
  }

  console.error('API error:', error.code || error.name);
  res.status(500).json({ code: 'SERVER_ERROR' });
});

app.listen(PORT, () => {
  console.log(`GeoLearn server running on http://localhost:${PORT}`);
});