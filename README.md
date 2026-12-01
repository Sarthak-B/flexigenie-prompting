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
