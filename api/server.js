require("dotenv").config();
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const mysql = require("mysql2/promise");

const required = ["MYSQL_USER", "MYSQL_DATABASE", "JWT_SECRET"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
if (process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters.");
}

const app = express();
const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || "127.0.0.1",
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  charset: "utf8mb4",
  decimalNumbers: true
});
const allowedOrigins = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  ...(process.env.CLIENT_ORIGIN || "").split(",").map(value => value.trim()).filter(Boolean)
]);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("This website is not allowed to access the LearnTrack API."));
  },
  methods: ["GET", "POST", "PUT", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600
}));
app.use(express.json({ limit: "600kb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many login attempts. Wait a few minutes and try again." }
});
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function issueToken(account) {
  const token = jwt.sign({ sub: account.id, email: account.email }, process.env.JWT_SECRET, { expiresIn: "7d" });
  return { token, user: { id: account.id, email: account.email } };
}

function requireAccount(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Please log in to continue." });
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    req.account = { id: claims.sub, email: claims.email };
    return next();
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please log in again." });
  }
}

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS accounts (
      id CHAR(36) NOT NULL PRIMARY KEY,
      email VARCHAR(254) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_progress (
      user_id CHAR(36) NOT NULL PRIMARY KEY,
      progress JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT user_progress_account_fk
        FOREIGN KEY (user_id) REFERENCES accounts(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await pool.query("SELECT 1");

  app.get("/api/health", (_req, res) => res.json({ ok: true, service: "LearnTrack API" }));

  app.post("/api/auth/register", authLimiter, async (req, res, next) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      if (!emailPattern.test(email) || email.length > 254) {
        return res.status(400).json({ error: "Enter a valid email address." });
      }
      if (password.length < 8 || password.length > 128) {
        return res.status(400).json({ error: "Choose a password between 8 and 128 characters." });
      }
      const account = { id: crypto.randomUUID(), email };
      const passwordHash = await bcrypt.hash(password, 12);
      await pool.execute(
        "INSERT INTO accounts (id, email, password_hash) VALUES (?, ?, ?)",
        [account.id, account.email, passwordHash]
      );
      return res.status(201).json(issueToken(account));
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "An account with that email already exists." });
      return next(error);
    }
  });

  app.post("/api/auth/login", authLimiter, async (req, res, next) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      const [rows] = await pool.execute(
        "SELECT id, email, password_hash FROM accounts WHERE email = ? LIMIT 1",
        [email]
      );
      const account = rows[0];
      if (!account || !(await bcrypt.compare(password, account.password_hash))) {
        return res.status(401).json({ error: "Email or password is incorrect." });
      }
      return res.json(issueToken(account));
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/auth/me", requireAccount, (req, res) => res.json({ user: req.account }));

  app.get("/api/progress", requireAccount, async (req, res, next) => {
    try {
      const [rows] = await pool.execute(
        "SELECT progress, updated_at FROM user_progress WHERE user_id = ?",
        [req.account.id]
      );
      return res.json({ progress: rows[0]?.progress || {}, updatedAt: rows[0]?.updated_at || null });
    } catch (error) {
      return next(error);
    }
  });

  app.put("/api/progress", requireAccount, async (req, res, next) => {
    try {
      const progress = req.body?.progress;
      if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
        return res.status(400).json({ error: "Progress must be a JSON object." });
      }
      if (Buffer.byteLength(JSON.stringify(progress), "utf8") > 500_000) {
        return res.status(413).json({ error: "This progress backup is too large." });
      }
      await pool.execute(
        `INSERT INTO user_progress (user_id, progress) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE progress = ?, updated_at = CURRENT_TIMESTAMP`,
        [req.account.id, JSON.stringify(progress), JSON.stringify(progress)]
      );
      return res.json({ ok: true, updatedAt: new Date().toISOString() });
    } catch (error) {
      return next(error);
    }
  });

  app.use((error, _req, res, _next) => {
    console.error("LearnTrack API error:", error.message);
    if (error.message?.includes("not allowed to access")) return res.status(403).json({ error: error.message });
    return res.status(500).json({ error: "The LearnTrack service could not complete that request." });
  });

  const port = Number(process.env.PORT || 10000);
  const host = process.env.HOST || "127.0.0.1";
  app.listen(port, host, () => console.log(`LearnTrack API listening on ${host}:${port}`));
}

start().catch(error => {
  console.error("LearnTrack API could not start:", error);
  process.exit(1);
});
