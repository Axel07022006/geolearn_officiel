const router = require('express').Router();
const pool = require('../db');
const fallback = require('../data/states');

const SELECT = `SELECT slug, name, region, is_federal_territory AS isFederalTerritory, tags, description
                FROM states`;

const toApi = (row) => ({
  ...row,
  isFederalTerritory: Boolean(row.isFederalTerritory),
  tags: row.tags.split(',').map((t) => t.trim()),
});

// GET /api/states : liste de tous les États
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute(`${SELECT} ORDER BY name`);
    if (rows.length === 0) throw new Error('table states vide (lancez npm run seed)');
    res.json(rows.map(toApi));
  } catch (err) {
    console.warn('[states] MySQL indisponible, données de secours :', err.message);
    res.json(fallback);
  }
});

// GET /api/states/:slug : un seul État
router.get('/:slug', async (req, res) => {
  const { slug } = req.params;
  if (!/^[a-z-]{2,40}$/.test(slug)) return res.status(400).json({ error: 'Invalid slug' });
  try {
    const [rows] = await pool.execute(`${SELECT} WHERE slug = ?`, [slug]);
    if (rows.length === 0) return res.status(404).json({ error: 'State not found' });
    res.json(toApi(rows[0]));
  } catch (err) {
    const state = fallback.find((s) => s.slug === slug);
    if (!state) return res.status(404).json({ error: 'State not found' });
    res.json(state);
  }
});

module.exports = router;
