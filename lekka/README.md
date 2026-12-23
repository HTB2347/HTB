# Anjana Lekka (was HT Lekka)

Anjana Trading Company books app (statements carry Anjana's name, purchase-bill PDFs say Hanuman Traders; to split by firm from a date, set `ANJANA_FROM` in `js/calc.js`): trips, parties, bills, payments, statements.
Runs on GitHub Pages (`/lekka/`) with Firebase (free Spark plan). No Claude subscription needed.

- **Sign-in:** Google. Only the e-mails listed in the Firestore rules (set in the Firebase console, not in this public repo) can read or write.
- **Data:** Cloud Firestore, project `ht-lekka`. A copy stays on the phone, so it opens and saves offline.
- **Bill photos:** stored in Firestore (`photos`), shrunk to under 1 MB.
- **Read bill photo:** Gemini through Firebase AI Logic (free tier), protected by App Check.
- **Sale bills in Drive + nightly backup:** `apps-script/Code.gs`, an Apps Script in the business Google account.
  Backups go to the Drive folder "HT Lekka backups" every night at 23:00 IST.

No ledger data is ever committed here: this repository is public.

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | page and look |
| `config.js` | Firebase web settings (public by design) |
| `js/backend.js` | sign-in, database, photos, Gemini, Drive helper |
| `js/app.js` | the screens |
| `js/calc.js` | balances, profit, stock |
| `js/statement.js` | party statements (PDF) |
| `firestore.rules` | who may read/write (template; real e-mails only in Firebase) |
| `apps-script/` | Drive helper and nightly backup |
| `vendor/` | Firebase, pdf.js, jsPDF, html2canvas (self-hosted) |
