// Checklist : critères du PDF « Club Bourseko » + vidéo de Xavier Delmas.
// Chaque critère est formulé pour que « Oui » soit favorable.
// weight : 3 = essentiel, 2 = important, 1 = secondaire (modifiable dans les réglages).
// auto  : évaluation calculée depuis les données financières (modifiable à la main).
// hint  : chiffre affiché pour aider à répondre à un critère manuel.
//
// rule: ['gte', seuilOK, seuilPartiel] ou ['lte', seuilOK, seuilPartiel]

window.DEFAULT_THESIS =
  "Investir dans des entreprises rentables, non cycliques, leaders sur des marchés en croissance, " +
  "dotées d'un avantage compétitif, gérées par un management réactif, honnête et aligné avec les " +
  "intérêts des actionnaires, et ce à une valorisation correcte.";

window.CATEGORIES = [
  { id: 'these', name: 'Thèse & état d’esprit', icon: '🧭' },
  { id: 'gouv', name: 'Gouvernance', icon: '🏛️' },
  { id: 'biz', name: 'Business', icon: '🏭' },
  { id: 'conc', name: 'Concurrence', icon: '🛡️' },
  { id: 'fin', name: 'Finance', icon: '📊' },
  { id: 'alloc', name: 'Allocation du capital', icon: '🔁' },
  { id: 'val', name: 'Valorisation', icon: '💶' },
  { id: 'risk', name: 'Risques', icon: '⚠️' },
  { id: 'pf', name: 'Portefeuille & exécution', icon: '🧺' },
];

window.CRITERIA = [
  // ───────── Thèse & état d'esprit (PDF « Personnel » + vidéo) ─────────
  { id: 'these_comprendre', cat: 'these', weight: 3, label: 'Je comprends facilement le modèle économique',
    help: 'Si vous ne pouvez pas l’expliquer simplement, passez votre chemin.' },
  { id: 'these_alignement', cat: 'these', weight: 3, label: 'L’entreprise correspond à ma thèse d’investissement',
    help: 'Relisez votre thèse (réglages) : rentable, non cyclique, leader, moat, bon management, prix correct ?' },
  { id: 'these_redigee', cat: 'these', weight: 2, label: 'Ma thèse sur cette entreprise est rédigée (1 à 3 phrases)',
    help: 'Utilisez le champ « Ma thèse » en haut de l’analyse.' },
  { id: 'these_invalidation', cat: 'these', weight: 2, label: 'J’ai préparé un plan d’invalidation',
    help: 'Quels événements me feraient vendre ? Les noter AVANT d’acheter.' },
  { id: 'these_euphorie', cat: 'these', weight: 2, label: 'Pas d’euphorie récente autour du titre (pas de FOMO)',
    help: 'Si tout le monde en parle, soyez prudent.' },
  { id: 'these_volatilite', cat: 'these', weight: 1, label: 'Le titre correspond à mon profil de volatilité' },
  { id: 'these_source', cat: 'these', weight: 1, label: 'L’idée vient d’une démarche sérieuse (screening, analyse) et non d’un buzz',
    help: 'Comment ai-je découvert l’entreprise : screening, ami, télé, réseaux sociaux, forum ?' },

  // ───────── Gouvernance ─────────
  { id: 'gouv_honnete', cat: 'gouv', weight: 3, label: 'Discours du management cohérent avec ses guidances passées',
    help: 'Management honnête : ce qui a été annoncé a-t-il été tenu au fil des années ?' },
  { id: 'gouv_actionnaire', cat: 'gouv', weight: 2, label: 'Le PDG / les dirigeants sont actionnaires de façon importante',
    help: 'Alignement d’intérêts avec les actionnaires minoritaires.' },
  { id: 'gouv_vision', cat: 'gouv', weight: 2, label: 'Vision long terme claire (plan stratégique, guidance)' },
  { id: 'gouv_reactif', cat: 'gouv', weight: 2, label: 'Management expérimenté dans le secteur et réactif',
    help: 'Capacité à pivoter (ex. Netflix vers le streaming).' },
  { id: 'gouv_remuneration', cat: 'gouv', weight: 1, label: 'Rémunération du PDG alignée (ROE, marges, FCF… pas seulement le CA)' },
  { id: 'gouv_sbc', cat: 'gouv', weight: 1, label: 'Rémunération en actions (SBC) maîtrisée',
    auto: { value: (m) => m.sbcRatio, fmt: 'pct', rule: ['lte', 0.03, 0.08], seuil: 'SBC / CA ≤ 3 % (partiel ≤ 8 %)' } },
  { id: 'gouv_board', cat: 'gouv', weight: 1, label: 'Les membres du conseil d’administration sont actionnaires' },
  { id: 'gouv_capital', cat: 'gouv', weight: 1, label: 'Actionnariat de qualité (fondateurs, familles, salariés…)',
    help: 'Qui est au capital : fondateurs, salariés, État, fonds activistes, flottant ?' },
  { id: 'gouv_vote', cat: 'gouv', weight: 1, label: 'Pas de droits de vote privilégiés pénalisants' },
  { id: 'gouv_dependance', cat: 'gouv', weight: 1, label: 'Pas de dépendance excessive au PDG actuel' },
  { id: 'gouv_temps', cat: 'gouv', weight: 1, label: 'PDG concentré sur l’opérationnel (peu de plateaux TV)' },
  { id: 'gouv_auditeur', cat: 'gouv', weight: 1, label: 'Comptes audités par un cabinet reconnu',
    help: 'Deloitte, KPMG, EY, PwC, BDO, Grant Thornton…' },

  // ───────── Business ─────────
  { id: 'biz_cyclique', cat: 'biz', weight: 3, label: 'Activité non cyclique / défensive',
    help: 'Peu sensible à une récession ? Comportement pendant les crises passées (Covid…) ?' },
  { id: 'biz_marche', cat: 'biz', weight: 3, label: 'Marché en croissance sur les 10 prochaines années' },
  { id: 'biz_probleme', cat: 'biz', weight: 2, label: 'Répond à un vrai problème, avec un bénéfice clair pour les clients' },
  { id: 'biz_recurrence', cat: 'biz', weight: 2, label: 'Business model récurrent (abonnements, licences, royalties…)' },
  { id: 'biz_visibilite', cat: 'biz', weight: 2, label: 'Bonne visibilité sur l’activité future' },
  { id: 'biz_clients', cat: 'biz', weight: 2, label: 'Clients diversifiés (pas de concentration)',
    help: 'Vérifier dans le rapport annuel (10-K aux US) si un client pèse une part critique du CA.' },
  { id: 'biz_autofinance', cat: 'biz', weight: 2, label: 'Se finance par son cash-flow (FCF positif chaque année)',
    auto: { status: (m) => m.fcfPositiveYears == null ? null :
              m.fcfPositiveYears === m.fcfYears ? 'pass' : m.fcfPositiveYears >= m.fcfYears - 1 ? 'partial' : 'fail',
            value: (m) => m.fcfYears ? `${m.fcfPositiveYears}/${m.fcfYears} ans` : null,
            seuil: 'FCF > 0 toutes les années' } },
  { id: 'biz_seuil', cat: 'biz', weight: 1, label: 'Seuil de rentabilité bas, résiste en cas de crise' },
  { id: 'biz_fournisseurs', cat: 'biz', weight: 1, label: 'Pas de dépendance critique à un fournisseur' },
  { id: 'biz_duree', cat: 'biz', weight: 1, label: 'Produits à longue durée de vie (brevets, concessions…)' },
  { id: 'biz_leviers', cat: 'biz', weight: 1, label: 'Leviers de croissance : upsell, export, nouveaux produits',
    help: 'Ex. la publicité pour Amazon, Apple Pay pour Apple.' },
  { id: 'biz_acquisition', cat: 'biz', weight: 1, label: 'Stratégie d’acquisition client et de communication efficace' },

  // ───────── Concurrence ─────────
  { id: 'conc_moat', cat: 'conc', weight: 3, label: 'Avantage concurrentiel important (moat)',
    help: '« C’est obligatoire pour un investisseur ! »' },
  { id: 'conc_leader', cat: 'conc', weight: 3, label: 'Leader de son marché' },
  { id: 'conc_parts', cat: 'conc', weight: 2, label: 'Continue à gagner des parts de marché' },
  { id: 'conc_marges', cat: 'conc', weight: 2, label: 'Marges supérieures à celles des concurrents',
    hint: { value: (m) => m.opMargin, fmt: 'pct', label: 'Marge opérationnelle' } },
  { id: 'conc_pricing', cat: 'conc', weight: 2, label: 'Pricing power : peut augmenter ses prix',
    hint: { value: (m) => m.grossMargin, fmt: 'pct', label: 'Marge brute' } },
  { id: 'conc_structure', cat: 'conc', weight: 1, label: 'Marché peu concurrentiel (monopole, oligopole)' },
  { id: 'conc_consolidation', cat: 'conc', weight: 1, label: 'En position de consolider son marché (plutôt que d’être une cible)' },

  // ───────── Finance (automatique) ─────────
  { id: 'fin_rentable', cat: 'fin', weight: 3, label: 'Entreprise bénéficiaire',
    help: 'Ne jamais investir dans une société qui perd de l’argent.',
    auto: { status: (m) => m.niTTM == null ? null :
              m.niTTM <= 0 ? 'fail' : m.niNegYears > 0 ? 'partial' : 'pass',
            value: (m) => m.niTTM == null ? null : (m.niTTM > 0 ? 'Bénéfice' : 'Perte') +
              (m.niNegYears ? ` · ${m.niNegYears} an(s) de perte` : ''),
            seuil: 'Bénéfice net > 0 (12 derniers mois et années passées)' } },
  { id: 'fin_roic', cat: 'fin', weight: 3, label: 'Rentabilité des capitaux investis (ROIC) élevée',
    help: 'On vise généralement plus de 15 % pour une entreprise de qualité.',
    auto: { value: (m) => m.roic, fmt: 'pct', rule: ['gte', 0.15, 0.10], seuil: '≥ 15 % (partiel ≥ 10 %)' } },
  { id: 'fin_croissance', cat: 'fin', weight: 2, label: 'Chiffre d’affaires en croissance',
    auto: { value: (m) => m.revCagr, fmt: 'pct', rule: ['gte', 0.05, 0.0], seuil: 'TCAM ≥ 5 %/an (partiel ≥ 0 %)' } },
  { id: 'fin_fcf_action', cat: 'fin', weight: 2, label: 'Free cash-flow par action en croissance',
    auto: { value: (m) => m.fcfpsCagr, fmt: 'pct', rule: ['gte', 0.05, 0.0], seuil: 'TCAM ≥ 5 %/an (partiel ≥ 0 %)' } },
  { id: 'fin_conversion', cat: 'fin', weight: 2, label: 'Bonne conversion du bénéfice en cash (FCF / résultat net)',
    auto: { value: (m) => m.cashConversion, fmt: 'pct', rule: ['gte', 0.8, 0.6], seuil: '≥ 80 % (partiel ≥ 60 %)' } },
  { id: 'fin_marge_op', cat: 'fin', weight: 2, label: 'Marge opérationnelle stable ou en hausse',
    auto: { value: (m) => m.opMarginDelta, fmt: 'pts', rule: ['gte', 0, -0.02], seuil: 'Évolution ≥ 0 pt (partiel ≥ −2 pts)',
            extra: (m) => m.opMargin != null ? `niveau ${fmtPct(m.opMargin)}` : '' } },
  { id: 'fin_dette', cat: 'fin', weight: 2, label: 'Endettement maîtrisé (dette nette / EBITDA)',
    auto: { value: (m) => m.netDebtEbitda, fmt: 'x', rule: ['lte', 1, 2.5], seuil: '≤ 1x (partiel ≤ 2,5x) · trésorerie nette = OK',
            extra: (m) => m.netDebt != null && m.netDebt < 0 ? 'trésorerie nette' : m.netDebtEbitda >= 99 ? 'EBITDA négatif' : '' } },
  { id: 'fin_dilution', cat: 'fin', weight: 2, label: 'Pas de dilution des actionnaires',
    auto: { value: (m) => m.sharesCagr, fmt: 'pct', rule: ['lte', 0.0, 0.01], seuil: 'Nb d’actions : ≤ 0 %/an (partiel ≤ 1 %)' } },
  { id: 'fin_marge_brute', cat: 'fin', weight: 1, label: 'Marge brute stable ou en hausse',
    auto: { value: (m) => m.grossMarginDelta, fmt: 'pts', rule: ['gte', 0, -0.02], seuil: 'Évolution ≥ 0 pt (partiel ≥ −2 pts)',
            extra: (m) => m.grossMargin != null ? `niveau ${fmtPct(m.grossMargin)}` : '' } },
  { id: 'fin_levier_op', cat: 'fin', weight: 1, label: 'Levier opérationnel (résultat op. croît plus vite que le CA)',
    help: 'Positif, sauf pour les entreprises cycliques où un levier trop élevé est à éviter.',
    auto: { value: (m) => m.opLeverage, fmt: 'pts', rule: ['gte', 0, -0.03], seuil: 'Croissance résultat op. − croissance CA ≥ 0' } },
  { id: 'fin_bfr', cat: 'fin', weight: 1, label: 'Besoin en fonds de roulement faible ou négatif',
    help: 'BFR négatif = excellente nouvelle (les clients financent l’activité).',
    auto: { value: (m) => m.bfrRatio, fmt: 'pct', rule: ['lte', 0, 0.15], seuil: 'BFR / CA ≤ 0 % (partiel ≤ 15 %)' } },
  { id: 'fin_stocks', cat: 'fin', weight: 1, label: 'Pas d’accumulation anormale des stocks',
    auto: { value: (m) => m.inventoryVsSales, fmt: 'pts', rule: ['lte', 0.05, 0.15], seuil: 'Croiss. stocks − croiss. CA ≤ 5 pts (partiel ≤ 15)' } },
  { id: 'fin_croissance_saine', cat: 'fin', weight: 1, label: 'Croissance rentable, pas dopée par de lourdes dépenses marketing' },

  // ───────── Allocation du capital ─────────
  { id: 'alloc_benefices', cat: 'alloc', weight: 2, label: 'Utilisation pertinente des bénéfices (investissements, rachats, dividendes…)',
    hint: { value: (m) => m.allocText, label: 'Sur la dernière année' } },
  { id: 'alloc_organique', cat: 'alloc', weight: 1, label: 'Croissance principalement organique' },
  { id: 'alloc_acquisitions', cat: 'alloc', weight: 1, label: 'Acquisitions passées créatrices de valeur et bien intégrées',
    help: 'Comment sont-elles financées : cash, dette, augmentation de capital, échange d’actions ?' },
  { id: 'alloc_capex', cat: 'alloc', weight: 1, label: 'Modèle « asset light » (CAPEX faibles)',
    auto: { value: (m) => m.capexRatio, fmt: 'pct', rule: ['lte', 0.08, 0.15], seuil: 'CAPEX / CA ≤ 8 % (partiel ≤ 15 %)' } },
  { id: 'alloc_dividende', cat: 'alloc', weight: 1, label: 'Dividende soutenable (ou pas de dividende)',
    auto: { status: (m) => m.payoutFcf == null ? null : m.payoutFcf === 0 ? 'na' :
              m.payoutFcf <= 0.7 ? 'pass' : m.payoutFcf <= 1 ? 'partial' : 'fail',
            value: (m) => m.payoutFcf == null ? null : m.payoutFcf === 0 ? 'Pas de dividende' :
              m.payoutFcf >= 9.99 ? 'Dividende versé malgré un FCF négatif' : `${fmtPct(m.payoutFcf)} du FCF`,
            seuil: 'Dividendes / FCF ≤ 70 % (partiel ≤ 100 %)' } },
  { id: 'alloc_rachats', cat: 'alloc', weight: 1, label: 'Rachats d’actions pertinents (sous-valorisation…)',
    hint: { value: (m) => m.buybackRatio, fmt: 'pct', label: 'Rachats / résultat net' } },
  { id: 'alloc_rd', cat: 'alloc', weight: 1, label: 'Effort de R&D suffisant pour rester compétitif',
    hint: { value: (m) => m.rdRatio, fmt: 'pct', label: 'R&D / CA' } },

  // ───────── Valorisation ─────────
  { id: 'val_per', cat: 'val', weight: 2, label: 'PER actuel inférieur ou égal à son historique',
    auto: { status: (m) => relStatus(m.pe, m.peHist),
            value: (m) => m.pe == null ? null : `${fmtX(m.pe)} (hist. ${m.peHist != null ? fmtX(m.peHist) : '—'})`,
            seuil: '≤ médiane historique (partiel ≤ +20 %)' } },
  { id: 'val_pfcf', cat: 'val', weight: 2, label: 'P/FCF actuel inférieur ou égal à son historique',
    auto: { status: (m) => relStatus(m.pfcf, m.pfcfHist),
            value: (m) => m.pfcf == null ? null : `${fmtX(m.pfcf)} (hist. ${m.pfcfHist != null ? fmtX(m.pfcfHist) : '—'})`,
            seuil: '≤ médiane historique (partiel ≤ +20 %)' } },
  { id: 'val_evebit', cat: 'val', weight: 2, label: 'EV / EBIT raisonnable',
    auto: { value: (m) => m.evEbit, fmt: 'x', rule: ['lte', 15, 25], seuil: '≤ 15x (partiel ≤ 25x)' } },
  { id: 'val_pairs', cat: 'val', weight: 2, label: 'Valorisation justifiée face aux pairs (qualité, croissance)' },
  { id: 'val_peg', cat: 'val', weight: 1, label: 'PEG raisonnable',
    help: 'Calculé sur la croissance historique du BPA (pas de prévisions d’analystes). Un PEG > 3 est préoccupant.',
    auto: { status: (m) => m.peg == null ? null : m.peg >= 99 ? 'fail' : m.peg <= 1.5 ? 'pass' : m.peg <= 3 ? 'partial' : 'fail',
            value: (m) => m.peg == null ? null : m.peg >= 99 ? 'BPA en baisse (PEG non significatif)' : fmtX(m.peg),
            seuil: '≤ 1,5 (partiel ≤ 3)' } },
  { id: 'val_prime', cat: 'val', weight: 1, label: 'Prime de risque suffisante par rapport au taux sans risque',
    help: 'Rendement bénéficiaire (1/PER) − taux sans risque (réglable). Comparez à l’historique du dossier.',
    hint: { value: (m) => m.riskPremium, fmt: 'pts', label: 'Prime actuelle' } },

  // ───────── Risques (vidéo + PDF) ─────────
  { id: 'risk_produit', cat: 'risk', weight: 2, label: 'Pas de dépendance à un seul produit ou brevet',
    help: 'Ex. Align Technology avec Invisalign.' },
  { id: 'risk_macro', cat: 'risk', weight: 1, label: 'Exposition limitée aux devises, taux et matières premières' },
  { id: 'risk_reglementaire', cat: 'risk', weight: 1, label: 'Pas de risque antitrust ou réglementaire majeur',
    help: 'Positions dominantes (Alphabet), concessions publiques, tarifs régulés (FDJ, EDF).' },
  { id: 'risk_structure', cat: 'risk', weight: 1, label: 'Structure capitalistique simple',
    help: 'Pas de holding en cascade (Bolloré, Prosus) ni de structure VIE (Alibaba, Tencent).' },
  { id: 'risk_esg', cat: 'risk', weight: 1, label: 'Pas de risque de réputation / ESG majeur' },
  { id: 'risk_pays', cat: 'risk', weight: 1, label: 'Risque pays et géopolitique limité (sanctions, droits de douane, guerre)' },
  { id: 'risk_juridique', cat: 'risk', weight: 1, label: 'Pas de litige majeur non provisionné' },
  { id: 'risk_industriel', cat: 'risk', weight: 1, label: 'Pas de risque industriel majeur (chimie, pétrole, aéronautique…)' },

  // ───────── Portefeuille & exécution (vidéo) ─────────
  { id: 'pf_alternative', cat: 'pf', weight: 2, label: 'Meilleure option que son principal concurrent coté',
    help: 'Comparez au meilleur pair : Visa vs Mastercard, Moody’s vs S&P Global, LVMH vs Hermès…' },
  { id: 'pf_diversification', cat: 'pf', weight: 1, label: 'Apporte de la diversification à mon portefeuille',
    help: 'Une 3e valeur de semi-conducteurs augmente la corrélation globale.' },
  { id: 'pf_narratif', cat: 'pf', weight: 1, label: 'Je connais le narratif du marché (growth / value / défensive) et ses catalyseurs' },
  { id: 'pf_execution', cat: 'pf', weight: 1, label: 'Enveloppe, place de cotation et devise choisies (PEA / CTO)' },
  { id: 'pf_liquidite', cat: 'pf', weight: 1, label: 'Titre suffisamment liquide',
    auto: { value: (m) => m.liquidity, fmt: 'money', rule: ['gte', 5e6, 5e5], seuil: 'Échanges ≥ 5 M/jour (partiel ≥ 0,5 M)' } },
];

// Valorisation relative à l'historique : ≤ médiane = OK, ≤ +20 % = partiel.
function relStatus(cur, hist) {
  if (cur == null) return null;
  if (cur <= 0) return 'fail';
  if (hist == null || hist <= 0) return null;
  return cur <= hist ? 'pass' : cur <= hist * 1.2 ? 'partial' : 'fail';
}
