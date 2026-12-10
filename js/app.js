// Interface : recherche, checklist, score, réglages. Données sauvegardées dans le navigateur (localStorage).

const STORE_KEY = 'checklist-bourse:v1';
const POINTS = { pass: 1, partial: 0.5, fail: 0 };
const STATUS_LABEL = { pass: 'Oui', partial: 'Partiel', fail: 'Non', na: 'N/A' };

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ───────── Stockage ─────────
let store = loadStore();
function loadStore() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && s.analyses) return { settings: { weights: {}, rf: 0.04, thesis: DEFAULT_THESIS, ...s.settings }, analyses: s.analyses };
  } catch (e) { /* stockage vide ou corrompu */ }
  return { settings: { weights: {}, rf: 0.04, thesis: DEFAULT_THESIS }, analyses: {} };
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(store)); }
const weightOf = (c) => store.settings.weights[c.id] ?? c.weight;

// ───────── Évaluation & score ─────────
function ruleStatus(rule, v) {
  if (v == null || !isFinite(v) || !rule) return null;
  const [op, ok, partial] = rule;
  if (op === 'gte') return v >= ok ? 'pass' : v >= partial ? 'partial' : 'fail';
  return v <= ok ? 'pass' : v <= partial ? 'partial' : 'fail';
}

function withRf(m) {
  if (!m) return m;
  return { ...m, riskPremium: m.earningsYield != null ? m.earningsYield - store.settings.rf : null };
}

function autoEval(c, data) {
  if (!c.auto || !data?.metrics) return null;
  const m = withRf(data.metrics);
  let v = null, status = null;
  try {
    v = c.auto.value ? c.auto.value(m) : null;
    status = c.auto.status ? c.auto.status(m) : ruleStatus(c.auto.rule, v);
  } catch (e) { return null; }
  const ccy = c.id === 'pf_liquidite' ? m.liquidityCcy : data.finCcy;
  let text = fmtValue(v, c.auto.fmt, ccy);
  const extra = c.auto.extra ? c.auto.extra(m) : '';
  if (text && extra) text += ` · ${extra}`;
  return { status, text };
}

function hintText(c, data) {
  if (!c.hint || !data?.metrics) return null;
  try {
    const v = c.hint.value(withRf(data.metrics));
    const t = fmtValue(v, c.hint.fmt, data.finCcy);
    return t ? `${c.hint.label} : ${t}` : null;
  } catch (e) { return null; }
}

function effective(c, a) {
  const manual = a.answers[c.id];
  if (manual) return { status: manual, source: 'manual' };
  const auto = autoEval(c, a.data);
  if (auto?.status) return { status: auto.status, source: 'auto' };
  return { status: null, source: null };
}

function computeScore(a) {
  const cats = {};
  let gw = 0, gp = 0, answered = 0, total = 0;
  for (const cat of CATEGORIES) cats[cat.id] = { w: 0, p: 0, answered: 0, total: 0 };
  for (const c of CRITERIA) {
    const w = weightOf(c);
    if (!w) continue;
    const k = cats[c.cat];
    k.total++; total++;
    const { status } = effective(c, a);
    if (!status) continue;
    k.answered++; answered++;
    if (status === 'na') continue;
    k.w += w; k.p += w * POINTS[status];
    gw += w; gp += w * POINTS[status];
  }
  for (const id in cats) cats[id].score = cats[id].w ? cats[id].p / cats[id].w : null;
  const flags = CRITERIA.filter((c) => a.flags[c.id]);
  return { score: gw ? gp / gw : null, answered, total, cats, flags };
}

function verdict(score) {
  if (score == null) return { label: 'À compléter', cls: 'neutral' };
  if (score >= 0.75) return { label: 'Excellente adéquation', cls: 'pass' };
  if (score >= 0.6) return { label: 'Bonne adéquation', cls: 'pass' };
  if (score >= 0.45) return { label: 'Adéquation mitigée', cls: 'partial' };
  return { label: 'Faible adéquation', cls: 'fail' };
}
const scoreCls = (s) => (s == null ? 'neutral' : s >= 0.6 ? 'pass' : s >= 0.45 ? 'partial' : 'fail');
const pct0 = (s) => (s == null ? '—' : Math.round(s * 100) + ' %');

function newAnalysis(symbol) {
  return { symbol, answers: {}, flags: {}, notes: {}, thesis: '', invalidation: '', data: null, created: new Date().toISOString(), updated: new Date().toISOString() };
}

// ───────── Routage ─────────
let filter = 'all';
let openNotes = new Set();
window.addEventListener('hashchange', route);
function route() {
  const sym = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  if (sym) openAnalysis(sym.toUpperCase());
  else renderHome();
}

// ───────── Accueil ─────────
let homeSort = 'recent';
const SORTS = {
  recent: (a, b) => b.updated.localeCompare(a.updated),
  score: (a, b) => sortScore(b) - sortScore(a),
  weight: (a, b) => (b.position?.weight ?? -1) - (a.position?.weight ?? -1),
  name: (a, b) => (a.data?.name || a.symbol).localeCompare(b.data?.name || b.symbol),
};

function sortScore(a) {
  const s = computeScore(a);
  return s.total && s.answered / s.total >= 0.25 ? s.score ?? -1 : -1;
}

function renderHome() {
  document.title = 'Checklist Bourse';
  const list = Object.values(store.analyses).sort(SORTS[homeSort]);
  const missing = list.filter((a) => !a.data).length;
  $('#main').innerHTML = `
    <section class="hero">
      <h1>Analyser une valeur</h1>
      <p class="muted">Tapez un nom ou un ticker. Actions US (AAPL, MSFT) et européennes : suffixe de la place,
        ex. <code>MC.PA</code> (Paris), <code>ASML.AS</code> (Amsterdam), <code>SAP.DE</code> (Francfort), <code>NOVO-B.CO</code> (Copenhague).</p>
      ${searchBox()}
    </section>
    <section class="card thesis-card">
      <div class="row-between"><h2>Ma thèse d’investissement</h2><button class="link" data-action="settings">Modifier</button></div>
      <blockquote>${esc(store.settings.thesis)}</blockquote>
    </section>
    <section>
      <div class="row-between wrap list-head">
        <h2>Mes analyses ${list.length ? `<span class="muted small">(${list.length})</span>` : ''}</h2>
        ${list.length ? `<div class="row gap wrap small">
          <label>Trier par <select id="homeSort" class="sort">
            ${[['recent', 'Récentes'], ['score', 'Score'], ['weight', 'Poids en portefeuille'], ['name', 'Nom']]
              .map(([k, l]) => `<option value="${k}" ${homeSort === k ? 'selected' : ''}>${l}</option>`).join('')}
          </select></label>
          <button class="btn small-btn" data-action="refresh-all">↻ ${missing ? `Charger les données (${missing})` : 'Tout actualiser'}</button>
        </div>` : ''}
      </div>
      <div id="bulkStatus" class="small muted"></div>
      ${list.length ? `<div class="grid">${list.map(homeCard).join('')}</div>`
        : '<p class="muted">Aucune analyse pour l’instant. Elles restent enregistrées dans ce navigateur.</p>'}
    </section>`;
  bindSearch();
  $('#homeSort')?.addEventListener('change', (e) => { homeSort = e.target.value; renderHome(); });
}

// Charge (ou actualise) les données de toutes les analyses, une par une.
let bulkRunning = false;
async function refreshAll(onlyMissing) {
  if (bulkRunning) return;
  bulkRunning = true;
  const todo = Object.values(store.analyses).filter((a) => !onlyMissing || !a.data);
  let ok = 0, ko = [];
  for (const [i, a] of todo.entries()) {
    const st = $('#bulkStatus');
    if (st) st.textContent = `Chargement ${i + 1}/${todo.length} : ${a.data?.name || a.symbol}…`;
    try { a.data = await loadCompany(a.symbol); a.dataError = null; ok++; }
    catch (e) { a.dataError = e.message; ko.push(a.symbol); }
    save();
  }
  bulkRunning = false;
  if (!location.hash.replace(/^#\/?/, '')) {
    renderHome();
    $('#bulkStatus').textContent = `${ok} valeur(s) chargée(s)` + (ko.length ? ` · échec : ${ko.join(', ')}` : '');
  }
}

function positionLine(p) {
  if (!p) return '';
  const cls = p.pnl == null ? '' : p.pnl >= 0 ? 'pos' : 'neg';
  return `${esc(p.envelope || '')}${p.weight != null ? ` · ${fmtPct(p.weight)} du portefeuille` : ''}` +
    (p.pnl != null ? ` · <span class="${cls}">${p.pnl >= 0 ? '+' : ''}${fmtPct(p.pnl)}</span>` : '');
}

function homeCard(a) {
  const s = computeScore(a), v = verdict(s.score);
  const enough = s.total && s.answered / s.total >= 0.25;
  return `<a class="card company-card" href="#/${encodeURIComponent(a.symbol)}">
    <div class="row-between"><strong>${esc(a.data?.name || a.symbol)}</strong>
      ${enough ? `<span class="score-pill ${v.cls}">${pct0(s.score)}</span>` : '<span class="score-pill neutral small">À compléter</span>'}</div>
    <div class="muted small">${esc(a.symbol)} · ${s.answered}/${s.total} critères · ${new Date(a.updated).toLocaleDateString('fr-FR')}</div>
    ${a.position ? `<div class="small">💼 ${positionLine(a.position)}</div>` : ''}
    ${!a.data ? '<div class="small muted">Données financières non chargées</div>' : ''}
    ${s.flags.length ? `<div class="small flag-text">🚩 ${s.flags.length} drapeau(x) rouge(s)</div>` : ''}
  </a>`;
}

function searchBox() {
  return `<form class="search" id="searchForm" autocomplete="off">
    <input id="searchInput" type="search" placeholder="Ex. LVMH, Apple, ASML.AS…" aria-label="Rechercher une valeur">
    <button type="submit" class="btn primary">Analyser</button>
    <div id="suggestions" class="suggestions" hidden></div>
  </form>`;
}

let searchTimer;
function bindSearch() {
  const input = $('#searchInput'), box = $('#suggestions');
  if (!input) return;
  input.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const q = input.value.trim();
    if (q.length < 2) { box.hidden = true; return; }
    searchTimer = setTimeout(async () => {
      try {
        const res = await searchSymbols(q);
        box.innerHTML = res.length ? res.map((r) => `<button type="button" class="suggestion" data-symbol="${esc(r.symbol)}">
            <strong>${esc(r.symbol)}</strong> <span>${esc(r.name)}</span> <span class="muted small">${esc(r.exchange)}</span></button>`).join('')
          : '<div class="muted small pad">Aucune action trouvée</div>';
        box.hidden = false;
      } catch (e) { box.hidden = true; }
    }, 250);
  });
  $('#searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const first = box.hidden ? null : box.querySelector('.suggestion');
    const q = input.value.trim();
    const sym = first && !/^[A-Z0-9.\-]+$/.test(q) ? first.dataset.symbol : q.toUpperCase();
    if (sym) location.hash = '#/' + encodeURIComponent(sym);
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.suggestion');
    if (b) location.hash = '#/' + encodeURIComponent(b.dataset.symbol);
  });
}

// ───────── Analyse ─────────
let current = null;
async function openAnalysis(symbol, refresh = false) {
  const a = store.analyses[symbol] || newAnalysis(symbol);
  current = a;
  if (!a.data || refresh) {
    $('#main').innerHTML = `<div class="loading"><div class="spinner"></div>Chargement des données de ${esc(symbol)}…</div>`;
    try {
      a.data = await loadCompany(symbol);
      a.dataError = null;
    } catch (e) {
      a.dataError = e.message;
      if (!a.data) {
        $('#main').innerHTML = `<div class="card error"><h2>Impossible de charger ${esc(symbol)}</h2>
          <p>${esc(e.message)}</p><p class="muted">Vérifiez le ticker (ex. <code>MC.PA</code> pour LVMH à Paris) ou réessayez plus tard.</p>
          <p><a href="#/" class="btn">Retour</a> <button class="btn" data-action="manual" data-symbol="${esc(symbol)}">Analyser sans données</button></p></div>`;
        return;
      }
    }
    store.analyses[symbol] = a;
    a.updated = new Date().toISOString();
    save();
  }
  if (current !== a) return;
  renderAnalysis();
}

function renderAnalysis() {
  const a = current, d = a.data, m = d?.metrics || {};
  document.title = `${d?.name || a.symbol} — Checklist Bourse`;
  const s = computeScore(a);
  $('#main').innerHTML = `
    <div class="analysis">
      <div class="analysis-main">
        <header class="company card">
          <div class="row-between wrap">
            <div>
              <h1>${esc(d?.name || a.symbol)}</h1>
              <div class="muted">${esc(a.symbol)}${d?.exchange ? ' · ' + esc(d.exchange) : ''}${d?.sector ? ' · ' + esc(d.sector) : ''}${d?.industry ? ' / ' + esc(d.industry) : ''}</div>
            </div>
            <div class="company-figs">
              ${d?.price != null ? `<div><span class="muted small">Cours</span><strong>${esc(d.price.toLocaleString('fr-FR'))} ${esc(d.priceCcy)}</strong></div>` : ''}
              ${m.marketCap != null ? `<div><span class="muted small">Capitalisation</span><strong>${fmtMoney(m.marketCap, d.finCcy)}</strong></div>` : ''}
              ${m.pe != null ? `<div><span class="muted small">PER</span><strong>${fmtX(m.pe)}</strong></div>` : ''}
            </div>
          </div>
          ${d?.fxWarning ? `<p class="warn small">⚠️ ${esc(d.fxWarning)}</p>` : ''}
          ${a.dataError ? `<p class="warn small">⚠️ Actualisation impossible : ${esc(a.dataError)}</p>` : ''}
          <div class="row-between wrap small muted">
            <span>${d ? `Données Yahoo Finance du ${new Date(d.loadedAt).toLocaleDateString('fr-FR')} · dernier exercice ${esc(m.lastFiscal || '—')}` : 'Analyse sans données automatiques'}</span>
            <span><button class="link" data-action="refresh">↻ Actualiser les données</button> · <button class="link danger" data-action="delete">Supprimer</button></span>
          </div>
        </header>

        ${a.position ? positionCard(a.position) : ''}

        <section class="card">
          <label class="field"><span>Ma thèse sur ${esc(d?.name || a.symbol)} <span class="muted small">(1 à 3 phrases)</span></span>
            <textarea data-field="thesis" rows="2" placeholder="Pourquoi cette entreprise ? Qu’est-ce que le marché ne voit pas ?">${esc(a.thesis)}</textarea></label>
          <label class="field"><span>Plan d’invalidation <span class="muted small">(ce qui me ferait vendre)</span></span>
            <textarea data-field="invalidation" rows="2" placeholder="Ex. ROIC sous 12 % deux ans de suite, départ du PDG, perte de parts de marché…">${esc(a.invalidation)}</textarea></label>
        </section>

        ${m.table?.length ? figuresTable(m, d.finCcy) : ''}

        <div class="filters" role="tablist">
          ${[['all', 'Tous'], ['essential', 'Essentiels'], ['todo', 'À renseigner'], ['auto', 'Automatiques'], ['flags', '🚩 Drapeaux']]
            .map(([k, l]) => `<button class="chip ${filter === k ? 'active' : ''}" data-filter="${k}">${l}</button>`).join('')}
        </div>

        ${CATEGORIES.map((cat) => categoryBlock(cat, a, s)).join('')}
      </div>

      <aside class="analysis-side">${scorePanel(s)}</aside>
    </div>`;
}

function positionCard(p) {
  const item = (label, v, cls = '') => (v == null || v === '' ? '' : `<div><span class="muted small">${label}</span><strong class="${cls}">${esc(v)}</strong></div>`);
  return `<section class="card position">
    <div class="row-between wrap"><h2>💼 Ma position</h2>
      <span class="muted small">${p.source ? esc(p.source) : ''}</span></div>
    <div class="company-figs wrap">
      ${item('Enveloppe', p.envelope)}
      ${item('Quantité', p.qty)}
      ${item('PRU', p.pru)}
      ${item('Cours (relevé)', p.price)}
      ${item('+/- value', p.pnl != null ? (p.pnl >= 0 ? '+' : '') + fmtPct(p.pnl) : null, p.pnl >= 0 ? 'pos' : 'neg')}
      ${item('Valeur', p.value)}
      ${item('Poids', p.weight != null ? fmtPct(p.weight) : null)}
      ${item('1er achat', p.firstBuy)}
    </div>
  </section>`;
}

function figuresTable(m, ccy) {
  const rows = m.table;
  const line = (label, f) => `<tr><th>${label}</th>${rows.map((r) => `<td>${f(r)}</td>`).join('')}</tr>`;
  return `<details class="card figures"><summary>Chiffres clés par exercice <span class="muted small">(${esc(ccy)})</span></summary>
    <div class="table-wrap"><table>
      <thead><tr><th></th>${rows.map((r) => `<th>${r.year}</th>`).join('')}</tr></thead>
      <tbody>
        ${line('Chiffre d’affaires', (r) => fmtMoney(r.revenue))}
        ${line('Marge opérationnelle', (r) => fmtPct(r.opMargin))}
        ${line('Résultat net', (r) => fmtMoney(r.netIncome))}
        ${line('Free cash-flow', (r) => fmtMoney(r.fcf))}
        ${line('Nombre d’actions', (r) => fmtMoney(r.shares))}
      </tbody></table></div>
    <div class="kpis small">
      <span>ROIC ${fmtPct(m.roic)}</span><span>Marge brute ${fmtPct(m.grossMargin)}</span>
      <span>P/FCF ${fmtX(m.pfcf)}</span><span>EV/EBIT ${fmtX(m.evEbit)}</span>
      <span>Rendement bénéficiaire ${fmtPct(m.earningsYield)}</span><span>Dette nette ${fmtMoney(m.netDebt, ccy)}</span>
    </div></details>`;
}

function visible(c, a) {
  const w = weightOf(c);
  if (!w) return false;
  switch (filter) {
    case 'essential': return w === 3;
    case 'todo': return !effective(c, a).status;
    case 'auto': return !!c.auto;
    case 'flags': return !!a.flags[c.id];
    default: return true;
  }
}

function categoryBlock(cat, a, s) {
  const items = CRITERIA.filter((c) => c.cat === cat.id && visible(c, a));
  if (!items.length) return '';
  const k = s.cats[cat.id];
  return `<section class="card category" id="cat-${cat.id}">
    <div class="row-between cat-head">
      <h2>${cat.icon} ${esc(cat.name)}</h2>
      <span class="score-pill ${scoreCls(k.score)}">${pct0(k.score)} <span class="small">· ${k.answered}/${k.total}</span></span>
    </div>
    ${items.map((c) => criterionRow(c, a)).join('')}
  </section>`;
}

function criterionRow(c, a) {
  const eff = effective(c, a);
  const auto = autoEval(c, a.data);
  const hint = hintText(c, a.data);
  const w = weightOf(c);
  const note = a.notes[c.id] || '';
  const showNote = note || openNotes.has(c.id);
  const btn = (st) => {
    const on = a.answers[c.id] === st;
    const sug = !a.answers[c.id] && auto?.status === st;
    return `<button class="ans ans-${st} ${on ? 'on' : ''} ${sug ? 'suggested' : ''}" data-answer="${st}" data-id="${c.id}"
      aria-pressed="${on}" title="${sug ? 'Suggestion automatique — cliquez pour confirmer' : ''}">${STATUS_LABEL[st]}</button>`;
  };
  return `<div class="crit st-${eff.status || 'none'}">
    <div class="crit-main">
      <div class="crit-text">
        <div class="crit-label"><span class="weight" title="Importance ${w}/3">${'●'.repeat(w)}${'○'.repeat(3 - w)}</span> ${esc(c.label)}</div>
        ${c.help ? `<div class="muted small">${esc(c.help)}</div>` : ''}
        ${c.auto ? `<div class="auto small">${auto?.text
            ? `<span class="tag ${auto.status || 'neutral'}">Auto</span> ${esc(auto.text)} <span class="muted">· seuil ${esc(c.auto.seuil)}</span>`
            : `<span class="tag neutral">Auto</span> <span class="muted">Donnée indisponible — répondez manuellement</span>`}</div>` : ''}
        ${hint ? `<div class="auto small"><span class="tag neutral">Info</span> ${esc(hint)}</div>` : ''}
      </div>
      <div class="crit-actions">
        <div class="ans-group">${['pass', 'partial', 'fail', 'na'].map(btn).join('')}</div>
        <button class="icon ${a.flags[c.id] ? 'on' : ''}" data-flag="${c.id}" title="Drapeau rouge" aria-pressed="${!!a.flags[c.id]}">🚩</button>
        <button class="icon ${note ? 'on' : ''}" data-note="${c.id}" title="Note">✎</button>
      </div>
    </div>
    ${showNote ? `<textarea class="note" data-note-input="${c.id}" rows="2" placeholder="Notes, sources…">${esc(note)}</textarea>` : ''}
  </div>`;
}

function scorePanel(s) {
  const v = verdict(s.score);
  const deg = Math.round((s.score ?? 0) * 360);
  return `<div class="card score-card">
    <div class="gauge ${v.cls}" style="--deg:${deg}deg"><div><strong>${pct0(s.score)}</strong><span class="small muted">score</span></div></div>
    <div class="verdict ${v.cls}">${v.label}</div>
    <div class="muted small center">${s.answered}/${s.total} critères renseignés
      ${s.total && s.answered / s.total < 0.6 ? '<br>Score encore peu représentatif' : ''}</div>
    <div class="progress"><div style="width:${s.total ? (s.answered / s.total) * 100 : 0}%"></div></div>
    <ul class="cat-scores">
      ${CATEGORIES.map((c) => { const k = s.cats[c.id]; return `<li><a href="#" data-goto="${c.id}">${c.icon} ${esc(c.name)}</a>
        <span class="bar"><span class="${scoreCls(k.score)}" style="width:${(k.score ?? 0) * 100}%"></span></span>
        <span class="small">${pct0(k.score)}</span></li>`; }).join('')}
    </ul>
    ${s.flags.length ? `<div class="flags"><strong>🚩 Drapeaux rouges</strong><ul>${s.flags.map((c) => `<li>${esc(c.label)}</li>`).join('')}</ul>
      <p class="small muted">Biais des coûts irrécupérables : le temps passé à analyser ne doit pas vous empêcher de rejeter le dossier.</p></div>` : ''}
    <p class="small muted">Le score mesure l’adéquation à votre checklist, pas une recommandation d’achat.</p>
  </div>`;
}

// ───────── Événements ─────────
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, a[data-goto]');
  if (!t) return;
  if (t.dataset.action === 'settings') return openSettings();
  if (t.dataset.action === 'close-settings') return closeSettings();
  if (t.dataset.action === 'refresh-all') return refreshAll(Object.values(store.analyses).some((a) => !a.data));
  if (t.dataset.action === 'manual') {
    const sym = t.dataset.symbol;
    const a = newAnalysis(sym);
    a.dataError = null;
    store.analyses[sym] = a; save(); current = a; return renderAnalysis();
  }
  if (!current) return;
  const a = current;
  if (t.dataset.goto) { e.preventDefault(); $('#cat-' + t.dataset.goto)?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (t.dataset.action === 'refresh') return openAnalysis(a.symbol, true);
  if (t.dataset.action === 'delete') {
    if (confirm(`Supprimer l’analyse de ${a.data?.name || a.symbol} ? Cette action est définitive.`)) {
      delete store.analyses[a.symbol]; save(); current = null; location.hash = '#/';
    }
    return;
  }
  if (t.dataset.filter) { filter = t.dataset.filter; return renderAnalysis(); }
  if (t.dataset.answer) {
    const id = t.dataset.id, st = t.dataset.answer;
    if (a.answers[id] === st) delete a.answers[id]; else a.answers[id] = st;
    return touch();
  }
  if (t.dataset.flag) { const id = t.dataset.flag; a.flags[id] ? delete a.flags[id] : (a.flags[id] = true); return touch(); }
  if (t.dataset.note) {
    const id = t.dataset.note;
    openNotes.has(id) && !a.notes[id] ? openNotes.delete(id) : openNotes.add(id);
    renderAnalysis();
    $(`[data-note-input="${id}"]`)?.focus();
  }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (!current) return;
  if (t.dataset.field) { current[t.dataset.field] = t.value; touch(false); }
  if (t.dataset.noteInput) {
    t.value ? (current.notes[t.dataset.noteInput] = t.value) : delete current.notes[t.dataset.noteInput];
    touch(false);
  }
});

function touch(rerender = true) {
  current.updated = new Date().toISOString();
  store.analyses[current.symbol] = current;
  save();
  if (rerender) renderAnalysis();
}

// ───────── Réglages ─────────
function openSettings() {
  const dlg = $('#settings');
  dlg.innerHTML = `<div class="dialog-inner">
    <div class="row-between"><h2>Réglages</h2><button class="icon" data-action="close-settings" aria-label="Fermer">✕</button></div>
    <label class="field"><span>Ma thèse d’investissement</span><textarea id="setThesis" rows="4">${esc(store.settings.thesis)}</textarea></label>
    <label class="field inline"><span>Taux sans risque (OAT / Treasury 10 ans)</span>
      <input id="setRf" type="number" step="0.1" min="0" max="20" value="${(store.settings.rf * 100).toFixed(1)}"> %</label>
    <h3>Pondération des critères</h3>
    <p class="small muted">3 = essentiel, 2 = important, 1 = secondaire, 0 = ignoré. La vidéo le rappelle : 3 à 5 critères appliqués avec rigueur valent mieux que 100 jamais consultés.</p>
    ${CATEGORIES.map((cat) => `<details><summary>${cat.icon} ${esc(cat.name)}</summary>
      ${CRITERIA.filter((c) => c.cat === cat.id).map((c) => `<div class="weight-row"><span>${esc(c.label)}</span>
        <select data-weight="${c.id}">${[3, 2, 1, 0].map((w) => `<option value="${w}" ${weightOf(c) === w ? 'selected' : ''}>${w}</option>`).join('')}</select></div>`).join('')}
    </details>`).join('')}
    <div class="row wrap gap">
      <button class="btn" id="resetWeights">Pondérations par défaut</button>
      <button class="btn" id="exportBtn">Exporter mes analyses</button>
      <label class="btn">Importer<input type="file" id="importFile" accept="application/json" hidden></label>
    </div>
    <p class="small muted">Vos analyses sont stockées uniquement dans ce navigateur. Exportez-les régulièrement pour les sauvegarder.</p>
  </div>`;
  dlg.showModal();
  $('#setThesis').addEventListener('input', (e) => { store.settings.thesis = e.target.value; save(); });
  $('#setRf').addEventListener('input', (e) => { const v = parseFloat(e.target.value); if (isFinite(v)) { store.settings.rf = v / 100; save(); } });
  dlg.querySelectorAll('[data-weight]').forEach((sel) => sel.addEventListener('change', () => {
    const c = CRITERIA.find((x) => x.id === sel.dataset.weight);
    const w = +sel.value;
    w === c.weight ? delete store.settings.weights[c.id] : (store.settings.weights[c.id] = w);
    save();
  }));
  $('#resetWeights').addEventListener('click', () => { store.settings.weights = {}; save(); openSettings(); });
  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `checklist-bourse-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
  });
  $('#importFile').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data.analyses) throw new Error('format');
      if (!confirm(`Importer ${Object.keys(data.analyses).length} analyse(s) ? Les analyses du même ticker seront remplacées.`)) return;
      store.analyses = { ...store.analyses, ...data.analyses };
      store.settings = { ...store.settings, ...data.settings };
      save(); closeSettings();
      location.hash = '#/';
      refreshAll(true);
    } catch (err) { alert('Fichier invalide.'); }
  });
}
function closeSettings() { $('#settings').close(); }
document.addEventListener('DOMContentLoaded', () => {
  $('#settings').addEventListener('close', () => route());
  route();
});
