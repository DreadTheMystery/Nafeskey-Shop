-- PostgreSQL migration SQL for Nafeskey-Shop

-- Insert products
INSERT INTO products (id, name, price, description, category, image, created_at) VALUES
  (1, 'abaya', 30000.0, '', 'Abaya', '/uploads/1757258641842-829805541.jpg', '2025-09-07 15:24:01'),
  (2, 'tshirt', 15000.0, '', 'Jallabiya', '/uploads/1757258677841-961766783.jpg', '2025-09-07 15:24:37'),
  (3, 'abaya', 100000.0, '', 'Abaya', '/uploads/1757426288293-354693185.jpg', '2025-09-09 13:58:08');

-- Insert admin user
INSERT INTO admin_users (id, username, password, created_at) VALUES
  (1, 'admin', '$2b$10$iCimompEW1OukoaWsRzjXeT7wYmA8SWR4bvmrEakV.Gsw1WZQJ6IG', '2025-09-07 15:21:45');

-- Reset sequences (if needed, for SERIAL columns)
SELECT setval('products_id_seq', 3, true);
SELECT setval('admin_users_id_seq', 1, true);
