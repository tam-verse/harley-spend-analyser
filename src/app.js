// Harley Spend Analyser — UI layer.
// Written with React.createElement (no JSX/Babel) so the whole app runs
// straight from static files with zero build step. React/ReactDOM/Chart.js/
// pdf.js are loaded as classic <script> globals in index.html; this file is
// the only <script type="module">, so it can `import` the plain-JS logic
// module next to it.

import {
  extractLinesFromPdfDocument,
  parseTransactionsFromLines,
  parseCsvRows,
  parseTransactionsFromCsvRows,
  categorize,
  analyze,
  CATEGORIES,
} from './statement-lib.js';

const h = React.createElement;
const { useState, useMemo, useRef, useEffect, useCallback } = React;

// ---------------------------------------------------------------------------
// Palette (dataviz-skill validated categorical order — fixed, never reordered
// by value) + chart chrome tokens, light/dark aware.
// ---------------------------------------------------------------------------
const CATEGORY_COLORS = {
  Groceries: { light: '#2a78d6', dark: '#3987e5' },
  Dining: { light: '#eb6834', dark: '#d95926' },
  Transport: { light: '#1baf7a', dark: '#199e70' },
  Shopping: { light: '#eda100', dark: '#c98500' },
  'Bills & Utilities': { light: '#e87ba4', dark: '#d55181' },
  Entertainment: { light: '#008300', dark: '#008300' },
  'Health & Fitness': { light: '#4a3aa7', dark: '#9085e9' },
  Travel: { light: '#e34948', dark: '#e66767' },
  Other: { light: '#898781', dark: '#898781' },
};
const SEQUENTIAL_BLUE = { light: '#2a78d6', dark: '#3987e5' };

function isDarkMode() {
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function currency(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}₹${Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

let idCounter = 0;
function nextId() {
  idCounter += 1;
  return `t${Date.now()}_${idCounter}`;
}

function toInputDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ---------------------------------------------------------------------------
// PDF / CSV -> transactions
// ---------------------------------------------------------------------------
// Apple Numbers' own file format can't be read here — it's a zip of
// Snappy-compressed protobuf blobs with no browser-side library to decode
// it — so a .numbers statement needs one manual step: Numbers' own
// File > Export To > CSV. CSV from there (or from a bank's own export)
// shares the same line-extraction shape as PDF text, just pre-split into
// rows, so both funnel into the same transaction-record mapping below.
async function extractTransactionsFromFile(file) {
  const isCsv = file.name.toLowerCase().endsWith('.csv') || file.type === 'text/csv';
  let lines, parsed;
  if (isCsv) {
    const text = await file.text();
    lines = text.split(/\r\n|\r|\n/).filter((l) => l.trim() !== '');
    parsed = parseTransactionsFromCsvRows(parseCsvRows(text));
  } else {
    const buffer = await file.arrayBuffer();
    const loadingTask = window.pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdfDocument = await loadingTask.promise;
    lines = await extractLinesFromPdfDocument(pdfDocument);
    parsed = parseTransactionsFromLines(lines);
  }
  const transactions = parsed.map((t) => ({
    id: nextId(),
    date: t.date,
    description: t.description,
    amount: t.amount,
    type: t.type,
    category: categorize(t.description),
    source: file.name,
  }));
  return { transactions, lineCount: lines.length, lines };
}

// ---------------------------------------------------------------------------
// Upload area
// ---------------------------------------------------------------------------
function UploadArea({ onFiles, isProcessing }) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || []).filter((f) => {
      const name = f.name.toLowerCase();
      return f.type === 'application/pdf' || f.type === 'text/csv'
        || name.endsWith('.pdf') || name.endsWith('.csv');
    });
    if (files.length) onFiles(files);
  };

  return h(
    'div',
    {
      className: 'upload-area' + (dragOver ? ' upload-area--drag' : ''),
      onDragOver: (e) => { e.preventDefault(); setDragOver(true); },
      onDragLeave: () => setDragOver(false),
      onDrop: (e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      },
      onClick: () => inputRef.current && inputRef.current.click(),
    },
    h('input', {
      ref: inputRef,
      type: 'file',
      accept: 'application/pdf,.pdf,text/csv,.csv',
      multiple: true,
      style: { display: 'none' },
      onChange: (e) => { handleFiles(e.target.files); e.target.value = ''; },
    }),
    h('div', { className: 'upload-icon' }, '📄'),
    h('div', { className: 'upload-text' },
      isProcessing ? 'Reading statement…' : 'Drop bank / credit card statement PDFs or CSVs here'
    ),
    h('div', { className: 'upload-subtext' },
      'or click to choose files — nothing leaves your browser. Apple Numbers file? Export To > CSV first.'
    )
  );
}

// ---------------------------------------------------------------------------
// Stat tiles
// ---------------------------------------------------------------------------
function StatTile({ label, value, tone }) {
  return h('div', { className: 'stat-tile' },
    h('div', { className: 'stat-tile__label' }, label),
    h('div', { className: 'stat-tile__value' + (tone ? ` stat-tile__value--${tone}` : '') }, value)
  );
}

function StatTiles({ analysis }) {
  if (!analysis.transactionCount) return null;
  return h('div', { className: 'stat-grid' },
    h(StatTile, { label: 'Total spend', value: currency(analysis.totalSpend), tone: 'debit' }),
    h(StatTile, { label: 'Total credits', value: currency(analysis.totalCredits), tone: 'credit' }),
    h(StatTile, { label: 'Net', value: currency(analysis.net), tone: analysis.net >= 0 ? 'credit' : 'debit' }),
    h(StatTile, { label: 'Transactions', value: String(analysis.transactionCount) }),
    h(StatTile, { label: 'Avg. transaction', value: currency(analysis.average) }),
    h(StatTile, { label: 'Highest transaction', value: analysis.highest ? currency(analysis.highest.amount) : '—' }),
  );
}

// ---------------------------------------------------------------------------
// Charts (Chart.js, imperative via refs — no wrapper library)
// ---------------------------------------------------------------------------
function useChart(buildConfig, deps) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const config = buildConfig();
    if (!config) return undefined;
    chartRef.current = new window.Chart(canvasRef.current, config);
    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return canvasRef;
}

function CategoryChart({ analysis }) {
  const [showTable, setShowTable] = useState(false);
  const dark = isDarkMode();
  const rows = analysis.categoryBreakdown.filter((c) => c.amount > 0);

  const canvasRef = useChart(() => {
    if (!rows.length) return null;
    return {
      type: 'bar',
      data: {
        labels: rows.map((r) => r.category),
        datasets: [{
          data: rows.map((r) => r.amount),
          backgroundColor: rows.map((r) => CATEGORY_COLORS[r.category][dark ? 'dark' : 'light']),
          borderRadius: 4,
          maxBarThickness: 28,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${currency(ctx.parsed.x)} (${rows[ctx.dataIndex].percent}%)`,
            },
          },
        },
        scales: {
          x: { grid: { color: dark ? '#2c2c2a' : '#e1e0d9' }, ticks: { color: dark ? '#c3c2b7' : '#52514e' } },
          y: { grid: { display: false }, ticks: { color: dark ? '#c3c2b7' : '#52514e' } },
        },
      },
    };
  }, [JSON.stringify(rows), dark]);

  if (!rows.length) return null;

  return h('div', { className: 'panel' },
    h('div', { className: 'panel__header' },
      h('h3', null, 'Spending by category'),
      h('button', { className: 'link-button', onClick: () => setShowTable((v) => !v) }, showTable ? 'View chart' : 'View table')
    ),
    showTable
      ? h(CategoryTable, { rows })
      : h('div', { className: 'chart-wrap chart-wrap--tall' }, h('canvas', { ref: canvasRef }))
  );
}

function CategoryTable({ rows }) {
  return h('table', { className: 'data-table' },
    h('thead', null, h('tr', null, h('th', null, 'Category'), h('th', null, 'Amount'), h('th', null, '% of spend'))),
    h('tbody', null, rows.map((r) => h('tr', { key: r.category },
      h('td', null, r.category), h('td', null, currency(r.amount)), h('td', null, `${r.percent}%`)
    )))
  );
}

function TrendChart({ analysis }) {
  const dark = isDarkMode();
  const rows = analysis.monthlyTrend;
  const canvasRef = useChart(() => {
    if (!rows.length) return null;
    return {
      type: 'line',
      data: {
        labels: rows.map((r) => r.label),
        datasets: [{
          data: rows.map((r) => r.amount),
          borderColor: SEQUENTIAL_BLUE[dark ? 'dark' : 'light'],
          backgroundColor: SEQUENTIAL_BLUE[dark ? 'dark' : 'light'] + '33',
          fill: true,
          tension: 0.25,
          pointRadius: 4,
          pointBackgroundColor: SEQUENTIAL_BLUE[dark ? 'dark' : 'light'],
          borderWidth: 2,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => ` ${currency(ctx.parsed.y)}` } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: dark ? '#c3c2b7' : '#52514e' } },
          y: { grid: { color: dark ? '#2c2c2a' : '#e1e0d9' }, ticks: { color: dark ? '#c3c2b7' : '#52514e' } },
        },
      },
    };
  }, [JSON.stringify(rows), dark]);

  if (rows.length < 1) return null;

  return h('div', { className: 'panel' },
    h('div', { className: 'panel__header' }, h('h3', null, 'Spending over time')),
    h('div', { className: 'chart-wrap' }, h('canvas', { ref: canvasRef }))
  );
}

function TopMerchantsChart({ analysis }) {
  const dark = isDarkMode();
  const rows = analysis.topMerchants;
  const canvasRef = useChart(() => {
    if (!rows.length) return null;
    return {
      type: 'bar',
      data: {
        labels: rows.map((r) => r.label.length > 28 ? r.label.slice(0, 27) + '…' : r.label),
        datasets: [{
          data: rows.map((r) => r.amount),
          backgroundColor: SEQUENTIAL_BLUE[dark ? 'dark' : 'light'],
          borderRadius: 4,
          maxBarThickness: 24,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const r = rows[ctx.dataIndex];
                return ` ${currency(r.amount)} across ${r.count} transaction${r.count > 1 ? 's' : ''}`;
              },
            },
          },
        },
        scales: {
          x: { grid: { color: dark ? '#2c2c2a' : '#e1e0d9' }, ticks: { color: dark ? '#c3c2b7' : '#52514e' } },
          y: { grid: { display: false }, ticks: { color: dark ? '#c3c2b7' : '#52514e' } },
        },
      },
    };
  }, [JSON.stringify(rows), dark]);

  if (!rows.length) return null;

  return h('div', { className: 'panel' },
    h('div', { className: 'panel__header' }, h('h3', null, 'Top merchants')),
    h('div', { className: 'chart-wrap chart-wrap--tall' }, h('canvas', { ref: canvasRef }))
  );
}

// ---------------------------------------------------------------------------
// Transaction table (editable)
// ---------------------------------------------------------------------------
function TransactionRow({ t, onChange, onDelete }) {
  return h('tr', null,
    h('td', null, h('input', {
      type: 'date',
      value: toInputDate(t.date),
      onChange: (e) => onChange(t.id, { date: new Date(e.target.value + 'T00:00:00') }),
    })),
    h('td', null, h('input', {
      type: 'text',
      className: 'cell-input cell-input--wide',
      value: t.description,
      onChange: (e) => onChange(t.id, { description: e.target.value }),
    })),
    h('td', null, h('select', {
      value: t.category,
      onChange: (e) => onChange(t.id, { category: e.target.value }),
    }, CATEGORIES.map((c) => h('option', { key: c, value: c }, c)))),
    h('td', null, h('select', {
      value: t.type,
      onChange: (e) => onChange(t.id, { type: e.target.value }),
    }, [h('option', { key: 'debit', value: 'debit' }, 'Debit'), h('option', { key: 'credit', value: 'credit' }, 'Credit')])),
    h('td', { className: 'cell-amount' }, h('input', {
      type: 'number',
      step: '0.01',
      className: 'cell-input cell-input--amount',
      value: t.amount,
      onChange: (e) => onChange(t.id, { amount: parseFloat(e.target.value) || 0 }),
    })),
    h('td', null, h('button', { className: 'icon-button', title: 'Delete row', onClick: () => onDelete(t.id) }, '✕'))
  );
}

function TransactionTable({ transactions, onChange, onDelete, onAdd }) {
  if (!transactions.length) return null;
  return h('div', { className: 'panel' },
    h('div', { className: 'panel__header' },
      h('h3', null, `Transactions (${transactions.length})`),
      h('button', { className: 'link-button', onClick: onAdd }, '+ Add row')
    ),
    h('div', { className: 'table-scroll' },
      h('table', { className: 'data-table data-table--editable' },
        h('thead', null, h('tr', null,
          h('th', null, 'Date'), h('th', null, 'Description'), h('th', null, 'Category'),
          h('th', null, 'Type'), h('th', null, 'Amount'), h('th', null, '')
        )),
        h('tbody', null, transactions.map((t) => h(TransactionRow, { key: t.id, t, onChange, onDelete })))
      )
    )
  );
}

// ---------------------------------------------------------------------------
// Raw text debug panel
// ---------------------------------------------------------------------------
function RawTextPanel({ files }) {
  const [open, setOpen] = useState(false);
  if (!files.length) return null;
  return h('div', { className: 'panel panel--muted' },
    h('button', { className: 'link-button', onClick: () => setOpen((v) => !v) },
      open ? 'Hide extracted text' : 'Show extracted text (for troubleshooting)'
    ),
    open && files.map((f) => h('div', { key: f.name, className: 'raw-text-block' },
      h('div', { className: 'raw-text-block__title' }, `${f.name} (${f.lineCount} lines)`),
      h('pre', null, f.lines.join('\n'))
    ))
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
function App() {
  const [transactions, setTransactions] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [rawFiles, setRawFiles] = useState([]);

  const analysis = useMemo(() => analyze(transactions), [transactions]);

  const handleFiles = useCallback(async (files) => {
    setIsProcessing(true);
    setError(null);
    try {
      const newRawFiles = [];
      let allNew = [];
      for (const file of files) {
        const { transactions: parsed, lineCount, lines } = await extractTransactionsFromFile(file);
        allNew = allNew.concat(parsed);
        newRawFiles.push({ name: file.name, lineCount, lines });
        if (!parsed.length) {
          setError((prev) => (prev ? prev : `No transactions were recognized in "${file.name}". Check the extracted text below, or add rows manually.`));
        }
      }
      setTransactions((prev) => prev.concat(allNew));
      setRawFiles((prev) => prev.concat(newRawFiles));
    } catch (e) {
      console.error(e);
      setError(`Could not read that file: ${e.message}`);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const updateTransaction = useCallback((id, patch) => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const deleteTransaction = useCallback((id) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addTransaction = useCallback(() => {
    setTransactions((prev) => prev.concat([{
      id: nextId(), date: new Date(), description: '', amount: 0, type: 'debit', category: 'Other', source: 'manual',
    }]));
  }, []);

  const clearAll = useCallback(() => {
    setTransactions([]);
    setRawFiles([]);
    setError(null);
  }, []);

  return h('div', { className: 'app' },
    h('header', { className: 'app-header' },
      h('h1', null, 'Harley Spend Analyser'),
      h('p', null, 'Upload a bank or credit card statement PDF or CSV. Everything is parsed and analyzed right in your browser — no data is uploaded anywhere.')
    ),
    h(UploadArea, { onFiles: handleFiles, isProcessing }),
    error && h('div', { className: 'banner banner--error' }, error),
    transactions.length > 0 && h('div', { className: 'toolbar' },
      h('button', { className: 'button button--ghost', onClick: clearAll }, 'Clear all')
    ),
    h(StatTiles, { analysis }),
    transactions.length > 0 && h('div', { className: 'chart-grid' },
      h(CategoryChart, { analysis }),
      h(TrendChart, { analysis }),
      h(TopMerchantsChart, { analysis }),
    ),
    h(TransactionTable, { transactions, onChange: updateTransaction, onDelete: deleteTransaction, onAdd: addTransaction }),
    h(RawTextPanel, { files: rawFiles }),
    h('footer', { className: 'app-footer' }, 'Harley Spend Analyser — runs entirely client-side.')
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(h(App));
