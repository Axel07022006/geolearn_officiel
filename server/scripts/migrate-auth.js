require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');

const db = require('../db');

async function main() {
  try {
    const filename = path.join(
      __dirname,
      '../../database/auth.sql'
    );

    const sql = fs.readFileSync(filename, 'utf8');

    const statements = sql
      .split(';')
      .map((statement) => statement.trim())
      .filter(Boolean);

    for (const statement of statements) {
      await db.query(statement);
    }

    console.log(
      'Authentication tables ready: users, sessions. Existing data preserved.'
    );
  } catch (error) {
    console.error(
      'Migration failed:',
      error.code || error.message
    );

    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

main();