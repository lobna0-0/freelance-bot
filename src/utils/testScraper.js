/**
 * testScraper.js - اختبار الـ scrapers ويطبع الروابط
 * node src/utils/testScraper.js
 */
require("dotenv").config();
const { scrapeProjects: scrapeMostaql } = require("../scrapers/mostaql");
const { scrapeProjects: scrapeNafazly } = require("../scrapers/nafazly");
const { scoreProject } = require("../services/scorer");

async function test() {
  console.log("🧪 Testing scrapers...\n");

  for (const [name, fn] of [["Mostaql", scrapeMostaql], ["Nafazly", scrapeNafazly]]) {
    console.log(`\n${"─".repeat(55)}`);
    console.log(`📡 ${name}`);
    console.log("─".repeat(55));

    const projects = await fn();

    if (projects.length === 0) {
      console.log("⚠️  No projects found.");
      console.log("   → Run: node src/utils/debugSite.js");
      console.log("   → And send the output so we can fix the selectors");
      continue;
    }

    console.log(`✅ ${projects.length} projects fetched\n`);

    projects.slice(0, 5).forEach((p, i) => {
      const score = scoreProject(p);
      const bar = "█".repeat(Math.round(score.score / 10)) + "░".repeat(10 - Math.round(score.score / 10));
      console.log(`[${i + 1}] ${p.title.substring(0, 60)}`);
      console.log(`    💰 Budget  : ${p.budget}`);
      console.log(`    📊 Score   : ${score.score}% [${bar}] ${score.category}`);
      console.log(`    🏷️  Keywords: ${score.matchedKeywords.slice(0, 4).join(", ") || "none"}`);
      console.log(`    🔗 Link    : ${p.link}`);
      console.log();
    });
  }

  // Scorer sanity check
  console.log(`\n${"─".repeat(55)}`);
  console.log("🧠 Scorer sanity check:");
  console.log("─".repeat(55));
  const samples = [
    { title: "تطوير تطبيق ويب React و Node.js", description: "مطور فول ستاك لبناء لوحة تحكم MEAN Stack مع MongoDB" },
    { title: "Build Full Stack Dashboard Angular", description: "Express backend REST API admin panel TypeScript" },
    { title: "تصميم شعار شركة", description: "مصمم جرافيك فوتوشوب" },
    { title: "WordPress WooCommerce site", description: "PHP plugin development" },
  ];

  for (const s of samples) {
    const r = scoreProject(s);
    const icon = r.isMatch ? "✅" : "❌";
    console.log(`${icon} [${String(r.score).padStart(3)}%] ${s.title.substring(0, 50)}`);
  }
}

test().catch(console.error);
