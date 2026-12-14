CREATE TABLE IF NOT EXISTS v7_wms_history(company TEXT NOT NULL,id TEXT NOT NULL,warehouse TEXT NOT NULL,product TEXT NOT NULL,name TEXT NOT NULL,quantity REAL NOT NULL,unit TEXT NOT NULL,source TEXT NOT NULL,target TEXT NOT NULL,at TEXT NOT NULL,actor TEXT NOT NULL,PRIMARY KEY(company,id));
CREATE INDEX IF NOT EXISTS v7_wms_history_date ON v7_wms_history(company,at);
