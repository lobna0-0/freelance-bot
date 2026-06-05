/**
 * telegram.js - Telegram Bot Notification Service
 * Sends formatted project alerts to a Telegram chat/channel
 */

const axios = require("axios");

// ── Score to emoji mapping ─────────────────────────────────────────────────
function getScoreEmoji(score) {
  if (score >= 80) return "🔥";
  if (score >= 60) return "✅";
  if (score >= 40) return "🟡";
  return "🔵";
}

// ── Category to emoji ─────────────────────────────────────────────────────
function getCategoryEmoji(category) {
  const map = {
    Frontend: "🎨",
    Backend: "⚙️",
    "Full Stack": "🚀",
  };
  return map[category] || "💻";
}

// ── Format score bar (visual indicator) ───────────────────────────────────
function formatScoreBar(score) {
  const filled = Math.round(score / 10);
  const empty = 10 - filled;
  return "█".repeat(filled) + "░".repeat(empty);
}

// ── Build Telegram message ─────────────────────────────────────────────────
function buildMessage(project, analysis) {
  const scoreEmoji = getScoreEmoji(analysis.score);
  const catEmoji = getCategoryEmoji(analysis.category);
  const scoreBar = formatScoreBar(analysis.score);

  // Truncate description to keep message readable
  const desc =
    project.description && project.description.length > 200
      ? project.description.substring(0, 200) + "..."
      : project.description || "No description available";

  const lines = [
    `🚀 *New Freelance Opportunity*`,
    ``,
    `📌 *Title:* ${escapeMarkdown(project.title)}`,
    ``,
    `${scoreEmoji} *Match Score:* ${analysis.score}% ${scoreBar}`,
    `${catEmoji} *Category:* ${analysis.category}`,
    ``,
    `📝 *Description:*`,
    `${escapeMarkdown(desc)}`,
    ``,
    `💰 *Budget:* ${escapeMarkdown(project.budget || "Not specified")}`,
    `🌐 *Source:* ${escapeMarkdown(project.source || "Unknown")}`,
    ``,
    `🔗 [View Project](${project.link})`,
  ];

  if (analysis.matchedKeywords && analysis.matchedKeywords.length > 0) {
    const keywords = analysis.matchedKeywords.slice(0, 6).join(", ");
    lines.push(``, `🏷️ *Matched:* \`${keywords}\``);
  }

  return lines.join("\n");
}

// ── Escape Telegram MarkdownV2 special chars ───────────────────────────────
function escapeMarkdown(text) {
  if (!text) return "";
  // For Markdown (not V2), minimal escaping needed
  return String(text)
    .replace(/\*/g, "\\*")
    .replace(/_/g, "\\_")
    .replace(/`/g, "\\`")
    .replace(/\[/g, "\\[");
}

// ── Send message via Telegram Bot API ────────────────────────────────────
async function sendNotification(project, analysis) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.warn("[Telegram] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID — skipping notification");
    return false;
  }

  const message = buildMessage(project, analysis);
  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  try {
    const response = await axios.post(
      url,
      {
        chat_id: chatId,
        text: message,
        parse_mode: "Markdown",
        disable_web_page_preview: false,
      },
      {
        timeout: 10000,
      }
    );

    if (response.data.ok) {
      console.log(`[Telegram] ✅ Sent: "${project.title}" (score: ${analysis.score}%)`);
      return true;
    } else {
      console.error("[Telegram] API error:", response.data);
      return false;
    }
  } catch (err) {
    if (err.response?.data) {
      console.error("[Telegram] Send failed:", err.response.data.description);
    } else {
      console.error("[Telegram] Send failed:", err.message);
    }
    return false;
  }
}

// ── Send startup message ──────────────────────────────────────────────────
async function sendStartupMessage() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) return;

  const message = [
    `🤖 *Freelance Opportunity Bot Started*`,
    ``,
    `✅ Monitoring: Mostaql & Nafazly`,
    `⏱️ Check interval: Every 5 minutes`,
    `🎯 Min match score: ${process.env.MIN_SCORE_THRESHOLD || 30}%`,
    ``,
    `_Watching for MEAN Stack opportunities..._`,
  ].join("\n");

  try {
    await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, {
      chat_id: chatId,
      text: message,
      parse_mode: "Markdown",
    });
    console.log("[Telegram] Startup message sent");
  } catch (err) {
    console.warn("[Telegram] Could not send startup message:", err.message);
  }
}

module.exports = { sendNotification, sendStartupMessage, buildMessage };
