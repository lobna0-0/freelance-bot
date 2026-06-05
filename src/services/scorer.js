/**
 * scorer.js - AI Scoring Engine
 * Analyzes project title + description and returns a relevance score (0-100)
 * for a MEAN/MERN Stack developer.
 *
 * Architecture note: The scoring is keyword-weighted now.
 * It's designed to easily swap in an actual AI API (e.g. Claude/GPT)
 * by replacing the `analyzeWithAI()` function.
 */

// ── Skill Keyword Definitions ─────────────────────────────────────────────

const SKILLS = {
  // English keywords with weights
  en: {
    // High relevance (weight 20)
    high: [
      "mean stack",
      "mern stack",
      "full stack",
      "fullstack",
      "full-stack",
      "node.js",
      "nodejs",
      "angular",
      "react",
      "vue.js",
      "vuejs",
      "mongodb",
      "express.js",
      "expressjs",
      "next.js",
      "nuxt.js",
      "typescript",
    ],
    // Medium relevance (weight 12)
    medium: [
      "javascript",
      "frontend",
      "front-end",
      "backend",
      "back-end",
      "rest api",
      "restful",
      "postgresql",
      "mysql",
      "web app",
      "web application",
      "spa",
      "single page",
      "dashboard",
      "admin panel",
      "api development",
      "jwt",
      "graphql",
      "socket.io",
      "websocket",
    ],
    // Lower relevance (weight 6)
    low: [
      "html",
      "css",
      "sass",
      "scss",
      "tailwind",
      "bootstrap",
      "responsive",
      "website",
      "web development",
      "developer",
      "programmer",
      "json",
      "ajax",
      "git",
      "github",
      "docker",
      "cloud",
      "aws",
      "firebase",
      "database",
    ],
  },

  // Arabic keywords with weights
  ar: {
    // High relevance (weight 20)
    high: [
      "فول ستاك",
      "فول-ستاك",
      "مطور متكامل",
      "نود جي اس",
      "انجولار",
      "رياكت",
      "فيو",
      "مونجو",
      "تايب سكريبت",
      "next.js",
      "نكست",
    ],
    // Medium relevance (weight 12)
    medium: [
      "مطور واجهات",
      "واجهات أمامية",
      "واجهة أمامية",
      "تطوير واجهات",
      "باك اند",
      "فرونت اند",
      "لوحة تحكم",
      "لوحة إدارة",
      "منصة إلكترونية",
      "تطبيق ويب",
      "موقع ويب",
      "api",
      "واجهة برمجية",
      "قاعدة بيانات",
      "جافاسكريبت",
    ],
    // Lower relevance (weight 6)
    low: [
      "تطوير مواقع",
      "برمجة مواقع",
      "برمجة ويب",
      "موقع إلكتروني",
      "تصميم مواقع",
      "مطور",
      "مبرمج",
      "مشروع تقني",
      "تطبيق",
      "برمجة",
      "كود",
      "سيرفر",
      "استضافة",
    ],
  },
};

// ── Negative keywords (reduce score) ─────────────────────────────────────
const NEGATIVE_KEYWORDS = {
  en: [
    "wordpress",
    "woocommerce",
    "shopify",
    "wix",
    "squarespace",
    "php",
    "laravel",
    "django",
    "python",
    "flutter",
    "swift",
    "kotlin",
    "android",
    "ios",
    "mobile app",
    "unity",
    "game development",
    "machine learning",
    "data science",
    "seo",
    "content writing",
    "translation",
    "graphic design",
    "logo",
    "video editing",
    "photoshop",
    "illustrator",
  ],
  ar: [
    "ووردبريس",
    "وورد بريس",
    "ووكومرس",
    "شوبيفاي",
    "php",
    "لارافيل",
    "بايثون",
    "فلاتر",
    "تطبيق جوال",
    "تطبيق موبايل",
    "اندرويد",
    "ايفون",
    "تصميم جرافيك",
    "شعار",
    "مونتاج",
    "فوتوشوب",
    "ترجمة",
    "كتابة محتوى",
    "سيو",
    "تحسين محركات",
  ],
};

// ── Category Detection ─────────────────────────────────────────────────────
const CATEGORY_KEYWORDS = {
  "Full Stack": [
    "full stack",
    "fullstack",
    "mean",
    "mern",
    "فول ستاك",
    "متكامل",
    "full-stack",
    "end-to-end",
  ],
  Frontend: [
    "frontend",
    "front-end",
    "ui",
    "ux",
    "react",
    "angular",
    "vue",
    "واجهة أمامية",
    "فرونت اند",
    "مطور واجهات",
  ],
  Backend: [
    "backend",
    "back-end",
    "server",
    "api",
    "node",
    "express",
    "database",
    "باك اند",
    "خادم",
    "واجهة برمجية",
  ],
};

// ── Core Scoring Function ─────────────────────────────────────────────────

/**
 * Scores a project based on keyword analysis
 * @param {Object} project - { title, description }
 * @returns {Object} - { score, category, matchedKeywords, reasoning }
 */
function scoreProject(project) {
  const text = `${project.title || ""} ${project.description || ""}`.toLowerCase();

  let score = 0;
  const matchedKeywords = [];

  // ── Positive keyword scoring ──────────────────────────────────────────
  for (const lang of ["en", "ar"]) {
    for (const [tier, keywords] of Object.entries(SKILLS[lang])) {
      const weight = tier === "high" ? 20 : tier === "medium" ? 12 : 6;
      for (const kw of keywords) {
        if (text.includes(kw.toLowerCase())) {
          score += weight;
          matchedKeywords.push({ keyword: kw, weight, lang });
        }
      }
    }
  }

  // ── Negative keyword penalty ──────────────────────────────────────────
  let penalty = 0;
  for (const lang of ["en", "ar"]) {
    for (const kw of NEGATIVE_KEYWORDS[lang]) {
      if (text.includes(kw.toLowerCase())) {
        penalty += 15;
      }
    }
  }

  score = Math.max(0, score - penalty);

  // ── Normalize to 0-100 ────────────────────────────────────────────────
  // Max possible raw score if many high-value keywords match is ~200+
  // Normalize with a soft cap
  const normalizedScore = Math.min(100, Math.round((score / 80) * 100));

  // ── Category Detection ────────────────────────────────────────────────
  const category = detectCategory(text);

  // ── Build reasoning ───────────────────────────────────────────────────
  const reasoning = buildReasoning(matchedKeywords, penalty, normalizedScore);

  return {
    score: normalizedScore,
    category,
    matchedKeywords: matchedKeywords.map((k) => k.keyword),
    reasoning,
    isMatch: normalizedScore >= (parseInt(process.env.MIN_SCORE_THRESHOLD) || 30),
  };
}

/**
 * Detect the best category for a project
 */
function detectCategory(text) {
  const scores = {};

  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    scores[cat] = keywords.filter((kw) => text.includes(kw.toLowerCase())).length;
  }

  // Find category with highest keyword matches
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];

  // If no strong category signal, default to Full Stack (MEAN developer)
  if (best[1] === 0) return "Full Stack";
  return best[0];
}

/**
 * Build human-readable reasoning string
 */
function buildReasoning(matchedKeywords, penalty, score) {
  if (matchedKeywords.length === 0) {
    return "No matching technical keywords found";
  }

  const topKeywords = matchedKeywords
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5)
    .map((k) => k.keyword);

  let reason = `Matched: ${topKeywords.join(", ")}`;
  if (penalty > 0) reason += ` | Penalty applied for non-matching tech`;
  return reason;
}

// ── Future AI Integration Hook ────────────────────────────────────────────
/**
 * Placeholder for AI API integration (Claude, GPT, etc.)
 * When ANTHROPIC_API_KEY is set, this will be used instead of keyword scoring
 *
 * @param {Object} project - project data
 * @returns {Promise<Object>} - scoring result
 */
async function analyzeWithAI(project) {
  // This function is ready for AI integration
  // Uncomment and configure when you have an API key:

  /*
  const Anthropic = require('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const prompt = `
    Analyze this freelance project for a MEAN Stack developer (MongoDB, Express, Angular/React/Vue, Node.js).
    
    Project Title: ${project.title}
    Project Description: ${project.description}
    
    Return a JSON object with:
    - score: number 0-100 (how relevant is this for a MEAN stack dev?)
    - category: "Frontend" | "Backend" | "Full Stack"
    - reasoning: brief explanation
    - isMatch: boolean (score >= 30)
  `;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 300,
    messages: [{ role: 'user', content: prompt }]
  });

  return JSON.parse(message.content[0].text);
  */

  // Fallback to keyword scoring
  return scoreProject(project);
}

module.exports = { scoreProject, analyzeWithAI };
