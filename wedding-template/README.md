# Gujarati–Bengali wedding template

A single-page wedding website for a fusion wedding, where the Gujarati and
Bengali sides each keep their own rituals instead of one tradition standing in
for both. Ships with a full week of real ceremonies — Ganesh Sthapana,
Aiburobhat, Mehndi & Pithi, Gaye Holud, Sangeet & Garba, Shubho Drishti,
Mangal Pheras & Sindoor Daan, Bou Bhaat — each with a one-line explanation for
guests attending their first.

Like the rest of this repo: no build step, no framework, no server. Plain HTML,
CSS and ES modules, so the folder can be dropped on any static host as-is.

## What's in it

- **Hero** with both names in Latin, Gujarati and Bengali script, and a live
  countdown to the muhurat.
- **Invitation** card, gold-framed, introducing both families side by side.
- **Our story** timeline.
- **Events & rituals** — filterable by tradition (Gujarati / Bengali /
  together). Each card carries date, time, venue, dress code and a short note
  on what the ritual actually is.
- **Gallery** — drop in photos, or leave them out and the tiles fall back to a
  paisley motif.
- **Travel & stay**, **RSVP form**, **FAQ**, and a footer with contacts.

## Make it yours

Everything editable lives in [`assets/js/config.js`](assets/js/config.js) —
names, dates, rituals, venues, photos, FAQs, contacts. Nothing else needs to
be touched:

```js
couple: {
  groom: { name: 'Rohan',  script: 'રોહન',   scriptLang: 'gu', … },
  bride: { name: 'Ananya', script: 'অনন্যা', scriptLang: 'bn', … },
},
weddingDate: '2026-12-06T19:30:00+05:30',   // drives the countdown
```

Each event carries a `tradition` of `'gujarati'`, `'bengali'` or `'both'`,
which picks the filter tab it appears under and the colour down the edge of
its card. `script` / `scriptLang` set the ritual's name in its own script and
the `lang` attribute that selects the right font.

Photos go in `assets/img/` and get referenced by `gallery[].src`. Any entry
left with an empty `src` renders as a motif tile instead of a broken image, so
the page looks finished before the photographer delivers.

### RSVP

The form posts to whatever you put in `config.rsvp.endpoint` — Formspree,
Getform, Basin, a Google Form action, anything accepting a `POST` of form
data. Left blank, it falls back to opening a pre-filled email to
`config.rsvp.fallbackEmail`, so the form is never a dead end.

Nothing is stored client-side and there is no analytics or tracking.

## Run it locally

```bash
cd wedding-template
python3 -m http.server 8000
# then open http://localhost:8000
```

It has to be served over HTTP rather than opened as a `file://` path, because
the page loads `config.js` as an ES module and browsers block module imports
from the filesystem.

## Deploying

The folder is already the deployed site. With GitHub Pages serving this repo,
it is live at `/wedding-template/`. Any static host (Netlify, Cloudflare Pages,
S3, a plain nginx directory) works the same way — copy the folder up.

## Design notes

The palette is the one thing both traditions share: sindoor red and conch
white from the Bengali side, haldi yellow and marigold from the Gujarati side,
tied together with gold on ivory. The background carries a faint bandhani dot
grid, dividers are drawn as alpona line motifs, and the hero hangs a marigold
garland across the top.

Type is Cormorant Garamond for display and Karla for body, with Noto Serif
Gujarati and Noto Serif Bengali so both scripts render properly rather than
falling back to tofu. Fonts come from Google Fonts; if that request is blocked,
the page degrades to system serif and stays readable.

Accessibility and robustness: every control is keyboard reachable with visible
focus rings, the ritual filter tabs carry `aria-selected`, form errors set
`aria-invalid` and move focus to the first bad field, the countdown region is
`aria-live`, and `prefers-reduced-motion` disables the reveal animations and
smooth scrolling. Scroll reveals are opted into from JavaScript, so if the
script fails the content is still visible rather than stuck at zero opacity.
There is a print stylesheet too, for guests who want a paper copy of the
schedule.
