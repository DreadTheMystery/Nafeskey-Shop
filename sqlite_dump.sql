PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price REAL NOT NULL,
            description TEXT,
            category TEXT,
            image TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
INSERT INTO products VALUES(1,'abaya',30000.0,'','Abaya','/uploads/1757258641842-829805541.jpg','2025-09-07 15:24:01');
INSERT INTO products VALUES(2,'tshirt',15000.0,'','Jallabiya','/uploads/1757258677841-961766783.jpg','2025-09-07 15:24:37');
INSERT INTO products VALUES(3,'abaya',100000.0,'','Abaya','/uploads/1757426288293-354693185.jpg','2025-09-09 13:58:08');
CREATE TABLE admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
INSERT INTO admin_users VALUES(1,'admin','$2b$10$iCimompEW1OukoaWsRzjXeT7wYmA8SWR4bvmrEakV.Gsw1WZQJ6IG','2025-09-07 15:21:45');
DELETE FROM sqlite_sequence;
INSERT INTO sqlite_sequence VALUES('admin_users',1);
INSERT INTO sqlite_sequence VALUES('products',3);
COMMIT;
