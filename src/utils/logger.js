/**
 * logger.js - Simple structured logger
 * Supports levels: debug, info, warn, error
 */

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const COLORS = {
  debug: "\x1b[36m", // Cyan
  info: "\x1b[32m",  // Green
  warn: "\x1b[33m",  // Yellow
  error: "\x1b[31m", // Red
  reset: "\x1b[0m",
};

const currentLevel = LEVELS[process.env.LOG_LEVEL || "info"] ?? 1;

function log(level, ...args) {
  if (LEVELS[level] < currentLevel) return;

  const timestamp = new Date().toISOString().replace("T", " ").substring(0, 19);
  const color = COLORS[level] || "";
  const label = level.toUpperCase().padEnd(5);

  console.log(`${color}[${timestamp}] ${label}${COLORS.reset}`, ...args);
}

module.exports = {
  debug: (...args) => log("debug", ...args),
  info: (...args) => log("info", ...args),
  warn: (...args) => log("warn", ...args),
  error: (...args) => log("error", ...args),
};
