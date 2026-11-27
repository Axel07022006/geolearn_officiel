const states = require('../data/states');
const validStates = new Set(states.map(state => state.slug));

async function readPassport(db, userId) {
  // Same exact threshold as Scores; rounded percentages never unlock a stamp.
  const [rows] = await db.execute(`SELECT region, MIN(created_at) AS earned_at,
    MAX(correct * 100.0 / total) AS best_percentage, COUNT(*) AS wins
    FROM quiz_attempts WHERE user_id = ? AND total > 0 AND correct * 100 >= total * 70
    GROUP BY region`, [userId]);
  return { stamps: rows.filter(row => validStates.has(row.region)).map(row => ({
    state: row.region, earnedAt: row.earned_at,
    bestPercentage: Math.round(Number(row.best_percentage) * 10) / 10, wins: Number(row.wins),
  })) };
}
module.exports = { readPassport };
