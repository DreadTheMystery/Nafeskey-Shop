const express = require("express");
const multer = require("multer");
const { Pool } = require("pg");
require("dotenv").config();
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = 3000;

// Session configuration
app.use(
  session({
    secret: "nafsykay-collection-secret-2024", // In production, use environment variable
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      maxAge: 1000 * 60 * 60 * 24, // 24 hours
    },
  })
);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// Create uploads directory if it doesn't exist
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

// PostgreSQL setup
const pool = new Pool();

async function initDb() {
  // Create tables if they don't exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      description TEXT,
      category TEXT,
      image TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  // Create default admin user if none exists
  const { rows } = await pool.query(
    "SELECT COUNT(*) as count FROM admin_users"
  );
  if (parseInt(rows[0].count) === 0) {
    const defaultPassword = "admin123";
    const hash = await bcrypt.hash(defaultPassword, 10);
    await pool.query(
      "INSERT INTO admin_users (username, password) VALUES ($1, $2)",
      ["admin", hash]
    );
    console.log(
      "✅ Default admin user created (username: admin, password: admin123)"
    );
  }
  console.log("✅ Connected to PostgreSQL database");
}
initDb().catch((err) => {
  console.error("Error initializing database:", err);
  process.exit(1);
});

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"));
    }
  },
});

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (req.session && req.session.isAdmin) {
    return next();
  } else {
    return res.status(401).json({ error: "Authentication required" });
  }
};

// Routes

// Authentication routes
app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res
      .status(400)
      .json({ error: "Username and password are required" });
  }

  pool.query(
    "SELECT * FROM admin_users WHERE username = $1",
    [username],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: "Database error" });
      }
      const user = result.rows[0];
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      bcrypt.compare(password, user.password, (err, isMatch) => {
        if (err) {
          return res.status(500).json({ error: "Authentication error" });
        }
        if (isMatch) {
          req.session.isAdmin = true;
          req.session.adminId = user.id;
          req.session.username = user.username;
          res.json({ message: "Login successful", username: user.username });
        } else {
          res.status(401).json({ error: "Invalid credentials" });
        }
      });
    }
  );
});

app.post("/api/admin/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Could not log out" });
    }
    res.json({ message: "Logout successful" });
  });
});

app.get("/api/admin/check", (req, res) => {
  if (req.session && req.session.isAdmin) {
    res.json({
      authenticated: true,
      username: req.session.username,
    });
  } else {
    res.json({ authenticated: false });
  }
});

// Get all products
app.get("/api/products", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM products ORDER BY created_at DESC"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single product
app.get("/api/products/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT * FROM products WHERE id = $1", [
      id,
    ]);
    const row = result.rows[0];
    if (!row) {
      res.status(404).json({ error: "Product not found" });
    } else {
      res.json(row);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add new product (protected route)
app.post(
  "/api/products",
  requireAuth,
  upload.single("image"),
  async (req, res) => {
    const { name, price, description, category } = req.body;
    if (!name || !price || !req.file) {
      return res
        .status(400)
        .json({ error: "Name, price, and image are required" });
    }
    const image = `/uploads/${req.file.filename}`;
    try {
      const result = await pool.query(
        "INSERT INTO products (name, price, description, category, image) VALUES ($1, $2, $3, $4, $5) RETURNING *",
        [name, price, description || "", category || "Abaya", image]
      );
      const product = result.rows[0];
      res.json({
        ...product,
        message: "Product added successfully!",
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Update product (protected route)
app.put(
  "/api/products/:id",
  requireAuth,
  upload.single("image"),
  async (req, res) => {
    const { id } = req.params;
    const { name, price, description, category } = req.body;
    if (!name || !price) {
      return res.status(400).json({ error: "Name and price are required" });
    }
    let query =
      "UPDATE products SET name = $1, price = $2, description = $3, category = $4";
    let params = [name, price, description || "", category || "Abaya"];
    if (req.file) {
      query += ", image = $5";
      params.push(`/uploads/${req.file.filename}`);
      query += " WHERE id = $6";
      params.push(id);
    } else {
      query += " WHERE id = $5";
      params.push(id);
    }
    try {
      await pool.query(query, params);
      res.json({ message: "Product updated successfully!" });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Delete product (protected route)
app.delete("/api/products/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      "SELECT image FROM products WHERE id = $1",
      [id]
    );
    const row = result.rows[0];
    if (row && row.image) {
      const imagePath = path.join(__dirname, row.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    await pool.query("DELETE FROM products WHERE id = $1", [id]);
    res.json({ message: "Product deleted successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "File too large" });
    }
  }
  res.status(500).json({ error: error.message });
});

// Start server
app.listen(PORT, () => {
  console.log(
    `🚀 Nafsykay Collection Server running at http://localhost:${PORT}`
  );
  console.log(`📱 Admin Panel: http://localhost:${PORT}/admin.html`);
  console.log(`🛍️ Collection: http://localhost:${PORT}`);
});

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🔄 Closing database connection...");
  await pool.end();
  console.log("✅ Database connection closed.");
  process.exit(0);
});
