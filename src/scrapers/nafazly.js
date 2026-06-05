/**
 * nafazly.js - Nafezly Scraper (v2 - robust multi-selector)
 */
const axios = require("axios");
const cheerio = require("cheerio");

const SOURCE_NAME = "Nafazly";
const BASE_URL = "https://nafezly.com";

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
    console.log("[Nafazly] Fetching...");
    const res = await axios.get(`${BASE_URL}/projects`, {
      headers: HEADERS,
      timeout: parseInt(process.env.REQUEST_TIMEOUT) || 15000,
    });

    const $ = cheerio.load(res.data);
    const projects = [];
    const seen = new Set();

    // Strategy 1: known card selectors
    const cardSelectors = [
      ".project-card", ".job-item", ".project-item",
      "article.project", "[class*='project-card']",
      ".card.project", ".projects-list li",
      "[class*='project_card']", "[class*='ProjectCard']",
    ];

    for (const sel of cardSelectors) {
      if (projects.length > 0) break;
      $(sel).each((i, el) => {
        const p = extractCard($, el);
        if (p && !seen.has(p.id)) { seen.add(p.id); projects.push(p); }
      });
    }

    // Strategy 2: table rows
    if (projects.length === 0) {
      $("table tbody tr").each((i, el) => {
        const p = extractCard($, el);
        if (p && !seen.has(p.id)) { seen.add(p.id); projects.push(p); }
      });
    }

    // Strategy 3: ANY link to a project detail page — extract title from surrounding context
    if (projects.length === 0) {
      $("a[href]").each((i, el) => {
        const href = $(el).attr("href") || "";
        // Match common project URL patterns
        if (!href.match(/\/(project|projects|task|order|job)s?\/\d+|\/\d+\/[a-z-]{5,}/i)) return;

        const id = `nafazly_${href.replace(/\W/g, "_")}`;
        if (seen.has(id)) return;
        seen.add(id);

        // Walk up DOM to find meaningful container
        const container = $(el).closest("tr, article, li, .item, .card, [class*='project'], [class*='job']");
        
        // Get title: prefer headings in container, fallback to link text, fallback to href slug
        let title = container.find("h1,h2,h3,h4,h5").first().text().trim()
          || $(el).attr("title")
          || $(el).text().trim();
        
        // Clean title
        title = title.replace(/\s+/g, " ").trim();
        if (!title || title.length < 5) {
          // Try to extract from URL slug
          const slug = href.split("/").filter(Boolean).pop();
          title = slug ? slug.replace(/-/g, " ") : "";
        }
        if (!title || title.length < 5) return;

        const description = container.find("p, .description, .brief, .text, .body").first().text().trim()
          || $(el).attr("data-description") || "";
        const budget = container.find(".budget, .price, [class*='budget'], [class*='price']").first().text().trim();
        const link = href.startsWith("http") ? href : `${BASE_URL}${href}`;

        projects.push({ id, title, description: description || title, budget: cleanBudget(budget), link, source: SOURCE_NAME, scrapedAt: new Date().toISOString() });
      });
    }

    const max = parseInt(process.env.MAX_PROJECTS_PER_CYCLE) || 20;
    // Remove duplicate titles
    const uniqueByTitle = [];
    const seenTitles = new Set();
    for (const p of projects) {
      const key = p.title.substring(0, 30);
      if (!seenTitles.has(key)) { seenTitles.add(key); uniqueByTitle.push(p); }
    }

    console.log(`[Nafazly] Found ${Math.min(uniqueByTitle.length, max)} projects`);
    return uniqueByTitle.slice(0, max);

  } catch (err) {
    console.error(`[Nafazly] Failed (${err.response?.status || err.message})`);
    return [];
  }
}

function extractCard($, el) {
  const $el = $(el);
  const a = $el.find("a[href*='project'], a[href*='task'], a[href*='job']").first()
    || $el.find("h2 a, h3 a, .title a").first();
  
  let title = $el.find("h1,h2,h3,h4,.title,.project-title,.job-title").first().text().trim()
    || (a.length ? a.text().trim() : "");
  title = title.replace(/\s+/g, " ").trim();
  if (!title || title.length < 4) return null;

  const href = (a.length ? a.attr("href") : "") || $el.find("a[href]").first().attr("href") || "";
  const link = href.startsWith("http") ? href : `${BASE_URL}${href}`;
  const match = href.match(/\/(\d+)/);
  const id = match ? `nafazly_${match[1]}` : `nafazly_${hash(title)}`;
  const description = $el.find("p, .description, .brief, .text").first().text().trim();
  const budget = $el.find(".budget, .price, [class*='budget'], [class*='price']").first().text().trim();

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
