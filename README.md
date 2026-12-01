# GeoLearn — Discover Malaysia

GeoLearn is a learning website about Malaysia. Users can explore its 13 states and 3 federal territories, study flashcards and test their knowledge through quizzes.

The interface is available in English and French.

## Main Features

- Interactive map of Malaysia.
- Flashcards covering six learning topics.
- Random quizzes with a choice of question count.
- Saved scores, quiz history and XP.
- Passport stamps unlocked by passing state quizzes.
- Profile customisation and password management.
- Administrator dashboard showing accounts and quiz activity.

Visitors can explore the learning activities without an account. Registered users can save their results and track their progress.

## Technologies

- **Frontend:** Vue 3, Vue Router and Vite.
- **Backend:** Node.js and Express.
- **Database:** MySQL.

## Project Structure

- `client/` — Vue application and learning content.
- `server/` — API, authentication and result management.
- `database/` — SQL scripts.
- `docs/` — Project documentation.

## Installation

### 1. Requirements

Install Node.js, npm and MySQL before starting.

Download the repository or clone it, then open a terminal in the project folder.

### 2. Install Dependencies

```bash
npm install --prefix server
npm install --prefix client
```

The `node_modules` folders are created automatically during installation.

### 3. Configure the Database

Create `server/.env` using `server/.env.example` as a template. Enter your MySQL connection details.

Using MySQL Workbench, run:

```text
database/schema.sql
```

Then, from the `server` folder, run:

```bash
cd server
node scripts/migrate-auth.js
node scripts/migrate-player.js
npm run seed
```

### 4. Start the Server

From the `server` folder:

```bash
npm run dev
```

The API runs at http://localhost:3001.

### 5. Start the Client

In a second terminal, from the project root:

```bash
cd client
npm run dev
```

Open http://localhost:5173 in your browser.

Keep MySQL, the server and the client running while using the application.

## Using GeoLearn

1. Select a location on the Home map.
2. Open Discover and choose a topic to study.
3. Open Quiz, select a topic and choose the number of questions.
4. Answer and validate each question to receive feedback.
5. Sign in before starting a quiz to save its result.
6. Open Scores to review your progress.
7. Pass a quiz for a specific state or federal territory with at least 70% correct answers to unlock its passport stamp.

Each correct answer in a saved quiz gives 10 XP. Profile changes are saved automatically.

## Administrator Access

Register a normal account first. Then run this command from the `server` folder, using the account’s email address:

```bash
npm run make-admin -- demo@example.com
```

Sign out and sign in again. The Administration link will appear in the sidebar.

## Notes

- Learning content is stored in project files.
- Accounts, sessions, preferences and quiz results are stored in MySQL.
- Do not upload `.env` or `node_modules` to GitHub.
- Keep `.env.example`, `package.json` and `package-lock.json` in the repository.

## Authors

Axel Juret-Rafin, Mathias Dufour and Lohan Demestrier.

Developed for the Advanced Web Programming group assignment at Asia Pacific University.