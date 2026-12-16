/**
 * HT Lekka helper, runs in the Hanuman Traders Google account (script.google.com).
 *  1. doPost: lets the app list and read our sale-bill PDFs in the "HT bills" Drive folder.
 *     Only a signed-in HT Lekka user gets an answer: the app sends its Firebase sign-in token,
 *     we ask Google whose token it is, and check that e-mail against ALLOWED.
 *  2. dailyBackup: every night copies all of HT Lekka's data into the "HT Lekka backups" Drive folder.
 *
 * Script properties (Project settings → Script properties):
 *   API_KEY        Firebase web API key (from config.js)
 *   PROJECT_ID     Firebase project id
 *   ALLOWED        comma-separated Gmail addresses that may use the app
 *   BILLS_FOLDER   Drive folder id of "HT bills"
 *   BACKUP_FOLDER  Drive folder id of "HT Lekka backups"
 * Run setup() once to start the nightly backup.
 */
const P = PropertiesService.getScriptProperties();
const prop = (k) => P.getProperty(k) || '';
const auth = () => ({ Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': prop('PROJECT_ID') });
const out = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function whoIs(token) {
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(prop('API_KEY')), {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: token }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const u = (JSON.parse(r.getContentText()).users || [])[0];
  return u && u.emailVerified ? String(u.email).toLowerCase() : null;
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const email = whoIs(req.token);
    const allowed = prop('ALLOWED').toLowerCase().split(',').map((s) => s.trim());
    if (!email || allowed.indexOf(email) < 0) return out({ ok: false, error: 'not allowed' });
    const folder = DriveApp.getFolderById(prop('BILLS_FOLDER'));
    if (req.action === 'list') {
      const files = [];
      const it = folder.getFilesByType(MimeType.PDF);
      while (it.hasNext()) { const f = it.next(); files.push({ id: f.getId(), title: f.getName(), t: f.getLastUpdated().getTime() }); }
      files.sort((a, b) => b.t - a.t);
      return out({ ok: true, files: files.slice(0, 100).map((f) => ({ id: f.id, title: f.title })) });
    }
    if (req.action === 'pdf') {
      const f = DriveApp.getFileById(String(req.id));
      const inFolder = f.getParents(); let ok = false;
      while (inFolder.hasNext()) if (inFolder.next().getId() === folder.getId()) ok = true;
      if (!ok) return out({ ok: false, error: 'not a bill file' });
      return out({ ok: true, data: Utilities.base64Encode(f.getBlob().getBytes()) });
    }
    return out({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

/* ---------- nightly backup ---------- */
function plain(v) {
  if (v == null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; for (const k in f) o[k] = plain(f[k]); return o; }
  return null;
}
function readCollection(name) {
  const base = 'https://firestore.googleapis.com/v1/projects/' + prop('PROJECT_ID') + '/databases/(default)/documents/' + name + '?pageSize=300';
  const docs = {}; let page = '';
  do {
    const r = UrlFetchApp.fetch(base + (page ? '&pageToken=' + encodeURIComponent(page) : ''), { headers: auth() });
    const j = JSON.parse(r.getContentText());
    (j.documents || []).forEach((d) => { docs[d.name.split('/').pop()] = plain({ mapValue: { fields: d.fields || {} } }); });
    page = j.nextPageToken || '';
  } while (page);
  return docs;
}
function dailyBackup() {
  const when = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HHmm');
  const data = { app: 'HT Lekka', made: new Date().toISOString(), collections: {} };
  ['loads', 'money', 'goods', 'bills', 'accounts', 'log', 'meta'].forEach((c) => { data.collections[c] = readCollection(c); });
  const folder = DriveApp.getFolderById(prop('BACKUP_FOLDER'));
  folder.createFile('HT Lekka backup ' + when + '.json', JSON.stringify(data, null, 1), 'application/json');
  // bill photos: each one saved once as a .jpg in "photos"
  const pf = folder.getFoldersByName('photos').hasNext() ? folder.getFoldersByName('photos').next() : folder.createFolder('photos');
  const photos = readCollection('photos');
  Object.keys(photos).forEach((id) => {
    if (pf.getFilesByName(id + '.jpg').hasNext()) return;
    const b64 = String(photos[id].data || '').split(',')[1];
    if (b64) pf.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', id + '.jpg'));
  });
}
function setup() {
  ScriptApp.getProjectTriggers().forEach((t) => { if (t.getHandlerFunction() === 'dailyBackup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyBackup').timeBased().everyDays(1).atHour(23).inTimezone('Asia/Kolkata').create();
  dailyBackup();
}

/* ---------- one-time move from the Claude version ---------- */
// Reads HT-Lekka-backup-*.zip in BACKUP_FOLDER and creates every record and bill photo in Firestore.
// Safe to run again: a record that already exists is left as it is.
function value(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(value) } };
  const f = {}; Object.keys(v).forEach((k) => { if (v[k] !== undefined) f[k] = value(v[k]); }); return { mapValue: { fields: f } };
}
function createAll(writes) {
  const url = 'https://firestore.googleapis.com/v1/projects/' + prop('PROJECT_ID') + '/databases/(default)/documents:batchWrite';
  const root = 'projects/' + prop('PROJECT_ID') + '/databases/(default)/documents/';
  let made = 0, kept = 0;
  for (let i = 0; i < writes.length; i += 20) {
    const body = { writes: writes.slice(i, i + 20).map((w) => ({ update: { name: root + w.path, fields: value(w.data).mapValue.fields }, currentDocument: { exists: false } })) };
    const r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), headers: auth(), muteHttpExceptions: true });
    const j = JSON.parse(r.getContentText());
    if (r.getResponseCode() !== 200) throw new Error(r.getContentText());
    (j.status || []).forEach((s) => { if (!s.code) made++; else kept++; });
  }
  return { made: made, kept: kept };
}
function importFromBackup() {
  const folder = DriveApp.getFolderById(prop('BACKUP_FOLDER'));
  const it = folder.searchFiles("title contains 'HT-Lekka-backup-' and mimeType = 'application/zip'");
  if (!it.hasNext()) throw new Error('backup zip not found');
  const files = Utilities.unzip(it.next().getBlob());
  const writes = [];
  files.forEach((b) => {
    const name = b.getName();
    if (/HT-Lekka-data\.json$/.test(name)) {
      const D = JSON.parse(b.getDataAsString('UTF-8'));
      Object.keys(D).forEach((c) => Object.keys(D[c]).forEach((id) => writes.push({ path: c + '/' + id, data: D[c][id] })));
    } else if (/photos\/[0-9a-f]+\.jpg$/.test(name)) {
      const id = name.split('/').pop().replace('.jpg', '');
      writes.push({ path: 'photos/' + id, data: { data: 'data:image/jpeg;base64,' + Utilities.base64Encode(b.getBytes()), at: new Date().toISOString(), by: 'moved from Claude version' } });
    }
  });
  const r = createAll(writes);
  Logger.log('Records created: ' + r.made + ', already there: ' + r.kept + ', total in backup: ' + writes.length);
  return r;
}
