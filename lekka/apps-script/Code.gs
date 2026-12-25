/**
 * Anjana Lekka helper, runs in the Hanuman Traders Google account (script.google.com).
 *  1. doPost: lets the app list and read our sale-bill PDFs in the "HT bills" Drive folder.
 *     Only a signed-in Anjana Lekka user gets an answer: the app sends its Firebase sign-in token,
 *     we ask Google whose token it is, and check that e-mail against ALLOWED.
 *  2. dailyBackup: every night copies all of Anjana Lekka's data into the "Anjana Lekka backups" Drive folder.
 *
 * Script properties (Project settings → Script properties):
 *   API_KEY        Firebase web API key (from config.js)
 *   PROJECT_ID     Firebase project id
 *   ALLOWED        comma-separated Gmail addresses that may use the app
 *   BILLS_FOLDER   Drive folder id of "HT bills"
 *   BACKUP_FOLDER  Drive folder id of "Anjana Lekka backups"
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
  const data = { app: 'Anjana Lekka', made: new Date().toISOString(), collections: {} };
  ['loads', 'money', 'goods', 'bills', 'accounts', 'log', 'meta', 'usage'].forEach((c) => { data.collections[c] = readCollection(c); });
  const folder = DriveApp.getFolderById(prop('BACKUP_FOLDER'));
  folder.createFile('Anjana Lekka backup ' + when + '.json', JSON.stringify(data, null, 1), 'application/json');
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
