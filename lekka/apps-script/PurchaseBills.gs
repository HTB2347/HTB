/**
 * Purchase bill photos in Drive: every hour, each purchase bill in Lekka that has a photo is kept as a .jpg
 * with a readable name ("2026-12-23 Sri Lakshmi Rice Mill - Bill 45.jpg"), one folder per firm:
 *   Bills inbox            / Anjana purchase bills     (one place for all of Anjana's bills, shared with the family)
 *   Purchase bills (Lekka) / Hanuman purchase bills
 *                          / Removed or replaced     (bill removed in Lekka, or its photo changed; nothing is deleted)
 * The nightly backup in Code.gs also keeps every photo, but under its database id only.
 * A file belongs to a bill through its description, "lekka <bill id> <photo id>", so a bill corrected
 * in Lekka renames or moves its file instead of making a second one.
 * Uses readCollection, plain, auth and prop from Code.gs. Only reads Lekka, never writes to it.
 *
 * Script property PURCHASE_FOLDER: id of the main folder; setupPurchaseBills() makes the folder and fills it in.
 * Run setupPurchaseBills() once: it saves all the bills so far and starts the hourly run.
 */
const PB = (() => {
  // Same firm rule as firmOf, firmOfLoad and firmOfBill in js/calc.js; keep the two the same.
  const ANJANA_FROM = '20261223';
  const dkey = (d) => { const [dd, mm, yy] = String(d || '').split('-'); return (yy || '2026') + (mm || '00') + (dd || '00'); };
  const firmOf = (d, own) => (own === 'H' || own === 'A' ? own : dkey(d) < ANJANA_FROM ? 'H' : 'A');
  const firmOfBill = (b, loads) => {
    const L = (b.links || []).map((l) => loads[String(l.load)]).find((x) => x && !x.removed); // the app hides removed trips
    return firmOf(b.date, b.firm || (L ? firmOf(L.date, L.firm) : ''));
  };
  const clean = (s) => String(s == null ? '' : s).replace(/[\\/:*?"<>|\s]+/g, ' ').trim();
  const fileName = (b) => `${String(b.date || '').split('-').reverse().join('-') || 'No date'} ${clean(b.supplier || b.acc) || 'No name'} - Bill ${clean(b.no) || 'no number'}.jpg`;

  /** What Drive should hold: { 'lekka <bill id> <photo id>': { firm, name, image } }. */
  function wanted(bills, loads) {
    const W = {};
    for (const id in bills) {
      const b = bills[id];
      if (b.image && !b.removed) W[`lekka ${id} ${b.image}`] = { firm: firmOfBill(b, loads), name: fileName(b), image: b.image };
    }
    return W;
  }
  return { wanted };
})();

const PB_FOLDERS = { A: 'Anjana purchase bills', H: 'Hanuman purchase bills', X: 'Removed or replaced' };

function savePurchaseBills() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return; // the last run is still going
  try {
    const bills = readCollection('bills'), loads = readCollection('loads');
    if (!Object.keys(bills).length || !Object.keys(loads).length) throw new Error('Lekka gave no bills or trips, so nothing was changed');
    const want = PB.wanted(bills, loads);
    const main = DriveApp.getFolderById(prop('PURCHASE_FOLDER')), F = {}, have = {};
    const box = prop('INBOX_FOLDER') ? DriveApp.getFolderById(prop('INBOX_FOLDER')) : main;
    for (const k in PB_FOLDERS) {
      const home = k === 'A' ? box : main, it = home.getFoldersByName(PB_FOLDERS[k]), old = main.getFoldersByName(PB_FOLDERS[k]);
      if (it.hasNext()) F[k] = it.next();
      else if (home !== main && old.hasNext()) { F[k] = old.next(); F[k].moveTo(home); } // kept beside Hanuman's until 2 Jan 2027
      else F[k] = home.createFolder(PB_FOLDERS[k]);
    }
    const files = []; // listed in full first, so a file moved to the other firm is not met twice
    ['A', 'H'].forEach((k) => { const it = F[k].getFiles(); while (it.hasNext()) files.push([k, it.next()]); });
    files.forEach(([k, file]) => {
      const key = file.getDescription() || '';
      if (key.indexOf('lekka ') !== 0) return; // put there by hand: left alone
      const w = want[key];
      if (!w || have[key]) { file.moveTo(F.X); return; }
      have[key] = true;
      if (w.firm !== k) file.moveTo(F[w.firm]);
      if (file.getName() !== w.name) file.setName(w.name);
    });
    let added = 0; const failed = [];
    for (const key in want) {
      if (have[key]) continue;
      const w = want[key];
      try {
        const r = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/' + prop('PROJECT_ID') + '/databases/(default)/documents/photos/' + encodeURIComponent(w.image), { headers: auth() });
        const b64 = String(plain({ mapValue: { fields: JSON.parse(r.getContentText()).fields || {} } }).data || '').split(',')[1];
        if (!b64) throw new Error('empty photo');
        F[w.firm].createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', w.name)).setDescription(key);
        added++;
      } catch (e) { failed.push(w.name + ': ' + (e && e.message || e)); } // the others still get saved
    }
    console.log(`Purchase bills: ${Object.keys(want).length} with a photo, ${added} added, ${failed.length} failed`);
    if (failed.length) throw new Error('Not saved: ' + failed.join('; ')); // Google mails the account about it
  } finally { lock.releaseLock(); }
}
function setupPurchaseBills() {
  if (!prop('PURCHASE_FOLDER')) P.setProperty('PURCHASE_FOLDER', DriveApp.createFolder('Purchase bills (Lekka)').getId()); // private: a new Drive folder is shared with nobody
  ScriptApp.getProjectTriggers().forEach((t) => { if (t.getHandlerFunction() === 'savePurchaseBills') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('savePurchaseBills').timeBased().everyHours(1).create();
  savePurchaseBills();
}
