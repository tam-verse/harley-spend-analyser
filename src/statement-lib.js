// Harley Spend Analyser — core parsing & analysis logic.
// Pure JS, no framework and no browser-only APIs (works in Node for testing
// and in the browser as an ES module).

// ---------------------------------------------------------------------------
// 1. Turn pdf.js text content into reading-order lines
// ---------------------------------------------------------------------------

/**
 * Groups pdf.js textContent items into lines using their y position, then
 * orders items within a line by x position. Returns an array of line strings
 * for a single page, top to bottom.
 */
export function groupTextItemsIntoLines(items, yTolerance = 2) {
  if (!items.length) return [];
  // Cluster by y (rounded), merging rows within yTolerance of each other.
  const rows = items
    .map((it) => ({
      x: it.transform[4],
      y: it.transform[5],
      str: it.str,
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const lines = [];
  let current = null;
  for (const item of rows) {
    if (!current || Math.abs(current.y - item.y) > yTolerance) {
      current = { y: item.y, items: [] };
      lines.push(current);
    }
    current.items.push(item);
  }

  return lines.map((line) =>
    line.items
      .sort((a, b) => a.x - b.x)
      .map((i) => i.str)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/** Extracts all lines (top-to-bottom, page by page) from a loaded pdf.js document. */
export async function extractLinesFromPdfDocument(pdfDocument) {
  const allLines = [];
  for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
    const page = await pdfDocument.getPage(pageNum);
    const textContent = await page.getTextContent();
    const lines = groupTextItemsIntoLines(textContent.items);
    allLines.push(...lines.filter(Boolean));
  }
  return allLines;
}

// ---------------------------------------------------------------------------
// 2. Line -> transaction parsing
// ---------------------------------------------------------------------------

const MONTHS = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
];

function normalizeYear(y) {
  if (y < 100) return y + 2000;
  return y;
}

function monthIndex(name) {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase());
}

// Date patterns are anchored to the START of the (trimmed) line, since
// tabular statement exports put the date in the first column.
const DATE_PATTERNS = [
  {
    // 2026-08-30
    re: /^(\d{4})-(\d{1,2})-(\d{1,2})\b/,
    toDate: (m) => new Date(+m[1], +m[2] - 1, +m[3]),
  },
  {
    // 30 Aug 2026 / 30-Aug-26 / 30 August, 2026
    re: /^(\d{1,2})[\s\-]([A-Za-z]{3,9})\.?[\s\-,]+(\d{2,4})\b/,
    toDate: (m) => {
      const mon = monthIndex(m[2]);
      if (mon < 0) return null;
      return new Date(normalizeYear(+m[3]), mon, +m[1]);
    },
  },
  {
    // Aug 30, 2026 / August 30 2026
    re: /^([A-Za-z]{3,9})\.?[\s\-]+(\d{1,2}),?[\s\-]+(\d{2,4})\b/,
    toDate: (m) => {
      const mon = monthIndex(m[1]);
      if (mon < 0) return null;
      return new Date(normalizeYear(+m[3]), mon, +m[2]);
    },
  },
  {
    // 30/08/2026, 08/30/2026, 30-08-26, 30.08.2026
    re: /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/,
    toDate: (m) => {
      let a = +m[1];
      let b = +m[2];
      const year = normalizeYear(+m[3]);
      let day, month;
      if (a > 12) {
        day = a; month = b;
      } else if (b > 12) {
        day = b; month = a;
      } else {
        // Ambiguous — default to DD/MM (day-first), the more common
        // international convention.
        day = a; month = b;
      }
      return new Date(year, month - 1, day);
    },
  },
];

function matchLeadingDate(line) {
  for (const pattern of DATE_PATTERNS) {
    const m = line.match(pattern.re);
    if (m) {
      const date = pattern.toDate(m);
      if (date && !isNaN(date.getTime())) {
        return { date, matchedText: m[0], rest: line.slice(m[0].length) };
      }
    }
  }
  return null;
}

// Matches amounts with cents, e.g. 1,234.56 / $45.00 / (45.00) / -45.00 / 45.00 CR / 3200.00
// The numeric part accepts either a proper comma-grouped number (1,234.56) or
// a plain digit run of any length (3200.00) — a bare \d{1,3} cap would stop
// matching after 3 digits and leave a stray leading digit in the description.
const AMOUNT_RE =
  /(\()?\s*([+-])?\s*[$₹€£]?\s*((?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})\s*(\))?\s*(CR|DR)?/gi;

function findAmounts(text) {
  const results = [];
  let m;
  AMOUNT_RE.lastIndex = 0;
  while ((m = AMOUNT_RE.exec(text)) !== null) {
    const [full, open, sign, numStr, close, crdr] = m;
    const value = parseFloat(numStr.replace(/,/g, ''));
    if (isNaN(value)) continue;
    const isParenNegative = Boolean(open && close);
    const crdrUpper = crdr ? crdr.toUpperCase() : null;
    let type = 'debit';
    if (sign === '+' || crdrUpper === 'CR') type = 'credit';
    if (sign === '-' || crdrUpper === 'DR' || isParenNegative) type = 'debit';
    results.push({
      value,
      type,
      matchedText: full,
      index: m.index,
      length: full.length,
    });
  }
  return results;
}

function cleanDescription(text) {
  return text
    .replace(/[|]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,.\-–—:]+|[\s,.\-–—:]+$/g, '')
    .trim();
}

/** Shortens a description down to a merchant-ish key for grouping. */
export function merchantKey(description) {
  const cut = description.split(/[*#]| \d{4,}/)[0];
  return cleanDescription(cut).toUpperCase().slice(0, 40) || cleanDescription(description).toUpperCase();
}

/**
 * Parses raw statement lines into transaction records.
 * A line becomes a transaction only if it starts with a recognizable date
 * AND contains at least one amount with cents — this deliberately skips
 * headers, page numbers, and narrative text.
 */
export function parseTransactionsFromLines(lines) {
  const transactions = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const dateMatch = matchLeadingDate(line);
    if (!dateMatch) continue;

    const amounts = findAmounts(dateMatch.rest);
    if (!amounts.length) continue;

    const [primary, ...extra] = amounts;
    // Remove every matched amount span from the remainder to build the description.
    let description = dateMatch.rest;
    for (const a of [primary, ...extra].sort((a, b) => b.index - a.index)) {
      description = description.slice(0, a.index) + ' ' + description.slice(a.index + a.length);
    }
    description = cleanDescription(description);
    if (!description) description = '(no description)';

    transactions.push({
      date: dateMatch.date,
      dateText: dateMatch.matchedText.trim(),
      description,
      amount: Math.round(primary.value * 100) / 100,
      type: primary.type, // 'debit' | 'credit'
      raw: line,
    });
  }
  return transactions;
}

// ---------------------------------------------------------------------------
// 3. Categorization
// ---------------------------------------------------------------------------

// Fixed order — this order also drives chart color assignment, so it must
// stay stable regardless of the data (see dataviz palette: categorical hues
// are assigned by identity, never by rank/value).
export const CATEGORIES = [
  'Groceries',
  'Dining',
  'Transport',
  'Shopping',
  'Bills & Utilities',
  'Entertainment',
  'Health & Fitness',
  'Travel',
  'Other',
];

const CATEGORY_KEYWORDS = {
  Groceries: [
    'walmart', 'kroger', 'safeway', 'whole foods', 'trader joe', 'aldi',
    'costco', 'grocery', 'groceries', 'supermarket', 'big bazaar',
    'reliance fresh', 'dmart', 'more supermarket', 'foodworld', 'spencer',
  ],
  Dining: [
    'starbucks', 'mcdonald', 'restaurant', 'cafe', 'coffee', 'pizza',
    'domino', 'kfc', 'burger', 'swiggy', 'zomato', 'doordash', 'ubereats',
    'uber eats', 'dining', 'bar ', 'pub ', 'bakery', 'diner',
  ],
  Transport: [
    'uber', 'lyft', 'ola ', 'fuel', 'petrol', 'gas station', 'shell',
    'chevron', 'exxon', 'bp ', 'metro', 'parking', 'toll', 'transit',
    'railway', 'irctc', 'taxi',
  ],
  Shopping: [
    'amazon', 'flipkart', 'myntra', 'ebay', 'target', 'best buy', 'ikea',
    'mall', 'store', 'ajio', 'apparel', 'clothing', 'nike', 'zara',
    'decathlon',
  ],
  'Bills & Utilities': [
    'electricity', 'water bill', 'utility', 'utilities', 'internet',
    'broadband', 'recharge', 'phone bill', 'insurance', 'rent', 'emi',
    'loan payment', 'airtel', 'jio', 'verizon', 'at&t', 'comcast',
    'mortgage',
  ],
  Entertainment: [
    'netflix', 'spotify', 'prime video', 'hotstar', 'movie', 'cinema',
    'pvr', 'inox', 'game', 'gaming', 'disney', 'youtube premium',
    'apple music', 'concert',
  ],
  'Health & Fitness': [
    'pharmacy', 'hospital', 'clinic', 'doctor', 'gym', 'fitness',
    'medical', 'medplus', 'apollo', 'cvs', 'walgreens', 'wellness',
  ],
  Travel: [
    'airlines', 'airline', 'air lines', 'airways', 'flight', 'hotel',
    'booking.com', 'makemytrip', 'airbnb', 'indigo', 'spicejet', 'travel',
    'trip', 'expedia', 'oyo', 'resort', 'marriott', 'hilton',
  ],
};

export function categorize(description) {
  const text = description.toLowerCase();
  for (const category of CATEGORIES) {
    const keywords = CATEGORY_KEYWORDS[category];
    if (!keywords) continue;
    if (keywords.some((kw) => text.includes(kw))) return category;
  }
  return 'Other';
}

// ---------------------------------------------------------------------------
// 4. Analysis
// ---------------------------------------------------------------------------

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function analyze(transactions) {
  const debits = transactions.filter((t) => t.type === 'debit');
  const credits = transactions.filter((t) => t.type === 'credit');

  const totalSpend = round2(sum(debits.map((t) => t.amount)));
  const totalCredits = round2(sum(credits.map((t) => t.amount)));
  const net = round2(totalCredits - totalSpend);

  const amounts = debits.map((t) => t.amount);
  const average = debits.length ? round2(totalSpend / debits.length) : 0;
  const highest = debits.length ? debits.reduce((a, b) => (b.amount > a.amount ? b : a)) : null;
  const lowest = debits.length ? debits.reduce((a, b) => (b.amount < a.amount ? b : a)) : null;

  const byCategory = {};
  for (const category of CATEGORIES) byCategory[category] = 0;
  for (const t of debits) {
    // Respect a user-edited category if present; otherwise auto-categorize.
    const cat = t.category || categorize(t.description);
    byCategory[cat] = round2((byCategory[cat] || 0) + t.amount);
  }
  const categoryBreakdown = CATEGORIES.map((category) => ({
    category,
    amount: byCategory[category] || 0,
    percent: totalSpend ? round1(((byCategory[category] || 0) / totalSpend) * 100) : 0,
  }));

  const byMonth = {};
  for (const t of debits) {
    const key = `${t.date.getFullYear()}-${String(t.date.getMonth() + 1).padStart(2, '0')}`;
    byMonth[key] = round2((byMonth[key] || 0) + t.amount);
  }
  const monthlyTrend = Object.keys(byMonth)
    .sort()
    .map((key) => {
      const [y, m] = key.split('-').map(Number);
      return { key, label: `${MONTH_LABELS[m - 1]} ${y}`, amount: byMonth[key] };
    });

  const byMerchant = {};
  for (const t of debits) {
    const key = merchantKey(t.description);
    if (!byMerchant[key]) byMerchant[key] = { key, label: t.description, amount: 0, count: 0 };
    byMerchant[key].amount = round2(byMerchant[key].amount + t.amount);
    byMerchant[key].count += 1;
  }
  const topMerchants = Object.values(byMerchant)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);

  return {
    totalSpend,
    totalCredits,
    net,
    transactionCount: transactions.length,
    debitCount: debits.length,
    creditCount: credits.length,
    average,
    highest,
    lowest,
    categoryBreakdown,
    monthlyTrend,
    topMerchants,
  };
}

function sum(arr) {
  return arr.reduce((a, b) => a + b, 0);
}
function round2(n) {
  return Math.round(n * 100) / 100;
}
function round1(n) {
  return Math.round(n * 10) / 10;
}
