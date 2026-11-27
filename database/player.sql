CREATE TABLE IF NOT EXISTS player_profiles (
  user_id INT PRIMARY KEY,
  avatar VARCHAR(20) NOT NULL DEFAULT 'hibiscus',
  favorite_category VARCHAR(20) NOT NULL DEFAULT 'history',
  weekly_goal TINYINT UNSIGNED NOT NULL DEFAULT 3,
  progress_epoch INT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  attempt_key CHAR(36) NOT NULL,
  progress_epoch INT UNSIGNED NOT NULL,
  payload_hash CHAR(64) NOT NULL,
  category VARCHAR(20) NOT NULL,
  region VARCHAR(40) NOT NULL,
  correct SMALLINT UNSIGNED NOT NULL,
  total SMALLINT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY unique_attempt (user_id, progress_epoch, attempt_key),
  INDEX user_history (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
