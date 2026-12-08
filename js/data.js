// Récupération des données Yahoo Finance (via /api/yahoo) et calcul des indicateurs.

// ───────── Formatage ─────────
function fmtPct(v, d = 1) { return v == null || !isFinite(v) ? '—' : (v * 100).toFixed(d).replace('.', ',') + ' %'; }
function fmtPts(v) { return v == null || !isFinite(v) ? '—' : (v >= 0 ? '+' : '') + (v * 100).toFixed(1).replace('.', ',') + ' pts'; }
function fmtX(v) { return v == null || !isFinite(v) ? '—' : v.toFixed(1).replace('.', ',') + 'x'; }
function fmtMoney(v, ccy = '') {
  if (v == null || !isFinite(v)) return '—';
  const a = Math.abs(v);
  const [d, s] = a >= 1e12 ? [1e12, ' T'] : a >= 1e9 ? [1e9, ' Md'] : a >= 1e6 ? [1e6, ' M'] : a >= 1e3 ? [1e3, ' k'] : [1, ''];
  return (v / d).toFixed(a >= 1e3 ? 1 : 2).replace('.', ',') + s + (ccy ? ' ' + ccy : '');
}
function fmtValue(v, fmt, ccy) {
  if (v == null) return null;
  if (typeof v === 'string') return v;
  switch (fmt) {
    case 'pct': return fmtPct(v);
    case 'pts': return fmtPts(v);
    case 'x': return fmtX(v);
    case 'money': return fmtMoney(v, ccy);
    default: return String(v);
  }
}

// ───────── Accès API ─────────
async function yahoo(kind, q) {
  const key = `${kind}:${q}`;
  if (window.__FIXTURES) {
    if (key in window.__FIXTURES) return window.__FIXTURES[key];
    throw new Error('Donnée de test absente : ' + key);
  }
  const r = await fetch(`/api/yahoo?kind=${kind}&q=${encodeURIComponent(q)}`);
  if (!r.ok) throw new Error(`Erreur ${r.status} pour ${q}`);
  return r.json();
}

async function searchSymbols(q) {
  const j = await yahoo('search', q);
  return (j.quotes || [])
    .filter((x) => x.quoteType === 'EQUITY')
    .map((x) => ({ symbol: x.symbol, name: x.longname || x.shortname || x.symbol,
                   exchange: x.exchDisp || x.exchange, sector: x.sectorDisp || x.sector || '', industry: x.industryDisp || x.industry || '' }));
}

// ───────── Parsing ─────────
function parseTimeseries(j) {
  const out = { annual: {}, trailing: {}, currency: null };
  for (const r of j?.timeseries?.result || []) {
    const type = r.meta?.type?.[0];
    if (!type || !r[type]) continue;
    const m = type.match(/^(annual|trailing)(.+)$/);
    if (!m) continue;
    const rows = r[type]
      .filter((x) => x && x.reportedValue && isFinite(x.reportedValue.raw))
      .map((x) => ({ date: x.asOfDate, v: x.reportedValue.raw, ccy: x.currencyCode }))
      .sort((a, b) => a.date.localeCompare(b.date));
    if (!rows.length) continue;
    out[m[1]][m[2]] = rows;
    if (!out.currency && rows[rows.length - 1].ccy) out.currency = rows[rows.length - 1].ccy;
  }
  return out;
}

function parseChart(j) {
  const r = j?.chart?.result?.[0];
  if (!r) throw new Error('Cours introuvable pour ce symbole');
  const q = r.indicators?.quote?.[0] || {};
  const pts = (r.timestamp || []).map((t, i) => ({ t: t * 1000, close: q.close?.[i], volume: q.volume?.[i] }))
    .filter((p) => p.close != null);
  return {
    currency: r.meta.currency,
    price: r.meta.regularMarketPrice,
    exchange: r.meta.fullExchangeName || r.meta.exchangeName,
    name: r.meta.longName || r.meta.shortName,
    pts,
  };
}

// ───────── Utilitaires ─────────
const last = (a) => (a && a.length ? a[a.length - 1] : null);
const pick = (src, ...names) => { for (const n of names) if (src[n]?.length) return src[n]; return null; };
const valAt = (series, date) => series?.find((x) => x.date === date)?.v ?? null;
const sum = (a) => a.reduce((s, x) => s + x, 0);
const median = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const div = (a, b) => (a == null || b == null || b === 0 ? null : a / b);

function cagr(first, lastV, years) {
  if (first == null || lastV == null || years <= 0) return null;
  if (first > 0 && lastV > 0) return Math.pow(lastV / first, 1 / years) - 1;
  if (first <= 0 && lastV > 0) return 0.25;   // passage de perte à bénéfice : forte amélioration
  if (first > 0 && lastV <= 0) return -0.25;
  return null;
}
const yearsBetween = (d1, d2) => Math.max(1, Math.round((new Date(d2) - new Date(d1)) / (365.25 * 864e5)));

// Série par action / ratio de deux séries alignées par date.
function ratioSeries(a, b) {
  if (!a || !b) return null;
  return a.map((x) => ({ date: x.date, v: div(x.v, valAt(b, x.date)) })).filter((x) => x.v != null);
}
function growthOf(series) {
  if (!series || series.length < 2) return null;
  const f = series[0], l = last(series);
  return cagr(f.v, l.v, yearsBetween(f.date, l.date));
}

// ───────── Chargement complet d'une valeur ─────────
async function loadCompany(symbol) {
  const [tsRaw, chartRaw] = await Promise.all([yahoo('ts', symbol), yahoo('chart', symbol)]);
  const ts = parseTimeseries(tsRaw);
  const chart = parseChart(chartRaw);
  let profile = null;
  try { profile = (await searchSymbols(symbol)).find((x) => x.symbol === symbol) || null; } catch (e) { /* facultatif */ }

  // Devises : les cotations à Londres sont en pence (GBp).
  let pxCcy = chart.currency, pxScale = 1;
  if (pxCcy === 'GBp' || pxCcy === 'GBX') { pxCcy = 'GBP'; pxScale = 0.01; }
  if (pxCcy === 'ILA') { pxCcy = 'ILS'; pxScale = 0.01; }
  const finCcy = ts.currency || pxCcy;
  let fx = 1, fxWarning = null;
  if (finCcy !== pxCcy) {
    try {
      const fxc = parseChart(await yahoo('chart', `${finCcy}${pxCcy}=X`));
      fx = fxc.price;   // 1 unité de devise comptable = fx unités de devise de cotation
      fxWarning = `Comptes publiés en ${finCcy}, cotation en ${pxCcy} : valorisation convertie au taux actuel. ` +
        `S’il s’agit d’un ADR, le ratio ADR/action peut fausser les multiples — préférez la cotation locale.`;
    } catch (e) {
      fxWarning = `Comptes en ${finCcy} et cotation en ${pxCcy} : conversion impossible, valorisation non calculée.`;
      fx = null;
    }
  }

  const metrics = computeMetrics(ts, chart, { pxScale, fx });
  return {
    symbol,
    name: profile?.name || chart.name || symbol,
    exchange: profile?.exchange || chart.exchange,
    sector: profile?.sector || '',
    industry: profile?.industry || '',
    price: chart.price,
    priceCcy: chart.currency,
    finCcy,
    fxWarning,
    metrics,
    loadedAt: new Date().toISOString(),
  };
}

function computeMetrics(ts, chart, { pxScale, fx }) {
  const A = ts.annual, T = ts.trailing;
  const rev = pick(A, 'OperatingRevenue', 'TotalRevenue');
  const ni = pick(A, 'NetIncomeCommonStockholders', 'NetIncome');
  const fcf = pick(A, 'FreeCashFlow');
  const ebit = pick(A, 'EBIT', 'OperatingIncome');
  const opInc = pick(A, 'OperatingIncome', 'EBIT');
  const gp = pick(A, 'GrossProfit');
  const shares = pick(A, 'OrdinarySharesNumber', 'ShareIssued', 'DilutedAverageShares');
  const m = { years: (rev || ni || []).map((x) => x.date.slice(0, 4)) };

  const L = (s) => last(s)?.v ?? null;
  const lastRevDate = last(rev)?.date;

  // Rentabilité
  m.niTTM = L(pick(T, 'NetIncomeCommonStockholders', 'NetIncome')) ?? L(ni);
  m.niNegYears = ni ? ni.filter((x) => x.v <= 0).length : null;
  m.revenue = L(rev);
  m.revCagr = growthOf(rev);

  // ROIC = EBIT × (1 − taux d'impôt) / capitaux investis
  const pretax = L(pick(A, 'PretaxIncome')), tax = L(pick(A, 'TaxProvision'));
  let taxRate = pretax > 0 && tax != null ? tax / pretax : 0.25;
  taxRate = Math.min(Math.max(taxRate, 0), 0.35);
  const ic = L(pick(A, 'InvestedCapital'));
  m.roic = ic > 0 && L(ebit) != null ? (L(ebit) * (1 - taxRate)) / ic : null;

  // FCF
  m.fcfYears = fcf ? fcf.length : null;
  m.fcfPositiveYears = fcf ? fcf.filter((x) => x.v > 0).length : null;
  m.fcfpsCagr = growthOf(ratioSeries(fcf, shares));
  if (fcf && ni) {
    const recent = fcf.slice(-3).filter((x) => valAt(ni, x.date) != null);
    const sNi = sum(recent.map((x) => valAt(ni, x.date)));
    m.cashConversion = sNi > 0 ? sum(recent.map((x) => x.v)) / sNi : null;
  }

  // Marges
  const gm = ratioSeries(gp, rev), om = ratioSeries(opInc, rev);
  m.grossMargin = L(gm);
  m.grossMarginDelta = gm && gm.length >= 2 ? L(gm) - gm[0].v : null;
  m.opMargin = L(om);
  m.opMarginDelta = om && om.length >= 2 ? L(om) - om[0].v : null;
  const opCagr = growthOf(opInc);
  m.opLeverage = opCagr != null && m.revCagr != null ? opCagr - m.revCagr : null;

  // Bilan
  const debt = L(pick(A, 'TotalDebt')) ?? 0;
  const cash = L(pick(A, 'CashCashEquivalentsAndShortTermInvestments', 'CashAndCashEquivalents'));
  const ebitda = L(pick(A, 'NormalizedEBITDA', 'EBITDA'));
  m.netDebt = cash != null ? debt - cash : null;
  m.netDebtEbitda = m.netDebt == null ? null : m.netDebt <= 0 ? 0 : ebitda > 0 ? m.netDebt / ebitda : 99;

  const ar = L(pick(A, 'AccountsReceivable')), inv = L(pick(A, 'Inventory')), ap = L(pick(A, 'AccountsPayable'));
  m.bfrRatio = m.revenue > 0 && (ar != null || inv != null) && ap != null ? ((ar || 0) + (inv || 0) - ap) / m.revenue : null;

  const invS = pick(A, 'Inventory');
  if (invS && invS.length >= 2 && rev && rev.length >= 2) {
    const i1 = invS[invS.length - 2].v, i2 = L(invS);
    const r1 = rev[rev.length - 2].v, r2 = L(rev);
    m.inventoryVsSales = i1 > 0 && r1 > 0 ? (i2 / i1 - 1) - (r2 / r1 - 1) : null;
  } else m.inventoryVsSales = null;

  m.sharesCagr = growthOf(shares);

  // Allocation
  const abs = (v) => (v == null ? null : Math.abs(v));
  const capex = abs(L(pick(A, 'CapitalExpenditure')));
  const sbc = L(pick(A, 'StockBasedCompensation'));
  const rd = L(pick(A, 'ResearchAndDevelopment'));
  const divs = abs(L(pick(A, 'CashDividendsPaid')));
  const buyb = abs(L(pick(A, 'RepurchaseOfCapitalStock')));
  m.capexRatio = div(capex, m.revenue);
  m.sbcRatio = div(sbc, m.revenue);
  m.rdRatio = div(rd, m.revenue);
  m.payoutFcf = L(fcf) > 0 ? (divs || 0) / L(fcf) : divs ? 9.99 : null;
  m.buybackRatio = L(ni) > 0 && buyb != null ? buyb / L(ni) : null;
  const niLast = L(ni);
  if (niLast > 0) {
    const parts = [];
    if (capex != null) parts.push(`CAPEX ${fmtPct(capex / niLast, 0)}`);
    if (divs) parts.push(`dividendes ${fmtPct(divs / niLast, 0)}`);
    if (buyb) parts.push(`rachats ${fmtPct(buyb / niLast, 0)}`);
    m.allocText = parts.length ? parts.join(' · ') + ' du résultat net' : null;
  } else m.allocText = null;

  // Valorisation (en devise comptable)
  const sh = L(shares);
  if (fx && sh && chart.price) {
    const priceFin = (chart.price * pxScale) / fx;
    m.marketCap = priceFin * sh;
    const fcfTTM = L(pick(T, 'FreeCashFlow')) ?? L(fcf);
    const ebitTTM = L(pick(T, 'EBIT', 'OperatingIncome')) ?? L(ebit);
    m.pe = m.niTTM > 0 ? m.marketCap / m.niTTM : null;
    m.pfcf = fcfTTM > 0 ? m.marketCap / fcfTTM : null;
    m.ev = m.marketCap + (m.netDebt ?? 0);
    m.evEbit = ebitTTM > 0 ? m.ev / ebitTTM : null;

    // Multiples historiques : cours de fin d'exercice × actions / résultat de l'exercice
    const pe = [], pf = [];
    for (const row of ni || []) {
      const t = new Date(row.date).getTime();
      const p = [...chart.pts].reverse().find((x) => x.t <= t + 20 * 864e5);
      const s = valAt(shares, row.date);
      if (!p || !s) continue;
      const cap = ((p.close * pxScale) / fx) * s;
      if (row.v > 0) pe.push(cap / row.v);
      const f = valAt(fcf, row.date);
      if (f > 0) pf.push(cap / f);
    }
    m.peHist = pe.length >= 2 ? median(pe) : null;
    m.pfcfHist = pf.length >= 2 ? median(pf) : null;

    const epsG = growthOf(ratioSeries(ni, shares));
    m.peg = m.pe != null && epsG != null ? (epsG > 0 ? m.pe / (epsG * 100) : 99) : null;
    m.earningsYield = m.pe ? 1 / m.pe : null;

    // Liquidité : volume moyen des 3 derniers mois (≈ 21 séances/mois) × cours
    const recent = chart.pts.slice(-4, -1).filter((p) => p.volume);
    m.liquidity = recent.length ? (sum(recent.map((p) => p.volume)) / recent.length / 21) * chart.price * pxScale : null;
    m.liquidityCcy = chart.currency === 'GBp' ? 'GBP' : chart.currency;
  }

  // Tableau récapitulatif par exercice
  m.table = (rev || ni || []).map((r) => {
    const d = r.date;
    return {
      year: d.slice(0, 4),
      revenue: valAt(rev, d),
      opMargin: div(valAt(opInc, d), valAt(rev, d)),
      netIncome: valAt(ni, d),
      fcf: valAt(fcf, d),
      shares: valAt(shares, d),
    };
  });
  m.lastFiscal = lastRevDate || null;
  return m;
}
