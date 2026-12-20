/**
 * Anjana Trading Company - bill generator backend (Google Apps Script).
 *
 * What it does for the app at htb2347.github.io/HTB/atc/ :
 *  - gives each bill the next invoice number (one at a time, never twice)
 *  - saves each bill PDF into the "ATC sales bills" Drive folder
 *  - keeps the saved parties, bills and firm details in one Google Sheet
 *    ("ATC bill data", made automatically inside that folder)
 *
 * Setup (once): see README.md next to this file.
 */
var KEY = 'anjana';                                   // must match API_KEY in atc/index.html
var FOLDER_NAME = 'ATC sales bills';                   // made in the Drive of whichever Google account runs this script
var SHEET_NAME = 'ATC bill data';

// Parties copied from Hanuman Traders bills, added the first time the sheet is made.
var SEED_PARTIES = [
 {
  "n": "ALCOWAVE ETHANOL",
  "a": "MALLAVALLI",
  "s": "ANDHRA PRADESH",
  "g": ""
 },
 {
  "n": "C P F",
  "a": "HANUMAN JUNCTION",
  "s": "ANDHRA PRADESH",
  "g": ""
 },
 {
  "n": "CAPRICORN",
  "a": "ANNADEVARAPETA",
  "s": "ANDHRA PRADESH",
  "g": ""
 },
 {
  "n": "DAAJI AGENCIES",
  "a": "VIJAYAWADA",
  "s": "ANDHRA PRADESH",
  "g": "37AARFD2966M1ZN"
 },
 {
  "n": "DHANALAKSHMI AGENCIES",
  "a": "VIJAYAWADA",
  "s": "ANDHRA PRADESH",
  "g": "37BIAPS1280D1ZG"
 },
 {
  "n": "DHANYALAXMI AGENCIES",
  "a": "40-15/1-7, FLAT NO 301, BRINDAVAN COLONY\nVIJAYAWADA",
  "s": "ANDHRA PRADESH",
  "g": "37GZRPP1331M1ZO"
 },
 {
  "n": "M S BIOTECH",
  "a": "AVAPADU",
  "s": "ANDHRA PRADESH",
  "g": ""
 },
 {
  "n": "MADHUCON",
  "a": "RAJESWARA PURAM",
  "s": "TELANGANA",
  "g": ""
 },
 {
  "n": "SHREE KEDARNATH ENTERPRISES",
  "a": "DEHRADUN",
  "s": "UTTARAKHAND",
  "g": "05ATPPG6625BIZW"
 },
 {
  "n": "SRI BHARGAVI TRADERS",
  "a": "KHAMMAM",
  "s": "TELANGANA",
  "g": "36ALOPK0135D1ZF"
 },
 {
  "n": "SRI LAKSHMI AGENCIES",
  "a": "VISSANNAPET",
  "s": "ANDHRA PRADESH",
  "g": "37FVTPA8471G1ZO"
 },
 {
  "n": "SRI VAIBHAVA LAKSHMI POULTRY FARM",
  "a": "BAYYANNAGUDEM",
  "s": "TELANGANA",
  "g": ""
 },
 {
  "n": "SRI VAIBHAVA LAXMI ENTERPRISES",
  "a": "CHITYALA",
  "s": "ANDHRA PRADESH",
  "g": "ACKFS0241D"
 },
 {
  "n": "SRI VYSHNAVI TRADERS",
  "a": "KHAMMAM",
  "s": "TELANGANA",
  "g": "36AHVPK3058QIZE"
 },
 {
  "n": "TIRUMALA MILLS",
  "a": "GUNDUGOLANU",
  "s": "ANDHRA PRADESH",
  "g": "37AAMF3061AIZD"
 }
];

// Bills already made in the Claude version, so numbering carries on (next is 002).
var SEED_BILLS = [{"amt": 808117.5, "bags": 450, "createdAt": 1797766537831, "drive": {"at": 1797766540255, "id": "1AboS92dsInS4CjphgFGaEEuBZt3jbNdS", "name": "ATC_20DEC26_001.pdf", "url": "https://drive.google.com/file/d/1AboS92dsInS4CjphgFGaEEuBZt3jbNdS/view?usp=drivesdk"}, "driveEdited": null, "dt": "2026-12-20", "edits": 0, "f": {"b": {"a": "vijayawada", "g": "37BIAPS1280D1ZG", "n": "DHANALAKSHMI AGENCIES", "s": "ANDHRA PRADESH"}, "c": {"a": "MALLAVALLI", "g": "", "n": "ALCOWAVE ETHANOL", "s": "ANDHRA PRADESH"}, "dt": "2026-12-20", "dth": "VINAYAKA BROKERS", "inv": "ATC/20DEC26/001", "items": [{"bg": "450", "ds": "BROKENS", "hs": "1006", "qt": "267.50", "rt": "3021"}], "mt": "Road", "same": false, "vn": "AP 27 W 5269"}, "inv": "ATC/20DEC26/001", "party": "DHANALAKSHMI AGENCIES", "pending": false, "qtl": 267.5, "seq": 1, "updatedAt": 1797766537831, "vn": "AP 27 W 5269", "_id": "0001"}];

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.key !== KEY) return out_({ ok: false, error: 'bad key' });
  return out_({ ok: true, app: 'Anjana bills', time: new Date().toISOString() }); // also used to wake the server
}

function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  if (b.key !== KEY) return out_({ ok: false, error: 'bad key' });
  try {
    switch (b.action) {
      case 'load':  return out_(load_());
      case 'claim': return out_(claim_(b.rid));
      case 'bill':  return out_(saveBill_(b));
    }
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

function folder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  var f = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}

/* ---------- storage: one row per document (path | json | updated) ---------- */
function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(SHEET_NAME);
    var file = DriveApp.getFileById(ss.getId());
    folder_().addFile(file);
    try { DriveApp.getRootFolder().removeFile(file); } catch (e) {}
    var sh0 = ss.getSheets()[0];
    sh0.setName('docs');
    sh0.getRange(1, 1, 1, 3).setValues([['path', 'json', 'updated']]).setFontWeight('bold');
    sh0.setFrozenRows(1);
    var now = Date.now();
    var rows = SEED_PARTIES.map(function (p) {
      return ['parties/' + pid_(p.n), JSON.stringify({ n: p.n, a: p.a, s: p.s, g: p.g, at: now }), new Date()];
    });
    SEED_BILLS.forEach(function (b) {
      var id = b._id; delete b._id;
      rows.push(['bills/' + id, JSON.stringify(b), new Date()]);
    });
    if (rows.length) sh0.getRange(2, 1, rows.length, 3).setValues(rows);
    props.setProperty('SHEET_ID', ss.getId());
  }
  return ss.getSheetByName('docs');
}

function pid_(n) {
  return String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120) || 'x';
}

function rows_(sh) {
  var n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, 2).getValues();
}

function load_() {
  var docs = loadAll_(), parties = [], bills = [];
  docs.forEach(function (x) {
    if (x.path.indexOf('parties/') === 0) parties.push(x.data);
    else if (x.path.indexOf('bills/') === 0) { var d = x.data; d._id = x.path.slice(6); bills.push(d); }
  });
  bills.sort(function (a, b) { return (b.seq | 0) - (a.seq | 0); });
  return { ok: true, parties: parties, bills: bills.slice(0, 400) };
}

function loadAll_() {
  return rows_(sheet_()).map(function (r) {
    var d = null; try { d = JSON.parse(r[1]); } catch (e) {}
    return { path: String(r[0]), data: d };
  }).filter(function (x) { return x.path && x.data; });
}

function write_(path, data, merge) {
  path = String(path || '');
  if (!/^(bills|parties|settings)\/[A-Za-z0-9_-]{1,120}$/.test(path)) throw new Error('bad path');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = sheet_(), R = rows_(sh), at = -1;
    for (var i = 0; i < R.length; i++) if (String(R[i][0]) === path) { at = i; break; }
    var val = data || {};
    if (merge) {
      if (at < 0) throw new Error('not found');
      var old = {}; try { old = JSON.parse(R[at][1]) || {}; } catch (e) {}
      for (var k in val) old[k] = val[k];
      val = old;
    }
    var row = [path, JSON.stringify(val), new Date()];
    if (at < 0) sh.appendRow(row); else sh.getRange(at + 2, 1, 1, 3).setValues([row]);
    return val;
  } finally { lock.releaseLock(); }
}

/* ---------- invoice number: reserve the next free one ----------
 * rid = request id from the phone. Asking again with the same rid (reply lost on weak signal)
 * gives back the SAME number, so numbers are never skipped or used twice. */
function claim_(rid) {
  rid = String(rid || '').slice(0, 40);
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var sh = sheet_(), R = rows_(sh), max = 0, start = 1;
    for (var i = 0; i < R.length; i++) {
      var p = String(R[i][0]), d = {};
      try { d = JSON.parse(R[i][1]) || {}; } catch (e) {}
      if (p.indexOf('bills/') === 0) {
        if (rid && d.rid === rid && !d.inv) return { ok: true, seq: d.seq | 0, id: p.slice(6), again: true };
        if ((d.seq | 0) > max) max = d.seq | 0;
      }
      if (p === 'settings/firm') start = parseInt(d.start, 10) || 1;
    }
    var seq = Math.max(start, max + 1), id = ('000' + seq).slice(-4);
    sh.appendRow(['bills/' + id, JSON.stringify({ seq: seq, rid: rid, claimedAt: Date.now() }), new Date()]);
    return { ok: true, seq: seq, id: id };
  } finally { lock.releaseLock(); }
}

/* ---------- a finished bill: PDF into Drive + bill record + its parties ----------
 * Sent again after a lost reply? The PDF already in Drive under the same name is reused, not copied twice. */
function saveBill_(b) {
  var path = String(b.path || ''), rec = b.rec || {}, name = String(b.name || '');
  if (!/^bills\/\d{4}$/.test(path)) throw new Error('bad bill');
  var edited = (rec.edits | 0) > 0, old = null;
  var R = rows_(sheet_());
  for (var i = 0; i < R.length; i++) if (String(R[i][0]) === path) { try { old = JSON.parse(R[i][1]); } catch (e) {} break; }
  var have = old && (edited ? old.driveEdited : old.drive);
  var info = (have && have.name === name) ? have : null;
  if (!info && b.pdf) { var f = savePdf_(name, b.pdf); info = { id: f.id, url: f.url, name: f.name, at: Date.now() }; }
  if (edited) rec.driveEdited = info; else { rec.drive = info; if (old && old.driveEdited) rec.driveEdited = old.driveEdited; }
  if (old && old.drive && edited) rec.drive = old.drive;
  rec.pending = false; delete rec.waiting;
  var saved = write_(path, rec, false);
  (b.parties || []).forEach(function (P) {
    if (P && P.n) write_('parties/' + pid_(P.n), { n: String(P.n), a: String(P.a || ''), s: String(P.s || ''), g: String(P.g || ''), at: Date.now() }, false);
  });
  return { ok: true, rec: saved };
}

/* ---------- PDF into the Drive folder ---------- */
function savePdf_(name, b64) {
  name = String(name || 'bill.pdf').replace(/[^\w.-]+/g, '_');
  var blob = Utilities.newBlob(Utilities.base64Decode(String(b64 || '')), 'application/pdf', name);
  var f = folder_().createFile(blob);
  return { id: f.getId(), url: f.getUrl(), name: name };
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor to create the sheet and grant Drive access. */
function setup() {
  var sh = sheet_();
  Logger.log('Ready. Sheet rows: ' + (sh.getLastRow() - 1));
}
