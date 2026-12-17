// HT Lekka – connection to Google: sign-in, the database (Firestore), bill photos,
// bill-photo reading (Gemini), downloads and the sale bills in Drive.
// It hands one `api` object to startLekka() in app.js once the person is signed in.
import {
  initializeApp, getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut,
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, setDoc, updateDoc, getDoc, getDocFromServer, onSnapshot, runTransaction,
  connectAuthEmulator, connectFirestoreEmulator, signInWithCredential,
  getAI, getGenerativeModel, GoogleAIBackend, initializeAppCheck, ReCaptchaEnterpriseProvider,
} from '../vendor/firebase.js';

const C = window.LEKKA_CONFIG || {};
const view = document.getElementById('view');
const say = (title, text, button) => {
  view.innerHTML = `<div class="gate card"><h1>HT Lekka</h1><h3>${title}</h3><p class="muted">${text}</p>${button ? `<button id="gatebtn">${button}</button>` : ''}</div>`;
  return document.getElementById('gatebtn');
};
const toast = (t) => { const e = document.getElementById('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => (e.style.display = 'none'), 3500); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!C.firebase || !C.firebase.apiKey) {
  say('Not set up yet', 'The Firebase settings are missing in config.js.');
  throw new Error('LEKKA_CONFIG.firebase missing');
}

const app = initializeApp(C.firebase);
// App Check: proves to Google that Gemini requests come from our own site (invisible reCAPTCHA, Fraud Defense).
if (C.recaptchaKey && !C.emulator) {
  try { initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(C.recaptchaKey), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); }
}
const auth = getAuth(app);
// Keeps a copy of the books on this phone, so it opens and saves without internet.
const fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }), ignoreUndefinedProperties: true });

if (C.emulator) { // testing on a computer only, never on the live site
  connectAuthEmulator(auth, 'http://127.0.0.1:9099'); connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  if (C.testEmail) signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: C.testEmail, email: C.testEmail, email_verified: true })));
}

/* ---------- database, same shape the app always used: db.doc(path) and db.collection(name) ---------- */
// A save is applied on this phone at once. If the internet is slow or off we stop waiting
// after a few seconds; Firestore sends it by itself when the connection is back.
async function written(p) {
  p.catch((e) => toast('Could not save: ' + (e.code === 'permission-denied' ? 'not allowed' : e.message)));
  const ok = await Promise.race([p.then(() => true), sleep(4000).then(() => false)]);
  if (!ok) toast('Saved on this phone. It will reach the server when the internet is back.');
}
const touch = () => written(setDoc(doc(fs, 'meta/updated'), { at: new Date().toISOString() }));
const snapOf = (s) => ({ id: s.id, exists: s.exists(), data: () => s.data() });
const db = {
  doc(path) {
    const ref = doc(fs, path);
    return {
      id: ref.id, path,
      get: async () => snapOf(await getDoc(ref)),
      onSnapshot: (ok, bad) => onSnapshot(ref, (s) => ok(snapOf(s)), bad),
      set: async (data) => { await written(setDoc(ref, data)); if (!path.startsWith('meta/')) await touch(); },
      update: async (data) => { await written(updateDoc(ref, data)); await touch(); },
    };
  },
  collection(name) {
    return { onSnapshot: (ok, bad) => onSnapshot(collection(fs, name), ok, bad) };
  },
  // New trip: the database picks the number, so two phones saving at once never get the same trip #.
  async newTrip(L, start) {
    let no = start;
    try {
      no = await runTransaction(fs, async (tx) => {
        for (let k = start; k < start + 50; k++) {
          const ref = doc(fs, 'loads/' + k);
          if (!(await tx.get(ref)).exists()) { tx.set(ref, { ...L, no: k }); return k; }
        }
        throw new Error('no free trip number');
      });
    } catch (e) {
      if (navigator.onLine) throw e;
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
    let data = await shrink(file);
    if (data.length > 900000) data = await shrink(file, 1200, 0.6);
    const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await written(setDoc(doc(fs, 'photos/' + id), { data, at: new Date().toISOString(), by: auth.currentUser.email }));
    return { id };
  },
  async url(id) { const s = await getDoc(doc(fs, 'photos/' + id)); if (!s.exists()) throw new Error('photo not found'); return s.data().data; },
};

/* ---------- reading bill photos with Gemini (free tier, through Firebase AI Logic) ---------- */
let ai = null;
if (C.aiModel) {
  const model = getGenerativeModel(getAI(app, { backend: new GoogleAIBackend() }), { model: C.aiModel, generationConfig: { responseMimeType: 'application/json', temperature: 0 } });
  ai = {
    limits: async () => ({ images: true }),
    async json(prompt, opt = {}) {
      const parts = [prompt];
      for (const f of opt.images || []) parts.push({ inlineData: { mimeType: 'image/jpeg', data: (await shrink(f, 2000, 0.85)).split(',')[1] } });
      try {
        const r = await model.generateContent(parts);
        return JSON.parse(r.response.text().replace(/^```(json)?|```$/g, '').trim());
      } catch (e) {
        if (/429|quota|RESOURCE_EXHAUSTED/i.test(String(e.message))) throw { code: 'rate_limited', message: 'Busy, try again in a minute.' };
        throw { message: 'Could not read the photo (' + (e.message || 'error') + ')' };
      }
    },
  };
}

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
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await signInWithRedirect(auth, provider);
    else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('Sign-in failed: ' + e.code);
  }
}
getRedirectResult(auth).catch(() => {});
let started = false;
const listeners = new Set();
addEventListener('online', () => listeners.forEach((f) => f())); addEventListener('offline', () => listeners.forEach((f) => f()));

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    if (started) return location.reload();
    const b = say('Sign in', 'Only the Hanuman Traders Google accounts can open these books.', 'Sign in with Google');
    b.onclick = signIn; return;
  }
  if (started) return;
  // The database itself decides who may read. A wrong account gets "permission-denied" here.
  try { await getDocFromServer(doc(fs, 'meta/updated')); }
  catch (e) {
    if (e.code === 'permission-denied') {
      const b = say('This account is not allowed', `${user.email} cannot open HT Lekka. Sign out and use the Hanuman Traders account.`, 'Sign out');
      b.onclick = () => signOut(auth); return;
    }
    // offline: carry on with the copy on this phone
  }
  started = true;
  document.documentElement.classList.remove('locked');
  view.innerHTML = '<div class="card"><p class="muted">Opening your books…</p></div>';
  window.startLekka({
    db, ai, photos, downloads, drive, email: user.email,
    online: () => navigator.onLine,
    onStatus: (f) => listeners.add(f),
    signOut: () => signOut(auth),
  });
});
