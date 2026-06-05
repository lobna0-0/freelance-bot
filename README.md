# 🤖 Freelance Opportunity Bot

نظام ذكي لمراقبة مواقع العمل الحر العربية وإرسال إشعارات Telegram بالمشاريع المناسبة لمطور MEAN Stack.

---

## ✨ المميزات

- 🔍 **Scraping تلقائي** من Mostaql و Nafazly
- 🧠 **محرك تسجيل ذكي** يحلل النصوص عربي + إنجليزي
- 📊 **تقييم من 0-100%** لمدى توافق المشروع مع مهارات MEAN Stack
- 📱 **إشعارات Telegram** بتنسيق احترافي
- 🔄 **منع التكرار** باستخدام JSON database
- ⏱️ **تشغيل تلقائي** كل 5 دقائق
- 🚀 **جاهز للنشر** على Railway

---

## 📁 هيكل المشروع

```
freelance-bot/
├── src/
│   ├── index.js              # نقطة البداية + المجدول
│   ├── bot.js                # منطق الدورة الرئيسية
│   ├── scrapers/
│   │   ├── mostaql.js        # Scraper لموقع مستقل
│   │   └── nafazly.js        # Scraper لموقع نافذلي
│   ├── services/
│   │   ├── scorer.js         # محرك التقييم الذكي
│   │   ├── telegram.js       # خدمة إشعارات Telegram
│   │   └── db.js             # قاعدة البيانات JSON
│   └── utils/
│       ├── logger.js         # نظام السجلات
│       ├── testScraper.js    # اختبار الـ Scrapers
│       └── testTelegram.js   # اختبار Telegram
├── data/
│   └── db.json               # قاعدة البيانات (تُنشأ تلقائياً)
├── .env.example              # نموذج المتغيرات البيئية
├── .gitignore
├── railway.toml              # إعداد Railway
└── package.json
```

---

## 🚀 التشغيل السريع

### 1. تثبيت المتطلبات

```bash
npm install
```

### 2. إعداد البيئة

```bash
cp .env.example .env
```

ثم عدّل `.env`:

```env
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
MIN_SCORE_THRESHOLD=30
```

### 3. الحصول على بيانات Telegram

**للحصول على Bot Token:**
1. افتح Telegram وابحث عن `@BotFather`
2. أرسل `/newbot` واتبع التعليمات
3. انسخ الـ Token

**للحصول على Chat ID:**
1. ابحث عن `@userinfobot` في Telegram
2. أرسل أي رسالة وستحصل على الـ ID

### 4. اختبار الإعداد

```bash
# اختبار الـ scrapers
node src/utils/testScraper.js

# اختبار Telegram
node src/utils/testTelegram.js
```

### 5. تشغيل البوت

```bash
npm start

# أو في وضع التطوير
npm run dev
```

---

## 📱 شكل الإشعار

```
🚀 New Freelance Opportunity

📌 Title: بناء منصة تعليمية باستخدام MEAN Stack
⭐ Match Score: 87% ████████░░
🚀 Category: Full Stack

📝 Description:
نحتاج مطور Full Stack ذو خبرة في Angular و Node.js...

💰 Budget: $500 - $1,500
🌐 Source: Mostaql

🔗 View Project

🏷️ Matched: Angular, Node.js, MongoDB, Full Stack, REST API
```

---

## ⚙️ المتغيرات البيئية

| المتغير | الوصف | القيمة الافتراضية |
|---------|-------|-----------------|
| `TELEGRAM_BOT_TOKEN` | توكن بوت Telegram | **مطلوب** |
| `TELEGRAM_CHAT_ID` | معرف المحادثة/القناة | **مطلوب** |
| `MIN_SCORE_THRESHOLD` | الحد الأدنى للتقييم % | `30` |
| `CRON_SCHEDULE` | جدول cron | `*/5 * * * *` |
| `ENABLE_MOSTAQL` | تفعيل Mostaql | `true` |
| `ENABLE_NAFAZLY` | تفعيل Nafazly | `true` |
| `REQUEST_TIMEOUT` | مهلة الطلبات (ms) | `15000` |
| `MAX_PROJECTS_PER_CYCLE` | أقصى عدد مشاريع | `20` |
| `LOG_LEVEL` | مستوى السجلات | `info` |

---

## 🚀 النشر على Railway

1. ادفع الكود إلى GitHub
2. اذهب إلى [railway.app](https://railway.app)
3. أنشئ مشروعاً جديداً من GitHub
4. أضف المتغيرات البيئية في Railway Dashboard
5. Railway سيشغل `npm start` تلقائياً

---

## 🔮 التطوير المستقبلي

### إضافة AI API (Claude/GPT)
في `src/services/scorer.js`، فعّل دالة `analyzeWithAI()` بإضافة:
```env
ANTHROPIC_API_KEY=your_key_here
```

### إضافة مصادر جديدة
أنشئ ملفاً جديداً في `src/scrapers/` على نفس النمط:
```js
// src/scrapers/khamsat.js
async function scrapeProjects() { ... }
module.exports = { scrapeProjects };
```
ثم أضفه في `src/bot.js`.

---

## 📜 الترخيص

MIT
