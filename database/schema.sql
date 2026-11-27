-- GeoLearn - schéma de base de données (MySQL)
-- Exécution : mysql -u root -p < database/schema.sql
CREATE DATABASE IF NOT EXISTS geolearn CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE geolearn;

CREATE TABLE IF NOT EXISTS states (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  slug                 VARCHAR(40)  NOT NULL UNIQUE,
  name                 VARCHAR(60)  NOT NULL,
  region               ENUM('West Malaysia','East Malaysia') NOT NULL,
  is_federal_territory TINYINT(1)   NOT NULL DEFAULT 0,
  tags                 VARCHAR(120) NOT NULL,
  description          TEXT         NOT NULL
) ENGINE=InnoDB;
