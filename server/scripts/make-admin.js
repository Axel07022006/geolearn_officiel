require('dotenv').config();

const db = require('../db');

async function main() {
  try {
    const email = process.argv[2]
      ?.trim()
      .toLowerCase();

    if (!email) {
      throw new Error(
        'Usage: npm run make-admin -- your@email.com'
      );
    }

    const [result] = await db.execute(
      "UPDATE users SET role = 'admin' WHERE email = ?",
      [email]
    );

    if (!result.affectedRows) {
      throw new Error(
        'Account not found. Register on the website first.'
      );
    }

    console.log(
      'Administrator role assigned. Refresh the website.'
    );
  } catch (error) {
    console.error(error.code || error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

main();