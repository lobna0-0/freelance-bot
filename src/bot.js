/**
 * bot.js - Core Bot Pipeline
 * Orchestrates: scraping → scoring → filtering → notification
 */

const { scrapeProjects: scrapeMostaql } = require("./scrapers/mostaql");
const { scrapeProjects: scrapeNafazly } = require("./scrapers/nafazly");
const { scoreProject } = require("./services/scorer");
const { sendNotification } = require("./services/telegram");
const { isProjectSeen, markProjectSeen, updateStats } = require("./services/db");
const logger = require("./utils/logger");

const MIN_SCORE = parseInt(process.env.MIN_SCORE_THRESHOLD) || 30;

/**
 * Run a full scrape-score-notify cycle
 */
async function runCycle() {
  const cycleStart = Date.now();
  logger.info("═══ Starting scrape cycle ═══");

  let totalScraped = 0;
  let totalSent = 0;
  let totalSkipped = 0;
  let totalDuplicates = 0;

  // ── 1. Gather all scrapers ───────────────────────────────────────────
  const scrapers = [];

  if (process.env.ENABLE_MOSTAQL !== "false") {
    scrapers.push({ name: "Mostaql", fn: scrapeMostaql });
  }
  if (process.env.ENABLE_NAFAZLY !== "false") {
    scrapers.push({ name: "Nafazly", fn: scrapeNafazly });
  }

  // ── 2. Run all scrapers (parallel for speed) ─────────────────────────
  const scrapeResults = await Promise.allSettled(
    scrapers.map((s) => s.fn().catch((err) => {
      logger.error(`[${s.name}] Scraper crashed:`, err.message);
      return [];
    }))
  );

  // Flatten all projects
  const allProjects = scrapeResults
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value);

  totalScraped = allProjects.length;
  logger.info(`Scraped ${totalScraped} total projects from ${scrapers.length} sources`);

  if (totalScraped === 0) {
    logger.warn("No projects fetched this cycle — check scraper logs above");
    return { scraped: 0, sent: 0, skipped: 0, duplicates: 0 };
  }

  // ── 3. Process each project ──────────────────────────────────────────
  for (const project of allProjects) {
    try {
      // Skip duplicates
      if (isProjectSeen(project.id)) {
        totalDuplicates++;
        logger.debug(`[DUPLICATE] ${project.id}`);
        continue;
      }

      // Score the project
      const analysis = scoreProject(project);

      logger.debug(
        `[SCORE] "${project.title.substring(0, 40)}" → ${analysis.score}% (${analysis.category})`
      );

      // Mark as seen regardless of score (prevent rescoring same project)
      markProjectSeen(project.id);

      // Filter by minimum score
      if (!analysis.isMatch) {
        totalSkipped++;
        logger.debug(`[SKIP] Score ${analysis.score}% < ${MIN_SCORE}% threshold`);
        continue;
      }

      // Send Telegram notification
      logger.info(
        `[MATCH] "${project.title.substring(0, 50)}" — ${analysis.score}% (${analysis.category})`
      );

      const sent = await sendNotification(project, analysis);
      if (sent) {
        totalSent++;
        // Small delay between messages to respect Telegram rate limits
        await sleep(1000);
      }
    } catch (err) {
      logger.error(`Error processing project "${project.id}":`, err.message);
    }
  }

  // ── 4. Update stats ──────────────────────────────────────────────────
  updateStats({ scraped: totalScraped, sent: totalSent });

  const duration = ((Date.now() - cycleStart) / 1000).toFixed(1);
  logger.info(
    `Cycle complete in ${duration}s — Scraped: ${totalScraped} | New: ${totalScraped - totalDuplicates} | Sent: ${totalSent} | Skipped: ${totalSkipped} | Duplicates: ${totalDuplicates}`
  );
  logger.info("═══════════════════════════════");

  return { scraped: totalScraped, sent: totalSent, skipped: totalSkipped, duplicates: totalDuplicates };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { runCycle };
