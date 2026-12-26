// Anjana Lekka – connection to Google: sign-in, the database (Firestore), bill photos,
// downloads and the sale bills in Drive.
// It hands one `api` object to startLekka() in app.js once the person is signed in.
import {
  initializeApp, getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut,
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, setDoc, updateDoc, getDoc, getDocFromServer, onSnapshot, runTransaction,
  initializeAppCheck, ReCaptchaEnterpriseProvider,
} from '../vendor/firebase.js';

const C = window.LEKKA_CONFIG || {};
const view = document.getElementById('view');
const say = (title, text, button) => {
  view.innerHTML = `<div class="gate card"><h1>Anjana Lekka</h1><h3>${title}</h3><p class="muted">${text}</p>${button ? `<button id="gatebtn">${button}</button>` : ''}</div>`;
  return document.getElementById('gatebtn');
};
const toast = (t) => { const e = document.getElementById('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => (e.style.display = 'none'), 3500); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!C.firebase || !C.firebase.apiKey) {
  say('Not set up yet', 'The Firebase settings are missing in config.js.');
  throw new Error('LEKKA_CONFIG.firebase missing');
}

const app = initializeApp(C.firebase);
// App Check: proves to Google that database requests come from our own site (invisible reCAPTCHA, Fraud Defense).
if (C.recaptchaKey) {
  try { initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(C.recaptchaKey), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); }
}
const auth = getAuth(app);
// Keeps a copy of the books on this phone, so it opens and saves without internet.
const fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }), ignoreUndefinedProperties: true });

/* ---------- database, same shape the app always used: db.doc(path) and db.collection(name) ---------- */
// A save is applied on this phone at once. If the server is slow to confirm we stop waiting
// after a few seconds; Firestore sends it by itself. The "no internet" note shows only when the
// phone really is offline; a slow connection (just opened, weak signal) gets a softer note,
// and a "Saved ✓" when the server confirms.
let slowNote = false, viewOnly = false;
const mayWrite = () => { if (viewOnly) throw new Error('this account can only view'); };
async function written(p) {
  p.catch((e) => toast('Could not save: ' + (e.code === 'permission-denied' ? 'not allowed' : e.message)));
  const ok = await Promise.race([p.then(() => true), sleep(6000).then(() => false)]);
  if (ok || slowNote) return;
  slowNote = true;
  toast(navigator.onLine ? 'Saved on this phone. Sending to the server (slow connection)…' : 'Saved on this phone. It will reach the server when the internet is back.');
  p.then(() => { slowNote = false; toast('Saved ✓ reached the server'); }, () => { slowNote = false; });
}
const touch = () => written(setDoc(doc(fs, 'meta/updated'), { at: new Date().toISOString() }));
const snapOf = (s) => ({ id: s.id, exists: s.exists(), data: () => s.data() });
const goneCopy = (no) => doc(fs, `loads/${no}-deleted-${Date.now().toString(36)}`);
const db = {
  doc(path) {
    const ref = doc(fs, path);
    return {
      id: ref.id, path,
      get: async () => snapOf(await getDoc(ref)),
      onSnapshot: (ok, bad) => onSnapshot(ref, (s) => ok(snapOf(s)), bad),
      set: async (data) => { mayWrite(); await written(setDoc(ref, data)); if (!path.startsWith('meta/')) await touch(); },
      // Adds to the document (made if it is not there yet); entries saved from another phone stay.
      merge: async (data) => { mayWrite(); await written(setDoc(ref, data, { merge: true })); await touch(); },
      update: async (data) => { mayWrite(); await written(updateDoc(ref, data)); await touch(); },
    };
  },
  collection(name) {
    return { onSnapshot: (ok, bad) => onSnapshot(collection(fs, name), ok, bad) };
  },
  // Change many documents together: all of them or none. fn(path, data) gives the new data, or null to leave that one.
  // Works on the server's latest copy, so an entry just changed on another phone is not overwritten. Needs internet.
  async rewrite(paths, fn) {
    mayWrite();
    if (!navigator.onLine) throw new Error('this change needs internet');
    const refs = paths.map((p) => doc(fs, p));
    // An entry still waiting on this phone would be sent later with its old text.
    if ((await Promise.all(refs.map((r) => getDoc(r)))).some((s) => s.metadata.hasPendingWrites)) throw new Error('earlier entries are still going to the server. Try again in a minute');
    await runTransaction(fs, async (tx) => {
      const S = await Promise.all(refs.map((r) => tx.get(r)));
      S.forEach((s, i) => { const v = s.exists() && fn(paths[i], s.data()); if (v) tx.set(refs[i], v); });
    });
    await touch();
  },
  // A deleted trip can give its number to a new one. The deleted trip is first copied to loads/<no>-deleted-<time>, so nothing is lost.
  // (A trip marked renumberedTo is only the empty place of a trip that now has another number: no copy needed.)
  // New trip: the database picks the number, so two phones saving at once never get the same trip #.
  async newTrip(L, start) {
    mayWrite();
    let no = start;
    try {
      no = await runTransaction(fs, async (tx) => {
        for (let k = start; k < start + 50; k++) {
          const ref = doc(fs, 'loads/' + k);
          const s = await tx.get(ref), old = s.exists() ? s.data() : null;
          if (old && !old.removed) continue;
          if (old && !old.renumberedTo) tx.set(goneCopy(k), old);
          tx.set(ref, { ...L, no: k }); return k;
        }
        throw new Error('no free trip number');
      });
    } catch (e) {
      if (navigator.onLine) throw e;
      const s = await getDoc(doc(fs, 'loads/' + no)).catch(() => null), old = s && s.exists() ? s.data() : null;
      if (old && old.removed && !old.renumberedTo) await written(setDoc(goneCopy(no), old));
      await written(setDoc(doc(fs, 'loads/' + no), { ...L, no })); // offline: next number on this phone
    }
    L.no = no; await touch(); return no;
  },
};

/* ---------- bill photos: kept in the database (photos/<id>), shrunk to about 300 KB ---------- */
function shrink(file, maxSide = 1600, quality = 0.72) {
  return new Promise((ok, bad) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); bad(new Error('That file is not a photo')); };
    img.src = url;
  });
}
const photos = {
  async upload(file) {
    mayWrite();
    let data = await shrink(file);
    if (data.length > 900000) data = await shrink(file, 1200, 0.6);
    const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await written(setDoc(doc(fs, 'photos/' + id), { data, at: new Date().toISOString(), by: auth.currentUser.email }));
    return { id };
  },
  async url(id) { const s = await getDoc(doc(fs, 'photos/' + id)); if (!s.exists()) throw new Error('photo not found'); return s.data().data; },
};

/* ---------- page opens, for every account (Saketh, 25 Dec 2026): only which page and how many times ---------- */
// One small document per account, month and device: usage/<yyyy-mm>_<uid>_<device> = { who, month, pages: { parties: 4 } }.
// The running count is kept on the device and the whole of it is sent, so nothing has to be read first.
const usage = {
  count(page) { this.add(page, 'lekka-opens-', ''); },
  // How many times the app was opened each day: usage/<yyyy-mm>_<uid>_<device>_days = { who, month, pages: { 26: 3 } }, by day of the month.
  // Coming back after a minute away counts as opening it again; a refresh or a quick look at another app does not.
  opened() {
    try { if (Date.now() - Number(localStorage.getItem('lekka-seen') || 0) > 60000) this.add(String(new Date().getDate()), 'lekka-days-', '_days'); } catch (e) { /* not counted */ }
    this.seen();
  },
  seen() { try { localStorage.setItem('lekka-seen', Date.now()); } catch (e) { /* not counted */ } },
  // Every tap (Saketh, 26 Dec 2026): 'yyyy-mm-dd hh:mm:ss|page|what was tapped|which party, trip or choice'. Never what is typed.
  // Taps wait in memory and are sent together, at most every 20 seconds and when the app is left, so a tap costs nothing.
  // One document per account, device and day: usage/<yyyy-mm>_<uid>_<device>_taps_<dd> = { who, month, pages: { taps: [...] } }.
  taps: [],
  tap(line) {
    const d = new Date(), z = (v) => String(v).padStart(2, '0');
    this.taps.push(`${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}|${line}`);
    this.sending = this.sending || setTimeout(() => this.send(), 20000);
  },
  send() {
    clearTimeout(this.sending); this.sending = null; const u = auth.currentUser; if (!this.taps.length || !u) return;
    try {
      const day = this.taps[0].slice(0, 10), fresh = this.taps.filter((t) => t.startsWith(day)), key = 'lekka-taps-' + u.uid;
      this.taps = this.taps.filter((t) => !t.startsWith(day)); // after midnight: the new day's taps go in their own document
      let c = JSON.parse(localStorage.getItem(key) || 'null'); // read again each time: two open tabs add to the same list
      if (!c || c.day !== day) c = { day, dev: (c && c.dev) || Math.random().toString(36).slice(2, 10), taps: [] };
      c.taps = c.taps.concat(fresh).slice(-4000); // far below the 1 MB a document can hold
      try { localStorage.setItem(key, JSON.stringify(c)); } catch (e) { /* storage full: still sent */ }
      setDoc(doc(fs, `usage/${day.slice(0, 7)}_${u.uid}_${c.dev}_taps_${day.slice(8)}`), { who: u.email, month: day.slice(0, 7), pages: { taps: c.taps } }).catch(() => {});
      if (this.taps.length) this.send();
    } catch (e) { /* never in the way of the books */ }
  },
  timers: {},
  add(name, store, end) {
    try {
      const u = auth.currentUser, d = new Date(), month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, key = store + u.uid;
      let c = JSON.parse(localStorage.getItem(key) || 'null');
      if (!c || c.month !== month) c = { month, dev: (c && c.dev) || Math.random().toString(36).slice(2, 10), pages: {} };
      c.pages[name] = (c.pages[name] || 0) + 1; localStorage.setItem(key, JSON.stringify(c));
      clearTimeout(this.timers[store]); // quick taps are saved together
      this.timers[store] = setTimeout(() => setDoc(doc(fs, `usage/${month}_${u.uid}_${c.dev}${end}`), { who: u.email, month, pages: c.pages }).catch(() => {}), 1500);
    } catch (e) { /* counting must never get in the way of the books */ }
  },
};

/* ---------- downloads (statement PDF, backup, stock register) ---------- */
const downloads = {
  async save({ filename, data }) {
    // Phones (iPhone): open the share sheet with the real file, so the PDF is saved or sent as a file
    // and never opened as a blob: page (Safari prints that address on the page when shared from there).
    const mobile = matchMedia('(pointer: coarse)').matches;
    if (mobile && navigator.canShare) {
      const file = new File([data], filename, { type: data.type || 'application/octet-stream' });
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: filename }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
    }
    const url = URL.createObjectURL(data), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },
};

/* ---------- our sale bills in Drive (HT bills folder), read through our own Apps Script ---------- */
// Sale bills made in the Anjana Bills app (atc/): read only, from that app's own server.
const anjanaBills = C.anjanaBills ? async () => {
  const r = await fetch(C.anjanaBills.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ key: C.anjanaBills.key, action: 'load' }) });
  const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Bill app error'); return { bills: j.bills || [], parties: j.parties || [] };
} : null;
let drive = null;
if (C.driveScript) {
  const call = async (body) => {
    const token = await auth.currentUser.getIdToken();
    // text/plain keeps the browser from a CORS pre-check that Apps Script can't answer
    const r = await fetch(C.driveScript, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...body, token }) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Drive script error'); return j;
  };
  let pdfjs = null;
  drive = {
    list: async () => (await call({ action: 'list' })).files, // [{id, title}] newest first
    async text(id) {
      const { data } = await call({ action: 'pdf', id });
      if (!pdfjs) { pdfjs = await import('../vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href; }
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      const pdf = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
      let text = '';
      for (let i = 1; i <= pdf.numPages; i++) text += (await (await pdf.getPage(i)).getTextContent()).items.map((t) => t.str).join(' ') + '\n';
      return text;
    },
  };
}

/* ---------- sign-in ---------- */
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });
async function signIn() {
  try { await signInWithPopup(auth, provider); }
  catch (e) {
    if (e.code === 'auth/popup-blocked') toast('Allow pop-ups for this page, then tap Sign in again.');
    else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('Sign-in failed: ' + e.code);
  }
}
// Is this account view only? The database rules say so: only a view-only account may read role/viewer (the document need not exist).
// So no e-mail address is needed in this public code. The answer is remembered for opening without internet.
async function isViewOnly(user) {
  const key = 'lekka-viewonly';
  try { await getDocFromServer(doc(fs, 'role/viewer')); localStorage.setItem(key, user.uid); return true; }
  catch (e) {
    if (e.code !== 'permission-denied') return localStorage.getItem(key) === user.uid;
    if (localStorage.getItem(key) === user.uid) localStorage.removeItem(key);
    return false;
  }
}
let started = false;
const listeners = new Set();
addEventListener('online', () => listeners.forEach((f) => f())); addEventListener('offline', () => listeners.forEach((f) => f()));

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    if (started) return location.reload();
    const b = say('Sign in', 'Only the family business Google accounts can open these books.', 'Sign in with Google');
    b.onclick = signIn; return;
  }
  if (started) return;
  // The database itself decides who may read. A wrong account gets "permission-denied" here.
  const role = isViewOnly(user); // asked together with the check below, so opening is not slower
  try { await getDocFromServer(doc(fs, 'meta/updated')); }
  catch (e) {
    if (e.code === 'permission-denied') {
      const b = say('This account is not allowed', `${user.email} cannot open Anjana Lekka. Sign out and use the business Google account.`, 'Sign out');
      b.onclick = () => signOut(auth); return;
    }
    // offline: carry on with the copy on this phone
  }
  viewOnly = await role;
  if (started) return;
  started = true;
  document.documentElement.classList.remove('locked');
  view.innerHTML = '<div class="card"><p class="muted">Opening your books…</p></div>';
  usage.opened();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') usage.opened(); else { usage.seen(); usage.send(); } });
  window.startLekka({
    db, photos, downloads, viewOnly, usage, drive: viewOnly ? null : drive, anjanaBills: viewOnly ? null : anjanaBills, email: user.email,
    online: () => navigator.onLine,
    onStatus: (f) => listeners.add(f),
    signOut: () => signOut(auth),
  });
});
