# Anjana Lekka (was HT Lekka)

Anjana Trading Company books app (every PDF carries Anjana's name; to split by firm from a date, set `ANJANA_FROM` in `js/calc.js`): trips, parties, bills, payments, statements.
Runs on GitHub Pages (`/lekka/`) with Firebase (free Spark plan). No Claude subscription needed.

- **Sign-in:** Google. Only the e-mails listed in the Firestore rules (set in the Firebase console, not in this public repo) can open the books. The rules have two lists: `editor()` can enter and edit, `viewer()` can only see and download. The app learns which one it is by asking for `role/viewer`, which only a viewer may read; it then hides the entry buttons and opens on Parties.
- **Page opens:** counted per account in `usage/` (page name and number only), and how many times the app was opened each day (`…_days`), and every tap with its date and time (`…_taps_<dd>`: button, page, party or trip; never what is typed), not shown in the app; in the nightly backup.
- **Data:** Cloud Firestore, project `ht-lekka`. A copy stays on the phone, so it opens and saves offline.
- **Bill photos:** stored in Firestore (`photos`), shrunk to under 1 MB.
- **Day sheet by e-mail:** `apps-script/DaySheet.gs` mails yesterday's day sheet around 5 AM IST. The addresses are in the script property `DAYSHEET_TO`, not in this public repo.
- **Sale bills in Drive + nightly backup:** `apps-script/Code.gs`, an Apps Script in the business Google account.
  Backups go to the Drive folder "Anjana Lekka backups" every night at 23:00 IST.
- **Purchase bill photos in Drive:** `apps-script/PurchaseBills.gs`, same Apps Script. Every hour it copies new purchase bill photos to Drive, Anjana's to "Bills inbox / Anjana purchase bills" and Hanuman's to the private folder "Purchase bills (Lekka)", named by date, mill and bill number. Its firm rule is a copy of the one in `js/calc.js`.

**Bills inbox:** a mill's bill (photo or PDF) saved in the Drive folder "Bills inbox / Send bills here" is read every 5 minutes by `apps-script/BillInbox.gs` (Gemini API, key in the script property `GEMINI_KEY`) into `meta/billinbox`, its picture into `photos`. `js/billmatch.js` compares it with the purchases that have no bill: mill (GST number learned from earlier bills, else the name), lorry, date, weight. Home shows it beside the trip and nothing is saved until he taps. A bill is offered for one tap only when a single trip agrees; one made to another GST number, sent twice or not readable says so. The ledgers never change from a bill.

**Godown:** a purchase or sale line marked "Our godown" (`gd: true`) moves the godown stock; opening stock and weight loss are in the document `meta/godown`. A lorry loaded from mills and from our godown has one karchu for the whole weight; the godown's part is a jama saved on the trip as `gd_load` (`{ kg, bags, rate, at }`), with no party and no ledger entry. `rate` is optional: without it the average buying rate is the cost. `at` is its place among the jamas. Profit counts godown stock only when it is sold, at its average buying rate. An entry with only godown lines is not counted as a trip (`isTrip`). The screens number trips 1, 2, 3… without gaps and godown entries G1, G2… (`tNo`); `no` in the database never changes.

**Rice mills' statements:** a party we only buy from gets one running account, not split into Hanuman and Anjana (`isMill` in `js/statement.js`). Buyers and brokers keep the two sections, and the purchase bills PDF too, because mills bill each firm by name.

**Vehicle PDF:** Vehicles has a PDF of one day's lorries, and each lorry's page a PDF of all its trips: weights only, no rates or amounts, in the statement's look (`ST.vehicles` in `js/statement.js`). The Telegram assistant sends the same page.

**Vehicle sizes:** Vehicles and New lorry group the lorries as 5, 20 and 25 ton (`vehSize` in `js/app.js`). The size comes from the middle weight of the lorry's trips until one is chosen on the vehicle's page; the choice is saved in `meta/vehicles`.

**Bill check:** a sale bill attaches to a trip by date, vehicle and firm. On Anjana trips its buyer, weight and amount are then compared (`billDiffs` in `js/calc.js`), and a difference shows on Home. "It's OK" is saved as `ok` on the trip's `sale_bills` entry. If a bill's date or vehicle is corrected in the bill app, it comes off its trip and waits on Home (`holdSale`) until he picks the trip. "Make trip" on a waiting bill fills New lorry from it (`fromBill` in `js/new.js`).

**Mill stock straight to our godown:** Godown, "Unload a purchase". While there is no buyer and every jama goes to the godown, a mill added to the page goes there too (`toGodown` in `js/new.js`), and the page has a kirayi box. It is saved as `kirayi_extra` on the entry: it comes off the profit and counts in the lowest selling rate.

**Our godown in the day book:** the day book page and the day sheet mail say "Unloaded at our godown" on a jama and "From our godown" on a karchu. Stock that came back after a rejection is a line of its own, in kg only, on the day it came back. "Ledger to copy" has none of these.

**A factory rejects the load:** "Factory rejected this load" on the trip (`openReject` in `js/app.js`, worked out by `HTC.reject` in `js/calc.js`). The rejected sale is taken out, so nothing stays in that factory's ledger; `rejected` on the trip keeps the note. Sold again: the new sale line has its own `date`, used in the ledger, the day book and the bill matching. Back to our godown: `gd_back` (`{ kg, bags, date, gc }`) puts it in stock at what the lorry cost, and the mills' lines stay as they were. Stock taken on at another mill for the new factory is added as jamas with their own date. `kirayi_extra` is the kirayi of the second run. A bill cancelled in the Bills app comes off its trip into `bills_off` (`cx` = cancelled there, `done` = nothing more to ask); when the reason was a rejection, Home asks where the load went.

**Parties of the Bills app:** `js/match.js` compares them with the names in the books. One the books do not have is added to `accounts` (id `bill-<name>`, with `bill`, `address`, `gstin`) and listed under "New from Bills" in Parties until it has an entry. Parties on our own bills with no town wait (GST numbers are not asked for) on Home; what is typed there is kept in `meta/billparties`, and the Bills app is not changed. Two names behind one broker whose bills name the same buyer and town are also asked on Home, and joined in every trip and payment only when he says so.

**Ledger to copy (temporary):** the day's entries party by party in folio order, laid out like his paper ledger (date, details, jama, karchu), with the balance before and after, for writing the paper ledger. Ticks are in `meta/daybook` (keys starting with `L`). `js/new.js` says what to delete when it is no longer needed.

**Buying through a broker:** as with a sale, the purchase line's account is the broker and `detail` is the mill. What we owe is in the broker's ledger, mill by mill, and the mill has no account of its own. The brokerage lowers the profit and is in no balance. A payment is written under the mill (`section`), which can be changed in Edit payment. A purchase bill's link to such a line also carries `mill` (`linkIs` in `js/app.js`).

**Split payments:** one amount paid part cash, part bank, part transfer is saved as one `money` entry per part, with the same `split` id. Bank and cash parts count in the totals; the transfer part only moves the party's balance.

**Delete payment:** in Edit payment. A split payment can be deleted whole or one part. The entry stays in the database with `removed: true`, no amount or date, and the old ones in `was`.

**Party names:** the name is stored inside every trip, payment and bill. "Edit name" on the party's page changes all of them in one database transaction (`saveName` in `js/app.js`). A name that another party already has is refused, because it would join the two ledgers.

**Adjust balance:** on the party's page he types the balance of his paper ledger, and the difference is saved as one `money` entry of type `Adjusted` (`side` J or K). Only the ledgers, balances and statements count it (`isAdjust` in `js/calc.js`); bank, cash, profit, the day book, "Ledger to copy" and the day sheet mail do not. The reason typed is shown in the app only, not on the statement. A removed one stays in the database with `removed: true`.

**Screens:** `js/new.js` draws Home, New lorry, Trips, Money, Parties, the Day book page and the Change log, and hands everything else to `js/app.js`, which does all the reading, balances and saving. `new.html` was the trial address of this look and now only leads to `index.html`; the look before it is in git (before PR 97). The Bills page shows Anjana's purchase bills only; a Hanuman bill is on its party's page and its trip. A payment taken back with Undo stays in the database with `removed: true` and no amount. Day book ticks are in `meta/daybook`. The font is Anek Telugu (SIL Open Font License), cut down to English and Telugu letters.

No ledger data is ever committed here: this repository is public.

| File | What it does |
| --- | --- |
| `index.html`, `style.css`, `new.css` | page and look |
| `config.js` | Firebase web settings (public by design) |
| `js/splash.js` | the opening logo screen, also used by Bills (`/atc/`) |
| `js/backend.js` | sign-in, database, photos, Drive helper |
| `js/new.js` | the screens |
| `js/app.js` | reading, saving, forms, Bills, Godown, Vehicles |
| `js/calc.js` | balances, profit, stock |
| `js/match.js` | the Bills app's parties against the names in the books |
| `js/billmatch.js` | a mill's bill from the Bills inbox against our purchases |
| `js/statement.js` | party statements (PDF) |
| `firestore.rules` | who may read/write (template; real e-mails only in Firebase) |
| `apps-script/` | Drive helper, nightly backup, day sheet e-mail, purchase bill photos, Bills inbox |
| `vendor/` | Firebase, pdf.js, jsPDF, html2canvas (self-hosted) |
