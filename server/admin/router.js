const express = require('express');

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function createAdminRouter(db, auth) {
  const router = express.Router();

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.use(auth.requireUser, auth.requireAdmin);

  router.get('/overview', asyncRoute(async (req, res) => {
    const requestedPage = Number(req.query.page ?? 1);
    if (!Number.isSafeInteger(requestedPage) || requestedPage < 1) {
      return res.status(400).json({ code: 'VALIDATION' });
    }

    const [[accounts], [quizzes]] = await Promise.all([
      db.execute(
        `SELECT COUNT(*) AS users,
         COALESCE(SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END), 0) AS admins
         FROM users`
      ),
      db.execute(
        `SELECT COUNT(*) AS attempts,
         COALESCE(SUM(CASE WHEN correct * 100 >= total * 70 THEN 1 ELSE 0 END), 0) AS passed
         FROM quiz_attempts`
      ),
    ]);

    const users = Number(accounts[0].users);
    const admins = Number(accounts[0].admins);
    const attempts = Number(quizzes[0].attempts);
    const passed = Number(quizzes[0].passed);
    const pageSize = 20;
    const totalPages = Math.max(1, Math.ceil(users / pageSize));
    const page = Math.min(requestedPage, totalPages);

    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
       (SELECT COUNT(*) FROM quiz_attempts a WHERE a.user_id = u.id) AS attempts
       FROM users u ORDER BY u.id DESC LIMIT ? OFFSET ?`,
      [pageSize, (page - 1) * pageSize]
    );

    res.json({
      summary: {
        users,
        admins,
        attempts,
        passed,
        failed: attempts - passed,
        successRate: attempts ? Math.round(passed / attempts * 1000) / 10 : 0,
      },
      users: rows.map(user => ({ ...user, attempts: Number(user.attempts) })),
      pagination: { page, pageSize, totalPages, total: users },
    });
  }));

  return router;
}

module.exports = { createAdminRouter };