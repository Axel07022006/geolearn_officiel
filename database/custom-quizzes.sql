USE geolearn;

CREATE TABLE IF NOT EXISTS custom_quizzes (
  id CHAR(36) PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  category VARCHAR(20) NOT NULL,
  region VARCHAR(40) NOT NULL,
  questions JSON NOT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);