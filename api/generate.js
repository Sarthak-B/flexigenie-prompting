// Vercel Serverless Function — POST /api/generate
// Reads a visitor's prompt (or a change request) and returns the details Flexi Genie
// puts into the chosen FlexiFunnels template. The Groq key stays on the server.
//
// Vercel → Project → Settings → Environment Variables:
//   GROQ_API_KEY   (required)  free key from https://console.groq.com/keys
//   GROQ_MODEL     (optional)  default: openai/gpt-oss-20b
//   ALLOWED_ORIGINS (optional) extra allowed sites, comma separated, e.g. https://1lakh.example.com
//   GEMINI_API_KEY (optional)  free key from https://aistudio.google.com/apikey — shares the load with Groq
//   GEMINI_MODEL   (optional)  comma list, default gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite-preview
//   PIXABAY_API_KEY (optional) free key from https://pixabay.com/api/docs/ — matching photos (Pexels keys are paused)
//   PEXELS_API_KEY  (optional) if you already have one

const TEMPLATES = {
  gym: "gyms, fitness studios, yoga, pilates, martial arts, fat-loss programs (service)",
  beauty: "salons, spas, makeup artists, skincare/beauty studios, grooming (service)",
  restaurant: "restaurants, cafes, bakeries, cloud kitchens, catering, sweets (service: table/order)",
  realestate: "real estate, builders, interior designers, architects, hotels, resorts, homestays, travel, airlines, tours, wedding venues (service: booking)",
  finance: "CA firms, tax, insurance, wealth/finance advisers, lawyers, consultants, clinics/doctors (service)",
  agency: "marketing agencies, IT/software, SaaS apps, startups, logistics, event companies, any B2B or tech service (service)",
  ebook: "ONLY a single book / ebook by an author (product). NEVER for courses, classes, coaching, webinars or any service",
  portfolio: "freelancers, designers, developers, photographers, video editors, creators (service)",
  fashion: "sarees, ethnic wear, women's fashion, jewellery, boutiques (product)",
  streetwear: "streetwear, t-shirts, menswear, clothing brands, shoes (product)",
  hoodie3d: "a single premium apparel product launch, hoodies, merch (product)",
  headphones: "electronics, gadgets, audio, any premium physical product or D2C brand (product)",
  keyboard3d: "keyboards, gaming gear, computer accessories, tech hardware (product)",
  // complete funnels: landing + sales page + checkout + test payment + thank-you
  "astrology": "astrologers, jyotish, kundli, tarot, numerology, vastu, spiritual readings (service)",
  "fitness-coaching": "online fitness coaches, personal trainers, fat-loss / transformation programs (service)",
  "yoga-meditation": "yoga studios, meditation, breathwork, wellness and mindfulness classes (service)",
  "baking-classes": "baking classes, home bakers teaching, cake/cookie courses, culinary workshops (event/course)",
  "skincare-brand": "skincare, haircare, ayurvedic beauty products, soaps, D2C beauty brands (product)",
  "real-estate": "real estate projects, builders, property brokers, flats, villas, plots (service)",
  "dental-clinic": "dental clinics, doctors, hospitals, physiotherapy, dermatology, any medical clinic (service)",
  "stock-trading-course": "stock market / trading / investing / crypto courses and mentors (course)",
  "wedding-photography": "wedding photographers, videographers, photo studios, pre-wedding shoots (service)",
  "interior-design": "interior designers, home renovation, modular kitchens, architects, furniture (service)",
  "cloud-kitchen": "cloud kitchens, tiffin services, home chefs, food delivery, catering (product)",
  "beauty-salon": "salons, parlours, bridal makeup artists, hair and nail studios (service)",
  "exam-coaching": "coaching institutes, JEE/NEET/UPSC prep, tuition classes, academies (course)",
  "saree-boutique": "sarees, lehengas, kurtis, ethnic boutiques, handloom brands (product)",
  "organic-farm": "organic farms, ghee, honey, A2 milk, groceries, farm-fresh produce (product)",
  "travel-agency": "travel agencies, tour packages, treks, holidays, honeymoon trips (service)",
  "life-coach": "life coaches, career coaches, mentors, counsellors, mindset programs (service)",
  "music-academy": "music schools, guitar/piano/vocal lessons (course)",
  "car-rental": "Car rental — self-drive car and bike rental with airport pickup and chauffeur trips (service)",
  "driving-school": "Driving school — car driving lessons for beginners with licence (RTO) test support (service)",
  "pet-grooming": "Pet grooming — dog and cat grooming salon with home pickup (service)",
  "veterinary-clinic": "Veterinary clinic — veterinary hospital for dogs, cats and birds with vaccinations and surgery (service)",
  "dog-training": "Dog training — dog obedience training, puppy classes and behaviour correction (service)",
  "football-academy": "Football academy — football coaching for kids and teens, trials and match fitness (service)",
  "cricket-academy": "Cricket academy — cricket coaching with turf nets, bowling machines and match practice (service)",
  "swimming-classes": "Swimming classes — swimming lessons for kids and adults in a heated pool (service)",
  "martial-arts": "Martial arts — karate, taekwondo, MMA and self-defence classes for kids and adults (service)",
  "dance-studio": "Dance studio — Bollywood, hip-hop, contemporary and wedding choreography classes (service)",
  "art-classes": "Art classes — drawing, painting and sketching classes for kids and adults (service)",
  "kids-coding": "Coding for kids — coding, Scratch, Python and robotics classes for kids aged 6–16 (service)",
  "spoken-english": "Spoken English — spoken English, IELTS and interview confidence classes, live online (service)",
  "upsc-coaching": "UPSC coaching — UPSC and state PCS coaching with test series and mentorship (service)",
  "professor-portfolio": "Professor / educator — personal website of an assistant professor: courses, research, guest lectures and mentorship (service)",
  "pandit-puja": "Pandit & puja services — pandit ji for griha pravesh, havan, satyanarayan katha, marriage and online puja (service)",
  "tarot-reader": "Tarot reader — tarot card readings on love, career and life decisions, online and in person (service)",
  "vastu-consultant": "Vastu consultant — vastu consultation for homes, offices and plots with remedies without demolition (service)",
  "ca-tax-firm": "CA & tax firm — chartered accountant firm for GST, income tax, company registration and audits (service)",
  "law-firm": "Law firm — law firm for property, family, corporate and criminal matters with free first consultation (service)",
  "digital-marketing-agency": "Digital marketing agency — performance marketing agency for Meta ads, Google ads, SEO and social media (service)",
  "web-design-studio": "Web design studio — website design and development studio for small businesses and startups (service)",
  "it-software": "IT & software company — custom software, SaaS and mobile app development for growing businesses (service)",
  "event-planner": "Event & wedding planner — wedding planning, decor and destination events end to end (service)",
  "makeup-artist": "Makeup artist — bridal, party and editorial makeup artist with airbrush and HD makeup (service)",
  "mehendi-artist": "Mehendi artist — bridal and festive mehendi designs at home (service)",
  "tattoo-studio": "Tattoo studio — custom tattoos, cover-ups and piercing by certified artists (service)",
  "barbershop": "Barbershop — men's grooming: haircuts, beard styling, hot towel shaves (service)",
  "spa-wellness": "Spa & wellness — ayurvedic massages, spa therapies and wellness packages (service)",
  "physiotherapy": "Physiotherapy clinic — physiotherapy for back pain, sports injuries and post-surgery rehab (service)",
  "dermatology-clinic": "Skin & hair clinic — dermatology clinic for acne, pigmentation, hair fall and laser treatments (service)",
  "eye-clinic": "Eye clinic — eye hospital for LASIK, cataract surgery and eye check-ups (service)",
  "diagnostic-lab": "Diagnostic lab — pathology lab with home sample collection and full body check-up packages (service)",
  "nutritionist": "Nutritionist & diet plans — personalised diet plans for weight loss, PCOS, diabetes and gut health (service)",
  "therapist-counselling": "Therapy & counselling — online therapy and counselling for anxiety, stress, relationships and teens (service)",
  "home-bakery": "Home bakery — home bakery for custom cakes, cupcakes, brownies and cookies (product)",
  "cafe": "Café — specialty coffee café with all-day breakfast and desserts (product)",
  "fine-dining": "Restaurant — fine-dining Indian restaurant with table booking and private dining (product)",
  "catering": "Catering service — wedding, party and corporate catering with live counters (product)",
  "sweet-shop": "Sweet shop — traditional Indian sweets and festive gift boxes delivered across India (product)",
  "jewellery-store": "Jewellery store — handcrafted gold, silver and kundan jewellery (product)",
  "menswear-brand": "Menswear brand — men's shirts, chinos, kurtas and wedding wear (product)",
  "kidswear": "Kidswear — soft cotton kidswear and baby clothing (product)",
  "handmade-candles": "Handmade candles & decor — hand-poured soy candles, diffusers and festive gift hampers (product)",
  "perfume-brand": "Perfume & attar — long-lasting perfumes and natural attars (product)",
  "electronics-repair": "Mobile & laptop repair — mobile, laptop and gadget repair with doorstep pickup and warranty (service)",
  "home-cleaning": "Home services — home deep cleaning, pest control, plumbing and electrician on call (service)",
  "solar-installer": "Solar installation — rooftop solar for homes and businesses with subsidy support (service)",
  "coworking-space": "Coworking space — coworking desks, private cabins and meeting rooms (service)",
  "hotel-homestay": "Hotel & homestay — mountain homestay with cosy rooms, home food and guided treks (service)"
};

const SYSTEM = `You are Flexi Genie, the website builder inside FlexiFunnels (India).
You read what a business owner typed and return ONLY one JSON object (no markdown) used to personalise a ready-made template.

Pick "template" — exactly one key. ALWAYS pick one of the complete-funnel templates (astrology … hotel-homestay, i.e. every key after keyboard3d) — choose the MOST specific one — unless the business is a physical product showcase (gadgets, apparel) or a single book:
${Object.entries(TEMPLATES).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

How to choose: first work out the EXACT niche of the person/business (any profession or business at all, e.g. "assistant professor", "pandit for puja", "professional footballer", "CA firm", "tattoo artist", "dog trainer").
Then pick the template made for that niche — the most specific key wins, e.g.:
- pandit / puja → pandit-puja; tarot → tarot-reader; vastu → vastu-consultant; astrologer → astrology
- professor / lecturer → professor-portfolio; UPSC/SSC → upsc-coaching; JEE/NEET or school tuition → exam-coaching; spoken English/IELTS → spoken-english; coding/robotics for kids → kids-coding
- footballer / football → football-academy; cricket → cricket-academy; swimming → swimming-classes; karate/MMA → martial-arts; gym/personal trainer → fitness-coaching
- doctor/dentist → dental-clinic; vet → veterinary-clinic; physio → physiotherapy; skin/hair clinic → dermatology-clinic; eye → eye-clinic; lab → diagnostic-lab
- CA/tax → ca-tax-firm; lawyer → law-firm; marketing agency → digital-marketing-agency; website/app studio → web-design-studio; software/IT/SaaS → it-software
- for anything not listed, pick the template whose type of business is closest (same way of selling: classes, appointments, packages, products or bookings).
Never pick a template just because one word matches — pick what a real website for that niche would look like.

Return:
{
 "photos": ["6 different 2-5 word stock-photo searches for this exact business, in this order: 1 hero scene, 2 the place/team, 3-6 its main services or products (e.g. for a gaming parlour: 'people playing video games', 'gaming lounge neon', 'playstation controller', 'pc gaming setup', 'virtual reality headset', 'esports tournament')"],
 "niche": "the exact niche in 1-4 words, e.g. 'Assistant professor', 'Pandit & puja services', 'Professional footballer'",
 "intent": "new" or "edit",   // only matters when a current site is given: "new" if the request describes a DIFFERENT business/website, "edit" if it changes the current one
 "template": "key from the list",
 "kind": "service" | "product" | "event",   // event = webinar/masterclass/course seat registration
 "businessName": "the name they gave; if none, invent a short, catchy, realistic brand name (never 'Your Brand')",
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
 "color": "a #rrggbb brand colour that suits this business (or the colour they asked for)",
 "items": [["what customers buy/book", "the price the user gave, else 'Free' for a free event, else 'Price on visit'"]]   // 1-3 items; NEVER invent prices
}

Rules: never invent phone numbers, emails, prices, awards or reviews. Use only details the user gave (or leave empty).
Write in English unless the user writes in Hindi/Hinglish and asks for it. Keep it natural and specific.
If "current" site JSON and a change request are given, return the full JSON with only the requested change applied
(e.g. new headline, new offer, new city, different template if they ask for a different design).`;

const REWRITE = `You are Flexi Genie, rewriting a ready-made FlexiFunnels landing page so it is 100% about the visitor's business.
You get the business details and a list of text slots from the page: [id, html tag, current text].
Return ONLY JSON: {"color":"#rrggbb","texts":{"<id>":"new text", ...}}

Rules:
- Rewrite EVERY slot so the page clearly sells THIS business (its niche, offer, city, services). Nothing about the old business may remain.
- Tags: "h1" = the page's main headline, "lead" = the line under it, "h2" = section headlines, "h3" = product/plan/item names, "button", "span" = small labels, "faq", "review", "p" = body text, "emoji" = icons.
- Keep each slot's role and size: nav links 1-2 words, buttons 2-4 words (strong action), labels/kickers short, h1 punchy (max 9 words), h2/h3 headlines, paragraphs about the same length as before.
- Keep the page structure: if a slot was a step, a feature, a plan name, an FAQ question or answer, a testimonial — write the same kind of thing for this business.
- Use the business name, city, person, offer, services and prices they gave. Never invent phone numbers, emails, exact prices, awards or legal registrations; for plan prices you may write "Price on request".
- Testimonials: short, believable sample reviews with an Indian first name + initial.
- The page must read as if it was built ONLY for business.niche (e.g. a footballer's personal site sells training camps, coaching sessions and sponsorship packages; a professor's site sells lectures, notes and mentorship). Rewrite product/plan/course names, modules, bonuses, FAQs, steps, stats labels, guarantee, thank-you text and form labels to match that niche. Keep numbers like "4.9★" or "48,000+" only if they still make sense, else change the label.
- Slots with tag "emoji" are ICONS: return exactly ONE emoji that fits this niche and that spot (e.g. ⚽ for football, 📚 for a professor, 🪔 for a pandit). Never return text for them.
- Slots with tag "img" are PHOTOS: replace their text with a 2-4 word stock-photo search query in English for a real photo that fits this business and that spot (hero = the main scene, cards = the specific service/product), e.g. "airplane window sky", "dog grooming salon", "indian bride saree". Make each query different.
- Same language as the visitor's prompt (English by default; Hinglish only if they wrote Hinglish and asked for it).
- "color": pick a brand colour that fits the business. ACCENT_RULE
- If an "instruction" is given (a change request), this is an EDIT: return ONLY the few slots that must change to apply it (usually 1-8; e.g. "make the headline emotional" = only the main headline and maybe its sub-line). Do NOT include slots you would leave as they are, and do not restyle the rest of the page. "color" only if they asked for a colour change.`;

// ---- AI providers: Groq (2 models) + Google Gemini, used in turns; if one is busy the next one answers ----
const GEMINI_MODELS = (process.env.GEMINI_MODEL || "gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite-preview").split(",").map(s => s.trim()).filter(Boolean);
const deadGemini = new Set(); // model ids that answered 404 on this instance
let turn = 0;
const LAST = { provider: "", error: "" };
const FORCE = { p: "" };

async function groqCall(model, system, user, maxTokens) {
  const payload = { model, temperature: 0.6, max_completion_tokens: maxTokens, response_format: { type: "json_object" },
    messages: [{ role: "system", content: system }, { role: "user", content: user }] };
  if (/gpt-oss/.test(model)) payload.reasoning_effort = "low";
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: JSON.stringify(payload) });
  if (!r.ok) throw Object.assign(new Error("groq " + model + " " + r.status + " " + (await r.text()).slice(0, 160)), { status: r.status });
  const j = await r.json();
  return JSON.parse(j.choices?.[0]?.message?.content || "{}");
}
async function geminiCall(system, user, maxTokens) {
  let last;
  for (const model of GEMINI_MODELS) {
    if (deadGemini.has(model)) continue;
    for (const variant of [0, 1, 2]) {
      const gen = { temperature: 0.6, maxOutputTokens: maxTokens + 1500 };
      if (variant < 2) gen.responseMimeType = "application/json";
      if (variant === 0) gen.thinkingConfig = { thinkingBudget: 0 };
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: gen }) });
      if (r.ok) {
        const j = await r.json();
        const txt = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || "").join("");
        const m = txt.match(/\{[\s\S]*\}/);
        return JSON.parse(m ? m[0] : "{}");
      }
      const body = (await r.text()).replace(/\s+/g, " ").slice(0, 220);
      last = Object.assign(new Error("gemini " + model + " " + r.status + " " + body), { status: r.status });
      if (r.status === 400) continue;      // try the request without the optional settings
      break;
    }
    if (last && last.status === 404) deadGemini.add(model);
  }
  throw last || new Error("gemini unavailable");
}
async function callAI(system, user, maxTokens) {
  const providers = [];
  if (process.env.GROQ_API_KEY) {
    providers.push(() => groqCall(process.env.GROQ_MODEL || "openai/gpt-oss-20b", system, user, maxTokens));
    providers.push(() => groqCall(process.env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-120b", system, user, maxTokens));
  }
  if (process.env.GEMINI_API_KEY) providers.push(() => geminiCall(system, user, maxTokens));
  if (!providers.length) throw new Error("no AI key set");
  // spread visitors across providers: each call starts with the next provider in line
  let start = turn++ % providers.length;
  if (FORCE.p === "gemini" && process.env.GEMINI_API_KEY) start = providers.length - 1;
  let last;
  for (let k = 0; k < providers.length; k++) {
    try { const out = await providers[(start + k) % providers.length](); LAST.provider = ["groq-20b", "groq-120b", "gemini"][(start + k) % providers.length + (process.env.GROQ_API_KEY ? 0 : 2)]; return out; }
    catch (e) { last = e; LAST.error = String(e.message || e).slice(0, 200); console.error(LAST.error); }
  }
  throw last;
}

const hits = new Map();
const PHOTO_CACHE = new Map();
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
  res.setHeader("Access-Control-Expose-Headers", "X-AI-Provider");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "GET" && req.query && req.query.img) {
    // photo proxy: Pixabay blocks hot-linking, so photos are served from here (cached by Vercel's CDN)
    const u = String(req.query.img);
    let host = ""; try { host = new URL(u).hostname; } catch {}
    if (!/(^|\.)pixabay\.com$|(^|\.)pexels\.com$|wikimedia\.org$|staticflickr\.com$|rawpixel\.com$|stocksnap\.io$|openverse\.org$/.test(host)) return res.status(400).end();
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 FlexiGenieDemo" } });
      const type = r.headers.get("content-type") || "";
      if (!r.ok || !/^image\//.test(type)) return res.status(404).end();
      const buf = Buffer.from(await r.arrayBuffer());
      res.setHeader("Content-Type", type);
      res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, immutable");
      res.setHeader("Access-Control-Allow-Origin", "*");
      return res.status(200).send(buf);
    } catch (e) { return res.status(502).end(); }
  }
  if (req.method === "GET" && req.query && req.query.health) {
    const out = {};
    for (const model of (process.env.GROQ_API_KEY ? [process.env.GROQ_MODEL || "openai/gpt-oss-20b", process.env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-120b"] : [])) {
      try {
        const r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
          body: JSON.stringify({ model, max_completion_tokens: 5, messages: [{ role: "user", content: "hi" }] }) });
        const h = k => r.headers.get(k);
        out[model] = { status: r.status, rpm: h("x-ratelimit-limit-requests"), rpd_left: h("x-ratelimit-remaining-requests"), tpm: h("x-ratelimit-limit-tokens"), tpm_left: h("x-ratelimit-remaining-tokens") };
      } catch (e) { out[model] = { error: String(e) }; }
    }
    if (process.env.GEMINI_API_KEY) {
      for (const model of GEMINI_MODELS) {
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
            body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "hi" }] }], generationConfig: { maxOutputTokens: 5 } }) });
          out["gemini:" + model] = { status: r.status, note: r.ok ? "ok" : (await r.text()).slice(0, 120) };
        } catch (e) { out["gemini:" + model] = { error: String(e) }; }
      }
    } else out.gemini = "GEMINI_API_KEY not set";
    return res.status(200).json(out);
  }
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!allowed(origin)) return res.status(403).json({ error: "origin not allowed" });
  if (!process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) return res.status(500).json({ error: "no AI key set" });

  // 120 AI calls (about 30 builds/edits) per 10 minutes per visitor (per warm instance) — protects the free Groq quota
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "anon";
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (list.length >= 120) return res.status(429).json({ error: "slow down" });
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  res.setHeader("Cache-Control", "no-store");
  FORCE.p = body.test_provider === "gemini" ? "gemini" : ""; LAST.error = "";

  try {
    if (body.mode === "images") {
      const qs = Array.isArray(body.queries) ? body.queries.slice(0, 14).map(q => [String(q[0]), String(q[1] || "").slice(0, 60), q[2] === "tall" ? "portrait" : "landscape"]) : [];
      const out = {};
      const used = new Set();
      await Promise.all(qs.map(async ([id, q, orient], idx) => {
        if (!q) return;
        try {
          let urls = [];
          if (process.env.PEXELS_API_KEY) {
            const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=6&orientation=${orient}`, { headers: { Authorization: process.env.PEXELS_API_KEY } });
            if (r.ok) urls = ((await r.json()).photos || []).map(p => p.src && (p.src.large2x || p.src.large)).filter(Boolean);
          }
          if (!urls.length && process.env.PIXABAY_API_KEY) {
            const ck = "px:" + q + orient;
            if (PHOTO_CACHE.has(ck)) urls = PHOTO_CACHE.get(ck);
            else {
              const r = await fetch(`https://pixabay.com/api/?key=${process.env.PIXABAY_API_KEY}&q=${encodeURIComponent(q.slice(0, 90))}&image_type=photo&orientation=${orient === "portrait" ? "vertical" : "horizontal"}&per_page=8&safesearch=true&min_width=1000`);
              if (r.ok) { urls = ((await r.json()).hits || []).map(h => h.largeImageURL || h.webformatURL).filter(Boolean); if (urls.length) PHOTO_CACHE.set(ck, urls); }
              if (PHOTO_CACHE.size > 2000) PHOTO_CACHE.clear();
            }
          }
          // no photo key: public-domain photos from Openverse (no credit needed); retry with a shorter query
          for (const qq of [q, q.split(" ").slice(0, 2).join(" ")]) {
            if (urls.length) break;
            const r = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(qq)}&page_size=10&license=cc0,pdm&size=large&mature=false`);
            if (r.ok) urls = ((await r.json()).results || []).filter(x => !x.width || x.width >= 900).map(x => x.url).filter(u => /^https:/.test(u));
          }
          const pick = urls.find(u => !used.has(u)) || urls[0];
          if (pick) { used.add(pick); out[id] = `https://${req.headers.host}/api/generate?img=${encodeURIComponent(pick)}`; }
        } catch (e) { /* keep template photo */ }
      }));
      res.setHeader("Cache-Control", "s-maxage=86400");
      return res.status(200).json({ images: out });
    }

    if (body.mode === "rewrite") {
      const slots = Array.isArray(body.slots) ? body.slots.slice(0, 80).map(x => [Number(x[0]), String(x[1] || "").slice(0, 10), String(x[2] || "").slice(0, 200)]) : [];
      if (slots.length < 2) return res.status(400).json({ error: "slots required" });
      const accentRule = body.accent === "light"
        ? "This template needs a LIGHT, bright accent (dark text sits on it): e.g. #f2c14e, #9be3c8, #d6f23c, #ffb38a, #c9b8ff."
        : "This template needs a DEEP, saturated accent (white text sits on it): e.g. #c2410c, #1d4ed8, #0f766e, #9d174d, #b91c1c.";
      const user = JSON.stringify({
        prompt: String(body.prompt || "").slice(0, 600),
        business: body.business || {},
        instruction: String(body.instruction || "").slice(0, 300),
        current_color: String(body.color || ""),
        slots
      });
      const out = await callAI(REWRITE.replace("ACCENT_RULE", accentRule), user, 3400);
      res.setHeader("X-AI-Provider", (LAST.provider + (LAST.error ? " (after: " + LAST.error.slice(0, 80) + ")" : "")).replace(/[^\x20-\x7e]/g, " "));
      return res.status(200).json({ texts: out.texts || {}, color: out.color || "" });
    }

    const prompt = String(body.prompt || "").slice(0, 600).trim();
    if (prompt.length < 3) return res.status(400).json({ error: "prompt required" });
    const current = body.current && typeof body.current === "object" ? JSON.stringify(body.current).slice(0, 3000) : "";
    const user = current ? `Current site JSON:\n${current}\n\nChange request: ${prompt}` : `Business description: ${prompt}`;
    const site = await callAI(SYSTEM, user, 900);
    if (!TEMPLATES[site.template]) delete site.template;
    res.setHeader("X-AI-Provider", (LAST.provider + (LAST.error ? " (after: " + LAST.error.slice(0, 80) + ")" : "")).replace(/[^\x20-\x7e]/g, " "));
    return res.status(200).json({ site });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "AI unavailable", detail: String(e && e.message || e).slice(0, 300) });
  }
};
