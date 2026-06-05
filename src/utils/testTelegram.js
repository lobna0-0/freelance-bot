/**
 * testTelegram.js - Test Telegram notification
 * Run: node src/utils/testTelegram.js
 */

require("dotenv").config();
const { sendNotification, sendStartupMessage } = require("../services/telegram");

async function test() {
  console.log("🧪 Testing Telegram notifications...\n");

  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
    console.error("❌ Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID in .env");
    console.log("\nSetup steps:");
    console.log("1. Create bot via @BotFather on Telegram");
    console.log("2. Get your Chat ID from @userinfobot");
    console.log("3. Add to .env file");
    process.exit(1);
  }

  // Test startup message
  console.log("Sending startup message...");
  await sendStartupMessage();

  // Test project notification
  const mockProject = {
    id: "test_001",
    title: "بناء منصة تعليمية باستخدام MEAN Stack",
    description:
      "نحتاج مطور Full Stack ذو خبرة في Angular و Node.js و MongoDB لبناء منصة تعليمية متكاملة مع لوحة تحكم، REST API، وواجهة مستخدم متجاوبة باستخدام TypeScript.",
    budget: "$500 - $1,500",
    link: "https://mostaql.com/projects/example",
    source: "Mostaql",
    scrapedAt: new Date().toISOString(),
  };

  const mockAnalysis = {
    score: 87,
    category: "Full Stack",
    matchedKeywords: ["Angular", "Node.js", "MongoDB", "Full Stack", "REST API", "TypeScript"],
    reasoning: "Matched: Angular, Node.js, MongoDB, Full Stack, REST API, TypeScript",
    isMatch: true,
  };

  console.log("Sending test project notification...");
  const success = await sendNotification(mockProject, mockAnalysis);

  if (success) {
    console.log("\n✅ Telegram is working! Check your chat.");
  } else {
    console.log("\n❌ Telegram test failed. Check your credentials.");
  }
}

test().catch(console.error);
