/**
 * index.js - Application Entry Point
 * Initializes the bot and starts the cron scheduler
 */

require("dotenv").config();

const cron = require("node-cron");
const { runCycle } = require("./bot");
const { sendStartupMessage } = require("./services/telegram");
const { initDB, getStats } = require("./services/db");
const logger = require("./utils/logger");

// ── Startup Banner ────────────────────────────────────────────────────────
function printBanner() {
  console.log(`
╔════════════════════════════════════════════════╗
║       🤖 Freelance Opportunity Bot v1.0        ║
║    MEAN Stack Opportunity Hunter for Arabic    ║
║           Freelance Platforms                  ║
╚════════════════════════════════════════════════╝
  `);
}

// ── Environment Validation ────────────────────────────────────────────────
function validateEnv() {
  const warnings = [];

  if (!process.env.TELEGRAM_BOT_TOKEN) {
    warnings.push("TELEGRAM_BOT_TOKEN not set — notifications disabled");
  }
  if (!process.env.TELEGRAM_CHAT_ID) {
    warnings.push("TELEGRAM_CHAT_ID not set — notifications disabled");
  }

  if (warnings.length > 0) {
    logger.warn("⚠️  Configuration warnings:");
    warnings.forEach((w) => logger.warn("   •", w));
    logger.warn('   → Copy .env.example to .env and fill in your credentials\n');
  } else {
    logger.info("✅ Environment configured correctly");
  }

  return warnings.length === 0;
}

// ── Main Application ──────────────────────────────────────────────────────
async function main() {
  printBanner();

  // Initialize DB
  initDB();

  // Validate config
  validateEnv();

  // Show current stats
  const stats = getStats();
  logger.info(`📊 Stats: ${stats.totalSent} sent / ${stats.totalScraped} scraped total`);
  logger.info(`📁 DB: ${stats.seenProjectsCount} projects tracked`);
  if (stats.lastRunAt) {
    logger.info(`⏰ Last run: ${new Date(stats.lastRunAt).toLocaleString()}`);
  }

  const schedule = process.env.CRON_SCHEDULE || "*/5 * * * *";
  logger.info(`\n⏱️  Scheduler: "${schedule}" (every 5 minutes)`);
  logger.info("🔍 Sources: Mostaql, Nafazly");
  logger.info(`🎯 Min match threshold: ${process.env.MIN_SCORE_THRESHOLD || 30}%\n`);

  // Send startup notification to Telegram
  await sendStartupMessage();

  // ── Run immediately on startup ────────────────────────────────────────
  logger.info("Running initial cycle on startup...");
  await runCycle().catch((err) => {
    logger.error("Initial cycle failed:", err.message);
  });

  // ── Schedule recurring runs ───────────────────────────────────────────
  if (!cron.validate(schedule)) {
    logger.error(`Invalid cron schedule: "${schedule}" — using default */5 * * * *`);
  }

  const job = cron.schedule(
    cron.validate(schedule) ? schedule : "*/5 * * * *",
    async () => {
      await runCycle().catch((err) => {
        logger.error("Scheduled cycle failed:", err.message);
      });
    },
    {
      scheduled: true,
      timezone: "Asia/Riyadh", // Arabic freelance platforms — Saudi timezone
    }
  );

  logger.info("✅ Scheduler active — bot is running\n");

  // ── Graceful shutdown ─────────────────────────────────────────────────
  process.on("SIGINT", () => {
    logger.info("\nShutting down gracefully...");
    job.stop();
    process.exit(0);
  });

  process.on("SIGTERM", () => {
    logger.info("SIGTERM received — shutting down");
    job.stop();
    process.exit(0);
  });

  // Keep process alive
  process.on("uncaughtException", (err) => {
    logger.error("Uncaught exception:", err.message);
    // Don't exit — keep bot running
  });

  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled rejection:", reason);
    // Don't exit — keep bot running
  });
}

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
