/**
 * debugSite.js - يطبع هيكل الموقع الحقيقي
 * شغّله على جهازك: node src/utils/debugSite.js
 */
require("dotenv").config();
const axios = require("axios");
const cheerio = require("cheerio");

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "ar-SA,ar;q=0.9,en-US;q=0.8",
  "Accept-Encoding": "gzip, deflate, br",
  "Connection": "keep-alive",
  "Upgrade-Insecure-Requests": "1",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
};

async function debugSite(name, url) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`🔍 Debugging: ${name}`);
  console.log(`URL: ${url}`);
  console.log("=".repeat(60));

  try {
    const res = await axios.get(url, { headers: HEADERS, timeout: 15000 });
    const $ = cheerio.load(res.data);

    console.log("✅ Status:", res.status);
    console.log("📄 Title:", $("title").text().trim());
    console.log("📏 HTML length:", res.data.length, "chars");

    // ── Find all elements with 'project' in class/id ──
    console.log("\n── Classes containing 'project' or 'job' ──");
    const relevantClasses = new Set();
    $("[class]").each((i, el) => {
      const cls = $(el).attr("class") || "";
      if (/project|job|brief|task|order/i.test(cls)) {
        cls.split(/\s+/).filter(c => /project|job|brief|task/i.test(c)).forEach(c => relevantClasses.add(c));
      }
    });
    console.log([...relevantClasses].slice(0, 20).join(", ") || "NONE FOUND");

    // ── Find all links matching project URLs ──
    console.log("\n── Project-like URLs ──");
    const projectLinks = [];
    $("a[href]").each((i, el) => {
      const href = $(el).attr("href") || "";
      const text = $(el).text().trim();
      if (href.match(/\/project|\/task|\/job|\/order/) && href.length > 5) {
        projectLinks.push({ href, text: text.substring(0, 80) });
      }
    });

    if (projectLinks.length > 0) {
      console.log(`Found ${projectLinks.length} project links:`);
      projectLinks.slice(0, 10).forEach(l => {
        console.log(`  href: ${l.href}`);
        console.log(`  text: "${l.text || "(empty)"}"`);
        console.log();
      });
    } else {
      console.log("❌ No project links found");
    }

    // ── Print the first card/row structure ──
    console.log("\n── First 5000 chars of HTML ──");
    console.log(res.data.substring(0, 5000));

  } catch (err) {
    console.log("❌ Failed:", err.response?.status || err.message);
    if (err.response?.status === 403) {
      console.log("   → Site blocked the request. Try opening in browser first, then retry.");
    }
  }
}

async function main() {
  await debugSite("Nafazly", "https://nafezly.com/projects");
  await debugSite("Mostaql", "https://mostaql.com/projects");
}

main();
