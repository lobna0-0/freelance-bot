/**
 * mostaql.js - Mostaql Scraper (v2 - robust multi-selector)
 */
const axios = require("axios");
const cheerio = require("cheerio");

const SOURCE_NAME = "Mostaql";
const BASE_URL = "https://mostaql.com";

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "ar-SA,ar;q=0.9,en-US;q=0.8,en;q=0.7",
  "Accept-Encoding": "gzip, deflate, br",
  "Connection": "keep-alive",
  "Upgrade-Insecure-Requests": "1",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
};

async function scrapeProjects() {
  try {
    console.log("[Mostaql] Fetching...");
    const res = await axios.get(`${BASE_URL}/projects`, {
      headers: HEADERS,
      timeout: parseInt(process.env.REQUEST_TIMEOUT) || 15000,
    });

    const $ = cheerio.load(res.data);
    const projects = [];
    const seen = new Set();

    // Strategy 1: table rows (Mostaql classic layout)
    $("table tbody tr").each((i, el) => {
      const p = extractFromRow($, el);
      if (p && !seen.has(p.id)) { seen.add(p.id); projects.push(p); }
    });

    // Strategy 2: project cards / articles
    if (projects.length === 0) {
      $("article, .project-card, .project-brief-main, [class*='project-item'], [class*='project-row']").each((i, el) => {
        const p = extractFromCard($, el);
        if (p && !seen.has(p.id)) { seen.add(p.id); projects.push(p); }
      });
    }

    // Strategy 3: any anchor linking to /projects/NUMBER
    if (projects.length === 0) {
      $("a[href]").each((i, el) => {
        const href = $(el).attr("href") || "";
        const match = href.match(/\/projects\/(\d+)/);
        if (!match) return;

        const id = `mostaql_${match[1]}`;
        if (seen.has(id)) return;
        seen.add(id);

        const title = $(el).text().trim() ||
          $(el).closest("tr, article, li, div").find("h2,h3,h4,.title").first().text().trim();

        if (!title || title.length < 4) return;

        const container = $(el).closest("tr, article, li, .project, div.row");
        const description = container.find("p, .description, .brief").first().text().trim();
        const budget = container.find(".budget, .price, [class*='budget']").first().text().trim();

        const link = href.startsWith("http") ? href : `${BASE_URL}${href}`;
        projects.push({ id, title, description: description || title, budget: cleanBudget(budget), link, source: SOURCE_NAME, scrapedAt: new Date().toISOString() });
      });
    }

    const max = parseInt(process.env.MAX_PROJECTS_PER_CYCLE) || 20;
    console.log(`[Mostaql] Found ${Math.min(projects.length, max)} projects`);
    return projects.slice(0, max);

  } catch (err) {
    console.error(`[Mostaql] Failed (${err.response?.status || err.message})`);
    return [];
  }
}

function extractFromRow($, el) {
  const $el = $(el);
  const a = $el.find("h2 a, h3 a, .title a, td.title a, a.project-link").first();
  const title = a.text().trim() || $el.find("h2,h3,.title").first().text().trim();
  if (!title || title.length < 4) return null;
  const href = a.attr("href") || $el.find("a[href*='/projects/']").first().attr("href") || "";
  const link = href.startsWith("http") ? href : `${BASE_URL}${href}`;
  const match = href.match(/\/projects\/(\d+)/);
  const id = match ? `mostaql_${match[1]}` : `mostaql_${hash(title)}`;
  const description = $el.find(".description, p, td.description").first().text().trim();
  const budget = $el.find(".budget, .price, td.budget").first().text().trim();
  return { id, title, description: description || title, budget: cleanBudget(budget), link, source: SOURCE_NAME, scrapedAt: new Date().toISOString() };
}

function extractFromCard($, el) {
  const $el = $(el);
  const a = $el.find("a[href*='/projects/']").first();
  const title = $el.find("h2,h3,h4,.title,.project-title").first().text().trim() || a.text().trim();
  if (!title || title.length < 4) return null;
  const href = a.attr("href") || "";
  const link = href.startsWith("http") ? href : `${BASE_URL}${href}`;
  const match = href.match(/\/projects\/(\d+)/);
  const id = match ? `mostaql_${match[1]}` : `mostaql_${hash(title)}`;
  const description = $el.find("p, .description, .brief").first().text().trim();
  const budget = $el.find(".budget, .price, [class*='budget']").first().text().trim();
  return { id, title, description: description || title, budget: cleanBudget(budget), link, source: SOURCE_NAME, scrapedAt: new Date().toISOString() };
}

function cleanBudget(b) {
  if (!b) return "Not specified";
  return b.replace(/\s+/g, " ").trim().substring(0, 60) || "Not specified";
}

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) { h = (h << 5) - h + str.charCodeAt(i); h |= 0; }
  return Math.abs(h).toString(36);
}

module.exports = { scrapeProjects };
