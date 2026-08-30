# Harley Spend Analyser

A small, client-side web app: upload a bank or credit card statement PDF,
it extracts the transaction rows into an editable table, and shows a spend
analysis (totals, category breakdown, spending over time, top merchants).

Everything runs in the browser. No server, no build step, no data ever
leaves the device it's opened on.

## How it works

- **React** (loaded from a CDN, no build tooling) draws the UI.
- **pdf.js** (Mozilla's PDF library, also from a CDN) reads the text out of
  the PDF you upload.
- Plain JavaScript in `src/statement-lib.js` turns that text into rows
  (date / description / amount), guesses a category for each row from its
  description, and computes the summary stats and charts.
- **Chart.js** draws the charts.

Because there's no build step, this repo *is* the deployed site — GitHub
Pages can serve it as-is.

## Run it locally

Any static file server works, for example:

```bash
cd harley-spend-analyser
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` directly by double-clicking can hit browser CORS
restrictions on ES modules — use a local server instead.)

## Host it free on GitHub Pages

1. Create a new **public** GitHub repository (Pages is free for public repos).
2. Push everything in this folder to the repo's `main` branch:
   ```bash
   cd harley-spend-analyser
   git init
   git add .
   git commit -m "Harley Spend Analyser"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to "Deploy from a branch",
   pick branch **main** and folder **/ (root)**, then **Save**.
5. Wait a minute, then visit `https://<your-username>.github.io/<your-repo>/`.

No GitHub Actions workflow is needed — there's nothing to build.

## Using the app

1. Drop one or more statement PDFs onto the upload area (or click to choose
   files).
2. Review the transactions table — pdf.js extraction plus a heuristic parser
   fill it in automatically. Fix anything that came out wrong (date,
   description, category, debit/credit, amount) by editing the cell
   directly, delete a row that isn't really a transaction, or add a row by
   hand.
3. The stat tiles and charts above the table recompute live as you edit.
4. "Show extracted text" (bottom of the page) shows exactly what pdf.js read
   from the PDF — useful if a statement's rows aren't being recognized.

## Notes on the parser

The row parser is a simple heuristic, not a full statement-format parser:

- It expects each transaction to be on its own line, starting with a date
  and containing an amount with cents (e.g. `45.00`).
- If a line has more than one amount (a running balance column, say), the
  **first** one is treated as the transaction amount.
- A signed amount (`-45.00`, `+45.00`), a `DR`/`CR` suffix, or parentheses
  (`(45.00)`) are read as debit/credit; an unsigned amount defaults to debit
  (spend). Flip the Type column in the table if that guess is wrong for your
  statement's format.
- Categorization is keyword-based (see `CATEGORY_KEYWORDS` in
  `src/statement-lib.js`) — add your own merchants/keywords there to improve
  it for your statements.

Statements that don't fit this shape (multi-line entries, split debit/credit
columns, scanned/image-only PDFs with no extractable text) will need manual
cleanup in the table, or a tweak to the parsing rules in
`src/statement-lib.js`.
