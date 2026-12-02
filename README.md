# Flexi Genie demo — 1 Lakh Business

Public demo of Flexi Genie for the 1 Lakh Business webinar page.

- `index.html` — the Flexi Genie dashboard (single file). Visitors type their business; it picks the closest
  FlexiFunnels sample page, puts in their name, city, services, price, offer and WhatsApp number, and connects a
  matching checkout and thank-you page.
- `templates/` — the 13 FlexiFunnels sample pages (images moved into `templates/assets/` so pages load fast).

## Put it on the 1 Lakh Business page
Turn on GitHub Pages (Settings → Pages → Deploy from branch → `main` / root), then paste this into a FlexiFunnels Code element:

```html
<iframe src="https://sarthak-b.github.io/flexigenie-prompting/?register=https%3A%2F%2FYOUR-PAGE%23register" title="Flexi Genie demo"
  style="display:block;width:100%;height:100vh;min-height:680px;max-height:920px;border:0;border-radius:14px"></iframe>
```

## Settings
Top of the `<script>` in `index.html` → `CONFIG` (registration link, demo build limit, account name, texts).

## Template library
Niche → template matching and the words swapped on each page live in `TPL` and `NICHE_MAP` in `index.html`.

## Groq AI (free)
The dashboard works without AI (built-in reader). With Groq it understands any prompt, writes headlines and handles change requests.

1. Get a free key: https://console.groq.com/keys
2. https://vercel.com/new → import `Sarthak-B/flexigenie-prompting` → Deploy (no build settings needed).
3. Vercel → Project → Settings → Environment Variables → add `GROQ_API_KEY` → Redeploy.
4. The dashboard calls `https://flexigenie-prompting.vercel.app/api/generate` (`CONFIG.API_URL` in `index.html`).
   If Vercel gives the project a different address, change that line.

Model: `openai/gpt-oss-20b` (set `GROQ_MODEL` to change). If Groq is slow (>7 s) or down, the built-in reader takes over silently.

## Photos that match the business
Groq writes a photo search for every image on the template, and the page swaps in matching photos.
- Best: free Pixabay key (https://pixabay.com/api/docs/ — sign in, the key is shown on that page) → Vercel env `PIXABAY_API_KEY` → Redeploy. Pixabay photos need no credit. (`PEXELS_API_KEY` also works if you have one; new Pexels keys are paused.)
- Without a key it uses public-domain photos from Openverse, which are fewer and lower quality.

## Google Gemini (shares the load with Groq)
1. https://aistudio.google.com/apikey → Create API key (free).
2. Vercel → Settings → Environment Variables → `GEMINI_API_KEY` → Redeploy.
Each AI call starts with the next provider in line (Groq model 1, Groq model 2, Gemini), and falls through to the others if one is busy.
Check all providers: `/api/generate?health=1`.


## Complete niche funnels (68)
`templates/<niche>.html` — astrology, fitness-coaching, yoga-meditation, baking-classes, skincare-brand, real-estate, dental-clinic, stock-trading-course, wedding-photography, interior-design, cloud-kitchen, beauty-salon, exam-coaching, saree-boutique, organic-farm, travel-agency, life-coach, music-academy.
Each is one self-contained, responsive site with Home, About, Shop, Sales page, Checkout (coupon `GENIE10`, GST, order bump), the FlexiPay **test-mode** gateway (UPI / Card / Netbanking / Wallet) and a Thank-you page.
Flexi Genie picks them first when the prompt matches (see `ENGINE_MAP` in `index.html`), fills in the brand name, city, contacts, price, colour and AI-rewritten copy through `window.__FG`, and keeps the Landing / Checkout / Thank you tabs in sync with the page.

50 more niche funnels were added (car rental, driving school, pet grooming, vet, dog training, football, cricket, swimming, martial arts, dance, art, kids coding, spoken English, UPSC, professor portfolio, pandit/puja, tarot, vastu, CA/tax, law firm, marketing agency, web studio, IT/software, event planner, makeup, mehendi, tattoo, barbershop, spa, physio, skin clinic, eye clinic, diagnostic lab, nutritionist, therapy, home bakery, café, restaurant, catering, sweet shop, jewellery, menswear, kidswear, candles, perfume, gadget repair, home services, solar, coworking, homestay). Each has its own copy, offer, prices, colours and fonts.
