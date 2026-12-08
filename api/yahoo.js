// Relais minimal vers Yahoo Finance (les appels directs depuis le navigateur sont bloqués par CORS).
// N'accepte que 3 types de requêtes, avec un symbole validé : pas de proxy ouvert.

const UA = 'Mozilla/5.0 (compatible; checklist-bourse/1.0)';
const SYMBOL_RE = /^[A-Za-z0-9.\-=^]{1,20}$/;

const FIELDS = [
  'OperatingRevenue', 'TotalRevenue', 'GrossProfit', 'OperatingIncome', 'EBIT',
  'NormalizedEBITDA', 'EBITDA', 'NetIncomeCommonStockholders', 'NetIncome',
  'PretaxIncome', 'TaxProvision', 'FreeCashFlow', 'OperatingCashFlow',
  'CapitalExpenditure', 'StockBasedCompensation', 'ResearchAndDevelopment',
  'CashDividendsPaid', 'RepurchaseOfCapitalStock', 'TotalDebt',
  'CashCashEquivalentsAndShortTermInvestments', 'CashAndCashEquivalents',
  'StockholdersEquity', 'InvestedCapital', 'Inventory', 'AccountsReceivable',
  'AccountsPayable', 'TotalAssets', 'OrdinarySharesNumber', 'ShareIssued',
  'DilutedAverageShares',
];
const TYPES = FIELDS.flatMap((f) => ['annual' + f, 'trailing' + f]).join(',');

function buildUrl(kind, q) {
  const enc = encodeURIComponent(q);
  const now = Math.floor(Date.now() / 1000);
  switch (kind) {
    case 'search':
      return `https://query1.finance.yahoo.com/v1/finance/search?q=${enc}&quotesCount=8&newsCount=0&listsCount=0`;
    case 'chart':
      return `https://query1.finance.yahoo.com/v8/finance/chart/${enc}?range=10y&interval=1mo`;
    case 'ts':
      return `https://query2.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${enc}` +
        `?type=${TYPES}&period1=${now - 11 * 365 * 86400}&period2=${now}`;
    default:
      return null;
  }
}

module.exports = async (req, res) => {
  const kind = String(req.query.kind || '');
  const q = String(req.query.q || '').trim();

  const valid = kind === 'search' ? q.length > 0 && q.length <= 60 : SYMBOL_RE.test(q);
  const url = valid ? buildUrl(kind, q) : null;
  if (!url) {
    res.status(400).json({ error: 'Requête invalide' });
    return;
  }

  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    const body = await r.text();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    // Cache CDN : 30 min pour les cours/recherche, 12 h pour les états financiers.
    const maxAge = kind === 'ts' ? 43200 : 1800;
    res.setHeader('Cache-Control', `s-maxage=${maxAge}, stale-while-revalidate=86400`);
    res.status(r.status).send(body);
  } catch (e) {
    res.status(502).json({ error: 'Yahoo Finance injoignable' });
  }
};
