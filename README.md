# Checklist Bourse

Application web pour passer une action au crible avant d'investir. Elle reprend la checklist du Club Bourseko et la méthode de Xavier Delmas (vidéo « Bien investir grâce à une checklist d'investissement »).

- **77 critères en 9 catégories** : thèse, gouvernance, business, concurrence, finance, allocation du capital, valorisation, risques, portefeuille et exécution.
- **21 critères calculés automatiquement** à partir des états financiers (ROIC, conversion du FCF, marges, dette, dilution, PER et P/FCF comparés à leur historique, EV/EBIT, PEG, etc.). Vous pouvez toujours les corriger à la main.
- **Score pondéré** global et par catégorie. Chaque critère a une importance de 0 à 3, modifiable dans les réglages.
- **Drapeaux rouges**, notes par critère, thèse et plan d'invalidation pour chaque valeur.
- Actions **US et européennes**. Pour l'Europe, ajoutez le suffixe de la place : `.PA` Paris, `.AS` Amsterdam, `.DE` Francfort, `.MI` Milan, `.MC` Madrid, `.L` Londres, `.SW` Zurich, `.CO` Copenhague.

## Fonctionnement

- Le site est statique : `index.html`, `css/` et `js/`.
- `api/yahoo.js` est une petite fonction serverless Vercel. Elle relaie trois types de requêtes vers Yahoo Finance (recherche, cours, états financiers), car Yahoo bloque les appels faits directement depuis un navigateur. Aucune clé API n'est nécessaire.
- Les analyses sont enregistrées dans le `localStorage` du navigateur. Les réglages permettent de les exporter et de les importer en JSON.

## Déploiement

1. Mettez ce dossier dans un dépôt GitHub.
2. Sur vercel.com : **Add New → Project**, puis importez le dépôt. Laissez les réglages par défaut (Framework : *Other*) et cliquez sur **Deploy**.

## Limites

- Yahoo Finance n'est pas une source officielle. Les données peuvent être incomplètes, surtout pour les banques et les assurances, et l'historique annuel couvre environ 4 ans.
- Le PEG est calculé à partir de la croissance passée du bénéfice par action, pas des prévisions des analystes.
- ADR et sociétés dont les comptes sont publiés dans une autre devise que la cotation : les multiples sont convertis au taux de change actuel. Préférez la cotation locale.
- Cet outil aide à structurer une analyse personnelle. Ce n'est pas un conseil en investissement.
