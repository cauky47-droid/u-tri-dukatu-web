-- v7 (21. 12. 2026): návštěvnost. SQLite se migruje samo, pro MySQL spusťte ručně.
CREATE TABLE IF NOT EXISTS visits (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ts DATETIME NOT NULL,
  ip VARCHAR(45) NOT NULL,
  path VARCHAR(300) NOT NULL,
  ref VARCHAR(300) NULL,
  ua VARCHAR(300) NULL,
  sid VARCHAR(12) NULL,
  KEY visits_ts (ts),
  KEY visits_ip (ip)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
