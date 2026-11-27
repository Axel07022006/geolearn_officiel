// Remplit la table `states` : npm run seed
const pool = require('./db');
const states = require('./data/states');

(async () => {
  try {
    for (const s of states) {
      await pool.execute(
        `INSERT INTO states (slug, name, region, is_federal_territory, tags, description)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), region = VALUES(region),
           is_federal_territory = VALUES(is_federal_territory),
           tags = VALUES(tags), description = VALUES(description)`,
        [s.slug, s.name, s.region, s.isFederalTerritory ? 1 : 0, s.tags.join(', '), s.description]
      );
    }
    console.log(`${states.length} states inserted/updated.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
