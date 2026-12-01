// Vercel Serverless Function — POST /api/generate
// Reads a visitor's prompt (or a change request) and returns the details Flexi Genie
// puts into the chosen FlexiFunnels template. The Groq key stays on the server.
//
// Vercel → Project → Settings → Environment Variables:
//   GROQ_API_KEY   (required)  free key from https://console.groq.com/keys
//   GROQ_MODEL     (optional)  default: openai/gpt-oss-20b
//   ALLOWED_ORIGINS (optional) extra allowed sites, comma separated, e.g. https://1lakh.example.com

const TEMPLATES = {
  gym: "gyms, fitness studios, yoga, pilates, martial arts, fat-loss programs (service)",
  beauty: "salons, spas, makeup artists, skincare/beauty studios, grooming (service)",
  restaurant: "restaurants, cafes, bakeries, cloud kitchens, catering, sweets (service: table/order)",
  realestate: "real estate agents, brokers, builders, interior designers, architects (service)",
  finance: "CA firms, tax, insurance, wealth/finance advisers, lawyers, consultants, clinics/doctors (service)",
  agency: "marketing agencies, IT/software, SaaS, event companies, any B2B service (service)",
  ebook: "books, ebooks, courses, coaching, webinars, masterclasses, info products (product or event)",
  portfolio: "freelancers, designers, developers, photographers, video editors, creators (service)",
  fashion: "sarees, ethnic wear, women's fashion, jewellery, boutiques (product)",
  streetwear: "streetwear, t-shirts, menswear, clothing brands, shoes (product)",
  hoodie3d: "a single premium apparel product launch, hoodies, merch (product)",
  headphones: "electronics, gadgets, audio, any premium physical product or D2C brand (product)",
  keyboard3d: "keyboards, gaming gear, computer accessories, tech hardware (product)"
};

const SYSTEM = `You are Flexi Genie, the website builder inside FlexiFunnels (India).
You read what a business owner typed and return ONLY one JSON object (no markdown) used to personalise a ready-made template.

Pick "template" — exactly one key:
${Object.entries(TEMPLATES).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

Return:
{
 "template": "key from the list",
 "kind": "service" | "product" | "event",   // event = webinar/masterclass/course seat registration
 "businessName": "the name they gave; if none, a short fitting brand name",
 "city": "city if mentioned, else empty",
 "person": "owner/host name if mentioned, else empty",
 "phone": "phone/WhatsApp digits if given, else empty",
 "email": "email if given, else empty",
 "price": "main price with ₹ if given, else empty",
 "offer": "offer/discount if given (short), else empty",
 "hours": "opening hours if given, else empty",
 "years": "years of experience as a number if given, else empty",
 "services": ["ONLY services/products the user actually mentioned, 1-4 words each, max 4 — empty array if they named none"],
 "h1": "a benefit-driven headline of max 8 words written for THIS business (a promise to the customer, not the business name or category). Leave empty ONLY when the business is exactly the template's main example (a gym on gym, a restaurant on restaurant, a saree brand on fashion, etc.). Pets, dental, coaching, bakery-on-restaurant, candles-on-headphones etc. MUST get a headline",
 "lead": "one warm sentence (max 28 words) introducing the business with their name, plus city/services only if given (never write 'your city')",
 "items": [["what customers buy/book", "the price the user gave, else 'Free' for a free event, else 'Price on visit'"]]   // 1-3 items; NEVER invent prices
}

Rules: never invent phone numbers, emails, prices, awards or reviews. Use only details the user gave (or leave empty).
Write in English unless the user writes in Hindi/Hinglish and asks for it. Keep it natural and specific.
If "current" site JSON and a change request are given, return the full JSON with only the requested change applied
(e.g. new headline, new offer, new city, different template if they ask for a different design).`;

const hits = new Map();
function allowed(origin) {
  if (!origin) return true;
  const extra = (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
  if (extra.includes(origin)) return true;
  try {
    const h = new URL(origin).hostname;
    return /(^|\.)github\.io$/.test(h) || /flexifunnels|flexi-funnels/.test(h) || /\.vercel\.app$/.test(h) || h === "localhost" || h === "127.0.0.1";
  } catch { return false; }
}

module.exports = async (req, res) => {
  const origin = req.headers.origin || "";
  if (allowed(origin)) res.setHeader("Access-Control-Allow-Origin", origin || "*");
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!allowed(origin)) return res.status(403).json({ error: "origin not allowed" });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: "GROQ_API_KEY not set" });

  // 15 builds/edits per 10 minutes per visitor (per warm instance) — protects the free Groq quota
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "anon";
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (list.length >= 15) return res.status(429).json({ error: "slow down" });
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const prompt = String(body.prompt || "").slice(0, 600).trim();
  if (prompt.length < 3) return res.status(400).json({ error: "prompt required" });
  const current = body.current && typeof body.current === "object" ? JSON.stringify(body.current).slice(0, 3000) : "";
  const user = current ? `Current site JSON:\n${current}\n\nChange request: ${prompt}` : `Business description: ${prompt}`;

  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  const payload = {
    model,
    temperature: 0.5,
    max_completion_tokens: 900,
    response_format: { type: "json_object" },
    messages: [{ role: "system", content: SYSTEM }, { role: "user", content: user }]
  };
  if (/gpt-oss/.test(model)) payload.reasoning_effort = "low";

  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify(payload)
    });
    if (!r.ok) {
      console.error("Groq", r.status, (await r.text()).slice(0, 300));
      return res.status(502).json({ error: "AI unavailable" });
    }
    const j = await r.json();
    const site = JSON.parse(j.choices?.[0]?.message?.content || "{}");
    if (!TEMPLATES[site.template]) delete site.template;
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ site });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "AI unavailable" });
  }
};
