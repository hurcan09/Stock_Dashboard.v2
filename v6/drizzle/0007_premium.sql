CREATE TABLE IF NOT EXISTS v6_photos(company TEXT NOT NULL, product TEXT NOT NULL, photo TEXT NOT NULL, PRIMARY KEY(company,product));
CREATE TABLE IF NOT EXISTS v6_alert_reads(company TEXT NOT NULL, member TEXT NOT NULL, alert TEXT NOT NULL, PRIMARY KEY(company,member,alert));
CREATE TABLE IF NOT EXISTS v6_rules(company TEXT PRIMARY KEY, threshold INTEGER NOT NULL);
