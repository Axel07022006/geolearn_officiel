require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const db = require('../db');

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '../../database/player.sql'), 'utf8');
    for (const statement of sql.split(';').map(s => s.trim()).filter(Boolean)) {
      await db.query(statement);
    }
    console.log('Player tables ready. Existing accounts and progress preserved.');
  } catch (error) {
    console.error('Migration failed:', error.code || error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();
