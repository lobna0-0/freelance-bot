/**
 * db.js - Simple JSON-based persistent storage
 * Stores seen project IDs to prevent duplicate notifications
 */

const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "../../data/db.json");

// ── Initialize DB file if it doesn't exist ─────────────────────────────────
function initDB() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    const initial = {
      seenProjects: [],
      stats: {
        totalScraped: 0,
        totalSent: 0,
        lastRunAt: null,
        createdAt: new Date().toISOString(),
      },
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    console.log("[DB] Initialized new database at", DB_PATH);
  }
}

// ── Read DB ────────────────────────────────────────────────────────────────
function readDB() {
  try {
    initDB();
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[DB] Error reading DB, resetting:", err.message);
    initDB();
    return readDB();
  }
}

// ── Write DB ───────────────────────────────────────────────────────────────
function writeDB(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("[DB] Error writing DB:", err.message);
  }
}

// ── Check if project was already seen ─────────────────────────────────────
function isProjectSeen(projectId) {
  const db = readDB();
  return db.seenProjects.includes(projectId);
}

// ── Mark project as seen ───────────────────────────────────────────────────
function markProjectSeen(projectId) {
  const db = readDB();

  if (!db.seenProjects.includes(projectId)) {
    db.seenProjects.push(projectId);

    // Keep only last 2000 project IDs to prevent file bloat
    if (db.seenProjects.length > 2000) {
      db.seenProjects = db.seenProjects.slice(-2000);
    }

    writeDB(db);
  }
}

// ── Update run statistics ─────────────────────────────────────────────────
function updateStats({ scraped = 0, sent = 0 }) {
  const db = readDB();
  db.stats.totalScraped += scraped;
  db.stats.totalSent += sent;
  db.stats.lastRunAt = new Date().toISOString();
  writeDB(db);
}

// ── Get current stats ─────────────────────────────────────────────────────
function getStats() {
  const db = readDB();
  return {
    ...db.stats,
    seenProjectsCount: db.seenProjects.length,
  };
}

module.exports = {
  isProjectSeen,
  markProjectSeen,
  updateStats,
  getStats,
  initDB,
};
