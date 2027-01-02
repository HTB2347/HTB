// Anjana Lekka – screens and actions. Runs after the sign-in in backend.js hands over `api`.
function startLekka(api) {
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = HTC.n;
const inr = (v) => (n(v) < 0 ? '−₹' : '₹') + Math.abs(Math.round(n(v))).toLocaleString('en-IN');
const num = (v) => Math.round(n(v)).toLocaleString('en-IN');
const pad = (x) => String(x).padStart(2, '0');
const now = new Date();
const TODAY = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;
const toIso = (d) => { const [a, b, c] = String(d || '').split('-'); return c ? `${c}-${b}-${a}` : ''; };
const fromIso = (d) => { const [a, b, c] = String(d || '').split('-'); return c ? `${c}-${b}-${a}` : ''; };
const ITEMS = ['Nukalu', 'Chiru', 'Laavu nukalu', 'Big beyyam'];
$('#today').textContent = TODAY;
$('#refreshbtn').onclick = (e) => { const b = e.currentTarget; b.classList.add('spin'); b.disabled = true; setTimeout(() => location.reload(), 150); };
// Time this version of the app was released. Change it with every app update, so "Last updated" covers app changes too.
const APP_RELEASED = '2027-01-02T15:30:00Z';
// The day the business started (as Hanuman Traders; Anjana Trading Company from 20 Dec 2026) (first lorry, first bill). Shown once, on the Home card.
const STARTED = '20 Nov 2026';
let lastData = '';
function showUpd(at) { if (at) lastData = at; const t = new Date(Math.max(new Date(lastData).getTime() || 0, new Date(APP_RELEASED).getTime())); if (isNaN(t)) return; $('#lastupd').textContent = `Last updated: ${pad(t.getDate())}-${pad(t.getMonth() + 1)}-${t.getFullYear()} ${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`; }

let lastTab = '';
const waitW = (L) => (L.sales || []).some((x) => !n(x.kg));
// Any weight still to come: sold, bought or loaded from our godown.
const noKg = (L) => (L.sales || []).concat(L.purchases || [], L.gd_load || []).some((x) => !n(x.kg));
// "12 trips · 3 godown entries": stock moved in or out of our godown is listed with the trips but not counted as one.
const plural = (k, one, many) => `${k} ${k === 1 ? one : many}`;
const tripsTxt = (Ls) => { const t = Ls.filter(HTC.isTrip).length, g = Ls.length - t; return [t || !g ? plural(t, 'trip', 'trips') : '', g ? plural(g, 'godown entry', 'godown entries') : ''].filter(Boolean).join(' · '); };
function tripRow(L, br) {
  const c = HTC.loadCalc(L, br); const wp = noKg(L);
  const party = (L.sales || []).map((x) => x.acc.replace(/ Brokers$/, '') + saleTxt(x, ' · ')).join(' + ') || (HTC.inward(L) ? L.purchases.map((x) => x.acc).join(' + ') + ' → Godown' : 'No sale line'), home = HTC.inward(L) && !L.gd_back; // home = only brought to the godown, no profit or loss
  const bills = (L.sale_bills || []).map((b) => String(b.no).split('/').pop()).join(', '); // ATC/23DEC26/001 shows as 001 here
  return `<button class="rowbtn trow2" data-act="openload" data-no="${esc(L.no)}"><span class="tno"><small>${HTC.isTrip(L) ? 'TRIP' : 'GDN'}</small>${esc(tNo(L.no))}</span><span class="sp"><b class="one">${esc(party)}</b><span class="muted one">${fTag(HTC.firmOfLoad(L), L.date)}${esc(L.date)} · ${esc(vehFmt(L.lorry) || 'vehicle pending')} · ${esc(L.item)} · ${wp ? 'weight to come' : num(HTC.inward(L) ? c.pk + c.gk : c.sk) + ' kg'}</span></span>${wp ? '<span class="n"><span class="cr2">Weight<br>pending</span></span>' : `<span class="n">${home ? '<span class="muted">In<br>godown</span>' : `<b class="${c.profit < 0 ? 'dr' : 'bdr'}">${inr(c.profit)}</b>`}${bills ? `<span class="muted sm">Bill ${esc(bills)}</span>` : ''}</span>`}</button>`;
}
function viewDashPage() {
  const br = brokerRates(); let sv = 0, pv = 0, m = 0, k = 0, b = 0;
  for (const L of Object.values(D.loads)) { if (waitW(L)) continue; const c = HTC.loadCalc(L, br); sv += c.sv; pv += c.buy; m += c.margin; k += c.kirayi; b += c.brok; }
  const gv = HTC.godownStock(D.loads, GD).reduce((t, s) => t + s.value, 0);
  return `<h2 style="margin-bottom:10px">Dashboard</h2>
    <div class="card sumrow">${[['Sales', inr(sv), ''], ['Purchases', inr(pv), ''], ...(gv ? [['Lying in godown', inr(gv), '']] : []), ['Gross margin', inr(m), m < 0 ? 'dr' : 'okc'], ['Kirayi', inr(k), ''], ['Brokerage', inr(b), ''], ...(gdSpent() ? [['Godown expenses', inr(gdSpent()), '']] : [])].map(([l, v, cls]) => `<div><span class="muted">${l}</span><b class="${cls}">${v}</b></div>`).join('')}</div>` + viewDash();
}
/* ---------- Two firms: Hanuman Traders (old books) and Anjana Trading Company (Saketh's own GSTIN) ---------- */
const FNAME = { A: 'Anjana Trading Company', H: 'Hanuman Traders' }, FSHORT = { A: 'Anjana', H: 'Hanuman' };
const isoFrom = HTC.dkey(HTC.ANJANA_FROM), newDays = (d) => !HTC.oneFirm && HTC.dkey(d) >= isoFrom;
// Small tag on lists: every Anjana entry, and Hanuman entries dated after Anjana started (old dues). Older ones are plainly Hanuman.
const fTag = (f, date) => (HTC.oneFirm || (f === 'H' && !newDays(date)) ? '' : `<i class="ftag ${f === 'A' ? 'fa' : 'fh'}">${FSHORT[f]}</i>`);
const firmSeg = (cur, act, names = FNAME) => `<div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:0;max-width:420px">${['A', 'H'].map((f) => `<button type="button" class="${cur === f ? 'on' : ''}" data-act="${act}" data-v="${f}">${names[f]}</button>`).join('')}</div>`;
const gstWarn = (f, date) => (f === 'A' && date && HTC.dkey(date) < HTC.dkey(HTC.GST_FROM) ? `<p class="cr2" style="margin:6px 0 0;font-size:14px;text-align:left">Your GST starts on ${HTC.GST_FROM}. This date is earlier, so check with your CA.</p>` : '');
// Balance of one party (and, behind a broker, one of its parties: key) in one firm. + they owe us, − we owe them.
const firmBal = (acc, f, key = '', data = D) => ((HTC.ledgers(data)[acc] || {}).rows || []).filter((e) => e.firm === f && (!key || ST.secKey(acc, data, e) === key)).reduce((t, e) => t + e.karchu - e.jama, 0);
const balTxt = (b) => (b > 0.5 ? `they owe us ${inr(b)}` : b < -0.5 ? `we owe them ${inr(-b)}` : 'Nil');
// A payment from Anjana's first day goes to Hanuman only when it clears an old Hanuman due: we pay a party we owed there,
// or receive from a party that owed us there, and Anjana has no such due. Always shown on the form, one tap to change.
function guessFirm(date, type, acc, key, data = D) {
  if (!newDays(date)) return HTC.firmOf(date);
  const clears = (b) => (type === 'Paid' ? b < -0.5 : b > 0.5);
  return acc && clears(firmBal(acc, 'H', key, data)) && !clears(firmBal(acc, 'A', key, data)) ? 'H' : 'A';
}
// Payments from Anjana's first day that were saved without choosing a firm, for a party with old Hanuman entries.
const unsureMoney = () => { if (HTC.oneFirm) return []; const old = new Set(); for (const x of Object.values(HTC.ledgers(D))) if (x.rows.some((e) => e.firm === 'H')) old.add(x.acc);
  return Object.entries(D.money).filter(([, m]) => (m.type === 'Paid' || m.type === 'Received') && !m.firm && newDays(m.date) && old.has(m.acc)); };
// Profit: one firm's numbers, by the firm of each trip, payment and bill (HTC.firmOf…). It opens on Anjana; the old Hanuman
// figures are behind a small link. Every tile opens its list below.
let adFirm = HTC.oneFirm ? 'H' : 'A', adSec = 'trips';
function viewFirmDash() {
  if (lastTab !== 'dash') adFirm = HTC.oneFirm ? 'H' : 'A';
  const isF = (f) => f === adFirm;
  const br = brokerRates();
  const loads = loadsSorted().filter((L) => isF(HTC.firmOfLoad(L))).reverse();
  let sv = 0, pv = 0, mg = 0, kr = 0, bk = 0, pf = 0, sk = 0, pk = 0, wait = 0, gv = 0;
  for (const L of loads) { const c = HTC.loadCalc(L, br); sk += c.sk; pk += c.pk; if (waitW(L)) { wait++; continue; } sv += c.sv; pv += c.buy; gv += c.gdIn - c.gdOut; mg += c.margin; kr += c.kirayi; bk += c.brok; pf += c.profit; }
  const gx = gdSpent(isF); pf -= gx;
  const sales = [], buys = [];
  for (const L of loads) { for (const x of L.sales || []) sales.push({ L, x }); for (const x of L.purchases || []) buys.push({ L, x }); }
  const pbills = Object.entries(D.bills).filter(([, b]) => isF(HTC.firmOfBill(b, D))).sort((a, b) => HTC.dkey(b[1].date).localeCompare(HTC.dkey(a[1].date)));
  const pba = pbills.reduce((t, [, b]) => t + n(b.amount), 0), pbq = pbills.reduce((t, [, b]) => t + n(b.qtl), 0);
  const bvq = buys.reduce((t, { x }) => t + n(x.kg) / 100, 0), bva = buys.reduce((t, { x }) => t + HTC.lineValue(x), 0);
  const noSb = loads.filter((L) => !(L.sale_bills || []).length && !HTC.inward(L)).length, sbills = []; for (const L of loads) for (const b of L.sale_bills || []) sbills.push({ L, b });
  const money = Object.values(D.money).filter((m) => (m.type === 'Paid' || m.type === 'Received') && !HTC.isOld(m) && isF(HTC.firmOf(m.date, m.firm))).sort((a, b) => HTC.dkey(b.date).localeCompare(HTC.dkey(a.date)));
  const paid = money.filter((m) => m.type === 'Paid'), recd = money.filter((m) => m.type === 'Received');
  const sum = (a) => a.reduce((t, m) => t + n(m.amount), 0);
  const bal = [];
  for (const x of Object.values(HTC.ledgers(D))) { let b = 0, c = 0; for (const e of x.rows) if (isF(e.firm)) { b += e.karchu - e.jama; c++; } if (c) bal.push({ acc: x.acc, b, c }); }
  const owe = bal.filter((x) => x.b > 0.5).sort((a, b) => b.b - a.b), owed = bal.filter((x) => x.b < -0.5).sort((a, b) => a.b - b.b);
  const veh = [...new Set(loads.map((L) => L.lorry).filter(Boolean))];
  const T = [
    ['trips', 'Trips', loads.filter(HTC.isTrip).length, [wait ? `${wait} waiting for weight` : `${num(sk)} kg sold`, loads.every(HTC.isTrip) ? '' : plural(loads.filter((L) => !HTC.isTrip(L)).length, 'godown entry', 'godown entries')].filter(Boolean).join(' · ')],
    ['sales', 'Sales', inr(sv), `${sales.length} sale lines · ${num(sk)} kg`],
    ['buys', 'Purchases', inr(pv), `${buys.length} purchase lines · ${num(pk)} kg${gv > 0.5 ? ` · ${inr(gv)} in godown` : ''}`],
    ['profit', 'Profit', inr(pf), `margin ${inr(mg)} · kirayi ${inr(kr)} · brokerage ${inr(bk)}${gx ? ` · godown ${inr(gx)}` : ''}`],
    ['pbills', 'Purchase bills', pbills.length, `${(Math.round(pbq * 100) / 100).toLocaleString('en-IN')} q · ${inr(pba)}`],
    ['need', 'Bills still to come', inr(Math.max(bva - pba, 0)), `${(Math.round(Math.max(bvq - pbq, 0) * 100) / 100).toLocaleString('en-IN')} q bought, not billed`],
    ['sbills', 'Sale bills', sbills.length, adFirm === 'A' ? [sbills.length ? inr(sbills.reduce((t, x) => t + n(x.b.amount), 0)) : '', noSb ? `${plural(noSb, 'load', 'loads')} without our bill` : 'every load sold has our bill'].filter(Boolean).join(' · ') : 'bills we gave'],
    ['paid', 'Paid (Karchu)', inr(sum(paid)), `${paid.length} payments`],
    ['recd', 'Received (Jama)', inr(sum(recd)), `${recd.length} receipts`],
    ['owe', 'Parties owe us', inr(owe.reduce((t, x) => t + x.b, 0)), `${owe.length} parties`],
    ['owed', 'We owe parties', inr(-owed.reduce((t, x) => t + x.b, 0)), `${owed.length} parties`],
    ['veh', 'Vehicles', veh.length, 'different lorries'],
  ];
  const tiles = `<div class="fdgrid">${T.map(([k, l, v, sub]) => `<button class="fdt${adSec === k ? ' on' : ''}" data-act="adsec" data-v="${k}"><span class="muted">${l}</span><b>${v}</b><span class="sm muted">${esc(sub)}</span></button>`).join('')}</div>`;
  const r = (left, sub, right, act = '') => `<button class="rowbtn" ${act}><span class="sp"><b class="one">${esc(left)}</b><span class="muted one">${esc(sub)}</span></span><span class="n"><b>${right}</b></span></button>`;
  const pa = (a) => `data-act="adparty" data-a="${esc(a)}"`;
  const none = '<p class="muted" style="padding:8px">Nothing here yet.</p>';
  let list = '', check = '';
  if (adSec === 'trips' || adSec === 'profit') list = loads.map((L) => tripRow(L, br)).join('');
  else if (adSec === 'sales') list = sales.map(({ L, x }) => r(x.acc + saleTxt(x, ' · '), `${L.date} · ${tRef(L.no)} · ${vehFmt(L.lorry) || ''} · ${num(n(x.kg))} kg @ ${n(x.rate)}${extraAdd(x)}`, inr(HTC.lineValue(x)), `data-act="openload" data-no="${esc(L.no)}"`)).join('');
  else if (adSec === 'buys') list = buys.map(({ L, x }) => r(x.acc, `${x.date || L.date} · ${tRef(L.no)} · ${vehFmt(L.lorry) || ''} · ${num(n(x.kg))} kg @ ${n(x.rate)}${extraAdd(x, true)}`, inr(HTC.lineValue(x)), `data-act="openload" data-no="${esc(L.no)}"`)).join('');
  else if (adSec === 'pbills') list = pbills.map(([id, b]) => r(billParty(b) || b.supplier || '', `${b.date} · Bill ${b.no || ''} · ${n(b.qtl)} q`, inr(n(b.amount)), `data-act="editbill" data-id="${esc(id)}"`)).join('');
  else if (adSec === 'need') { const by = {}; for (const { x } of buys) { by[x.acc] = by[x.acc] || [0, 0]; by[x.acc][0] += HTC.lineValue(x); } for (const [, b] of pbills) { const a = billParty(b); if (a) { by[a] = by[a] || [0, 0]; by[a][1] += n(b.amount); } } list = Object.entries(by).filter(([, v]) => Math.round(v[0] - v[1])).sort((a, b) => (b[1][0] - b[1][1]) - (a[1][0] - a[1][1])).map(([a, v]) => r(a, `bought ${inr(v[0])} · billed ${inr(v[1])}`, inr(v[0] - v[1]), pa(a))).join(''); }
  else if (adSec === 'sbills') list = sbills.map(({ L, b }) => r(`Bill ${b.no}`, `${L.date} · ${tRef(L.no)} · ${(L.sales || []).map((x) => x.acc).join(', ')}`, b.amount ? inr(n(b.amount)) : '', `data-act="openload" data-no="${esc(L.no)}"`)).join('');
  else if (adSec === 'paid' || adSec === 'recd') list = (adSec === 'paid' ? paid : recd).map((m) => r(m.acc, `${m.date} · ${m.part || ''}${m.note ? ' · ' + m.note : ''} · ${PMODE[modeOf(m)]}`, inr(n(m.amount)), pa(m.acc))).join('');
  else if (adSec === 'owe' || adSec === 'owed') list = (adSec === 'owe' ? owe : owed).map((x) => r(x.acc, `${x.c} entries in this firm`, inr(Math.abs(x.b)), pa(x.acc))).join('');
  else if (adSec === 'veh') list = veh.map((v) => { const ls = loads.filter((L) => L.lorry === v); return r(vehFmt(v), `${tripsTxt(ls)} · last ${ls[0].date}`, num(ls.reduce((t, L) => t + HTC.loadCalc(L, br).sk, 0)) + ' kg'); }).join('');
  if (!HTC.oneFirm && adFirm !== 'H') { // payments whose firm was only taken from the date
    const un = unsureMoney(); if (un.length) check = `<div class="card list rows"><p class="cr2" style="padding:8px 8px 0;margin:0;text-align:left"><b>Check ${un.length} payment${un.length === 1 ? '' : 's'}</b></p><p class="muted" style="padding:0 8px;margin:2px 0 4px">Counted under Anjana by date. If it was for an old Hanuman due, tap it and choose Hanuman.</p>${un.map(([id, m]) => r(m.acc, `${m.date} · ${m.type === 'Paid' ? 'Karchu' : 'Jama'}${m.note ? ' · ' + m.note : ''}`, inr(n(m.amount)), `data-act="payedit" data-id="${esc(id)}"`)).join('')}</div>`; }
  const other = HTC.oneFirm ? '' : `<button type="button" class="linkbtn" data-act="adfirm" data-v="${adFirm === 'A' ? 'H' : 'A'}">${adFirm === 'A' ? 'Old Hanuman figures ›' : '‹ Back to Anjana'}</button>`;
  const lbl = (T.find((t) => t[0] === adSec) || [])[1] || '';
  return `<div class="proft"><div><h2>${adFirm === 'H' && !HTC.oneFirm ? 'Hanuman Traders (old)' : 'Anjana Trading Company'}</h2><p class="muted">${HTC.oneFirm ? 'All entries' : adFirm === 'A' ? `GSTIN ${HTC.ANJANA_GSTIN} · from ${HTC.ANJANA_FROM}` : 'Old books'} · tap a box to see its list</p></div>${other}</div>${check}${tiles}
    <div class="colh"><h3>${esc(lbl)}</h3></div><div class="card list rows">${list || none}</div>`;
}
const D = { loads: {}, money: {}, goods: {}, bills: {}, log: {}, accounts: {} };
const loaded = new Set();
let db = api.db, tab = 'pending', busy = false, openParty = null;
// View only: for an account the database lets read but not write (see backend.js). It sees, searches and downloads everything.
// The buttons that enter or change something are hidden in style.css (html.viewonly) and stopped here; the database refuses the save too.
const VIEW = !!api.viewOnly;
const EDITS = new Set(['fill', 'editload', 'newbill', 'editbill', 'lumpbill', 'tripbill', 'foedit', 'nmedit', 'adjedit', 'adjsave', 'adjrm', 'bredit', 'payedit', 'paydel', 'paydel2', 'gdadd', 'gdnew', 'gdedit', 'sbattach', 'sbignore', 'sbok', 'pfedit', 'pfsave', 'twask', 'twjoin', 'twno', 'rej', 'rejsave', 'rejkeep', 'rejback', 'ibattach', 'ibcheck', 'ibdrop']);
if (VIEW) { document.documentElement.classList.add('viewonly'); if (!location.hash) history.replaceState(history.state, '', '#parties'); } // opens on the ledgers
// Page opens: counted for every account in the background, not shown (Saketh, 25 Dec 2026).
let lastPage = '';
function countPage() {
  const k = tab === 'parties' && openParty && !document.documentElement.classList.contains('ui-split') ? 'party' : tab === 'vehicles' && openVeh ? 'vehicle' : tab;
  if (k !== lastPage) { lastPage = k; api.usage.count(k); api.usage.tap(`${k}|page opened|${k === 'party' ? openParty : k === 'vehicle' ? openVeh : ''}`); }
}
// Every tap is saved in the background with its time (Saketh, 26 Dec 2026): the button and the party, trip or choice it stands for.
// Never what is typed: a box gives only its name, a new name typed in a search is left out, and a label with a number in it (an amount) too.
function tapped(t) {
  const b = t.closest('button,a,summary,select,input,textarea,label,[data-act],[data-n]'); if (!b) return 'nothing|';
  const d = b.dataset, box = b.matches('input,select,textarea'), what = d.act || d.n || d.f || d.e || d.m || d.g || d.b || d.t || (b.getAttribute('href') || '').replace(/^https?:.*/, 'link') || b.id || b.tagName.toLowerCase();
  if (box) return `box ${what}|`;
  if (d.n === 'shnew') return 'shnew|';
  const name = d.n === 'shpick' ? b.querySelector('b') : null, text = (b.getAttribute('aria-label') || b.textContent).trim().replace(/\s+/g, ' ');
  return `${what}|${d.a || (d.no ? 'trip ' + tNo(d.no) : '') || d.id || (name ? name.textContent : '') || [d.v, /\d/.test(text) ? '' : text.slice(0, 30)].filter(Boolean).join(' · ')}`;
}
document.addEventListener('click', (ev) => { try { if (ev.isTrusted) api.usage.tap(`${tab}${openParty && tab === 'parties' ? ' ' + openParty : ''}|${tapped(ev.target).slice(0, 120)}`); } catch (e) { /* never in the way of the books */ } }, true);
let UI = null; // the screens (js/new.js)
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', 3200); };
const brokerRates = () => { const b = {}; for (const a of Object.values(D.accounts)) b[a.name] = n(a.brokerage); return b; };
const accNames = () => Object.values(D.accounts).map((a) => a.name).sort((a, b) => a.localeCompare(b));
const accKey = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const canonAcc = (s) => { const t = String(s || '').trim().replace(/\s+/g, ' '); if (!t) return t; const k = accKey(t); return accNames().find((x) => accKey(x) === k) || t; };
// A sale line keeps "Party – Delivered to" in `detail` when it is sold through a broker, and only the
// delivered-to name when it is sold to a direct party. Broker with no party in between: " – Delivered to".
const splitDet = HTC.splitDet;
const saleDet = (x) => (brokers().includes(x.acc) ? splitDet(x.detail) : ['', String(x.detail || '').trim()]); // [party, delivered to]
const saleTxt = (x, sep) => { const [p, t] = saleDet(x); return (p ? sep + p : '') + (t ? ' → ' + t : ''); };
const joinDet = (p, t, broker) => { p = String(p || '').trim(); t = String(t || '').trim(); return p && t ? p + ' – ' + t : p || (t && broker ? ' – ' + t : t); };
function detNames(broker, part = 0) { // part 0 = party behind the broker, 1 = delivered to
  const d = new Set();
  for (const L of Object.values(D.loads)) for (const x of (L.sales || []).concat(L.purchases || [])) if (x.detail && (!broker || x.acc === broker)) { const v = ((L.sales || []).includes(x) ? saleDet(x) : splitDet(x.detail))[part]; if (v) d.add(v); }
  return [...d].sort((a, b) => a.localeCompare(b));
}
// Vehicle no. in the entry and trip forms: pick a lorry used before, or type a new one. Last 8 used come first.
// Next number after the last trip. A deleted last trip frees its number (Saketh 23-12); newTrip keeps a copy of the deleted one.
const nextNo = () => Math.max(0, ...Object.values(D.loads).map((l) => n(l.no))) + 1;
const uid = () => '-' + Math.random().toString(36).slice(2, 6);
const loadsSorted = () => Object.values(D.loads).sort((a, b) => n(a.no) - n(b.no));
// The number shown for a trip. `no` is only its place in the database: trips are counted 1, 2, 3… without gaps and godown
// entries G1, G2, G3… on their own (Saketh 25-12), so a godown entry or a deleted trip never makes a trip number skip.
// Kept for one pass of drawing only, so it always follows the books. Links, buttons and saved entries use `no`.
let noMap = null;
function shownNos() {
  if (!noMap) { noMap = new Map(); let t = 0, g = 0; for (const L of loadsSorted()) noMap.set(String(L.no), HTC.isTrip(L) ? String(++t) : 'G' + ++g); queueMicrotask(() => { noMap = null; }); }
  return noMap;
}
const tNo = (no) => shownNos().get(String(no)) || String(no ?? '');
const tHash = (no) => { const t = tNo(no); return t[0] === 'G' ? t : '#' + t; };
const tRef = (no, low) => (tNo(no)[0] === 'G' ? (low ? 'godown entry ' : 'Godown entry ') : low ? 'trip ' : 'Trip ') + tHash(no);

function fillLists() {
  $('#accs').innerHTML = accNames().map((a) => `<option value="${esc(a)}">`).join('');
  const opts = (l) => l.map((d) => `<option value="${esc(d)}">`).join('');
  $('#dets').innerHTML = opts(detNames('')); $('#tos').innerHTML = opts(detNames('', 1));
}

// ref: the payment or bill the line is about ('money/m001', 'bills/b001'), so a tap in the Change log opens exactly that one.
async function addLog(where, what, oldv, newv, ref) {
  const max = Math.max(0, ...Object.values(D.log).map((l) => n(l.n)));
  const id = 'l' + String(max + 1).padStart(4, '0') + uid(); // unique even if two phones save at once
  const _d = new Date(); const doc = { n: max + 1, when: TODAY, at: String(_d.getHours()).padStart(2, '0') + ':' + String(_d.getMinutes()).padStart(2, '0'), where, what, old: oldv || '–', new: newv || '–', ...(ref ? { ref } : {}) };
  D.log[id] = doc;
  await db.doc('log/' + id).set(doc);
}
async function ensureAccounts(names) {
  const have = new Set(accNames());
  let i = Object.keys(D.accounts).length;
  for (const nm of names) {
    if (!nm || have.has(nm) || [...have].some((x) => accKey(x) === accKey(nm))) continue;
    i++; const id = 'a' + String(i).padStart(3, '0') + Date.now().toString(36).slice(-3);
    const doc = { name: nm, folio: '', brokerage: 0 };
    D.accounts[id] = doc; have.add(nm);
    await db.doc('accounts/' + id).set(doc);
  }
}

/* ---------- Sale bills from Drive (bill app saves them in the HT bills folder) ---------- */
const gd = api.drive; // reads the bill app's PDFs in the HT bills folder (through our Apps Script)
let SB = { waiting: [], ignored: [] }, sbBusy = false, twBusy = false;
const MON = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
const fileIdOf = (u) => (String(u || '').match(/\/file\/d\/([^/?]+)/) || [])[1] || '';
const setBadge = () => { const P = HTC.pending(D).length + ibList().length + SB.waiting.length + sbDiffs().length + noFolio().length + oldLots().length + twins().length + toFill().length; $('.pbx').innerHTML = P ? `<span class="badge">${P}</span>` : ''; };
const soft = () => { if (!busy) render(); else setBadge(); };
function knownSale() {
  const ids = new Set(), nos = new Map();
  for (const L of Object.values(D.loads)) for (const b of L.sale_bills || []) { const id = fileIdOf(b.url); if (id) ids.add(id); nos.set(String(b.no), L.no); }
  for (const b of SB.waiting) { ids.add(b.fid); if (!nos.has(String(b.no))) nos.set(String(b.no), null); }
  for (const id of SB.ignored || []) ids.add(id);
  return { ids, nos };
}
function parseSaleBill(text, f) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const inv = t.match(/HT\/(\d{2})([A-Z]{3})(\d{2})\/(\d{3,5})/) || String(f.title || '').match(/HT_(\d{2})([A-Z]{3})(\d{2})_(\d{3,5})/);
  if (!inv || !MON[inv[2]]) return null;
  const veh = (t.match(/Vehicle No\.[\s:]*(?:Road\s*)?([A-Z]{2}\s?\d{1,2}\s?[A-Z]{0,3}\s?\d{3,4})\b/) || [])[1] || '';
  const tot = t.match(/Total\s+(?:\d+\s+)?([\d.]+)\s*QTL\s+Rs\.\s*([\d,]+(?:\.\d+)?)/i);
  const buyer = ((t.match(/Buyer \(Bill to\)\s+(.+?)\s+GSTIN/) || [])[1] || '').trim(), cons = ((t.match(/Consignee \(Ship to\)\s+(.+?)\s+GSTIN/) || [])[1] || '').trim();
  const tc = (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  return { fid: f.id, no: inv[4], date: `${inv[1]}-${MON[inv[2]]}-20${inv[3]}`, vehicle: veh.toUpperCase().replace(/\s+/g, ''), qtl: tot ? +tot[1] : 0, amount: tot ? +tot[2].replace(/,/g, '') : 0,
    party: buyer ? tc(buyer) + (cons && cons !== buyer ? ' → ' + tc(cons) : '') : '', url: `https://drive.google.com/file/d/${encodeURIComponent(f.id)}/view`, title: String(f.title || '') };
}
const matchTrips = (b) => loadsSorted().filter((L) => HTC.saleDates(L).includes(b.date) && L.lorry === b.vehicle && (!b.firm || HTC.firmOfLoad(L) === b.firm) && !(L.sale_bills || []).some((x) => String(x.no) === String(b.no)));
async function attachSale(no, b, how) {
  const cur = D.loads[String(no)]; if (!cur) return;
  const L = JSON.parse(JSON.stringify(cur));
  const rec = { no: b.no, date: b.date, qtl: b.qtl, amount: b.amount, party: b.party, url: b.url, ...(b.up ? { fid: b.fid, up: b.up, vehicle: b.vehicle } : {}) };
  const mine = (x) => String(x.no) === String(b.no) || (!!b.up && x.fid === b.fid); // a corrected Anjana bill can carry a new number
  const had = (L.sale_bills || []).find(mine);
  if (had && had.ok && ['qtl', 'amount', 'party'].every((k) => had[k] === rec[k])) rec.ok = true; // "It's OK" holds until the bill's own figures change
  L.sale_bills = (L.sale_bills || []).filter((x) => !mine(x)).concat(rec);
  if ((L.bills_off || []).some(mine)) L.bills_off = L.bills_off.filter((x) => !mine(x));
  await db.doc('loads/' + L.no).set(L); D.loads[String(L.no)] = L;
  await addLog(`Load #${L.no} ${L.lorry || ''}`.trim(), how, had ? 'Bill ' + had.no : 'No sale bill', `Bill ${b.no} (${b.date}, ${vehFmt(b.vehicle) || 'no vehicle'})`);
}
// A bill whose date or vehicle no longer fits its trip goes back to Home, where he picks the trip himself (his choice, 25 Dec 2026).
// One he attached by hand to a trip that differs stays there until its own date or vehicle is corrected again.
function offTrip(on, had, b) {
  if (HTC.saleDates(on).includes(b.date) && on.lorry === b.vehicle) return false;
  if (had.date !== b.date || (had.vehicle != null && had.vehicle !== b.vehicle)) return true;
  const serial = '/' + String(b.no).split('/').pop() + ' ('; // the date inside the bill number changes with a correction, the last part does not
  return !Object.values(D.log).some((l) => l.what === 'Sale bill attached by hand' && String(l.where).startsWith(`Load #${on.no} `) && String(l.new).includes(serial));
}
// hold: never attached automatically. Saved on Home first, so a failed second save is simply done again on the next check.
async function holdSale(on, had, b) {
  SB.waiting = SB.waiting.filter((x) => x.fid !== b.fid).concat({ ...b, hold: true }); await saveSB();
  const L = JSON.parse(JSON.stringify(on));
  L.sale_bills = L.sale_bills.filter((x) => x.fid !== b.fid);
  await db.doc('loads/' + L.no).set(L); D.loads[String(L.no)] = L;
  await addLog(`Load #${L.no} ${L.lorry || ''}`.trim(), 'Sale bill taken off: its date or vehicle no longer matches this trip', 'Bill ' + had.no, `Bill ${b.no} (${b.date}, ${vehFmt(b.vehicle) || 'no vehicle'}) waiting on Home`);
}
async function saveSB() { await db.doc('meta/salebills').set({ waiting: SB.waiting, ignored: SB.ignored || [] }); }
// "Make trip" on a waiting bill: the trip saved from it takes the bill. While it is being saved, tryWaiting leaves that bill alone.
let claim = '';
async function attachMade(no, fid) {
  const b = SB.waiting.find((x) => x.fid === fid), L = D.loads[String(no)];
  if (!b || !L || L.date !== b.date || L.lorry !== b.vehicle) return null; // the date or vehicle was changed on the page: the bill stays on Home
  await attachSale(no, b, 'Sale bill attached: trip made from this bill');
  SB.waiting = SB.waiting.filter((x) => x.fid !== fid); await saveSB(); return b;
}
async function waitAgain(b) { SB.waiting = SB.waiting.filter((x) => x.fid !== b.fid).concat(b); await saveSB(); }
async function tryWaiting() {
  if (VIEW || !db || twBusy || !SB.waiting.length || loaded.size < 6) return;
  twBusy = true;
  try {
    const done = new Set(); let n = 0;
    for (const b of SB.waiting) { const m = b.hold || b.fid === claim ? [] : matchTrips(b); if (m.length === 1) { await attachSale(m[0].no, b, 'Sale bill attached automatically (date + vehicle match)'); done.add(b.fid); n++; } }
    if (n) { SB.waiting = SB.waiting.filter((b) => !done.has(b.fid)); await saveSB(); toast(n + ' sale bill' + (n > 1 ? 's' : '') + ' attached to the new trip'); }
  } catch (e) { /* tried again on the next change */ }
  twBusy = false;
}
// Anjana's sale bills come straight from the Anjana Bills app as figures, so no PDF is read. Only bills on Saketh's own
// GSTIN: the four of the closed firm (cancelled) stay out. fid + up tell one bill apart and show when it was corrected.
function anjanaBill(r) {
  const f = r.f || {}, iso = String(r.dt || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!r.inv || !iso || (f.firm || {}).gst !== HTC.ANJANA_GSTIN) return null;
  const tc = (t) => String(t || '').trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const buyer = tc((f.b || {}).n || r.party), cons = f.same ? '' : tc((f.c || {}).n), url = String((r.driveEdited || r.drive || {}).url || '');
  return { ...(r.cancelled ? { off: r.cancelled } : {}), fid: 'atc-' + r._id, up: n(r.updatedAt) || 1, firm: 'A', no: String(r.inv), date: `${iso[3]}-${iso[2]}-${iso[1]}`, vehicle: String(r.vn || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), qtl: n(r.qtl), amount: n(r.amt),
    party: buyer + (cons && cons !== buyer ? ' → ' + cons : ''), url: url.split('?')[0],
    buyer: f.b || { n: r.party }, cons: (!f.same && f.c) || null, via: String(f.dth || '').trim(), town: String((f.b || {}).a || '').trim(), items: (f.items || []).map((x) => ({ name: String(x.ds || ''), kg: HTC.r2(n(x.qt) * 100), rate: n(x.rt) })) }; // for "Make trip"
}
let ANP = []; // the parties of the Bills app, once each (see match.js)
let ANB = []; // all of Anjana's bills as last read; new.js learns from them which books name a bill's buyer and broker have
// A bill that came off its trip is kept there in `bills_off`: { fid, no, …, cx: cancelled in the Bills app, done: nothing to ask about it any more }.
const billNo = (no) => String(no).split('/').pop();
const offOn = (fid) => Object.values(D.loads).find((L) => (L.bills_off || []).some((x) => x.fid === fid));
// A bill cancelled in the Bills app: it comes off its trip. When the factory rejected the load, Home then asks where the load went.
async function billOff(b) {
  const on = Object.values(D.loads).find((L) => (L.sale_bills || []).some((x) => x.fid === b.fid)), was = offOn(b.fid);
  if (!on && !(was && was.bills_off.some((x) => x.fid === b.fid && !x.cx))) return false;
  const L = JSON.parse(JSON.stringify(on || was));
  if (on) {
    const { ok, ...had } = L.sale_bills.find((x) => x.fid === b.fid);
    L.sale_bills = L.sale_bills.filter((x) => x.fid !== b.fid);
    L.bills_off = (L.bills_off || []).filter((x) => x.fid !== b.fid).concat({ ...had, url: b.url, cx: true, ...(b.off.why === 'rejected' ? {} : { done: true }) });
  } else L.bills_off = L.bills_off.map((x) => (x.fid === b.fid ? { ...x, url: b.url, cx: true } : x));
  await db.doc('loads/' + L.no).set(L); D.loads[String(L.no)] = L;
  await addLog(`Load #${L.no} ${L.lorry || ''}`.trim(), 'Sale bill cancelled in the bill app', 'Bill ' + b.no, b.off.why === 'rejected' ? 'Factory rejected the load' : 'Cancelled');
  return true;
}
async function syncAnjanaBills() {
  let added = 0, waiting = 0, held = 0, changed = false; const gone = [];
  try {
    const got = await api.anjanaBills();
    const all = got.bills.map(anjanaBill).filter(Boolean).reverse(); ANB = all.filter((b) => !b.off);
    for (const b of all) if (b.off) { if (await billOff(b)) gone.push(b.no); if (SB.waiting.some((x) => x.fid === b.fid)) { SB.waiting = SB.waiting.filter((x) => x.fid !== b.fid); changed = true; } }
    ANP = PM.billParties(got.parties, ANB);
    for (const b of ANB) { // oldest first
      if ((SB.ignored || []).includes(b.fid) || offOn(b.fid)) continue;
      const on = loadsSorted().find((L) => (L.sale_bills || []).some((x) => x.fid === b.fid)), had = on && on.sale_bills.find((x) => x.fid === b.fid);
      if (on && offTrip(on, had, b)) { await holdSale(on, had, b); held++; continue; }
      if (on) { if (had.up !== b.up) await attachSale(on.no, b, 'Sale bill updated from the bill app'); continue; }
      const w = SB.waiting.find((x) => x.fid === b.fid), m = w && w.hold ? [] : matchTrips(b);
      if (m.length === 1) { await attachSale(m[0].no, b, 'Sale bill attached automatically (date + vehicle match)'); added++; if (w) { SB.waiting = SB.waiting.filter((x) => x !== w); changed = true; } }
      else if (!w || w.up !== b.up || !w.items) { SB.waiting = SB.waiting.filter((x) => x !== w).concat(w && w.hold ? { ...b, hold: true } : b); changed = true; if (!w) waiting++; }
    }
    if (added || waiting || held || gone.length) toast([gone.length ? `Bill ${gone.map(billNo).join(', ')} is cancelled` : '', held ? `${held} corrected bill${held > 1 ? 's' : ''} on Home, choose the trip` : '', added ? `${added} Anjana sale bill${added > 1 ? 's' : ''} attached` : '', waiting ? `${waiting} waiting for a matching trip (see Home)` : ''].filter(Boolean).join('. '));
  } catch (e) { console.warn('Anjana bills check failed', e); }
  if (changed) await saveSB().catch(() => {});
  await addBillParties().catch((e) => console.warn('New parties from Bills not saved', e));
}
/* ---------- The parties of the Bills app in our books ---------- */
let BP = { x: {}, no: [] }; // meta/billparties: x = details typed in Lekka for a party of the Bills app, no = pairs of names he said are two buyers
const bookNames = () => [...new Set(accNames().concat(Object.values(D.accounts).map((a) => a.bill || ''), detNames(''), detNames('', 1)).filter(Boolean))];
// Buyers whose bill is already on a trip are in the books, whatever name the trip gives them.
const onTrips = () => { const got = new Set(Object.values(D.loads).flatMap((L) => (L.sale_bills || []).map((b) => b.fid))); return new Set(ANB.filter((b) => got.has(b.fid)).map((b) => PM.slug(b.buyer.n))); };
// A party of the Bills app that our books do not have yet is added by itself (Saketh, 26 Dec 2026). The id comes from its name, so two phones add it only once.
async function addBillParties() {
  if (VIEW || !ANP.length) return;
  const add = PM.fresh(ANP, bookNames(), onTrips());
  for (const p of add) {
    const id = 'bill-' + p.k, doc = { name: PM.nice(p.n), folio: '', brokerage: 0, bill: p.n, ...(p.a || p.s ? { address: [p.a, p.s].filter(Boolean).join(', ') } : {}), ...(p.g ? { gstin: p.g.toUpperCase() } : {}) };
    if (D.accounts[id]) continue;
    await db.doc('accounts/' + id).set(doc); D.accounts[id] = doc;
    await addLog(doc.name, 'Party added from the Bills app', '–', doc.address || '–');
  }
  if (add.length) toast(add.length === 1 ? PM.nice(add[0].n) + ' added from Bills' : add.length + ' parties added from Bills');
}
// Added from Bills and not on any trip or payment yet. They have no ledger, so Parties lists them on their own.
function newFromBills() {
  const LG = HTC.ledgers(D), used = detNames('').concat(detNames('', 1)), on = onTrips();
  return Object.values(D.accounts).filter((a) => a.bill && !LG[a.name] && !on.has(PM.slug(a.bill)) && !used.some((x) => PM.exact(a.bill, x) || PM.exact(a.name, x))).sort((a, b) => a.name.localeCompare(b.name));
}
// Parties on our own bills with no town. GST numbers are not asked for: Saketh does not need them here.
const toFill = () => (VIEW ? [] : ANP.filter((p) => p.billed && !p.a && !(BP.x[p.k] || {}).a));
let PF = null; // the party being filled: { k, a }
function toFillHtml(list) {
  if (!list.length) return '';
  const form = (p) => `<div class="foedit"><b>${esc(PM.nice(p.n))}</b>
    <label for="pfa">Town</label><input id="pfa" data-pf="a" value="${esc(PF.a)}" autocomplete="off">
    <div class="row"><button data-act="pfsave">Save</button><button class="ghost" data-act="pfcancel">Cancel</button></div></div>`;
  return `<div class="card pend"><div class="row"><span class="k">Town missing</span><span class="sp"></span><span class="muted">${plural(list.length, 'party', 'parties')}</span></div>
    <p class="muted" style="margin:2px 0 0">Parties on your Anjana bills</p>
    <div class="list rows" style="padding:0">${list.map((p) => (PF && PF.k === p.k ? form(p) : `<button class="rowbtn" data-act="pfedit" data-k="${esc(p.k)}"><span class="sp"><b class="one">${esc(PM.nice(p.n))}</b></span><span class="n muted sm">Add town</span></button>`)).join('')}</div></div>`;
}
const saveBP = () => db.doc('meta/billparties').set(BP);
async function savePartyDetails() {
  const f = PF, p = f && ANP.find((x) => x.k === f.k); if (!p) return;
  const a = f.a.trim(); if (!a) return toast('Type the town');
  BP = { ...BP, x: { ...BP.x, [p.k]: { ...BP.x[p.k], a } } }; await saveBP();
  for (const [id, A] of Object.entries(D.accounts)) if (A.bill && PM.slug(A.bill) === p.k) { await db.doc('accounts/' + id).update({ address: a }); A.address = a; }
  if (PF === f) PF = null; render(); toast('Saved for ' + PM.nice(p.n));
  await addLog(PM.nice(p.n), 'Party details', '–', a);
}
/* ---------- One buyer written under two names ---------- */
const twins = () => { if (VIEW || !ANB.length) return []; const br = new Set(brokers()); return PM.twins(Object.values(D.loads), ANB, (a) => br.has(a), ST.secOf).filter((t) => !BP.no.includes(t.id)); };
const twinName = (v) => (v.direct ? 'sold direct, to ' + v.name : v.name);
let TW = ''; // the pair he tapped Join on, asked once more because the two cannot be told apart afterwards
function twinsHtml(T) {
  return T.map((t) => { const k = t.from.uses, no = (l) => l.map((x) => String(x).split('/').pop()).join(', ');
    return `<div class="card pend"><div class="row"><span class="k">One buyer, two names?</span><span class="sp"></span><span class="muted">${esc(t.acc)}</span></div>
      <table class="sbdiff"><tbody><tr><th scope="row">Name 1</th><td><b>${esc(t.keep.name)}</b><br><span class="muted">${plural(t.keep.uses, 'trip', 'trips')} · bill ${esc(no(t.keep.bills))}</span></td></tr>
      <tr><th scope="row">Name 2</th><td><b>${esc(twinName(t.from))}</b><br><span class="muted">${plural(k, 'trip', 'trips')} · bill ${esc(no(t.from.bills))}</span></td></tr></tbody></table>
      <p class="muted" style="margin:6px 0 0">The bills of both say ${esc(PM.nice(t.buyer))}${t.town ? ', ' + esc(PM.nice(t.town)) : ''}.</p>
      <div class="row" style="margin-top:10px">${TW === t.id ? `<span class="muted" style="flex:1 0 100%">${plural(k, 'trip', 'trips')} will change to ${esc(t.keep.name)}. The amounts stay the same.</span><button data-act="twjoin" data-k="${esc(t.id)}">Yes, join</button><button class="ghost" data-act="twcancel">Cancel</button>` : `<button data-act="twask" data-k="${esc(t.id)}">Same buyer, join</button><button class="ghost" data-act="twno" data-k="${esc(t.id)}">Two buyers</button>`}</div></div>`; }).join('');
}
// The name is changed in every trip and payment of that buyer behind the broker together, or in none.
async function joinTwin(id) {
  const t = twins().find((x) => x.id === id); if (!t) return render();
  const pay = (v) => (v.acc === t.acc && v.section && !t.from.direct && ST.secOf(v.section) === t.from.key ? { ...v, section: t.keep.name } : v);
  const change = (c, v) => (c === 'loads' ? { ...v, sales: (v.sales || []).map((x) => PM.joinLine(x, t, ST.secOf)) } : pay(v));
  const paths = ['loads', 'money', 'goods'].flatMap((c) => Object.entries(D[c]).filter(([, v]) => JSON.stringify(change(c, v)) !== JSON.stringify(v)).map(([k]) => c + '/' + k));
  await db.rewrite(paths, (path, v) => { const c = path.split('/')[0]; return change(c, tidy(c, v)); });
  for (const p of paths) { const [c, k] = p.split('/'); D[c][k] = change(c, D[c][k]); }
  TW = ''; render(); toast('Joined under ' + t.keep.name);
  await addLog(t.acc, 'Two names of one buyer joined', twinName(t.from), t.keep.name + ' (' + paths.filter((p) => p.startsWith('loads/')).map((p) => tRef(p.slice(6), true)).join(', ') + ')');
}
async function syncSaleBills() {
  if (sbBusy || !gd || loaded.size < 6) return;
  sbBusy = true;
  let added = 0, waiting = 0, changed = false;
  try {
    const files = (await gd.list()).filter((f) => f && f.id && /^HT_.*\.pdf$/i.test(f.title || '')); // newest first
    const K = knownSale();
    for (const f of files.reverse()) {
      if (K.ids.has(f.id)) continue;
      const b = parseSaleBill(await gd.text(f.id), f);
      K.ids.add(f.id); changed = true;
      if (!b) { SB.ignored = (SB.ignored || []).concat(f.id); continue; }
      if (K.nos.has(String(b.no))) {
        const tn = K.nos.get(String(b.no));
        if (tn == null) SB.waiting = SB.waiting.filter((x) => String(x.no) !== String(b.no)).concat(b);
        else if (/EDITED/i.test(f.title || '')) await attachSale(tn, b, 'Sale bill replaced by edited copy');
        else SB.ignored = (SB.ignored || []).concat(f.id);
        continue;
      }
      const m = matchTrips(b);
      if (m.length === 1) { await attachSale(m[0].no, b, 'Sale bill attached automatically (date + vehicle match)'); added++; K.nos.set(String(b.no), m[0].no); }
      else { SB.waiting.push(b); waiting++; K.nos.set(String(b.no), null); }
    }
    if (changed) await saveSB();
    if (added || waiting) toast((added ? `${added} new sale bill${added > 1 ? 's' : ''} attached. ` : '') + (SB.waiting.length ? `${SB.waiting.length} waiting for a matching trip (see Home).` : ''));
  } catch (e) {
    console.warn('Drive bills check failed', e);
    if (changed) await saveSB().catch(() => {});
  }
  if (api.anjanaBills && !HTC.oneFirm) await syncAnjanaBills();
  sbBusy = false; soft();
}
function sbWaitingHtml() {
  return SB.waiting.map((b, i) => {
    const same = loadsSorted().filter((L) => L.lorry === b.vehicle).sort((x, y) => Math.abs(+HTC.dkey(x.date) - +HTC.dkey(b.date)) - Math.abs(+HTC.dkey(y.date) - +HTC.dkey(b.date)));
    const rest = loadsSorted().slice().reverse().filter((L) => L.lorry !== b.vehicle);
    const opt = (L) => `<option value="${esc(L.no)}">${esc(tHash(L.no))} · ${esc(L.date)} · ${esc(L.lorry || 'no vehicle')} · ${esc((L.sales || []).map((x) => x.detail || x.acc).join(' + '))}${b.firm && HTC.firmOfLoad(L) !== b.firm ? ' · ' + FNAME[HTC.firmOfLoad(L)] : ''}</option>`;
    return `<div class="card pend"><div class="row"><span class="k">Sale bill not matched</span><span class="sp"></span><span class="muted">${esc(b.date)}</span></div>
     <div style="margin:4px 0 2px"><b>Bill ${esc(b.no)}</b> ${b.firm ? fTag(b.firm, b.date) : ''} · ${esc(vehFmt(b.vehicle) || 'no vehicle')}</div><div class="muted">${esc(b.party)}${b.qtl ? ' · ' + esc(b.qtl) + ' Qtl · ' + inr(b.amount) : ''}</div>
     <div class="muted" style="margin-top:4px">${b.hold ? 'This bill was corrected and no longer matches the trip it was on. Choose the right trip here.' : `No ${b.firm ? FSHORT[b.firm] + ' ' : ''}trip has the same date and vehicle yet. It attaches by itself when you enter that trip.`}</div>
     ${/^https:\/\/drive\.google\.com\//.test(b.url || '') ? `<a href="${esc(b.url)}" target="_blank" rel="noopener" style="display:inline-flex;margin-top:6px;padding:6px 12px;border-radius:10px;font-weight:600;font-size:15px;text-decoration:none;color:var(--g);background:var(--g2)">🧾 Open bill (Drive)</a>` : ''}
     ${b.firm === 'A' ? `<button type="button" class="wide mktrip" data-n="billtrip" data-v="${esc(b.fid)}">Make trip from this bill</button><p class="muted mkor">Or, if the trip is already entered:</p>` : ''}
     <div class="row" style="margin-top:8px"><select id="sbsel${i}" style="flex:1;width:auto"><option value="">Choose trip…</option>${same.length ? `<optgroup label="Same vehicle">${same.map(opt).join('')}</optgroup>` : ''}<optgroup label="Other trips">${rest.map(opt).join('')}</optgroup></select><button class="${b.firm === 'A' ? 'alt' : ''}" data-act="sbattach" data-i="${i}">Attach</button><button class="ghost" data-act="sbignore" data-i="${i}">Ignore</button></div></div>`;
  }).join('');
}
// A bill attaches by date + vehicle, so it can sit on a trip with another buyer, weight or amount. Only Anjana trips are checked: the Hanuman books are closed.
function sbDiffs() {
  if (HTC.oneFirm) return [];
  const br = new Set(brokers()), out = [];
  for (const L of loadsSorted()) if ((L.sale_bills || []).length && !rejOpen(L).length && HTC.firmOfLoad(L) === 'A') for (const d of HTC.billDiffs(L, (a) => br.has(a))) out.push({ L, ...d });
  return out;
}
function sbDiffHtml(DF) {
  return DF.map((d) => {
    const nos = d.bills.map((b) => b.no), many = nos.length > 1, uniq = (a) => [...new Set(a)].map(esc).join('<br>');
    const row = (l, t, b, bad) => `<tr><th scope="row">${l}</th><td>${bad ? `<b class="dr">${t}</b>` : t}</td><td>${bad ? `<b class="dr">${b}</b>` : b}</td></tr>`, none = '<span class="muted">not entered</span>';
    return `<div class="card pend"><div class="row"><span class="k">Bill does not match the trip</span><span class="sp"></span><span class="muted">${esc(tRef(d.L.no))} · ${esc(d.L.date)}</span></div>
     <div style="margin:4px 0 6px"><b>Bill${many ? 's' : ''} ${nos.map(esc).join(' + ')}</b> · ${esc(vehFmt(d.L.lorry) || 'no vehicle')}</div>
     <table class="sbdiff"><thead><tr><th></th><th>Trip</th><th>Bill${many ? 's' : ''}</th></tr></thead><tbody>
     ${row('Buyer', uniq(d.lines.map((x) => x.acc + saleTxt(x, ' – '))), uniq(d.bills.map((b) => b.party)) || none, d.buyer)}
     ${row('Weight', d.noKg ? none : num(d.kg) + ' kg', d.bkg ? num(d.bkg) + ' kg' : none, d.weight)}
     ${row('Amount', d.noKg || d.noRate ? none : inr(d.amt) + (d.extra ? `<br><span class="muted">with extra ${inr(d.extra)}</span>` : ''), d.bamt ? inr(d.bamt) : none, d.amount)}</tbody></table>
     <div class="row" style="margin-top:10px">${d.bills.filter((b) => /^https:\/\/drive\.google\.com\//.test(b.url || '')).map((b) => `<a class="btn sbopen" href="${esc(b.url)}" target="_blank" rel="noopener">Open bill${many ? ' ' + esc(String(b.no).split('/').pop()) : ''}</a>`).join('')}<button data-act="editload" data-no="${esc(d.L.no)}">Edit trip</button><button class="ghost" data-act="sbok" data-no="${esc(d.L.no)}" data-bills="${esc(JSON.stringify(nos))}">It's OK</button></div></div>`;
  }).join('');
}
// "It's OK": the bills stay attached and are not shown again, unless the bill itself is changed.
async function sbOk(no, nos) {
  const cur = D.loads[String(no)]; if (!cur) return;
  const L = JSON.parse(JSON.stringify(cur));
  L.sale_bills = (L.sale_bills || []).map((b) => (nos.includes(b.no) ? { ...b, ok: true } : b));
  await db.doc('loads/' + L.no).set(L); D.loads[String(L.no)] = L;
  await addLog(`Load #${L.no} ${L.lorry || ''}`.trim(), 'Bill different from the trip, marked OK', '–', 'Bill ' + nos.join(', '));
}

/* ---------- Mills' bills shared in the Drive folder "Bills inbox" (Saketh, 2 Jan 2027) ---------- */
// apps-script/BillInbox.gs reads them into meta/billinbox, js/billmatch.js finds the trip, and nothing is saved until he taps.
let IB = { items: {}, mills: {}, folder: '' }; // mills: a mill's GST number → { acc, mill }, learned from the bills he attached
const ibWho = (it) => (BM.gstOk(it.gstin) && IB.mills[it.gstin]) || null;
function ibList() {
  if (HTC.oneFirm) return [];
  const has = billed(), lines = purchaseLines().filter((p) => !has(p)), bills = Object.entries(D.bills);
  return Object.entries(IB.items).filter(([, it]) => !it.done).sort((a, b) => String(a[1].at).localeCompare(String(b[1].at))).map(([key, it]) => {
    const who = ibWho(it), m = it.unread ? { sure: null, list: [] } : BM.find(it, lines, who), dup = it.unread ? null : BM.saved(it, bills);
    const wrong = !it.unread && BM.buyer(it) === 'X' && HTC.dkey(it.date) >= HTC.dkey(HTC.GST_FROM);
    return { key, it, who, dup, wrong, sure: m.sure, list: m.list, ours: BM.squash(it.gstin) === HTC.ANJANA_GSTIN, one: !!(m.sure && !dup && !wrong && !it.check && it.no && it.date && n(it.qtl) && n(it.amount)) };
  });
}
function ibHtml(list) {
  const q2 = (v) => n(v).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' q', none = '<span class="muted">not read</span>';
  return list.map((x) => {
    const { it, key, sure: g } = x, acts = (a) => `<div class="row" style="margin-top:10px">${a}<button class="ghost" data-act="ibdrop" data-k="${esc(key)}">${x.dup ? 'Remove from here' : 'Not needed'}</button></div>`;
    const top = `<div class="row"><span class="k">${it.unread ? 'Bill could not be read' : x.dup ? 'Same bill sent again' : 'New bill from a mill'}</span><span class="sp"></span><span class="muted">${esc(it.date || '')}</span></div>`;
    const see = `${it.image && assets ? `<button class="alt sm" data-act="viewbill" data-img="${esc(it.image)}">See bill</button>` : ''}${/^https:\/\/drive\.google\.com\//.test(it.url || '') ? `<a class="btn sbopen sm" href="${esc(it.url)}" target="_blank" rel="noopener">Open in Drive</a>` : ''}`;
    const form = (t, cls = '') => `<button class="${cls}" data-act="ibcheck" data-k="${esc(key)}">${t}</button>`;
    if (it.unread) return `<div class="card pend">${top}<div class="muted" style="margin:4px 0 8px">${esc(it.file)}. Type it from the photo.</div><div class="row">${see}</div>${acts(form('Enter this bill'))}</div>`;
    const head = `<div style="margin:4px 0 2px"><b>${esc(it.supplier || 'Mill name not read')}</b></div><div class="muted" style="margin-bottom:8px">Bill ${esc(it.no || 'number not read')}${it.vehicle ? ' · ' + esc(vehFmt(it.vehicle) || it.vehicle) : ''}</div><div class="row">${see}</div>`;
    if (x.ours) return `<div class="card pend">${top}${head}<p style="margin:8px 0 0">This is our own sale bill, not a mill's bill.</p>${acts('')}</div>`;
    if (x.dup) return `<div class="card pend">${top}${head}<p style="margin:8px 0 0">Bill ${esc(x.dup[1].no)} of ${esc(billParty(x.dup[1]) || x.dup[1].supplier)} is already saved in Lekka.</p>${acts('')}</div>`;
    const row = (l, t, b, bad) => `<tr><th scope="row">${l}</th><td>${bad ? `<b class="dr">${t}</b>` : t}</td><td>${bad ? `<b class="dr">${b}</b>` : b}</td></tr>`;
    const kg = n(it.qtl) * 100, tbl = g ? `<table class="sbdiff"><thead><tr><th></th><th>${esc(tRef(g.load))}</th><th>Bill</th></tr></thead><tbody>
     ${row('Mill', esc(g.mill ? g.mill + ' (' + g.acc + ')' : g.acc), esc(it.supplier) || none)}${row('Date', esc(g.date), esc(it.date) || none)}${row('Lorry', esc(vehFmt(g.lorry) || 'not entered'), esc(vehFmt(it.vehicle) || it.vehicle) || none, it.vehicle && BM.squash(it.vehicle) !== BM.squash(g.lorry))}
     ${row('Weight', g.noKg ? '<span class="muted">not entered</span>' : q2(g.kg / 100), n(it.qtl) ? q2(it.qtl) : none, !g.noKg && n(it.qtl) > 0 && Math.abs(kg - g.kg) > 5)}
     ${row('Amount', g.noKg || g.noRate ? '<span class="muted">not entered</span>' : inr(g.amt), n(it.amount) ? inr(it.amount) : none, !g.noKg && !g.noRate && n(it.amount) > 0 && Math.abs(n(it.amount) - g.amt) > 10)}</tbody></table>`
      : `<p style="margin:8px 0 0">${n(it.qtl) ? q2(it.qtl) + ' · ' : ''}${n(it.amount) ? inr(it.amount) : 'amount not read'}</p>`;
    const warn = (it.check ? '<div class="doubt">Weight, rate and amount on this bill do not agree, or were not read well. Check them on the photo.</div>' : '') + (x.wrong ? `<div class="doubt"><b>This bill is not in your GST number.</b> It is made to ${esc(it.buyer || 'another name')}, ${esc(it.buyerGstin)}. Yours is ${HTC.ANJANA_GSTIN}. Ask the mill for a correct bill.</div>`
      : g ? (BM.buyer(it) === '?' ? '<p class="muted" style="margin:8px 0 0">Your GST number could not be read on this bill. Check it on the photo.</p>' : '')
        : `<p class="muted" style="margin:6px 0 0">${x.list.length ? `It can be for ${x.list.length === 1 ? 'this trip' : 'one of these trips'}: ${x.list.slice(0, 3).map((c) => `${esc(tRef(c.load))} (${esc(c.date)}, ${esc(c.mill || c.acc)})`).join(', ')}.` : 'No trip without a bill matches it yet. If the trip is not entered, enter it first and this bill will find it.'}</p>`);
    return `<div class="card pend">${top}${head}${tbl}${warn}${acts(x.one ? `<button data-act="ibattach" data-k="${esc(key)}">Attach to ${esc(tRef(g.load))}</button>${form('Change', 'alt')}` : form(g ? 'Check and save' : 'Choose the trip'))}</div>`;
  }).join('');
}
const ibBill = (x) => { const { it, key, sure: g, list, who } = x, f = BM.buyer(it);
  return { ...blankBill(), no: it.no || '', date: it.date || TODAY, supplier: it.supplier || '', vehicle: it.vehicle || '', qtl: it.qtl || '', rate: it.rate || '', amount: it.amount || '', links: g ? [purLink(g.load, g.acc, g.mill)] : [],
    ...(it.image ? { image: it.image } : {}), ...(BM.gstOk(it.gstin) ? { gstin: it.gstin } : {}), ...(f === 'A' ? { firm: 'A' } : {}), ...(g ? {} : who ? { acc: who.acc } : new Set(list.map((c) => c.acc)).size === 1 ? { acc: list[0].acc } : {}), inbox: key }; };
async function ibAttach(key) {
  const x = ibList().find((y) => y.key === key); if (!x || !x.one) { render(); return toast('This changed just now. Check it again'); }
  B = ibBill(x); billFile = null; await saveBill(); toast(`Bill ${x.it.no} attached to ${tRef(x.sure.load)}`);
}
function ibOpen(key) { const x = ibList().find((y) => y.key === key); if (!x) return render(); billFile = null; bfilter = ''; B = ibBill(x); location.hash = '#bills'; render(); window.scrollTo(0, 0); }
// Saved: the bill leaves Home, and its GST number tells this mill from now on. Several mills on one bill teach nothing.
async function inboxSaved(key, doc) {
  const L = doc.links, same = L.length && L.every((l) => l.acc === L[0].acc && l.mill === L[0].mill), who = same ? { acc: L[0].acc, mill: L[0].mill || '' } : !L.length && doc.acc && !brokers().includes(doc.acc) ? { acc: doc.acc, mill: '' } : null;
  await ibDone(key, 'saved', doc.gstin && who ? { mills: { [doc.gstin]: who } } : {});
}
async function ibDone(key, how, more = {}) { await db.doc('meta/billinbox').merge({ items: { [key]: { done: how } }, ...more }); IB = { ...IB, items: { ...IB.items, [key]: { ...IB.items[key], done: how } }, mills: { ...IB.mills, ...more.mills } }; }

/* ---------- Pending ---------- */
async function fillPending(i) {
  const p = HTC.pending(D)[i]; const el = $('#pv' + i); if (!p || !el) return;
  let v = el.value.trim(); if (!v) return toast('Type the value first');
  if (p.field !== 'lorry') { v = Number(v.replace(/,/g, '')); if (!(v > 0)) return toast('Enter a number'); } else v = v.toUpperCase().replace(/\s+/g, '');
  const L = JSON.parse(JSON.stringify(D.loads[String(p.load)]));
  const path = p.field.split('.');
  if (path.length === 1) L[path[0]] = v; else if (path.length === 2) L[path[0]][path[1]] = v; else L[path[0]][+path[1]][path[2]] = v;
  if (path[2] === 'kg' && path[0] === 'sales' && /weight pending/i.test(L.note || '')) L.note = '';
  await db.doc('loads/' + L.no).set(L); D.loads[String(L.no)] = L;
  const what = p.field === 'lorry' ? 'Vehicle' : path.length === 2 ? 'Weight from our godown' : (path[0] === 'sales' ? 'Sale ' : 'Purchase ') + (path[2] === 'kg' ? 'weight' : 'rate') + ' – ' + p.party;
  await addLog(`Load #${L.no} ${L.lorry || ''}`.trim(), what, '0 (pending)', p.field === 'lorry' ? v : (path[path.length - 1] === 'kg' ? num(v) + ' kg' : '₹' + num(v) + '/q'));
  toast('Saved'); render();
}

const sameDay = (date, lorry, except) => { const l = String(lorry || '').toUpperCase().replace(/\s+/g, ''); if (!l) return null; return loadsSorted().find((L) => L.date === date && L.lorry === l && n(L.no) !== n(except)) || null; };
/* ---------- Add: load form ---------- */
let F = null, M = null, mode = 'entry';
const blankLoad = () => ({ no: null, date: TODAY, lorry: '', item: 'Nukalu', note: '', kirayi_override: null, sales: [{ acc: '', detail: '', kg: '', rate: '' }], purchases: [{ acc: '', detail: '', kg: '', rate: '', extra: '', date: '' }] });
// Trip form: put a broker on a line, change it, or take it off. The party typed before stays as the party behind the broker.
function setLineBroker(side, x, name) {
  if (canonAcc(x.acc) !== name) delete x.brok; // a brokerage typed for the earlier broker does not carry over
  const had = brokers().includes(canonAcc(x.acc)), split = side === 'purchases' && !had;
  if (name && !had) x.detail = [x.acc, split ? x.detail : ''].map((t) => String(t || '').trim()).filter(Boolean).join(' – ');
  if (name) x.acc = name;
  else if (had) [x.acc, x.detail] = side === 'purchases' ? splitDet(x.detail) : [x.detail, ''];
}
// A line with a weight or rate but no party would be dropped on saving, so ask for it first.
// Brokerage typed on a trip line, ₹ per quintal: '' = the broker's usual rate, NaN = not a number.
const brokIn = (v) => { const t = String(v ?? '').trim().replace(/,/g, ''); if (!t) return ''; const r = Number(t); return Number.isFinite(r) && r >= 0 ? r : NaN; };
const brokBad = () => F.sales.concat(F.purchases).some((x) => Number.isNaN(brokIn(x.brok)));
const ownBrok = (x) => (brokers().includes(canonAcc(x.acc)) && brokIn(x.brok) !== '' ? { brok: brokIn(x.brok) } : {});
const brokTxt = (x) => (x.brok != null ? ` · brokerage ₹${n(x.brok)}/q` : '');
// Extra amount on a trip line, on top of weight × rate: '' = none, NaN = not a number. It may be minus (a cut).
const extraIn = (v) => { const t = String(v ?? '').replace(/[,₹\s]/g, '').replace('−', '-'); if (!t) return ''; const r = Number(t); return Number.isFinite(r) ? r : NaN; };
const extraBad = (lines) => (lines.some((x) => Number.isNaN(extraIn(x.extra))) ? 'Extra amount must be a number' : lines.some((x) => !extraIn(x.extra) && String(x.extraFor || '').trim()) ? 'Enter the extra amount' : '');
const ownExtra = (x) => { const v = extraIn(x.extra), t = String(x.extraFor || '').trim(); return v ? { extra: v, ...(t ? { extraFor: t } : {}) } : {}; };
const extraAdd = (x, purchase) => { const t = HTC.extraTxt(x, purchase); return t ? ' · ' + t : ''; };
const lineGap = () => F.sales.concat(F.purchases).some((x) => !String(x.acc || '').trim() && (n(x.kg) || n(x.rate) || extraIn(x.extra) || String(x.detail || x.to || '').trim()));
function lineHtml(side, x, i) {
  const pre = `${side}.${i}`, bk = brokers().includes(canonAcc(x.acc)) ? canonAcc(x.acc) : '';
  return `<div class="line"><div class="row"><b>${side === 'sales' ? 'Sold to (karchu)' : 'Bought from (jama)'} ${i + 1}</b><span class="sp"></span><button class="ghost" data-act="rmline" data-side="${side}" data-i="${i}" aria-label="Remove line">✕</button></div>
   <label>Broker (if any)</label><div class="seg brk" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:0">${[''].concat(brokers()).map((bn) => `<button type="button" class="${bk === bn ? 'on' : ''}" data-act="lpick" data-side="${side}" data-i="${i}" data-v="${esc(bn)}">${esc(bn.replace(/ \(.*\)/, '') || 'None')}</button>`).join('')}</div>${newBrokerHtml(pre)}
   ${bk ? '' : `<label>Party</label><input list="accs" data-f="${pre}.acc" value="${esc(x.acc)}" placeholder="e.g. Murali Krishna RI TLD">`}
   ${side === 'purchases' && (x.date || (F.rejected || []).length) ? `<label>Ledger date (when loaded on another day)</label><input type="date" data-f="${pre}.date" value="${esc(toIso(x.date || F.date))}">` : ''}
   ${bk || x.detail ? `<label>${bk ? (side === 'purchases' ? 'Mill behind the broker' : 'Party behind the broker (blank if direct)') : 'Party behind them (optional)'}</label><input list="${side === 'purchases' ? 'mills' : 'dets'}" data-f="${pre}.detail" data-br="${esc(bk)}" value="${esc(x.detail)}" placeholder="${side === 'purchases' ? 'the mill' : 'e.g. Vaibhava Lakshmi Poultry, Bayyanagudem'}">` : ''}
   ${side === 'sales' ? `<label>Delivered to (optional)</label><input list="tos" data-f="${pre}.to" data-br="${esc(bk)}" value="${esc(x.to)}" placeholder="where the lorry was unloaded">` : ''}
   ${side === 'sales' && (x.date || (F.rejected || []).length) ? `<label>Ledger date (when sold again)</label><input type="date" data-f="${pre}.date" value="${esc(toIso(x.date || F.date))}">` : ''}
   ${side === 'sales' && F.gd_load && !x.gd ? '' : gdSeg(side === 'sales', x.gd, 'lgd', `data-side="${side}" data-i="${i}"`)}${x.gd ? `<label>Bags</label><input inputmode="numeric" data-f="${pre}.bags" value="${esc(x.bags || '')}" placeholder="number of bags">` : ''}
   <div class="grid"><div><label>Weight kg (book)</label><input inputmode="decimal" data-f="${pre}.kg" value="${esc(x.kg)}" placeholder="leave blank if not known"></div>
   <div><label>Rate ₹/q</label><input inputmode="decimal" data-f="${pre}.rate" value="${esc(x.rate)}"></div>
   ${bk ? `<div><label>Brokerage ₹/q (this trip)</label><input inputmode="decimal" data-f="${pre}.brok" value="${esc(x.brok)}" placeholder="usual: ${n(brokerRates()[bk])}"></div>` : ''}
   <div><label>Extra amount ₹ (optional)</label><input inputmode="decimal" data-f="${pre}.extra" value="${esc(x.extra || '')}" placeholder="on top of weight × rate"></div>
   <div><label>Extra is for</label><input data-f="${pre}.extraFor" value="${esc(x.extraFor || '')}" placeholder="${side === 'purchases' ? 'mamulu/hamali' : 'e.g. hamali, loading'}"></div></div></div>`;
}
// Which firm's GST a trip is in: by its date until a button is tapped, then as chosen (saved as `firm`).
const loadFirmHtml = (L) => (HTC.oneFirm ? '' : `<label>Firm (GST)</label>${firmSeg(HTC.firmOfLoad(L), 'lfirm')}${gstWarn(HTC.firmOfLoad(L), L.date)}`);
function loadFormHtml() {
  const L = F;
  return `<div class="card"><h3>${L.no ? 'Edit ' + esc(tRef(L.no, true)) : 'New trip'}</h3>
   <div class="grid"><div><label>Date</label><input type="date" data-f="date" value="${esc(toIso(L.date))}"></div>
   <div><label>Lorry no.</label><input autocapitalize="characters" data-f="lorry" value="${esc(L.lorry)}" placeholder="blank if not known"></div>
   <div><label>Item</label><select data-f="item">${ITEMS.map((i) => `<option ${i === L.item ? 'selected' : ''}>${i}</option>`).join('')}</select></div></div>
   <div id="firmbox">${loadFirmHtml(L)}</div>
   ${L.sales.map((x, i) => lineHtml('sales', x, i)).join('')}<button class="alt" data-act="addline" data-side="sales">＋ Add sale line</button>
   ${L.purchases.map((x, i) => lineHtml('purchases', x, i)).join('')}<button class="alt" data-act="addline" data-side="purchases">＋ Add purchase line</button>
   ${L.gd_load ? `<div class="line"><div class="row"><b>From our godown (jama)</b><span class="sp"></span><button class="ghost" data-act="rmgdload" aria-label="Remove our godown">✕</button></div>
   <div class="grid"><div><label>Weight kg</label><input inputmode="decimal" data-f="gd_load.kg" value="${esc(L.gd_load.kg || '')}" placeholder="leave blank if not known"></div><div><label>Bags</label><input inputmode="numeric" data-f="gd_load.bags" value="${esc(L.gd_load.bags || '')}" placeholder="number of bags"></div><div><label>Rate ₹/q (optional)</label><input inputmode="decimal" data-f="gd_load.rate" value="${esc(L.gd_load.rate || '')}" placeholder="blank = godown average"></div></div></div>` : L.sales.some((x) => x.gd) ? '' : '<button class="alt" data-act="addgdload">＋ Add from our godown</button>'}
   ${L.gd_back ? `<div class="line"><div class="row"><b>Back in our godown</b><span class="sp"></span><button class="ghost" data-act="rmgdback" aria-label="Remove what came back">✕</button></div>
   <div class="grid"><div><label>Date unloaded</label><input type="date" data-f="gd_back.date" value="${esc(toIso(L.gd_back.date))}"></div><div><label>Weight kg</label><input inputmode="decimal" data-f="gd_back.kg" value="${esc(L.gd_back.kg || '')}"></div><div><label>Bags</label><input inputmode="numeric" data-f="gd_back.bags" value="${esc(L.gd_back.bags || '')}"></div>
   <div><label>Kirayi so far ₹</label><input inputmode="decimal" data-f="kirayi_override" value="${esc(L.kirayi_override ?? '')}"></div></div></div>` : ''}
   ${(L.rejected || []).length || L.kirayi_extra || HTC.inward(L) ? `<label>${kxName(L)} ₹</label><input inputmode="decimal" data-f="kirayi_extra" value="${esc(L.kirayi_extra || '')}">` : ''}
   <label>Note</label><input data-f="note" value="${esc(L.note)}">
   <div class="row" style="margin-top:12px"><button data-act="reviewload">Check & save</button>${L.no ? '<button class="ghost" data-act="cancel">Cancel</button><span class="sp"></span><button class="ghost" style="color:var(--bad)" data-act="deltrip">Delete trip</button>' : ''}</div>
   <div id="review"></div></div>`;
}
function cleanLoad(L) {
  const c = JSON.parse(JSON.stringify(L));
  c.lorry = String(c.lorry || '').toUpperCase().replace(/\s+/g, '');
  c.sales = c.sales.filter((x) => x.acc.trim()).map((x) => ({ acc: canonAcc(x.acc), detail: joinDet(x.detail, x.to, brokers().includes(canonAcc(x.acc))), kg: n(x.kg), rate: n(x.rate), ...(x.date && x.date !== c.date ? { date: x.date } : {}), ...ownExtra(x), ...ownBrok(x), ...(x.gd ? { gd: true, bags: gNum(x.bags) } : {}) }));
  c.purchases = c.purchases.filter((x) => x.acc.trim()).map((x) => ({ acc: canonAcc(x.acc), detail: x.detail.trim(), kg: n(x.kg), rate: n(x.rate), extra: 0, date: x.date || '', ...ownExtra(x), ...ownBrok(x), ...(x.gd ? { gd: true, bags: gNum(x.bags) } : {}) }));
  if (gNum(c.kirayi_extra)) c.kirayi_extra = gNum(c.kirayi_extra); else delete c.kirayi_extra;
  if (c.gd_back) c.gd_back = { ...c.gd_back, kg: gNum(c.gd_back.kg), bags: gNum(c.gd_back.bags) };
  if (c.gd_load) c.gd_load = { kg: gNum(c.gd_load.kg), bags: gNum(c.gd_load.bags), ...(gNum(c.gd_load.rate) ? { rate: gNum(c.gd_load.rate) } : {}), at: Math.min(n(c.gd_load.at ?? c.purchases.length), c.purchases.length) };
  return c;
}
// The part of a lorry loaded from our godown, in words: "10,000 kg · 200 bags · @ ₹2,600/q".
const gdLoadTxt = (g) => (n(g.kg) ? num(g.kg) + ' kg' : 'weight pending') + (n(g.bags) ? ` · ${num(g.bags)} bags` : '') + (n(g.rate) ? ` · @ ₹${num(g.rate)}/q` : '');
// Lowest selling rate for a lorry with godown rice on it, checked against its cheapest sale.
const gdLoadFloor = (c) => { const S = c.sales.filter((x) => x.rate), x = S.length ? S.reduce((a, b) => (b.rate < a.rate ? b : a)) : c.sales[0]; return c.gd_load && x ? floorHtml(c.item, c.sales.reduce((t, s) => t + s.kg, 0), x.acc, x.rate, n(c.gd_load.rate)) : ''; };
function summaryHtml(c) {
  const k = HTC.loadCalc(c, brokerRates());
  const known = new Set(accNames());
  const newA = [...new Set(c.sales.concat(c.purchases).map((x) => x.acc))].filter((a) => !known.has(a));
  return `<div class="doubt" style="margin-top:12px"><b>Check before saving</b><br>${esc(c.date)} · ${esc(c.lorry || 'vehicle pending')} · ${esc(c.item)}${HTC.oneFirm ? '' : ` · <b>${FNAME[HTC.firmOfLoad(c)]}</b>`}<br>
   ${c.sales.map((x) => `Karchu: ${esc(x.acc)}${esc(saleTxt(x, ' – '))} · ${x.kg ? num(x.kg) + ' kg' : 'weight pending'} @ ₹${num(x.rate)}${esc(extraAdd(x))} = ${inr(HTC.lineValue(x))}${brokTxt(x)}${x.gd ? ' · <b>from godown</b>' : ''}`).join('<br>')}<br>
   ${c.purchases.map((x) => `Jama: ${esc(x.acc)}${x.detail ? ' – ' + esc(x.detail) : ''} · ${x.kg ? num(x.kg) + ' kg' : 'weight pending'} @ ₹${num(x.rate)}${esc(extraAdd(x, true))} = ${inr(HTC.lineValue(x))}${brokTxt(x)}${x.gd ? ' · <b>into godown</b>' : ''}`).join('<br>')}<br>
   ${c.gd_load ? `Jama: <b>Our godown</b> · ${gdLoadTxt(c.gd_load)}, from stock<br>` : ''}${c.gd_back ? `Back in our godown on ${esc(c.gd_back.date)}: ${num(c.gd_back.kg)} kg, ${inr(k.backV)} into stock<br>` : ''}Margin ${inr(k.margin)} · kirayi ${inr(k.kirayi)} · brokerage ${inr(k.brok)} · profit <b>${inr(k.profit)}</b>${c.sales.filter((x) => x.gd).map((x) => floorHtml(c.item, c.sales.reduce((t, s) => t + s.kg, 0), x.acc, x.rate)).join('')}${gdLoadFloor(c)}${gdLoadHtml(c)}
   ${newA.length ? `<br><b>New account(s) will be opened:</b> ${newA.map(esc).join(', ')}` : ''}</div>
   ${(() => { const m = !c.no && sameDay(c.date, c.lorry); return m ? `<div class="doubt" style="margin-top:8px">${esc(tRef(m.no))} already has lorry ${esc(m.lorry)} on ${esc(m.date)}.</div><div class="row" style="margin-top:8px"><button class="warn" data-act="saveload" data-join="${esc(m.no)}">Add to ${esc(tRef(m.no, true))}</button><button class="ghost" data-act="saveload">Save as new trip</button></div>` : `<div class="row" style="margin-top:8px"><button class="warn" data-act="saveload">Confirm & save</button></div>`; })()}`;
}
async function joinLines(no, sales, purchases, how, gdl, kir = 0) { // gdl = the part from our godown, added to what the trip already has from there
  const L = JSON.parse(JSON.stringify(D.loads[String(no)]));
  const before = (L.purchases || []).length;
  L.sales = (L.sales || []).concat(sales); L.purchases = (L.purchases || []).concat(purchases);
  if (gdl) { const g = L.gd_load; L.gd_load = g ? { kg: n(g.kg) && gdl.kg ? HTC.r2(n(g.kg) + gdl.kg) : 0, bags: n(g.bags) + gdl.bags, ...(n(g.rate) || gdl.rate ? { rate: n(g.rate) && gdl.rate && n(g.kg) && gdl.kg ? HTC.r2((n(g.kg) * n(g.rate) + gdl.kg * gdl.rate) / (n(g.kg) + gdl.kg)) : gdl.rate || n(g.rate) } : {}), at: n(g.at) } : { ...gdl, at: before + n(gdl.at) }; }
  if (kir) L.kirayi_extra = n(L.kirayi_extra) + kir;
  await ensureAccounts(sales.concat(purchases).map((x) => x.acc));
  await db.doc('loads/' + L.no).set(L); D.loads[String(L.no)] = L;
  await addLog(`Load #${L.no} ${L.lorry}`.trim(), how, '–', sales.map((x) => `sold ${x.acc}${x.detail ? ' – ' + x.detail : ''} ${x.kg ? num(x.kg) + 'kg' : 'weight pending'} @${x.rate}${extraAdd(x)}${x.gd ? ' from godown' : ''}`).concat(purchases.map((x) => `bought ${x.acc}${x.detail ? ' – ' + x.detail : ''} ${x.kg ? num(x.kg) + 'kg' : 'weight pending'} @${x.rate}${extraAdd(x, true)}${x.gd ? ' into godown' : ''}`), gdl ? `from our godown ${gdLoadTxt(gdl)}` : [], kir ? `kirayi ₹${num(kir)}` : []).join(', '));
  return L;
}
// `kirayi_extra`: the second run after a factory rejected the load, or what was paid to bring mill stock to our godown.
const kxName = (L) => (!(L.rejected || []).length && HTC.inward(L) ? 'Kirayi to our godown' : 'Extra kirayi');
const loadDesc = (L) => [L.date, L.lorry || 'no vehicle', L.item].concat(L.firm ? FNAME[L.firm] : [], (L.sales || []).map((x) => `sold ${x.acc}${saleTxt(x, ' – ')} ${x.kg ? num(x.kg) + 'kg' : '–'} @${x.rate}${extraAdd(x)}${brokTxt(x)}${x.gd ? ' from godown' : ''}${x.date && x.date !== L.date ? ' on ' + x.date : ''}`), (L.purchases || []).map((x) => `bought ${x.acc}${x.detail ? ' – ' + x.detail : ''} ${x.kg ? num(x.kg) + 'kg' : '–'} @${x.rate}${extraAdd(x, true)}${brokTxt(x)}${x.gd ? ' into godown' : ''}`), L.gd_load ? `from our godown ${gdLoadTxt(L.gd_load)}` : [], L.gd_back ? `back in our godown ${num(L.gd_back.kg)}kg on ${L.gd_back.date}` : [], n(L.kirayi_extra) ? `${kxName(L).toLowerCase()} ₹${num(L.kirayi_extra)}` : []).join(', ');
// Delete trip: shows the trip as it is saved (not what is typed in the form) and what changes, then asks once more.
function deleteTripHtml(L) {
  const pb = Object.values(D.bills).filter((b) => (b.links || []).some((l) => String(l.load) === String(L.no))).map((b) => b.no), sb = (L.sale_bills || []).map((b) => b.no);
  const lines = (side, word) => (L[side] || []).map((x) => `${word}: ${esc(x.acc)}${side === 'sales' ? esc(saleTxt(x, ' – ')) : x.detail ? ' – ' + esc(x.detail) : ''} · ${x.kg ? num(x.kg) + ' kg' : 'weight pending'} = ${inr(HTC.lineValue(x))}<br>`).join('');
  return `<div class="doubt" style="margin-top:12px"><b style="color:var(--bad)">Delete ${esc(tRef(L.no, true))}?</b><br>${esc(L.date)} · ${esc(vehFmt(L.lorry) || 'vehicle pending')} · ${esc(L.item)}<br>${lines('sales', 'Karchu')}${lines('purchases', 'Jama')}${L.gd_load ? `Jama: Our godown · ${gdLoadTxt(L.gd_load)}, goes back to the stock<br>` : ''}${L.gd_back ? `Back in our godown · ${num(L.gd_back.kg)} kg, comes out of the stock<br>` : ''}
   These amounts come off the party balances and the profit. Payments do not change.${pb.length ? `<br>Purchase bill ${pb.map(esc).join(', ')} stays in Bills.` : ''}${sb.length ? `<br>Our sale bill ${sb.map(esc).join(', ')} will wait on Home for another trip.` : ''}</div>
   <div class="row" style="margin-top:8px"><button class="warn" style="background:var(--bad);color:var(--paper)" data-act="deltrip2">Yes, delete ${esc(tRef(L.no, true))}</button><button class="ghost" data-act="deltripno">No, keep it</button></div>`;
}
// Nothing is erased: the trip is only marked removed, so it can be brought back.
async function deleteTrip() {
  const no = String(F.no), old = D.loads[no], name = tRef(no); if (!old) return toast('This trip is already deleted');
  const mine = (l) => String(l.load) === no, linked = Object.entries(D.bills).filter(([, b]) => (b.links || []).some(mine));
  await db.doc('loads/' + no).update({ removed: true, removedOn: TODAY, ...(linked.length ? { removedLinks: linked.map(([bill, b]) => ({ bill, links: b.links.filter(mine) })) } : {}) }); delete D.loads[no];
  // Its purchase bills stay with the mill but let go of the trip number, so a new trip with this number does not pick them up.
  for (const [id, b] of linked) {
    const ch = { links: b.links.filter((l) => !mine(l)) }, acc = billParty(b); if (acc && !b.acc) ch.acc = acc;
    await db.doc('bills/' + id).update(ch); D.bills[id] = { ...b, ...ch };
  }
  await addLog(`Load #${no} ${old.lorry || ''}`.trim(), 'Load deleted', loadDesc(old), 'Deleted');
  toast(`${name} deleted`); F = null; NB = null; mode = 'entry'; busy = false; location.hash = '#trips'; render();
}
// Once saved, it goes back to the page he came from (Saketh, 30 Dec 2026), the same as the Back button.
async function saveLoad(joinNo) {
  if (lineGap()) return toast('Choose the party'); if (brokBad()) return toast('Brokerage must be a number');
  const badX = extraBad(F.sales.concat(F.purchases)); if (badX) return toast(badX);
  // Purchase lines whose account or mill changed (a broker was added): their bills must follow to the new one.
  const moved = F.purchases.map((x) => ({ was: x.was, wasMill: x.wasMill || '', acc: canonAcc(x.acc), mill: x.detail.trim() })).filter((m) => m.was && m.acc && (m.was !== m.acc || m.wasMill !== m.mill));
  const c = cleanLoad(F);
  const into = joinNo ? D.loads[String(joinNo)] : null;
  if (c.gd_back && !c.gd_back.kg) return toast('Enter the weight that came back to our godown');
  if (c.gd_load && !c.gd_back && !c.sales.length && !(into && (into.sales || []).length)) return toast('Choose who the godown stock was sold to');
  if (!c.sales.length && !c.purchases.length && !c.gd_load) return toast('Add at least one line');
  if (joinNo) { await joinLines(joinNo, c.sales, c.purchases, 'Lines added to existing load (same lorry, same day)', c.gd_load, n(c.kirayi_extra)); toast(`Added to ${tRef(joinNo, true)}`); F = null; mode = 'entry'; busy = false; UI.back(); return; }
  const isNew = !c.no;
  const old = isNew ? null : D.loads[String(c.no)];
  if (!isNew && !old) return toast('This trip was deleted on another phone');
  await ensureAccounts(c.sales.concat(c.purchases).map((x) => x.acc));
  if (isNew) c.no = await db.newTrip(c, nextNo()); else await db.doc('loads/' + c.no).set(c);
  D.loads[String(c.no)] = c;
  if (!isNew && moved.length) for (const [id, bl] of Object.entries(D.bills)) {
    let hit = false;
    const links = (bl.links || []).map((l) => {
      if (String(l.load) !== String(c.no) || c.purchases.some((x) => linkIs(l, c.no, x.acc, x.detail))) return l;
      const m = moved.find((k) => linkIs(l, c.no, k.was, k.wasMill)); if (!m) return l;
      hit = true; return purLink(c.no, m.acc, m.mill);
    });
    if (hit) { await db.doc('bills/' + id).update({ links }); D.bills[id] = { ...bl, links }; }
  }
  await addLog(`Load #${c.no} ${c.lorry}`.trim() + (isNew ? ' (new)' : ''), isNew ? 'Load added' : 'Load edited', isNew ? '–' : loadDesc(old), loadDesc(c));
  toast(`${tRef(c.no)} saved`); F = null; mode = 'entry'; busy = false; UI.back();
}

/* ---------- Add: money form ---------- */
const MTYPES = { Paid: ['Paid', 'Paid (mill a/c / cash)'], Received: ['Received', 'Received (mill a/c / cash)'], 'Mamulu (jama)': ['Received', 'Mamulu'], 'Advance (jama)': ['Received', 'Advance'], 'Old balance (jama)': ['Received', 'Old balance'], 'Old balance (karchu)': ['Paid', 'Old balance'], 'Transfer (jama)': ['Received', 'Transfer'], 'Transfer (karchu)': ['Paid', 'Transfer'], 'Settlement (jama)': ['Received', 'Settlement'], 'Settlement (karchu)': ['Paid', 'Settlement'], 'OD withdrawn': ['OD withdrawn', 'Hanuman Traders OD a/c'] };
const PMODE = { bank: 'Bank', cash: 'Cash' };
const modeOf = (m) => (m.mode === 'bank' ? 'bank' : 'cash'); // a payment without a tag counts as cash (Saketh 19-12)
const oldKind = (k) => ['Old balance', 'Transfer', 'Settlement'].includes((MTYPES[k] || [])[1]); // no bank or cash: no money moved
const PCAT = { pay: 'Payment', transfer: 'Transfer', settle: 'Settlement', old: 'Old balance' };
const catOf = (m) => (HTC.isTransfer(m) ? 'transfer' : HTC.isSettlement(m) ? 'settle' : HTC.isOld(m) ? 'old' : 'pay');
const modeSeg = (cur, act) => `<label>Bank or cash</label><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:0;max-width:320px">${Object.entries(PMODE).map(([k, t]) => `<button type="button" class="${cur === k ? 'on' : ''}" data-act="${act}" data-v="${k}">${k === 'bank' ? '🏦 ' : '💵 '}${t}</button>`).join('')}</div>`;
// How the money went on the form: one way, or one amount split over cash, bank and transfer (Saketh 24-12).
// Each part is saved as its own entry (bank and cash keep their mode, a transfer is the Transfer category), so every total counts it right. Parts of one payment share the same `split` id.
const PWAY = { cash: '💵 Cash', bank: '🏦 Bank', transfer: '🔁 Transfer' };
const wayName = (k) => PWAY[k].slice(3);
const amtIn = (v) => n(String(v || '').replace(/,/g, ''));
// An amount as it is typed: commas the Indian way (12,34,567), at most two digits of paise.
function amtFmt(v) { const t = String(v ?? '').replace(/rs\.?/i, '').trim(), [i, ...d] = t.replace(/[^0-9.]/g, '').split('.'); return (t[0] === '-' ? '-' : '') + i.replace(/(\d)(?=(\d\d)+\d$)/g, '$1,') + (d.length ? '.' + d.join('').slice(0, 2) : ''); }
const amtWords = (v) => { const p = Math.round(amtIn(v) * 100); return p > 0 && p < 1e12 ? ST.words(Math.floor(p / 100), p % 100) : ''; };
// Puts the commas in the box he is typing in and keeps the cursor after the same digit.
function amtType(t) {
  const upto = t.value.slice(0, t.selectionStart).replace(/[^0-9.-]/g, '').length, v = amtFmt(t.value);
  if (v !== t.value) { let p = 0; for (let k = 0; k < upto && p < v.length; p++) if (v[p] !== ',') k++; t.value = v; t.setSelectionRange(p, p); }
  const w = t.id && $('#' + t.id + '-words'); if (w) w.textContent = amtWords(v);
}
const noWay = () => M.kind === 'OD withdrawn' || oldKind(M.kind);
const splitIn = () => Object.keys(PWAY).map((k) => [k, amtIn(M['split_' + k])]);
function splitLeftHtml() {
  const total = amtIn(M.amount), left = HTC.r2(total - splitIn().reduce((t, [, v]) => t + v, 0));
  return !total ? 'Fill the full amount at the top first.' : left > 0 ? `<b class="bcr">${inr(left)} left to fill</b> of ${inr(total)}` : left < 0 ? `<b class="bcr">${inr(-left)} more than the amount</b> of ${inr(total)}` : `<b class="bdr">✓ Adds up to ${inr(total)}</b>`;
}
// Total and parts of a split payment that is already saved.
const splitParts = (m) => (m.split ? Object.values(D.money).filter((x) => x.split === m.split).sort((a, b) => n(a.seq) - n(b.seq)) : []);
const splitText = (list) => list.map((x) => `${HTC.isOld(x) ? PCAT[catOf(x)] : PMODE[modeOf(x)]} ${inr(x.amount)}`).join(' + ');
const blankMoney = () => ({ date: TODAY, kind: 'Paid', broker: '', acc: '', party: '', amount: '', note: '', mode: 'bank' });
// Firm of a payment on the form: as tapped, otherwise the guess. Shows what is due in each firm, so the choice is easy.
const moneyWho = () => { const acc = M.broker || canonAcc(M.acc), section = M.broker ? String(M.party || '').trim() : ''; return { acc, section, key: section ? ST.secKey(acc, D, { section }) : '' }; };
const moneyFirm = () => { const w = moneyWho(); return M.firm || guessFirm(M.date, (MTYPES[M.kind] || [])[0], w.acc, w.key); };
const PFIRM = { A: 'Anjana', H: 'Old Hanuman dues' };
// Check & save: the party's balance now and after this payment, by the same ledger rules as the Parties page.
// A payment through a broker shows the party behind the broker, then the broker's whole account.
function balAfterHtml(acc, section, type, amt) {
  const after = { ...D, money: { ...D.money, _new: { firm: moneyFirm(), date: M.date, type, acc, section, amount: amt, part: '', seq: 0 } } };
  const key = section ? ST.secKey(acc, D, { section }) : '';
  const bal = (data, k) => ((HTC.ledgers(data)[acc] || {}).rows || []).filter((e) => !k || ST.secKey(acc, data, e) === k).reduce((t, e) => t + e.karchu - e.jama, 0);
  const txt = (b) => (b > 0.5 ? `They owe us ${inr(b)}` : b < -0.5 ? `We owe them ${inr(-b)}` : 'Nil (settled)');
  const part = (name, k) => { const b = bal(after, k); return `<div style="margin-top:8px"><span class="muted">${esc(name)}</span><br>Balance now: ${txt(bal(D, k))}<br><b>Balance after this: <span class="${b > 0.5 ? 'bdr' : b < -0.5 ? 'bcr' : ''}">${txt(b)}</span></b></div>`; };
  const f = moneyFirm(), was = firmBal(acc, f, key), now = firmBal(acc, f, key, after);
  // The payment is bigger than what was due in that firm: the balance there changes side.
  const over = !HTC.oneFirm && Math.abs(was) > 0.5 && Math.abs(now) > 0.5 && (was > 0) !== (now > 0) ? `<div class="cr2" style="margin-top:8px;text-align:left"><b>This is ${inr(Math.abs(now))} more than the ${FSHORT[f]} due (${inr(Math.abs(was))}).</b> If it covers both firms, save it as two payments.</div>` : '';
  const firms = HTC.oneFirm ? '' : `<div style="margin-top:8px"><span class="muted">${section ? esc(section) + ', by firm, after this' : 'By firm, after this'}</span><br>Hanuman: ${balTxt(firmBal(acc, 'H', key, after))}<br>Anjana: ${balTxt(firmBal(acc, 'A', key, after))}</div>${over}`;
  return (section ? part(section, key) : '') + part(section ? acc + ' (whole account)' : acc, '') + firms;
}
async function saveMoney(confirmed) {
  const [type, part] = MTYPES[M.kind]; const amt = amtIn(M.amount);
  const acc = type === 'OD withdrawn' ? 'Hanuman Traders OD a/c' : M.broker ? M.broker : canonAcc(M.acc);
  const section = type !== 'OD withdrawn' && M.broker ? String(M.party || '').trim() : '';
  if (!amt || !acc) return toast('Fill party and amount');
  if (M.broker && !section && !M.whole) return toast('Choose the party behind ' + M.broker);
  const parts = noWay() ? [['', amt]] : M.mode === 'split' ? splitIn().filter(([, v]) => v) : [[M.mode, amt]];
  if (parts.some(([, v]) => v < 0) || HTC.r2(parts.reduce((t, [, v]) => t + v, 0)) !== HTC.r2(amt)) return toast('Cash, bank and transfer must add up to ' + inr(amt));
  const how = parts.length > 1 ? parts.map(([k, v]) => `${wayName(k)} ${inr(v)}`).join(' + ') : parts[0][0] ? wayName(parts[0][0]) : '';
  if (!confirmed) { $('#mreview').innerHTML = `<div class="doubt" style="margin-top:10px">${esc(M.date)} · <b>${esc(M.kind)}</b> · ${esc(acc)}${section ? ' – ' + esc(section) : ''} · <b>${inr(amt)}</b>${how ? ' · ' + how : ''}${type === 'OD withdrawn' || HTC.oneFirm ? '' : ` · <b>${PFIRM[moneyFirm()]}</b>`}${M.note ? ' · ' + esc(M.note) : ''}<br>${type === 'Paid' ? 'Goes in their ledger as Karchu.' : type === 'Received' ? 'Goes in their ledger as Jama.' : 'Not in any party ledger.'}${type === 'OD withdrawn' ? '' : balAfterHtml(acc, section, type, amt)}</div><div class="row" style="margin-top:8px"><button class="warn" data-act="savemoney2">Confirm & save</button></div>`; $('#mreview').scrollIntoView({ block: 'center' }); return; }
  if (type !== 'OD withdrawn') await ensureAccounts([acc]);
  const seq = Math.max(0, ...Object.values(D.money).map((m) => n(m.seq))) + 1;
  const doc = { date: M.date, type, acc, note: M.note.trim() || (part === 'Mamulu' || part === 'Advance' || part === 'Old balance' ? part : ''), part: part === 'Hanuman Traders OD a/c' ? acc : part };
  if (section) doc.section = section;
  if (type !== 'OD withdrawn' && !HTC.oneFirm) doc.firm = moneyFirm();
  if (parts.length > 1) doc.split = 's' + seq + uid();
  const docs = parts.map(([k, v], i) => ['m' + String(seq + i).padStart(3, '0') + uid(), { ...doc, amount: v, seq: seq + i, ...(k === 'transfer' ? { part: 'Transfer' } : PMODE[k] ? { mode: k } : {}) }]);
  for (const [id, d] of docs) D.money[id] = d;
  await Promise.all(docs.map(([id, d]) => db.doc('money/' + id).set(d))); // all parts together, so a slow connection never leaves half a payment
  await addLog(acc + (section ? ' – ' + section : ''), `${M.kind}${doc.firm ? ' – ' + PFIRM[doc.firm] : ''}${how ? ' – ' + how : ''}${doc.note && doc.note !== part ? ' – ' + doc.note : ''} (${M.date})`, '–', inr(amt), 'money/' + docs[0][0]);
  toast('Saved'); M = blankMoney(); render();
}

/* ---------- Add: one book entry (like one block in the day book) ---------- */
let EN = null; // set by the Godown page: opens New lorry for stock coming in or going out
const brokers = () => Object.values(D.accounts).filter((a) => a.broker === true || n(a.brokerage) > 0).map((a) => a.name).sort();
// "Add new broker" under the broker buttons (Book entry and Payment). Only ever adds an account; never changes one.
let NB = null; // the open form: { on: 'entry' | 'money' | trip line such as 'sales.0', name, rate }
function newBrokerHtml(on) {
  if (!NB || NB.on !== on) return `<button type="button" class="ghost" style="width:100%;margin-top:6px" data-act="nbopen" data-v="${on}">+ Add new broker</button>`;
  return `<div class="doubt" style="margin-top:8px"><b>New broker</b>
   <label for="nbname">Broker name</label><input id="nbname" data-nb="name" value="${esc(NB.name)}" placeholder="e.g. Vinayaka Brokers" autocomplete="off">
   <label for="nbrate">Brokerage ₹ per quintal (if any)</label><input id="nbrate" inputmode="decimal" data-nb="rate" value="${esc(NB.rate)}" placeholder="blank if none">
   <div class="row" style="margin-top:10px"><button type="button" data-act="nbsave">Save broker</button><button type="button" class="ghost" data-act="nbcancel">Cancel</button></div></div>`;
}
async function saveBroker() {
  const f = NB; if (!f || f.saving) return;
  const form = f.on === 'money' ? M : null, [side, li] = f.on.split('.'), line = form ? null : F && F[side] && F[side][+li];
  if (!form && !line) return;
  const name = f.name.trim().replace(/\s+/g, ' '), rt = f.rate.trim().replace(/,/g, ''), rate = rt ? Number(rt) : 0;
  if (!name) return toast('Enter the broker name');
  if (!Number.isFinite(rate) || rate < 0) return toast('Brokerage must be a number');
  const pick = (nm) => { if (line) setLineBroker(side, line, nm); else { form.broker = nm; form.party = ''; } if (NB === f) NB = null; if (tab === 'add') render(); };
  const have = Object.values(D.accounts).find((x) => x.name === name || (accKey(name) && accKey(x.name) === accKey(name)));
  if (have) {
    if (!brokers().includes(have.name)) return toast(have.name + ' is already a party in the books. Use a different name for the broker.');
    pick(have.name); return toast(have.name + ' is already a broker. Selected.');
  }
  f.saving = true;
  try {
    const id = 'a' + String(Object.keys(D.accounts).length + 1).padStart(3, '0') + Date.now().toString(36).slice(-3) + uid();
    const doc = { name, folio: '', brokerage: rate, broker: true };
    await db.doc('accounts/' + id).set(doc); D.accounts[id] = doc;
    fillLists(); pick(name); toast('Broker added: ' + name);
    await addLog(name, 'Broker added', '–', rate ? `brokerage ₹${rate}/q` : 'no brokerage');
  } finally { f.saving = false; }
}

/* ---------- A factory rejected the load ---------- */
// "Factory rejected this load" on a trip: a new sale to another party, or back to our godown. HTC.reject works out the trip; the
// rejected sale is taken out, so nothing stays in that factory's ledger (Saketh, 1 Jan 2027), and the trip keeps a note of it.
let RJ = null; // { no, i, sig, to, kept, date, sale: { acc, detail, to }, rate, kg, bags, extra, kir, from }
const rejOpen = (L) => (L.bills_off || []).filter((b) => b.cx && !b.done); // cancelled as rejected, and not yet told where the load went
const rejLive = (L) => (L.bills_off || []).filter((b) => !b.cx); // taken off here, still a good bill in the Bills app
const rejText = (L, r) => {
  const nos = (L.bills_off || []).filter((b) => b.cx && (r.bills || []).includes(b.fid)).map((b) => billNo(b.no)), who = r.acc + saleTxt(r, ' – ');
  return `${who} ${r.kept ? `kept ${num(r.kept)} kg and rejected the rest` : 'rejected this load'}, ${r.to === 'godown' ? 'unloaded at our godown' : 'sold again'} on ${r.date}${r.more ? `, with more loaded from ${r.more.join(' and ')}` : ''}.${nos.length ? ` Bill ${nos.join(', ')} cancelled.` : ''}`;
};
const rejFits = (b, x) => HTC.buyerFits(b, x, (a) => brokers().includes(a));
// The bills that come off with this sale. When its cancelled bill is already off, the ones still on the trip are the new ones.
function rejBills(L) {
  if (n(RJ.kept)) return [];
  const on = L.sale_bills || [], x = L.sales[RJ.i]; if (rejOpen(L).length) return [];
  return L.sales.length === 1 && on.length === 1 ? on : on.filter((b) => rejFits(b, x));
}
// A newer bill of the same lorry fills the new sale: the one on the trip already, or one waiting on Home.
function rejNewBill(L) {
  const old = new Set(rejBills(L).concat(L.bills_off || []).map((b) => b.fid)), last = Math.max(0, ...[...old].map((f) => n(String(f).replace('atc-', ''))));
  return old.size ? ANB.filter((b) => b.vehicle === L.lorry && !old.has(b.fid) && n(b.fid.replace('atc-', '')) > last && HTC.dkey(b.date) >= HTC.dkey(L.date) && !(SB.ignored || []).includes(b.fid) && Object.values(D.loads).every((o) => o.no === L.no || !(o.sale_bills || []).some((y) => y.fid === b.fid)))[0] : null;
}
function rejStart() {
  const L = D.loads[RJ.no], c = HTC.loadCalc(L.sales.some((x) => n(x.kg)) ? L : { ...L, sales: [{ kg: L.purchases.concat(L.gd_load || []).reduce((t, x) => t + n(x.kg), 0) }] }, {});
  Object.assign(RJ, { sig: JSON.stringify(L), to: 'party', kept: '', krate: '', date: HTC.dkey(TODAY) > HTC.dkey(L.date) ? TODAY : L.date, sale: { acc: '', detail: '', to: '' }, rate: '', kg: null, bkg: null, bags: '', extra: '', more: [], kir: String(c.kirayi - c.kx || ''), from: '' });
  const b = rejNewBill(L); if (!b) return;
  const w = UI.billSale(b, L.no), it = (b.items || []).filter((x) => x.rate);
  RJ.date = b.date; RJ.sale = { acc: w.acc, detail: w.detail, to: w.to }; RJ.from = b.no; if (b.qtl) RJ.kg = String(HTC.r2(b.qtl * 100)); if (it.length) RJ.rate = String(HTC.r2(it.reduce((t, x) => t + x.kg * x.rate, 0) / (it.reduce((t, x) => t + x.kg, 0) || 1)) || it[0].rate);
}
// Weights until he types his own: what that factory did not keep, and everything loaded that is not sold.
const moreKg = () => RJ.more.reduce((t, m) => t + amtIn(m.kg), 0), moreWho = (m) => m.acc + (m.detail ? ' – ' + m.detail : '');
const rejKg = (L) => RJ.kg ?? (n(L.sales[RJ.i].kg) ? String(HTC.r2(n(L.sales[RJ.i].kg) - amtIn(RJ.kept) + moreKg())) : '');
const rejBack = (L) => RJ.bkg ?? String(Math.max(0, HTC.r2(L.purchases.concat(L.gd_load || []).reduce((t, x) => t + (x.gd ? 0 : n(x.kg)), 0) - L.sales.reduce((t, x, i) => t + (x.gd || i === RJ.i ? 0 : n(x.kg)), 0) - n((L.gd_back || {}).kg) - amtIn(RJ.kept))) || '');
// Under "Weight kept", as he types: how much was rejected. With no weight on the sale yet, out of what was loaded and not sold to others.
function rejRest(L) {
  const x = L.sales[RJ.i], kept = amtIn(RJ.kept); if (!kept) return '';
  const all = n(x.kg) || (x.gd ? 0 : HTC.r2(L.purchases.concat(L.gd_load || []).reduce((t, y) => t + (y.gd ? 0 : n(y.kg)), 0) - L.sales.reduce((t, y, i) => t + (y.gd || i === RJ.i ? 0 : n(y.kg)), 0) - n((L.gd_back || {}).kg)));
  if (!(all > 0)) return ''; const of = `${num(all)} kg${n(x.kg) ? '' : ' loaded'}`;
  return kept >= all ? `<b class="dr">More than they could keep: the load is ${of}</b>` : `Rejected: <b class="dr">${num(all - kept)} kg</b> of ${of}`;
}
function openReject(no) {
  const L = D.loads[String(no)]; if (!L || !(L.sales || []).length) return toast('This trip has no sale on it');
  const open = rejOpen(L), hit = L.sales.findIndex((x) => open.some((b) => b.party && rejFits(b, x)));
  document.querySelector('.loadview')?.remove(); RJ = { no: String(no), i: Math.max(0, hit) }; rejStart();
  const el = document.createElement('div'); el.className = 'loadview'; el.id = 'rejview'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Factory rejected'); document.body.appendChild(el); drawReject(); el.scrollTop = 0;
}
function closeReject() { RJ = null; $('#rejview')?.remove(); }
function drawReject() {
  const el = $('#rejview'), L = RJ && D.loads[RJ.no]; if (!el || !L) return closeReject();
  const x = L.sales[RJ.i], s = RJ.sale, bk = brokers().includes(canonAcc(s.acc)) ? canonAcc(s.acc) : '', who = (y) => y.acc + saleTxt(y, ' – '), off = rejBills(L), party = RJ.to === 'party';
  const ch = (k, v, t, on) => `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${!!on}" data-act="rejset" data-k="${k}" data-v="${esc(v)}">${t}</button>`;
  const box = (k, label, v, more = '') => `<div><label for="rj-${k}">${label}</label><input id="rj-${k}" data-rj="${k}" value="${esc(v)}" ${more || 'inputmode="decimal"'}></div>`;
  const date = (t) => box('date', t, toIso(RJ.date), 'type="date"');
  el.innerHTML = `<div style="max-width:720px;margin:0 auto"><div class="row" style="margin-bottom:10px"><button class="ghost" data-act="rejcancel">← Back</button></div>
   <div class="card"><h2>Factory rejected</h2><p class="muted">${esc(tRef(L.no))} · ${esc(vehFmt(L.lorry) || 'vehicle pending')} · ${esc(who(x))}${n(x.kg) ? ' · ' + num(x.kg) + ' kg' : ''}</p>
    ${L.sales.length > 1 ? `<label>Who rejected it?</label><div class="chips2">${L.sales.map((y, i) => ch('i', i, esc(who(y)), i === RJ.i)).join('')}</div>` : ''}
    <label>Where is the load going?</label><div class="chips2">${ch('to', 'party', 'New factory', party)}${ch('to', 'godown', 'Our godown', !party)}</div>
    <div class="grid"${n(x.rate) ? ' style="grid-template-columns:1fr"' : ''}>${box('kept', 'Did they keep a part? Weight kept, kg', RJ.kept, 'inputmode="decimal" placeholder="blank if they kept nothing"')}${n(x.rate) ? '' : box('krate', 'Rate for what they kept ₹/q', RJ.krate)}</div><p id="rj-rest" aria-live="polite" style="margin:8px 0 0">${rejRest(L)}</p>
    ${off.length ? `<p class="muted" style="margin:10px 0 0">Bill ${off.map((b) => esc(billNo(b.no))).join(', ')} comes off this trip. Cancel it in the Bills app too.</p>` : ''}</div>
   ${party ? `<div class="card">${RJ.more.map(moreHtml).join('')}<button type="button" class="alt" data-act="rejmore">＋ Loaded more from ${RJ.more.length ? 'one more' : 'another'} mill</button></div>` : ''}
   <div class="card">${party ? `<h3>New sale</h3>${RJ.from ? `<p class="muted">Filled from bill ${esc(billNo(RJ.from))}. Change it if it is not this load.</p>` : ''}
    <label>Broker (if any)</label><div class="chips2">${[''].concat(brokers()).map((bn) => `<button type="button" class="${bk === bn ? 'on' : ''}" data-act="rejbroker" data-v="${esc(bn)}">${esc(bn.replace(/ \(.*\)/, '') || 'None')}</button>`).join('')}</div>
    ${bk ? `<label>Party behind the broker (blank if direct)</label><input list="dets" data-rj="sale.detail" data-br="${esc(bk)}" value="${esc(s.detail)}">` : `<label>Party</label><input list="accs" data-rj="sale.acc" value="${esc(s.acc)}" placeholder="Choose the new factory">`}
    <label>Delivered to (optional)</label><input list="tos" data-rj="sale.to" data-br="${esc(bk)}" value="${esc(s.to)}">
    <div class="grid">${date('Date of the new sale')}${box('kg', RJ.more.length ? 'Total weight kg' : 'Weight kg', rejKg(L), 'inputmode="decimal" placeholder="blank if not known"')}${box('rate', 'Rate ₹/q', RJ.rate)}${box('extra', 'Extra kirayi ₹', RJ.extra, 'inputmode="decimal" placeholder="for the second run"')}</div><p class="muted" style="margin:6px 0 0">Kirayi on the weight sold is counted already. Type only what you paid on top of it.</p>`
    : `<h3>Unload at our godown</h3><div class="grid">${date('Date unloaded')}${x.gd ? '' : box('bkg', 'Weight kg', rejBack(L)) + box('bags', 'Bags', RJ.bags, 'inputmode="numeric" placeholder="number of bags"')}${box('kir', 'Kirayi so far ₹', RJ.kir)}${box('extra', 'Extra kirayi ₹', RJ.extra, 'inputmode="decimal" placeholder="for coming back"')}</div>${x.gd ? '<p class="muted">This load came from our godown, so the same stock goes back in.</p>' : ''}`}
    <div class="row" style="margin-top:14px"><button data-act="rejcheck">Check & save</button><button class="ghost" data-act="rejcancel">Cancel</button></div><div id="rejreview"></div></div></div>`;
  UI.pickers();
}
// Stock taken on at another mill after the rejection, for the new factory (Saketh, 2 Jan 2027).
function moreHtml(m, i) {
  const br = brokers().includes(m.acc), b = (k, label, more) => `<div><label for="rj-more${i}${k}">${label}</label><input id="rj-more${i}${k}" data-rj="more.${i}.${k}" value="${esc(k === 'date' ? toIso(m.date || RJ.date) : m[k])}" ${more}></div>`;
  return `<div class="line"><div class="row"><b>Loaded more from (jama)${RJ.more.length > 1 ? ' ' + (i + 1) : ''}</b><span class="sp"></span><button type="button" class="ghost" data-act="rejless" data-i="${i}" aria-label="Remove this mill">✕</button></div>
   <label>Mill, or the broker</label><input list="accs" data-rj="more.${i}.acc" value="${esc(m.acc)}" placeholder="Choose the mill">${br ? `<label>Mill behind the broker</label><input list="mills" data-rj="more.${i}.detail" data-br="${esc(m.acc)}" value="${esc(m.detail)}">` : ''}
   <div class="grid">${b('kg', 'Weight kg', 'inputmode="decimal" placeholder="blank if not known"')}${b('rate', 'Rate ₹/q', 'inputmode="decimal"')}${b('date', 'Date loaded', 'type="date"')}</div></div>`;
}
function rejType(t) {
  const k = t.dataset.rj, L = D.loads[RJ.no]; setPath(RJ, k, t.type === 'date' ? fromIso(t.value) : t.value); $('#rejreview').innerHTML = '';
  if (k === 'kept') $('#rj-rest').innerHTML = rejRest(L);
  if (/^more\.\d+\.acc$/.test(k)) { const m = RJ.more[+k.split('.')[1]]; m.acc = canonAcc(m.acc); if (!brokers().includes(m.acc)) m.detail = ''; if (t.dataset.was !== m.acc) { t.dataset.was = m.acc; setTimeout(drawReject); } }
  if (k === 'kept' || /^more\.\d+\.kg$/.test(k)) { if (RJ.kg == null && $('#rj-kg')) $('#rj-kg').value = rejKg(L); if (RJ.bkg == null && $('#rj-bkg')) $('#rj-bkg').value = rejBack(L); }
}
// The trip as it will be saved, or the thing still missing, as text.
function rejMade() {
  const L = D.loads[RJ.no]; if (!L) return 'This trip was deleted on another phone';
  if (JSON.stringify(L) !== RJ.sig) { const x = JSON.parse(RJ.sig); if (JSON.stringify([x.sales, x.purchases, x.gd_load, x.gd_back]) !== JSON.stringify([L.sales, L.purchases, L.gd_load, L.gd_back])) return 'This trip was changed just now. Go back and open it again.'; }
  const x = L.sales[RJ.i], party = RJ.to === 'party', s = RJ.sale, acc = canonAcc(s.acc), kept = amtIn(RJ.kept), nums = [RJ.kept, RJ.krate, RJ.extra].concat(party ? [rejKg(L), RJ.rate] : [RJ.kir, RJ.bags, rejBack(L)]);
  if (nums.some((v) => { const t = String(v ?? '').replace(/[,₹\s]/g, ''); return t && !(Number(t) >= 0); })) return 'A weight or amount is not a number';
  if (!RJ.date) return 'Choose the date'; if (HTC.dkey(RJ.date) < HTC.dkey(L.date)) return 'The date is before the trip';
  if (kept && n(x.kg) && kept >= n(x.kg)) return 'They cannot keep more than the load. Leave it blank if they kept nothing.';
  if (party && !acc.trim()) return 'Choose the new factory';
  const more = party ? RJ.more.filter((m) => m.acc || m.kg || m.rate) : [];
  for (const m of more) {
    if (!m.acc) return 'Choose the mill you loaded more from';
    if ([m.kg, m.rate].some((v) => { const t = String(v ?? '').replace(/[,₹\s]/g, ''); return t && !(Number(t) >= 0); })) return 'A weight or rate is not a number';
    if (HTC.dkey(m.date || RJ.date) < HTC.dkey(L.date)) return 'The date loaded is before the trip';
  }
  if (!party && !x.gd && !amtIn(rejBack(L))) return 'Enter the weight unloaded at our godown';
  return HTC.reject(L, RJ.i, { to: RJ.to, kept, krate: amtIn(RJ.krate), date: RJ.date, more: more.map((m) => ({ acc: m.acc, detail: String(m.detail || '').trim(), kg: amtIn(m.kg), rate: amtIn(m.rate), extra: 0, date: m.date || RJ.date })), extra: amtIn(RJ.extra), kir: amtIn(RJ.kir), back: { kg: amtIn(rejBack(L)), bags: amtIn(RJ.bags) }, bills: rejOpen(L).concat(rejBills(L)).map((b) => b.fid).filter(Boolean),
    sale: { acc, detail: joinDet(s.detail, s.to, brokers().includes(acc)), kg: amtIn(rejKg(L)), rate: amtIn(RJ.rate) } });
}
function rejReview() {
  const c = rejMade(), L = D.loads[RJ.no]; if (typeof c === 'string') return `<div class="doubt" style="margin-top:12px"><b class="dr">${esc(c)}</b></div>`;
  const br = brokerRates(), was = HTC.loadCalc(L, br), now = HTC.loadCalc(c, br), x = L.sales[RJ.i], y = c.sales[RJ.i], kept = amtIn(RJ.kept), party = RJ.to === 'party', at = RJ.i + (amtIn(RJ.kept) ? 1 : 0), NS = party ? c.sales.slice(at, at + 1 + c.sales.length - L.sales.length - (amtIn(RJ.kept) ? 1 : 0)) : [], ns = NS[0], more = c.purchases.slice(L.purchases.length), wait = ns && (NS.some((s) => !(s.kg && s.rate)) || more.some((m) => !(m.kg && m.rate)));
  const total = NS.reduce((t, s) => t + s.kg, 0), rest = n(x.kg) ? n(x.kg) - amtIn(RJ.kept) : 0, got = rest + more.reduce((t, m) => t + m.kg, 0);
  const row = (l, v, cls = '') => `<div class="row" style="justify-content:space-between;padding:5px 0;flex-wrap:nowrap"><span>${l}</span><b class="n ${cls}">${v}</b></div>`;
  const known = new Set(accNames());
  return `<div class="doubt" style="margin-top:12px"><b>Check before saving</b>
   ${kept ? row(`${esc(x.acc)} kept ${num(kept)} kg`, n(y.rate) ? inr(HTC.lineValue(y)) : 'rate to come') : ''}${kept ? (n(x.kg) && n(x.rate) ? row('Taken out of their ledger', '−' + inr(HTC.lineValue(x) - HTC.lineValue(y))) : '') : row(esc(x.acc) + ' ledger', HTC.lineValue(x) ? '−' + inr(HTC.lineValue(x)) : 'sale taken out')}
   ${ns ? row(`${esc(ns.acc)}${esc(saleTxt(ns, ' – '))}, ${esc(RJ.date)}`, NS.some((s) => !(s.kg && s.rate)) ? 'weight or rate to come' : '+' + inr(NS.reduce((t, s) => t + HTC.lineValue(s), 0))) : x.gd ? row(`${esc(L.item)} back in our godown`, n(x.kg) ? '+' + num(n(x.kg) - amtIn(RJ.kept)) + ' kg' : 'all of it') : row(`${esc(L.item)} in our godown`, '+' + num(amtIn(rejBack(L))) + ' kg') + row('Its cost, now stock', inr(now.backV - was.backV))}
   ${more.map((m) => row(`${esc(moreWho(m))}, ${esc(m.date || L.date)}`, m.kg && m.rate ? '+' + inr(HTC.lineValue(m)) + ' jama' : 'weight or rate to come')).join('')}${more.length && rest && more.every((m) => m.kg) ? row('Load now', `${num(rest)} + ${num(got - rest)} = ${num(got)} kg`) : ''}${more.length && rest && total && more.every((m) => m.kg) && Math.abs(got - total) > 300 ? `<p class="dr" style="margin:4px 0"><b>The new sale is ${num(total)} kg. Check the weights.</b></p>` : ''}
   ${row(more.length ? 'Other mills' : 'Mills', 'no change')}${amtIn(RJ.extra) ? row('Extra kirayi', inr(amtIn(RJ.extra))) : ''}
   ${wait || L.sales.some((s) => !(n(s.kg) && n(s.rate))) ? '' : row('Profit before', inr(was.profit), was.profit < 0 ? 'dr' : 'okc')}${wait || (kept && !n(y.rate)) ? row('Profit', 'after the rates and weights are filled') : row('Profit now', inr(now.profit), now.profit < 0 ? 'dr' : 'okc')}
   ${(() => { const fresh = [...new Set((ns ? [ns.acc] : []).concat(more.map((m) => m.acc)))].filter((a) => !known.has(a)); return fresh.length ? `<p style="margin:6px 0 0"><b>New account will be opened:</b> ${fresh.map(esc).join(', ')}</p>` : ''; })()}</div><div class="row" style="margin-top:8px"><button class="warn" data-act="rejsave">Confirm & save</button></div>`;
}
async function saveReject() {
  const c = rejMade(); if (typeof c === 'string') return toast(c);
  const old = D.loads[RJ.no], off = rejBills(old), no = RJ.no, L = JSON.parse(JSON.stringify(c));
  L.bills_off = (L.bills_off || []).map((b) => ({ ...b, done: true })).concat(off.map(({ ok, ...b }) => ({ ...b, done: true, ...(b.fid ? {} : { cx: true }) }))); if (!L.bills_off.length) delete L.bills_off;
  if (off.length) L.sale_bills = L.sale_bills.filter((b) => !off.some((o) => o.no === b.no));
  if (RJ.to === 'party') await ensureAccounts(L.sales.concat(L.purchases || []).map((x) => x.acc));
  await db.doc('loads/' + no).set(L); D.loads[no] = L;
  const where = `Load #${no} ${L.lorry || ''}`.trim(); await addLog(where, 'Factory rejected the load', loadDesc(old), loadDesc(L));
  closeReject(); render(); showLoad(no);
  UI.note('Saved', async () => { await db.doc('loads/' + no).set(old); D.loads[no] = old; await addLog(where, 'Factory rejected: taken back', loadDesc(L), loadDesc(old)); document.querySelector('.loadview')?.remove(); render(); showLoad(no); return 'Taken back'; });
}
// Home: a bill cancelled because the factory rejected the load, and a bill taken off here that is still good in the Bills app.
const rejList = () => loadsSorted().flatMap((L) => rejOpen(L).concat(rejLive(L)).map((b) => ({ L, b })));
const rejCount = () => rejList().length;
const rejHtml = () => rejList().map(({ L, b }) => `<div class="card pend"><div class="row"><span class="k">${b.cx ? 'Factory rejected a load' : 'Cancel this bill in Bills'}</span><span class="sp"></span><span class="muted">${esc(tRef(L.no))} · ${esc(L.date)}</span></div>
   <div style="margin:4px 0 2px"><b>Bill ${esc(b.no)}</b> · ${esc(vehFmt(L.lorry) || 'no vehicle')}</div><div class="muted">${esc(b.party)}${b.qtl ? ' · ' + esc(b.qtl) + ' Qtl · ' + inr(b.amount) : ''}</div>
   <div class="muted" style="margin-top:4px">${b.cx ? 'This bill is cancelled, but the sale is still on the trip. Where did the load go?' : 'The load was rejected here, but the Bills app still has this bill as a good one. Cancel it there.'}</div>
   <div class="row" style="margin-top:10px">${b.cx ? `<button data-act="rej" data-no="${esc(L.no)}">Say where it went</button><button class="ghost" data-act="rejkeep" data-no="${esc(L.no)}" data-fid="${esc(b.fid)}">Keep the sale</button>` : `<a class="btn sbopen" href="../atc/" target="_blank" rel="noopener">Open Bills</a><button class="ghost" data-act="rejback" data-no="${esc(L.no)}" data-fid="${esc(b.fid)}">Put it back on the trip</button>`}</div></div>`).join('');
async function rejBill(no, fid, back) {
  const L = JSON.parse(JSON.stringify(D.loads[String(no)])), b = (L.bills_off || []).find((x) => x.fid === fid); if (!b) return render();
  if (back) { L.bills_off = L.bills_off.filter((x) => x !== b); const { done, ...rec } = b; L.sale_bills = (L.sale_bills || []).concat(rec); } else b.done = true;
  await db.doc('loads/' + L.no).set(L); D.loads[String(L.no)] = L;
  await addLog(`Load #${L.no} ${L.lorry || ''}`.trim(), back ? 'Sale bill put back on the trip' : 'Bill cancelled, the sale stays', 'Bill ' + b.no, back ? 'On the trip' : 'Sale kept'); toast('Saved'); render();
}

/* ---------- Bills ---------- */
// After a bill opened from a trip is saved, removed or cancelled: back to that trip.
let backTrip = null;
function toTrip(no) { backTrip = no; location.hash = '#trips'; }
let B = null, bfilter = '', plfilter = '', ltab = 'entries', backParty = null;
const loadBtn = (no) => `<button class="sm" data-act="openload" data-no="${esc(no)}">${esc(tHash(no))}</button>`;
function loadBody(L) {
  const c = HTC.loadCalc(L, brokerRates());
  const billOf = (x) => { const e = Object.entries(D.bills).filter(([, b]) => (b.links || []).some((l) => linkIs(l, L.no, x.acc, x.detail))).pop(); return e && { ...e[1], _id: e[0] }; };
  const row = (l, v) => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:6px 0"><span class="muted">${l}</span><b class="n">${v}</b></div>`;
  const sl = (L.sales || []).map((x) => `<div class="line"><b>${esc(x.acc)}</b>${x.detail ? '<br><span class="muted">' + saleDet(x).map((t, k) => t && (k ? 'Delivered to: ' : '') + esc(t)).filter(Boolean).join('<br>') + '</span>' : ''}${x.date && x.date !== L.date ? '<br><span class="muted">Ledger date ' + esc(x.date) + '</span>' : ''}<br>${x.kg ? num(x.kg) + ' kg' : '<span class="cr">weight pending</span>'} @ ₹${num(x.rate)}/q${esc(extraAdd(x))} = <b>${inr(HTC.lineValue(x))}</b>${brokTxt(x)}${x.gd ? '<br><b>Loaded from our godown</b>' + (n(x.bags) ? ' · ' + num(x.bags) + ' bags' : '') : ''}</div>`).join('') || (L.gd_back ? '' : '<p class="muted">No sale line.</p>');
  const sbs = (L.sale_bills || []).map((b) => `<div class="line" style="border-style:solid"><span class="okc" style="font-weight:800">✓ Our bill ${esc(b.no)}</span> <span class="muted">${esc(b.date)} · ${esc(b.qtl)} Qtl · ${inr(b.amount)}</span><br><span class="muted">${esc(b.party)}</span>${/^https:\/\/drive\.google\.com\//.test(b.url || '') ? `<br><a href="${esc(b.url)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;margin-top:6px;padding:6px 12px;min-height:32px;border-radius:10px;font-weight:600;font-size:15px;text-decoration:none;color:var(--g);background:var(--g2)">🧾 Open bill (Drive)</a>` : ''}</div>`).join('') + (L.bills_off || []).map((b) => `<div class="line"><s>Our bill ${esc(b.no)}</s> <b class="dr">${b.cx ? 'CANCELLED' : 'not cancelled in Bills yet'}</b><br><span class="muted">${esc(b.party)} · ${esc(b.qtl)} Qtl</span>${/^https:\/\/drive\.google\.com\//.test(b.url || '') ? ` · <a href="${esc(b.url)}" target="_blank" rel="noopener">Open</a>` : ''}</div>`).join('');
  const back = L.gd_back ? `<div class="line"><b>Back in our godown</b><br><span class="muted">Unloaded ${esc(L.gd_back.date)}</span><br>${num(L.gd_back.kg)} kg${n(L.gd_back.bags) ? ' · ' + num(L.gd_back.bags) + ' bags' : ''}, now in stock</div>` : '';
  const pl = (L.purchases || []).map((x) => { const b = billOf(x); return `<div class="line"><b>${esc(x.acc)}</b>${x.detail ? ' – ' + esc(x.detail) : ''}${x.date && x.date !== L.date ? '<br><span class="muted">Ledger date ' + esc(x.date) + '</span>' : ''}<br>${x.kg ? num(x.kg) + ' kg' : '<span class="cr">weight pending</span>'} @ ₹${num(x.rate)}/q${esc(extraAdd(x, true))} = <b>${inr(HTC.lineValue(x))}</b>${brokTxt(x)}<br>${x.gd ? '<b>Unloaded into our godown</b>' + (n(x.bags) ? ' · ' + num(x.bags) + ' bags' : '') + '<br>' : ''}${b ? `<span class="okc" style="font-weight:800">✓ Bill ${esc(b.no)}</span> <span class="muted">${esc(b.date)} · ${esc(b.qtl)} Qtl</span>${b.image ? ` <button class="alt" style="padding:6px 10px;min-height:32px" data-act="viewbill" data-img="${esc(b.image)}">View bill</button>` : (assets && !VIEW ? ` <label class="btn ghost" style="display:inline-flex;align-items:center;margin:4px 0 0;padding:6px 10px;min-height:32px;color:var(--g);font-size:14px;border:1px solid var(--line);background:transparent">📷 No photo – add<input type="file" accept="image/*" class="billup" data-id="${esc(b._id)}" hidden></label>` : ' <span class="muted">(no photo)</span>')}` : partyBills(x.acc).ok ? '' : `<button class="alt" style="margin-top:6px;padding:6px 12px;min-height:36px" data-act="tripbill" data-k="${esc([L.no, x.acc, x.detail || ''].join('|'))}">Attach purchase bill</button>`}</div>`; }).join('') + (L.gd_load ? `<div class="line"><b>Our godown</b><br>${n(L.gd_load.kg) ? '' : '<span class="cr">'}${gdLoadTxt(L.gd_load)}${n(L.gd_load.kg) ? '' : '</span>'}, from stock</div>` : '') || '<p class="muted">No purchase line.</p>';
  return `<div style="max-width:720px;margin:0 auto"><div class="row" style="margin-bottom:10px"><button class="ghost" data-act="closeload">← Back</button><span class="sp"></span><button data-act="editload" data-no="${esc(L.no)}">✎ Edit trip</button></div>
   <div class="card"><h2>${esc(tRef(L.no))}</h2>${HTC.oneFirm ? '' : `<p style="margin:2px 0"><b>${FNAME[HTC.firmOfLoad(L)]}</b></p>`}<p class="muted">${esc(L.date)} · ${esc(vehFmt(L.lorry) || 'vehicle pending')} · ${esc(L.item)}</p>${(L.rejected || []).map((r) => `<div class="doubt">${esc(rejText(L, r))}</div>`).join('')}${L.note ? `<div class="doubt">${esc(L.note)}</div>` : ''}</div>
   <div class="card"><h3>Sold to (karchu)</h3>${sl}${back}${(L.sales || []).length && !VIEW ? `<button type="button" class="alt" style="margin-top:10px" data-act="rej" data-no="${esc(L.no)}">Factory rejected this load</button>` : ''}${sbs ? `<h3 style="margin-top:12px">Our sale bill</h3>${sbs}` : ''}</div>
   <div class="card"><h3>Bought from (jama)</h3>${pl}</div>
   <div class="card"><h3>Trip summary</h3>${row('Sold kg', num(c.sk))}${row('Bought kg', num(c.pk))}${L.gd_load ? row('From our godown kg', num(c.gk)) : ''}${L.gd_back ? row('Back in our godown kg', num(c.back)) : ''}${row(L.gd_back ? 'Kg gap' : L.gd_load ? 'Kg gap (sold − bought − godown)' : 'Kg gap (sold − bought)', `<span class="${c.gap > 0 ? 'okc' : c.gap < 0 ? 'dr' : ''}">${num(c.gap)}</span>`)}${row('Sale value', inr(c.sv))}${row('Purchase value', inr(c.buy))}${c.gdIn ? row('Kept in godown (not a cost of this trip)', '−' + inr(c.gdIn)) : ''}${c.gdOut ? row('Cost of godown stock sold', c.noCost ? '<span class="cr">not known: enter the purchase</span>' : inr(c.gdOut)) : ''}${L.gd_back ? row('Back in godown stock (not a cost of this trip)', '−' + inr(c.backV)) : ''}${row('Margin', inr(c.margin))}${row(L.gd_back ? 'Kirayi' : 'Kirayi (estimate)', c.kirayi - c.kx ? inr(c.kirayi - c.kx) : '–')}${c.kx ? row(kxName(L), inr(c.kx)) : ''}${row('Brokerage', c.brok ? inr(c.brok) : '–')}${row('Profit', `<span class="${c.profit < 0 ? 'dr' : 'okc'}">${inr(c.profit)}</span>`)}${row('Profit per quintal', c.sk ? (c.profit < 0 ? '−₹' : '₹') + Math.abs(c.profit / (c.sk / 100)).toFixed(2) : '–')}</div></div>`;
}
function showLoad(no) {
  const L = D.loads[String(no)]; if (!L) return;
  if (UI.openLoad(L)) return;
  document.querySelector('.loadview')?.remove();
  const el = document.createElement('div'); el.className = 'loadview'; el.dataset.no = String(no); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Trip ' + no);
  el.innerHTML = loadBody(L);
  document.body.appendChild(el); el.scrollTop = 0; el.querySelector('button').focus();
}
// New bill already filled from one purchase line (book values; check against the bill before saving).
const blankBill = () => ({ id: null, no: '', date: TODAY, supplier: '', vehicle: '', qtl: '', rate: '', amount: '', links: [] });
// Batch-wise bills (Saketh 19-12): a bill belongs to one party; only the party's total bill qty and amount are matched with what we bought.
const billParty = (b) => { if (b.acc) return b.acc; const a = [...new Set((b.links || []).map((l) => l.acc))]; return a.length === 1 ? a[0] : ''; };
function partyBills(acc, firm = '') {
  const bills = Object.entries(D.bills).filter(([, b]) => billParty(b) === acc).map(([id, b]) => [id, { ...b, firm: HTC.firmOfBill(b, D) }]).filter(([, b]) => !firm || b.firm === firm).sort((x, y) => HTC.dkey(y[1].date).localeCompare(HTC.dkey(x[1].date)));
  const buys = purchaseLines().filter((p) => p.acc === acc && (!firm || p.firm === firm)).sort((x, y) => n(y.load) - n(x.load));
  const bq = buys.reduce((t, p) => t + n(p.kg) / 100, 0), ba = buys.reduce((t, p) => t + HTC.lineValue(p), 0);
  const gq = bills.reduce((t, [, b]) => t + n(b.qtl), 0), ga = bills.reduce((t, [, b]) => t + n(b.amount), 0);
  const dq = Math.round((bq - gq) * 100) / 100, da = Math.round(ba - ga), ok = buys.length && !dq && !da; // no match limit (Saketh 19-12): only an exact match is Matched
  return { bills, buys, bq, ba, gq, ga, dq, da, ok };
}
const q1 = (v) => (Math.round(v * 10) / 10).toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' q';
function partyBillsHtml(acc) {
  const P = partyBills(acc, pfirm);
  if (!P.buys.length && !P.bills.length) return `<div class="card"><p class="muted" style="margin:0">No purchases from this party${pfirm ? ' in ' + FSHORT[pfirm] : ''}, so no purchase bills.</p></div>`;
  const st = P.ok ? '<span class="okc">Matched</span>' : (P.dq < 0 || P.da < 0) ? '<span class="cr2">More billed than bought</span>' : '<span class="cr2">Bills to come</span>';
  const r3 = (l, q, a, cls = '') => `<div class="b3 ${cls}"><span>${l}</span><span class="n">${q}</span><span class="n">${a}</span></div>`;
  const due = P.ok ? r3('Bills to come', '–', '–', 'okrow') : r3(P.dq < 0 || P.da < 0 ? 'Difference' : 'Bills to come', q1(Math.abs(P.dq)) + (P.dq < 0 ? ' more' : ''), inr(Math.abs(P.da)) + (P.da < 0 ? ' more' : ''), 'due');
  // Each firm needs its own bills, so what is to come is shown per firm when the party has both.
  const fdue = (f) => { const g = P.bills.filter(([, b]) => b.firm === f), y = P.buys.filter((p) => p.firm === f), q = y.reduce((t, p) => t + n(p.kg) / 100, 0) - g.reduce((t, [, b]) => t + n(b.qtl), 0), a = y.reduce((t, p) => t + HTC.lineValue(p), 0) - g.reduce((t, [, b]) => t + n(b.amount), 0); const more = q < -0.005 || a < -0.5;
    return y.length || g.length ? r3(`${FSHORT[f]}: ${more ? 'difference' : 'to come'}`, q1(Math.abs(q)) + (q < -0.005 ? ' more' : ''), inr(Math.abs(a)) + (a < -0.5 ? ' more' : '')) : ''; };
  const byF = new Set(P.bills.map(([, b]) => b.firm).concat(P.buys.map((p) => p.firm))).size > 1 ? fdue('H') + fdue('A') : '';
  return `<div class="card btot"><div class="b3 head"><span>${st}</span><span class="n">Qty</span><span class="n">Amount</span></div>${r3('Bought (books)', q1(P.bq), inr(P.ba))}${r3('Bills received', q1(P.gq), inr(P.ga))}${due}${byF}</div>
    <p class="muted sm" style="margin:-4px 4px 10px">Bill weights are only compared here. They never change the ledger or the book weights.</p>
    <div class="pacts"><button class="alt" data-act="lumpbill" data-a="${esc(acc)}">＋ Add bill</button>${downloads && P.buys.length ? `<button class="alt" data-act="billreqpdf" data-a="${esc(acc)}" id="brpdfbtn">⬇ Bills PDF for party</button>` : ''}</div>
    <div class="eyebrow" style="margin:0 4px 6px">Bills received · ${P.bills.length}</div>
    <div class="card list lphone2">${P.bills.map(([id, b]) => billRow(id, b, fTag(b.firm, b.date), n(b.amount) ? '' : ' · amount not entered')).join('') || '<p class="muted" style="padding:10px 0;margin:0">No bills yet.</p>'}</div>
    <div class="eyebrow" style="margin:14px 4px 6px">Our purchases (for checking) · ${P.buys.length}</div>
    <div class="card list lphone2">${P.buys.map((p) => `<div class="lrow"><span class="sp"><span class="lt"><b>${esc(p.item)}</b>${loadBtn(p.load)}</span><span class="muted">${esc(p.date)} · ${q1(n(p.kg) / 100)}${p.mill ? ' · ' + esc(p.mill) : ''}</span></span><span class="n"><b>${inr(HTC.lineValue(p))}</b></span></div>`).join('')}</div>`;
}
function purchaseLines() {
  const out = [];
  for (const L of loadsSorted()) for (const x of L.purchases || []) out.push({ load: L.no, firm: HTC.firmOfLoad(L), acc: x.acc, date: x.date || L.date, lorry: L.lorry, item: L.item, mill: x.detail || '', kg: x.kg, rate: x.rate, extra: x.extra, extraFor: x.extraFor });
  return out;
}
// A bill's link to one purchase of a trip: { load, acc }, and `mill` when it was bought through a broker, because one lorry can
// carry rice of two mills from the same broker. A link without `mill` (older ones) stands for every purchase from that account.
const purLink = (load, acc, mill) => ({ load: +load, acc, ...(mill && brokers().includes(acc) ? { mill } : {}) });
const linkIs = (l, load, acc, mill) => String(l.load) === String(load) && l.acc === acc && (l.mill == null || l.mill === (mill || ''));
function billed(exceptId) { const all = Object.entries(D.bills).filter(([id]) => id !== exceptId).flatMap(([, b]) => b.links || []); return (p) => all.some((l) => linkIs(l, p.load, p.acc, p.mill)); }
// Parties on the Bills tab (follows its filter and the firm chosen there), most bill amount to come first.
// The Bills page is Anjana's only. A Hanuman (old) bill is on its party's page and its trip.
const firmBills = () => Object.entries(D.bills).filter(([, b]) => HTC.firmOfBill(b, D) === 'A');
const firmLines = () => purchaseLines().filter((p) => p.firm === 'A');
function billRows(filter = plfilter) {
  const groups = new Map(); for (const [id, b] of firmBills()) { const k = billParty(b) || b.supplier || 'No party'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push([id, b]); }
  for (const g of groups.values()) g.sort((a, b) => HTC.dkey(b[1].date).localeCompare(HTC.dkey(a[1].date)));
  const f3 = filter.toLowerCase().replace(/\s+/g, '');
  return [...new Set(firmLines().map((p) => p.acc).concat([...groups.keys()]))].map((a) => ({ a, P: partyBills(a, 'A'), g: groups.get(a) || [] }))
    .filter((r) => !f3 || (r.a + r.g.map(([, b]) => b.no).join(' ')).toLowerCase().replace(/\s+/g, '').includes(f3))
    .sort((x, y) => (y.P.ok ? -1e15 : y.P.da) - (x.P.ok ? -1e15 : x.P.da) || x.a.localeCompare(y.a));
}
const billRow = (id, b, tag, more) => `<div class="lrow brow"><span class="sp"><b>Bill ${esc(b.no)}${tag ? ' ' + tag : ''}</b><span class="muted">${esc(b.date)} · ${q1(n(b.qtl))}${more}</span></span><b class="amt">${n(b.amount) ? inr(b.amount) : '–'}</b><span class="bacts">${b.image ? `<button class="sm" data-act="viewbill" data-img="${esc(b.image)}" aria-label="View bill ${esc(b.no)}">View</button>` : ''}<button class="sm" data-act="editbill" data-id="${esc(id)}" aria-label="Edit bill ${esc(b.no)}">Edit</button></span></div>`;
const billFirmHtml = () => (HTC.oneFirm ? '' : `<label>Bill is in the name of</label>${firmSeg(HTC.firmOfBill(B, D), 'bfirm')}${gstWarn(HTC.firmOfBill(B, D), B.date)}`);
// Asks a mill for the bills still to come, in Telugu (Saketh, 26 Dec 2026). WhatsApp opens with it written; he picks the person and sends.
// Each purchase is listed when every bill we have is tied to its trips. Otherwise only the total still to come is certain.
function billAskText(a, P) {
  const done = billed(), tied = P.bills.every(([, b]) => (b.links || []).length), q = (kg) => (kg / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' క్వింటాళ్లు';
  const left = tied ? P.buys.filter((p) => n(p.kg) && !done(p)).sort((x, y) => HTC.dkey(x.date).localeCompare(HTC.dkey(y.date)) || n(x.load) - n(y.load)) : [];
  const kg = left.length ? left.reduce((t, p) => t + n(p.kg), 0) : P.dq * 100, amt = left.length ? left.reduce((t, p) => t + HTC.lineValue(p), 0) : P.da;
  return ['నమస్తే అండి,', 'అంజన ట్రేడింగ్ కంపెనీ నుండి.', '', left.length ? 'ఈ సరుకు బిల్లులు మాకు ఇంకా రాలేదు:' : 'మీ నుండి కొన్న సరుకులో కొన్ని బిల్లులు మాకు ఇంకా రాలేదు.', ...left.map((p) => `${p.date}: ${p.mill && brokers().includes(p.acc) ? p.mill + ', ' : ''}${q(n(p.kg))}`), ...(left.length === 1 ? [] : ['', `మొత్తం: *${q(kg)}*`]), `విలువ: *${inr(amt)}*`, '',
    'దయచేసి ఈ పేరు మీద బిల్లులు పంపండి:', 'ANJANA TRADING COMPANY', 'GSTIN: ' + HTC.ANJANA_GSTIN, '', 'ధన్యవాదాలు 🙏'].join('\n');
}
const phoneOnly = matchMedia('(max-width:899px)'); // he asked for no WhatsApp buttons on the Mac
const askBill = (a, P) => (phoneOnly.matches && P.dq > 0.5 && P.da > 0 ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(billAskText(a, P))}" aria-label="Ask ${esc(a)} for bills on WhatsApp">WhatsApp</a>` : '');
// Every party's Anjana purchases and bills in one list, most bought first (Saketh, 26 Dec 2026).
function billTotals() {
  const rows = billRows('').sort((x, y) => y.P.ba - x.P.ba || x.a.localeCompare(y.a)), T = { bq: 0, ba: 0, gq: 0, ga: 0, dq: 0, da: 0 };
  for (const { P } of rows) { for (const k of ['bq', 'ba', 'gq', 'ga']) T[k] += P[k]; T.dq += Math.max(P.dq, 0); T.da += Math.max(P.da, 0); }
  return { rows, T };
}
function viewBillTotals() {
  const { rows, T } = billTotals(), cell = (l, a, q, cls = '') => `<span class="${cls}"><small>${l}</small><b>${a}</b><small>${q}</small></span>`;
  const due = (P) => (!P.buys.length || P.ok || (!P.dq && !P.da) ? cell('To come', 'Nil', '', 'okc') : cell(P.dq < 0 || P.da < 0 ? 'Difference' : 'To come', inr(Math.abs(P.da)) + (P.da < 0 ? ' more' : ''), q1(Math.abs(P.dq)) + (P.dq < 0 ? ' more' : ''), 'cr2'));
  const line = (name, P, last) => `${name}${cell('Bought', inr(P.ba), q1(P.bq))}${cell('Bills received', inr(P.ga), q1(P.gq))}${last}`;
  return `<div class="pacts"><button type="button" data-act="billtotpdf" id="btpdfbtn">⬇ Totals PDF</button></div>
    <div class="ptot all">${line(`<b class="pn">All ${plural(rows.length, 'party', 'parties')}</b>`, T, cell('To come', inr(T.da), q1(T.dq), 'cr2'))}</div>
    ${rows.map(({ a, P }) => `<button type="button" class="ptot" data-act="gopbills" data-a="${esc(a)}">${line(`<b class="pn">${esc(a)} ›</b>`, P, due(P))}</button>`).join('') || '<p class="muted">No Anjana purchases yet.</p>'}`;
}
function viewBills() {
  if (B) {
    busy = true;
    const done = billed(B.id), sel = (p) => B.links.some((l) => linkIs(l, p.load, p.acc, p.mill));
    const f = bfilter.toLowerCase();
    const lines = purchaseLines().filter((p) => sel(p) || (p.firm === 'A' && !done(p) && (!B.lump || p.acc === B.acc) && (!f || (p.acc + ' ' + p.mill + ' ' + p.lorry + ' ' + p.date).toLowerCase().includes(f)))).sort((a, b) => sel(b) - sel(a));
    return `<div class="card"><h3>${B.id ? 'Bill ' + esc(B.no) : 'New purchase bill'}</h3>${B.lump ? `<p style="margin:4px 0 0">Party: <b>${esc(B.acc)}</b></p><p class="muted">Enter the bill's total qty and total amount. No rate needed. Bill weights never go into the ledgers.</p>` : '<p class="muted">Bill weights never go into the ledgers.</p>'}
     ${B.fromBooks ? '<div class="doubt">Date, qty, rate and amount are filled from our books. Change them to what the bill says.</div>' : ''}
     ${B.image ? `<div class="row" style="margin:6px 0"><button class="alt" data-act="viewbill" data-img="${esc(B.image)}">🧾 View bill</button><span class="muted">Choose a new photo below only to replace it.</span></div>` : ''}
     ${assets ? `<label>Bill photo (needed)</label><div class="row" style="gap:8px"><label class="btn alt" style="margin:0;display:inline-flex;align-items:center;color:var(--g);background:var(--g2)">📷 Take photo<input type="file" accept="image/*" capture="environment" class="billfile" hidden></label><label class="btn alt" style="margin:0;display:inline-flex;align-items:center;color:var(--g);background:var(--g2)">🖼 Upload photo<input type="file" accept="image/*" class="billfile" hidden></label></div><div class="row" style="margin:8px 0"><span class="muted" id="billst">${billFile ? 'Photo chosen: ' + esc(billFile.name || 'photo') + (assets ? ' (will be saved with the bill)' : '') : ''}</span></div>` : ''}
     <div class="grid"><div><label>Bill no.</label><input data-b="no" value="${esc(B.no)}"></div><div><label>Bill date</label><input type="date" data-b="date" value="${esc(toIso(B.date))}"></div>
     ${B.lump ? '' : `<div><label>Vehicle</label><input autocapitalize="characters" data-b="vehicle" value="${esc(B.vehicle)}"></div>`}<div><label>${B.lump ? 'Total qty (quintals)' : 'Qtl'}</label><input inputmode="decimal" data-b="qtl" value="${esc(B.qtl)}"></div>
     ${B.lump ? '' : `<div><label>Rate ₹/q</label><input inputmode="decimal" data-b="rate" value="${esc(B.rate)}"></div>`}<div><label>${B.lump ? 'Total amount ₹' : 'Amount ₹'}</label><input inputmode="decimal" data-b="amount" value="${esc(B.amount)}"></div></div>
     <div id="firmbox">${billFirmHtml()}</div>
     ${B.lump ? '' : `<label>Supplier (as on bill)</label><input data-b="supplier" value="${esc(B.supplier)}">
     <label>Party in our books</label><select data-b="acc"><option value="">– Pick party (optional) –</option>${accNames().map((a) => `<option value="${esc(a)}" ${B.acc === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
     <p class="muted" style="margin:4px 0 0">Matching to trips is optional. A bill saved with only a party counts in that party's Bills tab.</p>`}
     ${B.lump && !lines.length ? '' : `<h3 style="margin-top:14px">${B.lump ? 'Which trips is this bill for? (optional)' : 'Attach to trips (optional)'}</h3>${B.lump ? '' : `<input placeholder="Filter by party, lorry or date" data-act="bfilter" value="${esc(bfilter)}" style="margin:6px 0">`}
     <div class="scroll" style="max-height:340px;overflow-y:auto">${lines.map((p) => { const k = [p.load, p.acc, p.mill].join('|'); return `<label class="row" style="color:var(--ink);font-size:15px;border-bottom:1px solid var(--line);padding:11px 0;margin:0;flex-wrap:nowrap"><input type="checkbox" data-act="blink" data-k="${esc(k)}" ${sel(p) ? 'checked' : ''} style="width:22px;min-height:22px;flex:none"> <span>${esc(tHash(p.load))} · ${esc(p.date)} · ${esc(p.lorry || '–')}${B.lump ? '' : ' · ' + esc(p.acc)}${p.mill ? ' · ' + esc(p.mill) : ''} · ${num(p.kg)} kg</span></label>`; }).join('') || '<p class="muted">No purchases without a bill match this filter.</p>'}</div>`}
     <div class="row" style="margin-top:12px"><button data-act="savebill">Save bill</button><button class="ghost" data-act="cancelbill">Cancel</button>${B.id ? `<span class="sp"></span>${B.askRemove ? `<span style="font-weight:700;color:var(--bad)">Remove bill ${esc(B.no)}?</span><button class="warn" style="background:var(--bad);color:#fff" data-act="rmbill2">Yes, remove</button>` : '<button class="ghost" style="color:var(--bad)" data-act="rmbill">Remove bill</button>'}` : ''}</div>
     ${B.askRemove ? '<p class="muted">The bill goes off the books. Ledgers and amounts do not change. It stays in the backup.</p>' : ''}</div>`;
  }
  {
    const f3 = plfilter.toLowerCase().replace(/\s+/g, '');
    const head = `<div class="pacts"><button data-act="newbill">＋ Add bill</button>${downloads ? '<button class="alt" data-act="billsduepdf" id="bdpdfbtn">⬇ Bills to come PDF</button>' : ''}</div><a class="btn allpt" href="#billtotals">All parties total</a>${/^https:\/\/drive\.google\.com\//.test(IB.folder) ? `<a class="btn allpt" href="${esc(IB.folder)}" target="_blank" rel="noopener">Bills inbox (Drive)</a>` : ''}`;
    const rows = billRows();
    const T = rows.reduce((t, { P }) => ({ bq: t.bq + P.bq, ba: t.ba + P.ba, gq: t.gq + P.gq, ga: t.ga + P.ga, dq: t.dq + Math.max(P.dq, 0), da: t.da + Math.max(P.da, 0) }), { bq: 0, ba: 0, gq: 0, ga: 0, dq: 0, da: 0 });
    const r3 = (l, q, a, cls = '') => `<div class="b3 ${cls}"><span>${l}</span><span class="n">${q}</span><span class="n">${a}</span></div>`;
    const nm = rows.filter((r) => r.P.ok).length, todo = rows.filter((r) => !r.P.ok && (r.P.dq > 0 || r.P.da > 0)).length;
    return `${head}<div class="card btot"><div class="b3 head"><span>Anjana${f3 ? ' (filtered)' : ''}</span><span class="n">Qty</span><span class="n">Amount</span></div>${r3('Bought (books)', q1(T.bq), inr(T.ba))}${r3('Bills received', q1(T.gq), inr(T.ga))}${r3('Bills to come', q1(T.dq), inr(T.da), T.dq || T.da ? 'due' : 'okrow')}</div>
     <p class="muted sm" style="margin:-4px 4px 10px">${todo} ${todo === 1 ? 'party' : 'parties'} still to send bills · ${nm} matched. Bill weights are only compared here. They never change the ledger.</p>
     <input placeholder="Filter by party or bill no." data-act="plfilter" value="${esc(plfilter)}" style="margin-bottom:8px">
     ${rows.map(({ a, P, g }) => { const acc = D.accounts && Object.values(D.accounts).some((x) => x.name === a), more = P.dq < 0 || P.da < 0;
       const due = !P.buys.length ? '' : P.ok ? '<b class="okc">Matched</b>' : `<b class="${more ? '' : 'cr2'}">${inr(Math.abs(P.da))}${P.da < 0 ? ' more' : ''}</b> · <span class="${more ? 'muted' : 'cr2'}">${q1(Math.abs(P.dq))}${P.dq < 0 ? ' more billed' : more ? '' : ' to come'}</span>`;
       const head = `<b>${esc(a)}${acc ? ' ›' : ''}</b><span class="muted">Bought ${q1(P.bq)} · Billed ${q1(P.gq)}</span><span class="due">${due}</span>`;
       const trips = (b) => { const L = (b.links || []).filter((l) => D.loads[String(l.load)]); return (L.length ? ' · ' + L.map((l) => esc(tRef(l.load))).join(', ') : '') + (b.image ? '' : ' · no photo'); };
       return `<div class="card list bcard"><div class="lrow bhead">${acc ? `<button type="button" class="bname" data-act="gopbills" data-a="${esc(a)}">${head}</button><button class="sm" data-act="lumpbill" data-a="${esc(a)}" aria-label="Add bill, ${esc(a)}">＋ Add bill</button>${downloads && P.buys.length ? `<button class="sm" data-act="billreqpdf" data-a="${esc(a)}" data-v="A" id="bt-${accKey(a)}" aria-label="Total PDF, ${esc(a)}">⬇ Total PDF</button>` : ''}${askBill(a, P)}` : `<div class="bname">${head}</div>`}</div>${g.map(([id, b]) => billRow(id, b, '', trips(b))).join('')}</div>`; }).join('') || '<p class="muted">No party matches.</p>'}`;
  }
}
async function removeBill() {
  const id = B.id, old = D.bills[id]; if (!old) return;
  await db.doc('bills/' + id).set({ ...old, removed: true, removedOn: TODAY }); delete D.bills[id];
  await addLog(old.acc ? old.acc : (old.links || []).length ? 'Loads ' + old.links.map((l) => '#' + l.load).join(', ') + ' ' + [...new Set(old.links.map((l) => l.acc))].join(', ') : old.supplier, 'Purchase bill removed', `${old.no} (${old.qtl} Qtl, ${inr(old.amount)})`, 'Removed');
  const back = B.back, trip = B.trip; B = null; billFile = null; busy = false; bfilter = ''; toast('Bill removed');
  if (back) { backParty = back; ltab = 'bills'; location.hash = '#parties'; } else if (trip) toTrip(trip); render();
}
async function saveBill() {
  if (!B.no) return toast('Enter the bill number');
  if (B.trip && !n(B.qtl)) return toast('Enter the quintals on the bill');
  if (!B.image && !billFile) return toast('Add the bill photo first. A bill without a photo is not saved.');
  const isNew = !B.id; const id = B.id || 'b' + String(Object.keys(D.bills).length + 1).padStart(3, '0') + Date.now().toString(36).slice(-3);
  let image = B.image || '';
  if (billFile && assets) { try { const a = await assets.upload(billFile); image = a.id; } catch (e) { toast('Bill saved, but the photo could not be uploaded: ' + (e.message || 'try again')); } }
  const doc = { no: String(B.no), date: B.date, supplier: B.supplier || B.acc || '', vehicle: B.vehicle || '', qtl: n(B.qtl), rate: n(B.rate), amount: n(B.amount), links: B.links || [] };
  if (B.acc) doc.acc = B.acc;
  if (B.gstin) doc.gstin = B.gstin;
  if (B.firm) doc.firm = B.firm;
  if (image) doc.image = image;
  await db.doc('bills/' + id).set(doc); D.bills[id] = doc;
  await addLog(doc.acc ? doc.acc : doc.links.length ? 'Loads ' + doc.links.map((l) => '#' + l.load).join(', ') + ' ' + [...new Set(doc.links.map((l) => l.acc))].join(', ') : doc.supplier, isNew ? 'Purchase bill added' : 'Purchase bill updated', isNew ? 'No bill' : '–', `${doc.no} (${doc.qtl} Qtl, ${inr(doc.amount)})`, 'bills/' + id);
  if (B.inbox) await inboxSaved(B.inbox, doc);
  const back = B.back, trip = B.trip; B = null; billFile = null; busy = false; bfilter = ''; toast('Bill saved');
  if (back) { backParty = back; ltab = 'bills'; location.hash = '#parties'; } else if (trip) toTrip(trip); render();
}

/* ---------- Bill photos ---------- */
const downloads = api.downloads, assets = api.photos; let billFile = null;
async function uploadBillPhoto(id, f) {
  if (!assets) return toast('Photo upload is not available here');
  toast('Uploading photo…');
  try {
    const a = await assets.upload(f);
    const doc = { ...D.bills[id], image: a.id };
    await db.doc('bills/' + id).set(doc); D.bills[id] = doc;
    await addLog('Bill ' + doc.no + ' (' + doc.supplier + ')', 'Bill photo uploaded', 'No photo', 'Photo saved', 'bills/' + id);
    toast('Bill photo saved'); render(); const lv = document.querySelector('.loadview'); if (lv && lv.dataset.no) showLoad(lv.dataset.no);
  } catch (e) { toast('Could not upload the photo: ' + (e.message || 'try again')); }
}
function showBill(id) {
  const o = document.createElement('div'); o.className = 'billview'; o.setAttribute('role', 'dialog');
  const bar = document.createElement('div'); bar.className = 'row'; const t = document.createElement('b'); t.textContent = 'Bill photo'; t.style.color = '#fff';
  const sp = document.createElement('span'); sp.className = 'sp'; const x = document.createElement('button'); x.textContent = '✕ Close'; x.onclick = () => o.remove();
  bar.append(t, sp, x); const img = document.createElement('img'); img.alt = 'Bill photo'; assets.url(id).then((u) => { img.src = u; }, () => img.onerror());
  img.onerror = () => { const p = document.createElement('p'); p.style.color = '#fff'; p.textContent = 'Could not load the photo.'; img.replaceWith(p); };
  o.append(bar, img); o.onclick = (e) => { if (e.target === o) o.remove(); }; document.body.appendChild(o);
}
// Loads a library once. Same promise for every caller, so a second tap waits for the first load;
// a failed load is forgotten so the next tap tries again.
const loadScript = (src, ready) => {
  loadScript.p = loadScript.p || {};
  if (ready && ready()) return Promise.resolve();
  if (!loadScript.p[src]) loadScript.p[src] = new Promise((ok, bad) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = () => (!ready || ready()) ? ok() : bad(new Error('PDF maker did not start, tap again'));
    s.onerror = () => bad(new Error('Could not load the PDF maker, check internet and tap again'));
    document.head.appendChild(s);
  }).catch((e) => { delete loadScript.p[src]; document.querySelectorAll(`script[src="${src}"]`).forEach((x) => x.remove()); throw e; });
  return loadScript.p[src];
};
/* ---------- Party statement PDF ---------- */
const pdfName = () => (pfirm ? FSHORT[pfirm] : 'Statement') + ' PDF';
async function ledgerPdf(acc) {
  if (pfirm && !partyLedgers()[acc]) return toast(`No ${FSHORT[pfirm]} entries for this party`);
  const btn = $('#pdfbtn'); if (btn) { btn.disabled = true; btn.textContent = 'Making PDF…'; }
  try {
    await loadScript('vendor/jspdf.umd.min.js', () => window.jspdf && window.jspdf.jsPDF);
    await loadScript('vendor/html2canvas.min.js', () => window.html2canvas);
    const blob = await ST.pdf(acc, D, esc, TODAY, pfirm);
    await downloads.save({ filename: `Statement - ${acc.replace(/[^A-Za-z0-9 .\-]/g, '').trim()}${pfirm ? ' - ' + FSHORT[pfirm] : ''} - ${TODAY}.pdf`, data: blob });
    toast('PDF ready');
  } catch (e) { toast('Could not make the PDF: ' + (e.message || 'try again')); }
  if (btn) { btn.disabled = false; btn.textContent = pdfName(); }
}
/* ---------- Every party's ledger in one PDF, in folio order (Saketh, 26 Dec 2026: to stop the paper ledger) ---------- */
let allBusy = false;
async function allLedgersPdf(btn) {
  if (allBusy) return toast('The PDF is still being made');
  allBusy = true; btn.disabled = true;
  try {
    await loadScript('vendor/jspdf.umd.min.js', () => window.jspdf && window.jspdf.jsPDF);
    await loadScript('vendor/html2canvas.min.js', () => window.html2canvas);
    const folio = {}; for (const a of Object.values(D.accounts)) folio[a.name] = a.folio;
    const no = (x) => parseInt(folio[x.acc], 10) || 1e9; // "23, 24" is filed at 23; a party with no folio comes last
    const list = Object.values(partyLedgers()).filter((x) => x.rows.length).sort((a, b) => no(a) - no(b) || a.acc.localeCompare(b.acc));
    if (!list.length) throw new Error('no entries yet');
    const blob = await ST.allPdf(list, folio, JSON.parse(JSON.stringify(D)), esc, TODAY, pfirm, (i) => toast(`Making the PDF: party ${i} of ${list.length}. Keep Lekka open.`));
    await downloads.save({ filename: `All ledgers${pfirm ? ' - ' + FSHORT[pfirm] : ''} - ${TODAY}.pdf`, data: blob });
    toast('PDF ready');
  } catch (e) { toast('Could not make the PDF: ' + (e.message || 'try again')); }
  allBusy = false; btn.disabled = false;
}
/* ---------- All-parties balance PDF (follows the Parties filter and search) ---------- */
const PSIDE = { all: 'All parties', Dr: 'Karchu – parties owe us', Cr: 'Jama – we owe parties', Nil: 'Settled parties' };
async function partiesPdf() {
  const btn = $('#ppdfbtn'); if (btn) { btn.disabled = true; btn.textContent = 'Making PDF…'; }
  try {
    const { shown, folio } = partiesShown();
    if (!shown.length) throw new Error('no party in this list');
    await loadScript('vendor/jspdf.umd.min.js', () => window.jspdf && window.jspdf.jsPDF);
    await loadScript('vendor/html2canvas.min.js', () => window.html2canvas);
    const view = (pfirm ? FNAME[pfirm] + ' only: ' : '') + PSIDE[pside] + (pfilter ? ` (search: ${pfilter})` : '');
    const blob = await ST.summaryPdf(shown, folio, esc, TODAY, view, pfirm);
    await downloads.save({ filename: `Party balances - ${PSIDE[pside].split(' – ')[0]} - ${TODAY}.pdf`, data: blob });
    toast('PDF ready');
  } catch (e) { toast('Could not make the PDF: ' + (e.message || 'try again')); }
  if (btn) { btn.disabled = false; btn.textContent = '⬇ Balances PDF'; }
}
/* ---------- Purchase bill PDFs (one party for the mill; all parties for the family) ---------- */
async function billPdf(id, label, mk) {
  const btn = $('#' + id); if (btn) { btn.disabled = true; btn.textContent = 'Making PDF…'; }
  try {
    await loadScript('vendor/jspdf.umd.min.js', () => window.jspdf && window.jspdf.jsPDF);
    await loadScript('vendor/html2canvas.min.js', () => window.html2canvas);
    const [p, name] = await mk(); await downloads.save({ filename: name, data: await p });
    toast('PDF ready');
  } catch (e) { toast('Could not make the PDF: ' + (e.message || 'try again')); }
  if (btn) { btn.disabled = false; btn.textContent = label; }
}
/* ---------- Parties ---------- */
let pfilter = '';
let pside = 'all';
let pfirm = '';  // Parties: '' both firms, 'A' or 'H' only (list, party page and their PDFs)
const pfirmSeg = () => (HTC.oneFirm ? '' : `<div class="seg" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:10px;max-width:420px">${[['', 'Both firms'], ['A', 'Anjana'], ['H', 'Hanuman']].map(([k, t]) => `<button class="${pfirm === k ? 'on' : ''}" aria-pressed="${pfirm === k}" data-act="pfirm" data-v="${k}">${t}</button>`).join('')}</div>`);
const partyLedgers = () => HTC.ofFirm(HTC.ledgers(D), pfirm);
const openLedger = (LG) => LG[openParty] || (pfirm && HTC.ledgers(D)[openParty] ? { acc: openParty, rows: [], jama: 0, karchu: 0, balance: 0, side: 'Nil' } : null); // no entry in that firm: an empty page, not the list
let psub = '';   // sub-party filter inside a broker's ledger ('' = all)
// The parties the list shows now: chosen filter (All/Karchu/Jama/Settled) and search.
function partiesShown(LG, folio) {
  if (!LG) { LG = partyLedgers(); folio = {}; for (const a of Object.values(D.accounts)) folio[a.name] = a.folio; }
  const all = Object.values(LG).sort((a, b) => a.acc.localeCompare(b.acc));
  const f = pfilter.toLowerCase(), shown = all.filter((x) => (pside === 'all' || x.side === pside) && (!f || x.acc.toLowerCase().includes(f) || String(folio[x.acc] || '') === f));
  if (pside === 'Dr' || pside === 'Cr') shown.sort((a, b) => b.balance - a.balance);
  return { all, shown, folio };
}


/* ---------- Folio numbers: the page of each party in the paper ledger book ---------- */
// A party with entries but no folio is a pending task on Home. A saved folio is changed on the party's own page.
let FO = null; // the party being edited: { acc, val }, with br: true when it is the broker's brokerage, nm: true when it is the party's name, adj: true when it is the balance (see adjForm), and not the folio
const folioDocs = (acc) => Object.entries(D.accounts).filter(([, a]) => a.name === acc);
const folioOf = (acc) => folioDocs(acc).map(([, a]) => String(a.folio ?? '').trim()).find(Boolean) || '';
const noFolio = () => Object.keys(HTC.ledgers(D)).filter((acc) => acc && !folioOf(acc)).sort((a, b) => a.localeCompare(b));
const folioForm = (acc) => `<div class="row" style="flex-wrap:nowrap"><input id="foinp" data-fo="1" value="${esc(FO.val)}" placeholder="Folio number" aria-label="Folio number of ${esc(acc)}" maxlength="12" autocomplete="off" enterkeyhint="done"><button data-act="fosave">Save</button><button class="ghost" data-act="focancel">Cancel</button></div>`;
// Change a broker's usual brokerage. It counts on every trip through them that has no brokerage of its own.
function brokForm(acc) {
  const T = Object.values(D.loads).map((L) => (L.sales || []).concat(L.purchases || []).filter((x) => x.acc === acc)).filter((l) => l.length), usual = T.filter((l) => l.some((x) => x.brok == null)).length;
  return `<label for="brinp">Brokerage ₹ per quintal</label><div class="row" style="flex-wrap:nowrap"><input id="brinp" data-fo="1" inputmode="decimal" value="${esc(FO.val)}" placeholder="0" autocomplete="off" enterkeyhint="done"><button data-act="brsave">Save</button><button class="ghost" data-act="focancel">Cancel</button></div>
   <p class="muted" style="margin:8px 0 0">Changes the profit of ${usual} saved trip${usual === 1 ? '' : 's'} and all new ones. For one trip only, use Edit trip.</p>`;
}
async function saveBrokerage() {
  if (!FO || !FO.br || FO.saving) return;
  const { acc } = FO, val = brokIn(FO.val), old = n(brokerRates()[acc]);
  if (val === '' || Number.isNaN(val)) return toast('Brokerage must be a number');
  if (val === old) { FO = null; render(); return; }
  FO.saving = true;
  try {
    const docs = folioDocs(acc); if (!docs.length) throw new Error('broker not found');
    // broker: true keeps them a broker even when the brokerage becomes 0
    for (const [id] of docs) { await db.doc('accounts/' + id).update({ brokerage: val, broker: true }); if (D.accounts[id]) Object.assign(D.accounts[id], { brokerage: val, broker: true }); }
    if (FO && FO.acc === acc) FO = null;
    render(); toast(`Brokerage ₹${val}/q saved for ${acc}`);
    await addLog(acc, 'Brokerage', `₹${old}/q`, `₹${val}/q`);
  } finally { if (FO) FO.saving = false; }
}
// Edit name: the name is written inside every trip, payment and bill of the party, so all of them change together, or none.
// One entry with the new name, or null when the old name is not in it.
function renamed(c, v, was, name) {
  const has = (x) => x.acc === was, to = (x) => (has(x) ? { ...x, acc: name } : x);
  if (c === 'accounts') return v.name === was ? { ...v, name, ...(ST.fixedAddr(was) && !v.address ? { address: ST.fixedAddr(was) } : {}) } : null;
  if (c === 'loads') return (v.sales || []).concat(v.purchases || []).some(has) ? { ...v, sales: (v.sales || []).map(to), purchases: (v.purchases || []).map(to) } : null;
  if (c === 'bills') return has(v) || v.supplier === was || (v.links || []).some(has) ? { ...to(v), ...(v.supplier === was ? { supplier: name } : {}), links: (v.links || []).map(to) } : null;
  if (c === 'money') return has(v) && v.type !== 'OD withdrawn' ? to(v) : null;
  return c === 'goods' && has(v) ? to(v) : null;
}
const holding = (c, acc) => Object.entries(D[c]).filter(([, v]) => renamed(c, v, acc, acc)).map(([id]) => id);
function nameForm(acc) {
  const k = (c) => holding(c, acc).length, list = [[k('loads'), 'trip', 'trips'], [k('money') + k('goods'), 'payment or goods entry', 'payments and goods entries'], [k('bills'), 'purchase bill', 'purchase bills']].filter(([c]) => c).map((a) => plural(...a));
  return `<label for="nminp">Party name</label><input id="nminp" data-fo="1" value="${esc(FO.val)}" autocomplete="off" enterkeyhint="done">
   <div class="row"><button data-act="nmsave">Save name</button><button class="ghost" data-act="focancel">Cancel</button></div>
   <p class="muted" style="margin:8px 0 0">Also changes the name in ${list.join(', ') || 'the party list'}. Amounts and balance stay the same.</p>`;
}
async function saveName() {
  if (!FO || !FO.nm || FO.saving) return;
  const { acc } = FO, name = FO.val.trim().replace(/\s+/g, ' ');
  if (!name) return toast('Enter the party name');
  if (name === acc) { FO = null; render(); return; }
  if (!accKey(name)) return toast('Type the name in English letters'); // names are compared by their English letters and numbers
  // A name another party already has would join the two ledgers, and they could not be separated again.
  const other = [...new Set(accNames().concat(Object.keys(HTC.ledgers(D))))].find((x) => x !== acc && accKey(x) === accKey(name));
  if (other || RENAME[name]) return toast(`${other || name} is already another party. Use a different name.`);
  FO.saving = true;
  try {
    if (!folioDocs(acc).length) await ensureAccounts([acc]);
    const cols = ['accounts', 'loads', 'money', 'goods', 'bills'];
    await db.rewrite(cols.flatMap((c) => holding(c, acc).map((id) => c + '/' + id)), (path, v) => { const c = path.split('/')[0]; return renamed(c, tidy(c, v), acc, name); });
    for (const c of cols) for (const id of holding(c, acc)) D[c][id] = renamed(c, D[c][id], acc, name);
    // Forms left half filled must not bring the old name back.
    for (const f of [M]) if (f) for (const k of ['broker', 'acc']) if (f[k] === acc) f[k] = name;
    if (F) for (const x of F.sales.concat(F.purchases)) for (const k of ['acc', 'was']) if (x[k] === acc) x[k] = name;
    if (B) { B = renamed('bills', B, acc, name) || B; if (B.back === acc) B.back = name; }
    if (openParty === acc) openParty = name;
    FO = null; render(); toast('Name changed to ' + name);
    await addLog(name, 'Party name', acc, name);
  } finally { if (FO) FO.saving = false; }
}
// Adjust balance: he types the balance of his paper ledger, and the difference goes into the party's ledger as one entry (HTC.isAdjust).
// It corrects the balance that is on the screen: of one firm when a firm is chosen at the top, of one party behind a broker when its name is tapped.
function adjNow() {
  const { acc } = FO, all = (HTC.ledgers(D)[acc] || { rows: [] }).rows, broker = ST.isBroker(acc, D), keys = broker ? [...new Set(all.map((e) => ST.secKey(acc, D, e)))] : [];
  const key = !broker ? '' : keys.length === 1 ? keys[0] : psub, rows = all.filter((e) => !key || ST.secKey(acc, D, e) === key), sum = (f) => HTC.r2(rows.reduce((t, e) => t + (!f || e.firm === f ? e.karchu - e.jama : 0), 0));
  const has = (f) => rows.some((e) => e.firm === f), both = !HTC.oneFirm && !pfirm && has('A') && has('H');
  const firm = HTC.oneFirm ? '' : pfirm || (both ? FO.firm || (Math.abs(sum('A')) < 0.5 && Math.abs(sum('H')) > 0.5 ? 'H' : 'A') : has('H') ? 'H' : 'A');
  const now = sum(pfirm), blank = !/\d/.test(FO.val), right = (FO.side === 'Cr' ? -1 : 1) * Math.abs(amtIn(FO.val));
  return { acc, key, many: keys.length > 1, both, firm, now, blank, right, diff: blank ? 0 : HTC.r2(right - now) };
}
function adjLive() {
  const a = adjNow(); if (a.blank) return `<span class="muted">Balance in the app: ${balTxt(a.now)}</span>`;
  if (Math.abs(a.diff) < 0.5) return '<b class="bdr">✓ Same as the app. Nothing to adjust.</b>';
  return `Adds <b>${inr(Math.abs(a.diff))} ${a.diff > 0 ? 'karchu' : 'jama'}</b>${a.firm ? ` in ${PFIRM[a.firm]}` : ''}.<br>Balance now: ${balTxt(a.now)}<br><b>Balance after this: ${balTxt(a.right)}</b>`;
}
function adjForm() {
  const a = adjNow(), seg = (act, cur, list) => `<div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:0 0 8px">${list.map(([k, t]) => `<button type="button" class="${cur === k ? 'on' : ''}" aria-pressed="${cur === k}" data-act="${act}" data-v="${k}">${t}</button>`).join('')}</div>`;
  return `<label for="adjamt">Balance in your paper ledger ₹${a.key ? ` – ${esc(a.key)}` : ''}${pfirm ? ` – ${FSHORT[pfirm]} only` : ''}</label><input id="adjamt" data-fo="1" inputmode="decimal" value="${esc(FO.val)}" placeholder="0 if settled" autocomplete="off" enterkeyhint="done" style="margin-bottom:8px">
   ${seg('adjside', FO.side, [['Dr', 'They owe us'], ['Cr', 'We owe them']])}${a.many && !a.key ? '<p class="muted" style="margin:0 0 8px">This is the whole account. To correct one party, tap its name below first.</p>' : ''}
   ${a.both ? `<label>Put the difference in</label>${seg('adjfirm', a.firm, [['A', PFIRM.A], ['H', PFIRM.H]])}` : ''}
   <label for="adjdate">Date</label><input type="date" id="adjdate" data-adj="date" value="${esc(toIso(FO.date))}">
   <label for="adjnote">Reason (only in the app, not in the PDF)</label><input id="adjnote" data-adj="note" value="${esc(FO.note)}" autocomplete="off">
   <p id="adjlive" role="status" style="margin:12px 0">${adjLive()}</p>
   <div class="row"><button data-act="adjsave">Save adjustment</button><button class="ghost" data-act="focancel">Cancel</button></div>`;
}
async function saveAdjust() {
  if (!FO || !FO.adj || FO.saving) return;
  const a = adjNow(), { date } = FO, note = FO.note.trim();
  if (a.blank) return toast('Type the balance in your paper ledger');
  if (!date) return toast('Choose the date');
  if (Math.abs(a.diff) < 0.5) return toast('Same as the app. Nothing to adjust.');
  // The name as it is written in the trips or payments; "Other entries" is what has no party.
  const section = !a.key || a.key === ST.secOf('') ? '' : [...detNames(a.acc), ...Object.values(D.money).concat(Object.values(D.goods)).filter((x) => x.acc === a.acc && x.section).map((x) => x.section)].find((p) => ST.secKey(a.acc, D, { section: p }) === a.key) || a.key;
  FO.saving = true;
  try {
    const seq = Math.max(0, ...Object.values(D.money).map((m) => n(m.seq))) + 1, id = 'm' + String(seq).padStart(3, '0') + uid();
    const doc = { date, type: 'Adjusted', part: 'Adjustment', side: a.diff > 0 ? 'K' : 'J', acc: a.acc, amount: Math.abs(a.diff), note, seq, ...(section ? { section } : {}), ...(a.firm ? { firm: a.firm } : {}) };
    D.money[id] = doc; await db.doc('money/' + id).set(doc);
    await addLog(a.acc + (section ? ' – ' + section : ''), `Balance adjusted, ${inr(doc.amount)} ${doc.side === 'K' ? 'karchu' : 'jama'}${a.firm ? ' – ' + PFIRM[a.firm] : ''}${note ? ' – ' + note : ''} (${date})`, balTxt(a.now), balTxt(a.right), 'money/' + id);
    FO = null; render(); toast('Balance adjusted');
  } finally { if (FO) FO.saving = false; }
}
function showAdjust(id) {
  const m = D.money[id]; if (!m) return;
  showCard('Adjustment', inr(m.amount), m.acc + (m.section ? ' – ' + m.section : ''), [['Date', m.date], ['Type', 'Adjustment (' + (m.side === 'J' ? 'Jama' : 'Karchu') + ')'], ['Firm', HTC.oneFirm ? '' : FNAME[HTC.firmOf(m.date, m.firm)]], ['Reason', m.note]],
    '<p class="muted" style="margin:12px 0 0">Only the ledger balance changes. It is not bank or cash, and not in the day book.</p>',
    [`<button class="ghost" data-act="adjrm" data-id="${esc(id)}">Remove adjustment</button>`, `data-act="logparty" data-a="${esc(m.acc)}">Open ledger ›`]);
}
// Nothing can be deleted in the database: it stays there marked removed, and is left out when the books are read.
async function removeAdjust(id) {
  const m = D.money[id]; if (!m) return;
  await db.doc('money/' + id).set({ ...m, removed: true, removedOn: TODAY }); delete D.money[id];
  document.querySelector('.loadview')?.remove(); render(); toast('Adjustment removed');
  await addLog(m.acc + (m.section ? ' – ' + m.section : ''), `Adjustment removed (${m.date})`, `${inr(m.amount)} ${m.side === 'J' ? 'jama' : 'karchu'}`, 'Removed');
}
function folioPendingHtml(list) {
  if (!list.length) return '';
  return `<div class="card pend"><div class="row"><span class="k">Folio number pending</span><span class="sp"></span><span class="muted">${list.length} ${list.length === 1 ? 'party' : 'parties'}</span></div>
    <div class="list rows" style="padding:0">${list.map((acc) => (FO && FO.acc === acc ? `<div class="foedit"><b>${esc(acc)}</b>${folioForm(acc)}</div>` : `<button class="rowbtn" data-act="foedit" data-a="${esc(acc)}"><span class="sp"><b class="one">${esc(acc)}</b></span><span class="n muted sm">Add folio</span></button>`)).join('')}</div></div>`;
}
async function saveFolio() {
  if (!FO || FO.saving) return;
  const { acc } = FO, val = FO.val.trim().replace(/\s+/g, ' '), old = folioOf(acc);
  if (val === old) { FO = null; render(); return; }
  FO.saving = true;
  try {
    if (!folioDocs(acc).length) await ensureAccounts([acc]);
    const docs = folioDocs(acc); if (!docs.length) throw new Error('party not found');
    for (const [id] of docs) { await db.doc('accounts/' + id).update({ folio: val }); if (D.accounts[id]) D.accounts[id].folio = val; }
    if (FO && FO.acc === acc) FO = null;
    const same = val ? accNames().filter((x) => x !== acc && folioOf(x).toLowerCase() === val.toLowerCase()) : [];
    render(); toast(val ? `Folio ${val} saved for ${acc}${same.length ? '. Same folio as ' + same.join(', ') : ''}` : `Folio removed for ${acc}`);
    await addLog(acc, 'Folio number', old, val);
  } finally { if (FO) FO.saving = false; }
}

/* ---------- Trips ---------- */
let tfilter = '';

/* ---------- Vehicles ---------- */
let vfilter = '', openVeh = null;
const vehFmt = (v) => { const m = String(v || '').match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{3,4})$/); return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ') : (v || ''); };
const kgOf = (lines) => (lines || []).reduce((s, x) => s + n(x.kg), 0);
function vehicleMap() {
  const m = new Map();
  for (const L of loadsSorted()) { const k = L.lorry || '(no vehicle)'; if (!m.has(k)) m.set(k, []); m.get(k).push(L); }
  return m;
}
/* Vehicles by size (Saketh, 28 Dec 2026): 5, 20 and 25 ton. A size he chose (meta/vehicles, { size: { <lorry no.>: 5 } }) wins.
   Otherwise it comes from the middle weight of the lorry's trips, so one half load or one very heavy load does not move it.
   Between the sizes (7 to 15 tons), or with no weight yet, the size is 0 and he chooses it himself. */
const VSIZES = [5, 20, 25];
let VS = {};
function vehAuto(v) {
  const W = Object.values(D.loads).filter((L) => L.lorry === v).map((L) => Math.max(kgOf(L.sales), kgOf(L.purchases))).filter(Boolean).sort((a, b) => a - b);
  const kg = W.length ? (W[(W.length - 1) >> 1] + W[W.length >> 1]) / 2 : 0;
  return !kg ? 0 : kg <= 7000 ? 5 : kg < 15000 ? 0 : kg <= 22500 ? 20 : 25;
}
const vehSize = (v) => (VSIZES.includes(VS[v]) ? VS[v] : vehAuto(v));
const sizeName = (s) => (s ? s + ' ton' : 'Size not chosen');
// A lorry for each size, in the line style of the other icons: longer, with more wheels, as the tons go up.
function sizeIcon(s) {
  const at = { 5: [24, 13, [6, 18]], 20: [34, 23, [6, 12, 28]], 25: [44, 33, [6, 12, 18, 38]] }[s]; if (!at) return '';
  const [w, b, wheels] = at;
  return `<svg class="szi" width="${w}" height="24" viewBox="0 0 ${w} 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M${wheels[0] - 2} 17H2V6h${b}v11H${wheels[wheels.length - 2] + 2}M${b + 2} 10h4l3 3v4h-1M${b + 2} 17h1"/>${wheels.map((x) => `<circle cx="${x}" cy="18" r="2"/>`).join('')}</svg>`;
}
// Lorry numbers in groups, in the order of VSIZES and then those with no size: [[5, [...]], …]. Empty groups are left out.
function vehGroups(list) { const S = new Map(list.map((v) => [v, vehSize(v)])); return [...VSIZES, 0].map((s) => [s, list.filter((v) => S.get(v) === s)]).filter(([, l]) => l.length); }
async function setVehSize(v, s) {
  const was = vehSize(v); if (!VSIZES.includes(s) || VS[v] === s) return;
  await db.doc('meta/vehicles').merge({ size: { [v]: s } }); VS = { ...VS, [v]: s };
  if (was !== s) await addLog(vehFmt(v), 'Vehicle size', sizeName(was), sizeName(s));
  render(); toast(`${vehFmt(v)} is in ${sizeName(s)}`);
}
// The lorries of one day as a PDF with weights only, in the statement's look (ST.vehicles). The day is shared with the day book page.
function vehDay() {
  const by = dayEntries(), days = Object.keys(by).filter((d) => by[d].some((e) => e.load)).sort((a, b) => HTC.dkey(a).localeCompare(HTC.dkey(b))), d = dsDate || days[days.length - 1] || TODAY;
  return { d, days, E: (by[d] || []).filter((e) => e.load) };
}
function vehDayCard() {
  const { d, days, E } = vehDay(), k = HTC.dkey(d), cnt = new Set(E.map((e) => e.load)).size;
  const step = (to, t, l) => `<button type="button" class="ghost" data-act="dsday" data-v="${esc(to || '')}" aria-label="${l}" ${to ? '' : 'disabled'}>${t}</button>`;
  return `<div class="card"><h3>Vehicles of the day</h3><div class="dsnav">${step(days.filter((x) => HTC.dkey(x) < k).pop(), '‹', 'Earlier day')}<input type="date" id="dsdate" aria-label="Day" value="${esc(toIso(d))}">${step(days.find((x) => HTC.dkey(x) > k), '›', 'Later day')}</div>
    <div class="pacts"><button type="button" class="alt" data-act="vehdaypdf" id="vehdaypdfbtn" ${cnt ? '' : 'disabled'}>${cnt ? `⬇ PDF, weights only (${plural(cnt, 'trip', 'trips')})` : 'No vehicles on this day'}</button></div></div>`;
}
function vehiclePdf() { // every trip of the open lorry, oldest first
  const by = dayEntries(), E = Object.keys(by).sort((a, b) => HTC.dkey(a).localeCompare(HTC.dkey(b))).flatMap((d) => by[d].filter((e) => e.load && (e.lorry || '(no vehicle)') === openVeh).map((e) => ({ ...e, date: d })));
  const a = E[0].date, z = E[E.length - 1].date;
  return [ST.vehiclesPdf(E, openVeh, a === z ? a : `${a} to ${z}`, esc), `Vehicle ${openVeh.replace(/[^A-Za-z0-9 ]/g, '')} - ${TODAY}.pdf`];
}
function viewVehicles() {
  const V = vehicleMap();
  const lineTxt = (x, sale) => `${esc(x.acc)}${sale ? esc(saleTxt(x, ' – ')) : x.detail ? ' – ' + esc(x.detail) : ''} (${x.kg ? num(x.kg) + ' kg' : 'kg –'} @ ₹${num(x.rate)}/q${esc(extraAdd(x, !sale))})`;
  if (openVeh && V.has(openVeh)) {
    const Ls = V.get(openVeh).slice().sort((a, b) => HTC.dkey(a.date).localeCompare(HTC.dkey(b.date)) || n(a.no) - n(b.no));
    const ts = Ls.reduce((s, L) => s + kgOf(L.sales), 0), tp = Ls.reduce((s, L) => s + kgOf(L.purchases), 0);
    const items = [...new Set(Ls.map((L) => L.item))].join(', ');
    return `<div class="row" style="margin-bottom:10px"><button class="ghost" data-act="vback">← Vehicles</button></div>
     <div class="card"><h2>${esc(vehFmt(openVeh))}</h2><p class="muted">${tripsTxt(Ls)} · ${esc(Ls[0].date)} to ${esc(Ls[Ls.length - 1].date)} · ${esc(items)}</p>
     ${Ls[0].lorry ? `<p class="lb">Size${VIEW ? `: ${sizeName(vehSize(openVeh))}` : ''}</p>${VIEW ? '' : `<div class="chips2 sizes">${VSIZES.map((s) => `<button type="button" class="${vehSize(openVeh) === s ? 'on' : ''}" aria-pressed="${vehSize(openVeh) === s}" data-act="vsize" data-v="${s}">${sizeIcon(s)}${sizeName(s)}</button>`).join('')}</div>`}` : ''}
     <div class="grid" style="margin-top:8px"><div class="kpi"><div class="l">Trips</div><div class="v">${Ls.filter(HTC.isTrip).length}</div></div><div class="kpi"><div class="l">Sold kg</div><div class="v">${num(ts)}</div></div><div class="kpi"><div class="l">Bought kg</div><div class="v">${num(tp)}</div></div></div>${downloads ? '<div class="pacts" style="margin-top:12px"><button type="button" class="alt" data-act="vehpdf" id="vehpdfbtn">⬇ Vehicle PDF, weights only</button></div>' : ''}</div>
     <div class="card scroll" style="padding:6px"><table class="ledger"><thead><tr><th>No.</th><th>Trip #</th><th>Date</th><th>Item</th><th>Sold to</th><th>Bought from</th><th class="n">Sold kg</th><th class="n">Bought kg</th><th class="n">Kg gap</th></tr></thead><tbody>
     ${Ls.map((L, i) => { const s = kgOf(L.sales), p = kgOf(L.purchases), g = HTC.loadCalc(L, {}).gap; return `<tr><td>${i + 1}</td><td>${loadBtn(L.no)}</td><td>${esc(L.date)}</td><td>${esc(L.item)}</td><td>${(L.sales || []).map((x) => lineTxt(x, true)).join('<br>') || '–'}</td><td>${(L.purchases || []).map((x) => lineTxt(x)).concat(L.gd_load ? `Our godown (${gdLoadTxt(L.gd_load)})` : []).join('<br>') || '–'}</td><td class="n">${num(s)}</td><td class="n">${num(p)}</td><td class="n ${g > 0 ? 'okc' : g < 0 ? 'dr' : ''}">${num(g)}</td></tr>`; }).join('')}
     <tr style="font-weight:800"><td></td><td></td><td></td><td></td><td></td><td>Total</td><td class="n">${num(ts)}</td><td class="n">${num(tp)}</td><td class="n">${num(Ls.reduce((t, L) => t + HTC.loadCalc(L, {}).gap, 0))}</td></tr>
     </tbody></table></div>`;
  }
  const f = vfilter.toLowerCase().replace(/\s+/g, '');
  const all = [...V.entries()].map(([k, Ls]) => ({ k, Ls, last: Ls.reduce((m, L) => HTC.dkey(L.date) > HTC.dkey(m) ? L.date : m, Ls[0].date), first: Ls.reduce((m, L) => HTC.dkey(L.date) < HTC.dkey(m) ? L.date : m, Ls[0].date), kg: Ls.reduce((s, L) => s + kgOf(L.sales), 0) }))
    .sort((a, b) => b.Ls.filter(HTC.isTrip).length - a.Ls.filter(HTC.isTrip).length || HTC.dkey(b.last).localeCompare(HTC.dkey(a.last)));
  const shown = all.filter((x) => !f || x.k.toLowerCase().includes(f));
  const row = (x) => `<button class="rowbtn" data-act="veh" data-v="${esc(x.k)}"><span class="sp"><b>${esc(vehFmt(x.k))}</b><span class="muted">${tripsTxt(x.Ls)} · ${esc(x.first)}${x.first !== x.last ? ' to ' + esc(x.last) : ''}</span></span><span class="n">${num(x.kg)} kg<span class="muted">sold</span></span></button>`;
  const at = new Map(shown.map((x) => [x.k, x]));
  return `<p class="muted" style="margin:0 0 10px">${all.length} vehicles · ${tripsTxt(loadsSorted())}. Tap a vehicle to see every trip it made.</p>
    ${downloads ? vehDayCard() : ''}
    <input placeholder="Search vehicle no., e.g. 4947" data-act="vfilter" value="${esc(vfilter)}" style="margin-bottom:8px">
    ${vehGroups(shown.map((x) => x.k)).map(([size, l]) => `<h3><span class="szh">${sizeIcon(size)}${sizeName(size)}</span><span class="muted">${plural(l.length, 'vehicle', 'vehicles')}</span></h3><div class="card list">${l.map((v) => row(at.get(v))).join('')}</div>`).join('') || '<div class="card"><p class="muted">No vehicle matches.</p></div>'}`;
}

/* ---------- Home charts ---------- */
let ritem = '', ptrips = 40;
const wavg = (lines) => { let kg = 0, v = 0, cnt = 0, plain = 0; for (const x of lines || []) { if (!n(x.rate)) continue; cnt++; plain += n(x.rate); if (n(x.kg)) { kg += n(x.kg); v += n(x.kg) * n(x.rate); } } return kg ? v / kg : cnt ? plain / cnt : null; };
const shortDate = (d) => String(d || '').slice(0, 5);
function dashCharts(C) {
  // 1. profit per trip (oldest to newest, last N trips)
  const waitW = noKg;
  const byNo = C.filter(([L]) => !waitW(L) && HTC.isTrip(L)).sort((a, b) => n(a[0].no) - n(b[0].no)), skipped = C.filter(([L]) => waitW(L) && HTC.isTrip(L)).length; // godown entries are not trips
  const last = ptrips ? byNo.slice(-ptrips) : byNo;
  const pts = last.map(([L, c]) => ({ label: tHash(L.no), v: c.profit, no: L.no,
    tip: `${tRef(L.no)} · ${L.date} · ${vehFmt(L.lorry) || 'no vehicle'}\n${L.item} · ${num(c.sk)} kg sold\nProfit ${inr(c.profit)}${c.sk ? ` (${c.profit < 0 ? '−₹' : '₹'}${Math.abs(c.profit / (c.sk / 100)).toFixed(0)}/q)` : ''}` }));
  const loss = last.filter(([, c]) => c.profit < 0).length;
  const profitCard = `<div class="card"><div class="row"><h3>Profit per trip</h3><span class="sp"></span><select data-act="ptrips" aria-label="How many trips" style="width:auto">${[[20, 'Last 20'], [40, 'Last 40'], [0, 'All trips']].map(([v, l]) => `<option value="${v}" ${v === ptrips ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <p class="muted">${last.length} trips · ${loss ? `<span class="dr">${loss} in loss</span>` : 'none in loss'}${skipped ? ` · ${skipped} waiting for weight` : ''}</p>${LC.signedBars(pts)}</div>`;

  // 9. buy vs sale rate per day, for one item
  const items = ITEMS.filter((it) => C.some(([L]) => L.item === it));
  const it = items.includes(ritem) ? ritem : (items.map((x) => [x, C.filter(([L]) => L.item === x).length]).sort((a, b) => b[1] - a[1])[0] || [''])[0];
  const days = new Map();
  for (const [L] of C.filter(([L]) => L.item === it)) {
    const k = HTC.dkey(L.date); if (!days.has(k)) days.set(k, { d: L.date, buy: [], sale: [] });
    days.get(k).buy.push(...(L.purchases || [])); days.get(k).sale.push(...(L.sales || []));
  }
  const D9 = [...days.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => ({ d: v.d, buy: wavg(v.buy), sale: wavg(v.sale) }));
  const r = (v) => (v == null ? '–' : '₹' + Math.round(v).toLocaleString('en-IN') + '/q');
  const rateCard = `<div class="card"><div class="row"><h3>Buy rate vs sale rate</h3><span class="sp"></span><select data-act="ritem" aria-label="Item" style="width:auto">${items.map((x) => `<option ${x === it ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
    <p class="muted">₹ per quintal, daily average</p>
    ${LC.lines(D9.map((x) => shortDate(x.d)), [{ name: 'Bought at', cls: 'c1', vals: D9.map((x) => x.buy) }, { name: 'Sold at', cls: 'c2', vals: D9.map((x) => x.sale) }],
      D9.map((x) => `${x.d} · ${it}\nBought at ${r(x.buy)}\nSold at ${r(x.sale)}${x.buy != null && x.sale != null ? `\nMargin ${x.sale - x.buy < 0 ? '−' : ''}₹${Math.abs(Math.round(x.sale - x.buy))}/q` : ''}`))}</div>`;

  // 10. item-wise share of sold quantity, with profit per item
  const per = ITEMS.map((x, i) => { const R = C.filter(([L]) => L.item === x); return { x, cls: 'c' + (i + 1), kg: R.reduce((s, [, c]) => s + c.sk, 0), profit: R.filter(([L]) => !waitW(L)).reduce((s, [, c]) => s + c.profit, 0), Ls: R.map(([L]) => L) }; }).filter((p) => p.Ls.length);
  const totKg = per.reduce((s, p) => s + p.kg, 0);
  const itemCard = `<div class="card"><h3>Item-wise share</h3><p class="muted">Quantity sold · profit in brackets</p>
    ${LC.donut(per.map((p) => ({ label: p.x + ' (' + LC.inrS(p.profit) + ')', v: p.kg, cls: p.cls, tip: `${p.x}\n${num(p.kg / 100)} q sold · ${tripsTxt(p.Ls)}\nProfit ${inr(p.profit)}${p.kg ? ' (' + inr(p.profit / (p.kg / 100)) + '/q)' : ''}` })), `${num(totKg / 100)} q|sold in all`)}</div>`;

  // 11. vehicle report
  const V = new Map();
  for (const [L, c] of C) { if (!HTC.isTrip(L)) continue; const k = L.lorry || '(vehicle pending)'; const v = V.get(k) || { k, trips: 0, kg: 0, kir: 0, profit: 0 }; v.trips++; v.kg += c.sk; if (!waitW(L)) { v.kir += c.kirayi; v.profit += c.profit; } V.set(k, v); }
  const VR = [...V.values()].sort((a, b) => b.trips - a.trips || b.kg - a.kg);
  const vehCard = `<div class="card"><div class="row"><h3>Top vehicles</h3><span class="sp"></span><a href="#vehicles" class="muted" style="text-decoration:none">All ${vehicleMap().size} ›</a></div><p class="muted">Trips per vehicle</p>
    ${LC.hbars(VR.slice(0, 7).map((v) => ({ label: vehFmt(v.k) || v.k, v: v.trips, text: v.trips + ' trip' + (v.trips === 1 ? '' : 's'), tip: `${vehFmt(v.k) || v.k}\n${v.trips} trips · ${num(v.kg)} kg sold\nKirayi ${inr(v.kir)} · Profit ${inr(v.profit)}` })))}</div>`;

  return `<div class="charts">${profitCard}${rateCard}${itemCard}${vehCard}</div>`;
}

/* ---------- Trips table (Trips tab) ---------- */
// The log keeps the database number ("Load #15"): shown here as the number the trip has now. A deleted trip has none any more.
const logNos = (s) => { const one = (no) => (shownNos().has(no) ? tHash(no) : `(deleted, was #${no})`); return String(s ?? '').replace(/^Load #(\d+)/, (_, no) => (tNo(no)[0] === 'G' ? 'Godown entry ' : 'Load ') + one(no)).replace(/^Loads ((?:#\d+(?:, )?)+)/, (_, l) => 'Loads ' + l.replace(/#(\d+)/g, (m, no) => one(no))); };
const tripWord = (s) => String(s ?? '').replace(/\bLoads\b/g, 'Trips').replace(/\bloads\b/g, 'trips').replace(/\bLoad\b/g, 'Trip').replace(/\bload\b/g, 'trip');
let dsort = 'no-desc', dfilter = '';
const DSORTS = [['no-desc', 'Trip # (newest first)'], ['no-asc', 'Trip # (oldest first)'], ['date-desc', 'Date (newest first)'], ['date-asc', 'Date (oldest first)'], ['lorry', 'Lorry (A to Z)'], ['item', 'Item (A to Z)'], ['sold', 'Sold to (A to Z)'], ['sk-desc', 'Sold kg (high to low)'], ['gap-asc', 'Kg gap (low to high)'], ['sv-desc', 'Sale ₹ (high to low)'], ['profit-desc', 'Profit (high to low)'], ['profit-asc', 'Profit (low to high)'], ['pq-desc', 'Profit ₹/q (high to low)'], ['pq-asc', 'Profit ₹/q (low to high)']];
function dashRows(C) {
  const f = dfilter.toLowerCase().replace(/\s+/g, '');
  const txt = (L) => [tHash(L.no), L.date, L.lorry, L.item, ...(L.sales || []).flatMap((x) => [x.acc, x.detail]), ...(L.purchases || []).map((x) => x.acc)].join(' ').toLowerCase().replace(/\s+/g, '');
  const R = C.filter(([L]) => !f || txt(L).includes(f));
  const pq = (c) => c.sk ? c.profit / (c.sk / 100) : -Infinity;
  const sold = (L) => (L.sales || []).map((x) => x.acc).join(' + ');
  const by = { 'no-desc': (a, b) => n(b[0].no) - n(a[0].no), 'no-asc': (a, b) => n(a[0].no) - n(b[0].no),
    'date-desc': (a, b) => HTC.dkey(b[0].date).localeCompare(HTC.dkey(a[0].date)) || n(b[0].no) - n(a[0].no), 'date-asc': (a, b) => HTC.dkey(a[0].date).localeCompare(HTC.dkey(b[0].date)) || n(a[0].no) - n(b[0].no),
    lorry: (a, b) => String(a[0].lorry || '').localeCompare(String(b[0].lorry || '')) || n(a[0].no) - n(b[0].no), item: (a, b) => String(a[0].item).localeCompare(String(b[0].item)) || n(a[0].no) - n(b[0].no),
    sold: (a, b) => sold(a[0]).localeCompare(sold(b[0])) || n(a[0].no) - n(b[0].no), 'sk-desc': (a, b) => b[1].sk - a[1].sk, 'gap-asc': (a, b) => a[1].gap - b[1].gap, 'sv-desc': (a, b) => b[1].sv - a[1].sv,
    'profit-desc': (a, b) => b[1].profit - a[1].profit, 'profit-asc': (a, b) => a[1].profit - b[1].profit, 'pq-desc': (a, b) => pq(b[1]) - pq(a[1]), 'pq-asc': (a, b) => pq(a[1]) - pq(b[1]) };
  return R.slice().sort(by[dsort] || by['no-desc']);
}
function viewDash() {
  const br = brokerRates(), C = loadsSorted().filter((L) => HTC.firmOfLoad(L) === adFirm).map((L) => [L, HTC.loadCalc(L, br)]);
  return C.length < 5 ? '<p class="muted">Charts will show here after 5 trips.</p>' : '<h3>Charts</h3>' + dashCharts(C);
}
function tripsTable() {
  const br = brokerRates(), C = loadsSorted().map((L) => [L, HTC.loadCalc(L, br)]);
  return `    <div class="card"><p class="muted">Kg gap = sold − bought. ${(() => { const s = dashRows(C).map(([L]) => L); return s.length === C.length ? tripsTxt(s) : 'Showing ' + tripsTxt(s) + ' of ' + tripsTxt(C.map(([L]) => L)); })()}</p>
    <div class="grid" style="margin-bottom:8px"><div><label for="dsort">Sort by</label><select id="dsort" data-act="dsort">${DSORTS.map(([v, l]) => `<option value="${v}" ${v === dsort ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
    <div><label for="dfilter">Filter</label><input id="dfilter" data-act="dfilter" value="${esc(dfilter)}" placeholder="Party, lorry, item or date"></div></div><div class="scroll"><table class="stack"><thead><tr><th>#</th><th>Date</th><th>Lorry</th><th>Item</th><th>Sold to</th><th class="n">Sold kg</th><th>Bought from</th><th class="n">Bought kg</th><th class="n">Kg gap</th><th class="n">Sale ₹</th><th class="n">Purchase ₹</th><th class="n">Margin ₹</th><th class="n">Kirayi ₹</th><th class="n">Brokerage ₹</th><th class="n">Profit ₹</th><th class="n">Profit ₹/q</th></tr></thead><tbody>
    ${dashRows(C).map(([L, c]) => `<tr><td>${loadBtn(L.no)}</td><td>${esc(L.date)}</td><td>${esc(L.lorry || '–')}</td><td>${esc(L.item)}</td><td>${esc((L.sales || []).map((x) => x.acc).join(' + '))}</td><td class="n">${num(c.sk)}</td><td>${(L.purchases || []).map((x) => esc(x.acc) + ' (' + (x.kg ? num(x.kg) + ' kg' : 'kg –') + ' @ ₹' + num(x.rate) + '/q' + esc(extraAdd(x, true)) + ')').concat(L.gd_load ? `Our godown (${gdLoadTxt(L.gd_load)})` : []).join('<br>')}</td><td class="n">${num(c.pk)}</td><td class="n ${c.gap > 0 ? 'okc' : c.gap < 0 ? 'dr' : ''}">${num(c.gap)}</td><td class="n">${inr(c.sv)}</td><td class="n">${inr(HTC.inward(L) && !L.gd_back ? c.buy : c.pv)}</td><td class="n">${inr(c.margin)}</td><td class="n">${c.kirayi ? inr(c.kirayi) : '–'}</td><td class="n">${c.brok ? inr(c.brok) : '–'}</td>${(L.sales || []).some((x) => !n(x.kg)) ? '<td class="n muted" colspan="2">weight pending</td>' : `<td class="n ${c.profit < 0 ? 'dr' : 'okc'}">${inr(c.profit)}</td><td class="n ${c.profit < 0 ? 'dr' : 'okc'}">${c.sk ? (c.profit < 0 ? '−₹' : '₹') + Math.abs(c.profit / (c.sk / 100)).toFixed(2) : '–'}</td>`}</tr>`).join('')}
    </tbody></table></div></div>`;
}

let lfilter = '';
/* ---------- Payments (paid / received) list, with edit ---------- */
// Which Payments button an entry sits under: its own category when no money moved, otherwise bank or cash.
const NOCASH = { transfer: '🔁 Transfers', settle: '🤝 Settlement' };
const inMode = (m, k) => (NOCASH[k] ? catOf(m) === k : !HTC.isOld(m) && modeOf(m) === k);
let payfilter = '', payside = 'all', payfrom = '', payto = '', paymode = 'all', paysort = 'new';
const PAYSORT = { new: 'Newest first', old: 'Oldest first', high: 'Amount: high to low', low: 'Amount: low to high', party: 'Party name: A to Z' };
function viewPayments() {
  const all = Object.entries(D.money).filter(([, m]) => m.type === 'Paid' || m.type === 'Received')
    .sort((a, b) => HTC.dkey(b[1].date).localeCompare(HTC.dkey(a[1].date)) || n(b[1].seq) - n(a[1].seq));
  const f = payfilter.toLowerCase().replace(/[\s,₹]/g, ''), fk = payfrom ? HTC.dkey(fromIso(payfrom)) : '', tk = payto ? HTC.dkey(fromIso(payto)) : '';
  const shown = all.filter(([, m]) => (payside === 'all' || m.type === payside) && (paymode === 'all' || inMode(m, paymode)) && (!fk || HTC.dkey(m.date) >= fk) && (!tk || HTC.dkey(m.date) <= tk)
    && (!f || [m.acc, m.section, m.note, m.amount, m.date].join(' ').toLowerCase().replace(/[\s,₹]/g, '').includes(f)));
  if (paysort === 'old') shown.reverse();
  else if (paysort === 'high' || paysort === 'low') shown.sort((a, b) => (n(b[1].amount) - n(a[1].amount)) * (paysort === 'high' ? 1 : -1));
  else if (paysort === 'party') shown.sort((a, b) => a[1].acc.localeCompare(b[1].acc));
  const byDay = paysort === 'new' || paysort === 'old', byParty = paysort === 'party';
  // Jama left, Karchu right everywhere, like the daybook. Old balances, transfers and settlements never count: no money moved.
  const sums = (list, mode) => { const t = { Received: 0, Paid: 0 }; for (const [, m] of list) if (mode ? inMode(m, mode) : !HTC.isOld(m)) t[m.type] += n(m.amount); return t; };
  const diff = (v) => (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + num(Math.abs(v));
  const totRow = (label, t, cls = '') => `<div class="pyt ${cls}"><span>${label}</span><b class="dsj">${num(t.Received)}</b><b class="dsk">${num(t.Paid)}</b><b>${diff(t.Received - t.Paid)}</b></div>`;
  const modes = ['bank', 'cash'].filter((k) => paymode === 'all' || paymode === k), icon = { bank: '🏦', cash: '💵' };
  const totals = `<div class="card pytot"><div class="pyt pyth"><span>₹</span><span>Jama</span><span>Karchu</span><span>Difference</span></div>${modes.map((k) => totRow(`${icon[k]} ${PMODE[k]}`, sums(shown, k))).join('')}${modes.length > 1 ? totRow('Total', sums(shown), 'pyall') : ''}${NOCASH[paymode] ? totRow(NOCASH[paymode], sums(shown, paymode), 'pync') : ''}</div>`;
  const entry = ([id, m]) => { const sp = splitParts(m), j = m.type === 'Received', note = m.note && m.note !== m.part && !(catOf(m) === 'old' && /^old balance$/i.test(m.note.trim())) ? m.note : '';
    return `<div class="pye ${j ? 'pyj' : 'pyk'}"><div class="pyw"><b>${byParty ? esc(m.date) : esc(m.acc)}</b>${fTag(HTC.firmOf(m.date, m.firm), m.date)}${byDay || byParty ? '' : `<span class="muted">${esc(m.date)} · ${HTC.isOld(m) ? PCAT[catOf(m)] + ' (not counted)' : icon[modeOf(m)] + ' ' + PMODE[modeOf(m)]}</span>`}${m.section ? `<span class="muted">${esc(m.section)}</span>` : ''}${note ? `<span class="muted">${esc(note)}</span>` : ''}${sp.length > 1 ? `<span class="muted">➗ Part of ${inr(sp.reduce((t, x) => t + n(x.amount), 0))}: ${splitText(sp)}</span>` : ''}</div><button class="alt" data-act="payedit" data-id="${esc(id)}">✎ Edit</button><div class="pya"><i>${j ? 'Jama' : 'Karchu'}</i><b>${inr(m.amount)}</b></div></div>`; };
  const part = (title, list, t) => (list.length ? `<div class="pys"><b>${title}</b>${t ? `<span>Jama <b class="dsj">${inr(t.Received)}</b></span><span>Karchu <b class="dsk">${inr(t.Paid)}</b></span>` : '<span>not counted</span>'}</div>${list.map(entry).join('')}` : '');
  const days = new Map(); for (const e of shown) { const d = byParty ? e[1].acc : e[1].date; if (!days.has(d)) days.set(d, []); days.get(d).push(e); }
  // One card per day (or per party when sorted by party), bank entries together and cash entries together, to tick against the passbook and the cash box.
  const dayCard = ([d, list]) => { const wd = byParty ? '' : new Date(toIso(d) + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long' });
    return `<div class="card pyday"><h3>${esc(d)} <span class="muted">${wd === 'Invalid Date' ? '' : wd}</span></h3>${modes.map((k) => part(`${icon[k]} ${PMODE[k]}`, list.filter(([, m]) => inMode(m, k)), sums(list, k))).join('')}${Object.entries(NOCASH).map(([k, t]) => part(t, list.filter(([, m]) => inMode(m, k)))).join('')}${part('Old balance', list.filter(([, m]) => catOf(m) === 'old'))}</div>`; };
  const sortSel = `<label for="paysort">Sort</label><select id="paysort" data-act="paysort" style="margin-bottom:12px">${Object.entries(PAYSORT).map(([k, t]) => `<option value="${k}" ${paysort === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const seg = `<div class="seg" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:8px">${[['all', 'All'], ['Received', 'Jama'], ['Paid', 'Karchu']].map(([k, t]) => `<button class="${payside === k ? 'on' : ''}" data-act="payside" data-v="${k}">${t}</button>`).join('')}</div>`;
  return `<p class="muted" style="margin:0 0 10px">${shown.length === all.length ? all.length : shown.length + ' of ' + all.length} entries${shown.some(([, m]) => HTC.isOld(m)) ? ' (transfers, settlements and old balances not in bank or cash)' : ''}</p>
   ${totals}
   ${seg}<div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:8px">${[['bank', '🏦 Bank'], ['cash', '💵 Cash'], ...Object.entries(NOCASH)].map(([k, t]) => `<button class="${paymode === k ? 'on' : ''}" data-act="paymode" data-v="${k}">${t} (${all.filter(([, m]) => inMode(m, k)).length})</button>`).join('')}</div><input placeholder="Search party, amount or note" data-act="payfilter" value="${esc(payfilter)}" style="margin-bottom:8px">
   <div class="grid" style="grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px"><div><label>From</label><input type="date" data-act="payfrom" value="${esc(payfrom)}"></div><div><label>To</label><input type="date" data-act="payto" value="${esc(payto)}"></div></div>
   ${sortSel}
   ${(byDay || byParty ? [...days].map(dayCard).join('') : shown.length ? `<div class="card pyday">${shown.map(entry).join('')}</div>` : '') || '<div class="card"><p class="muted">No payment matches.</p></div>'}`;
}
function showPayEdit(id) {
  const m = D.money[id]; if (!m) return;
  document.querySelector('.loadview')?.remove();
  const el = document.createElement('div'); el.className = 'loadview'; el.dataset.pay = id; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Edit payment');
  el.innerHTML = `<div style="max-width:720px;margin:0 auto"><div class="row" style="margin-bottom:10px"><button class="ghost" data-act="closeload">← Back</button></div>
   <div class="card"><h3>Edit ${PCAT[catOf(m)].toLowerCase()}</h3><p class="muted">${esc(m.acc)}${m.section ? ' – ' + esc(m.section) : ''} · ${HTC.isOld(m) ? PCAT[catOf(m)] + ' (' + (m.type === 'Paid' ? 'Karchu' : 'Jama') + ')' : m.type === 'Paid' ? 'Paid (Karchu)' : 'Received (Jama)'}</p>
   ${splitParts(m).length > 1 ? `<p class="muted">➗ One part of a split payment: ${splitText(splitParts(m))}. Changes here are for this part only.</p>` : ''}
   <div class="grid"><div><label>Date</label><input type="date" id="pe-date" value="${esc(toIso(m.date))}"></div><div><label>Amount ₹</label><input inputmode="decimal" id="pe-amt" autocomplete="off" value="${amtFmt(m.amount)}"></div></div><p class="amtwords" id="pe-amt-words">${amtWords(m.amount)}</p>
   <label>Category</label><div id="pe-cat" data-v="${catOf(m)}" class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:0;max-width:420px">${Object.entries(PCAT).map(([k, t]) => `<button type="button" class="${catOf(m) === k ? 'on' : ''}" data-act="pecat" data-v="${k}">${t}</button>`).join('')}</div>
   <label>${HTC.isOld(m) ? 'Jama or Karchu' : 'Received or Paid'}</label><div id="pe-side" data-v="${esc(m.type)}" class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:0;max-width:320px">${(HTC.isOld(m) ? [['Received', 'Jama'], ['Paid', 'Karchu']] : [['Received', 'Received (Jama)'], ['Paid', 'Paid (Karchu)']]).map(([k, t]) => `<button type="button" class="${m.type === k ? 'on' : ''}" data-act="peside" data-v="${k}">${t}</button>`).join('')}</div>
   <div id="pe-mode" data-v="${modeOf(m)}"${HTC.isOld(m) ? ' hidden' : ''}>${modeSeg(modeOf(m), 'pemode')}</div>
   ${HTC.oneFirm ? '' : `<label>This payment is for</label><div id="pe-firm" data-v="${HTC.firmOf(m.date, m.firm)}">${firmSeg(HTC.firmOf(m.date, m.firm), 'pefirm', PFIRM)}</div>`}
   ${brokers().includes(m.acc) ? `<label>Mill or party behind ${esc(m.acc)}</label><select id="pe-sec"><option value="">Not written under any</option>${[...new Set(detNames(m.acc).concat(m.section || []))].map((s) => `<option ${s === m.section ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>` : ''}
   <label>Note</label><input id="pe-note" value="${esc(m.note || '')}">
   <div class="row" style="margin-top:12px"><button data-act="paysave" data-id="${esc(id)}">Save changes</button><button class="ghost" data-act="closeload">Cancel</button><span class="sp"></span><button class="ghost" style="color:var(--bad)" data-act="paydel" data-id="${esc(id)}">Delete payment</button></div>
   <div id="pe-del"></div>
   <p class="muted" style="margin-top:8px">The old and new values go in the Change log.</p></div></div>`;
  document.body.appendChild(el); el.scrollTop = 0;
}
// Delete payment: shows the payment as it is saved (not what is typed in the form), then asks once more. A split payment can go whole or one part.
const payIds = (m, whole) => Object.keys(D.money).filter((k) => D.money[k] === m || (whole && m.split && D.money[k].split === m.split));
function deletePayHtml(id) {
  const m = D.money[id], sp = splitParts(m), many = sp.length > 1, sum = inr(many ? sp.reduce((t, x) => t + n(x.amount), 0) : m.amount);
  const btn = (whole, t) => `<button class="${whole ? 'warn' : 'ghost'}" style="${whole ? 'background:var(--bad);color:var(--paper)' : 'color:var(--bad)'}" data-act="paydel2" data-id="${esc(id)}" data-v="${whole ? 'all' : ''}">${t}</button>`;
  return `<div class="doubt" style="margin-top:12px"><b style="color:var(--bad)">Delete this ${m.type === 'Received' ? 'receipt' : 'payment'} of ${sum}?</b><br>${esc(m.acc)}${m.section ? ' – ' + esc(m.section) : ''} · ${esc(m.date)}${many ? '<br>' + splitText(sp) : ''}<br>It goes out of the ledger, the balance, bank and cash, and the day book.</div>
   <div class="row" style="margin-top:8px;flex-wrap:wrap">${btn(true, many ? `Yes, delete all ${sum}` : 'Yes, delete it')}${many ? btn(false, `Only the ${inr(m.amount)} part`) : ''}<button class="ghost" data-act="paydelno">No, keep it</button></div>`;
}
// Nothing can be deleted in the database: it stays there marked removed, with no amount or date (as with Undo), so the day sheet mail leaves it out too.
async function deletePay(id, whole) {
  const m = D.money[id]; if (!m) { document.querySelector('.loadview')?.remove(); return toast('This payment is already deleted'); }
  const gone = payIds(m, whole).map((k) => [k, D.money[k]]), sum = gone.reduce((t, [, x]) => t + n(x.amount), 0);
  await Promise.all(gone.map(([k, x]) => db.doc('money/' + k).set({ ...x, was: { amount: x.amount, date: x.date }, amount: 0, date: '', removed: true, removedOn: TODAY })));
  for (const [k] of gone) delete D.money[k];
  await addLog(m.acc + (m.section ? ' – ' + m.section : ''), `${m.type === 'Paid' ? 'Payment' : 'Receipt'} deleted (${m.date})`, inr(sum), 'Deleted', 'money/' + id);
  document.querySelector('.loadview')?.remove(); toast('Payment deleted'); render();
}
async function savePay(id) {
  const m = D.money[id]; if (!m) return;
  const date = fromIso($('#pe-date').value), amount = n(String($('#pe-amt').value).replace(/,/g, '')), note = $('#pe-note').value.trim(), mode = $('#pe-mode').dataset.v || '', type = $('#pe-side').dataset.v, cat = $('#pe-cat').dataset.v, was = catOf(m);
  if (!date || !amount) return toast('Fill date and amount');
  const ch = []; if (date !== m.date) ch.push(['date', m.date, date]); if (amount !== n(m.amount)) ch.push(['amount', inr(m.amount), inr(amount)]); if (note !== (m.note || '')) ch.push(['note', m.note || '–', note || '–']); if (cat === 'pay' && (was !== 'pay' || mode !== modeOf(m))) ch.push(['bank/cash', PMODE[modeOf(m)], PMODE[mode]]);
  if (cat !== was) ch.push(['category', PCAT[was], PCAT[cat]]);
  if (type !== m.type) ch.push(['jama/karchu', m.type === 'Paid' ? 'Karchu' : 'Jama', type === 'Paid' ? 'Karchu' : 'Jama']);
  // The firm is saved once a button was tapped, or when this payment was on the "Check payments" list.
  const pf = $('#pe-firm'), firm = pf && (pf.dataset.set || unsureMoney().some(([x]) => x === id)) ? pf.dataset.v : m.firm || '';
  if (firm !== (m.firm || '')) ch.push(['firm', m.firm ? PFIRM[m.firm] : PFIRM[HTC.firmOf(m.date)] + ' (by date)', PFIRM[firm]]);
  const sec = $('#pe-sec') ? $('#pe-sec').value : m.section || ''; if (sec !== (m.section || '')) ch.push(['party', m.section || '–', sec || '–']);
  if (!ch.length) { document.querySelector('.loadview')?.remove(); return toast('No change'); }
  const doc = { ...m, date, amount, note, type, ...(firm ? { firm } : {}) };
  if (sec) doc.section = sec; else delete doc.section;
  if (type !== m.type && Object.values(MTYPES).some(([t, p]) => t === m.type && p === m.part) && /^(Paid|Received) \(/.test(m.part)) doc.part = MTYPES[type][1]; // "Received (…)" becomes "Paid (…)" and back
  if (cat !== 'pay') doc.part = PCAT[cat]; // set every time, so it stays one when its description changes
  else { if (was !== 'pay') { doc.part = MTYPES[type][1]; if (/^old balance$/i.test(doc.note)) doc.note = ''; } if (mode) doc.mode = mode; }
  await db.doc('money/' + id).set(doc); D.money[id] = doc;
  await addLog(m.acc + (m.section ? ' – ' + m.section : ''), `${m.type === 'Paid' ? 'Payment' : 'Receipt'} edited (${ch.map((c) => c[0]).join(', ')})`, ch.map((c) => c[1]).join(' · '), ch.map((c) => c[2]).join(' · '), 'money/' + id);
  document.querySelector('.loadview')?.remove(); toast('Payment updated'); render();
}
// What a Change log line is about, so a tap can open it: a trip, a payment, a purchase bill, a party or the godown.
// Newer lines name the payment or bill (ref). Older ones are matched by party, date and amount: the payment or bill opens
// only when exactly one fits, otherwise the party's page does. Null when it is gone (a deleted trip): nothing to open.
function logFinder() {
  const names = new Map([...accNames(), ...Object.keys(HTC.ledgers(D))].map((a) => [accKey(a), a])), renamedTo = {};
  for (const l of Object.values(D.log)) if (l.what === 'Party name') renamedTo[accKey(l.old)] = l.new;
  const named = (s) => { for (let k = accKey(s), i = 0; k && i < 9; i++) { if (names.has(k)) return names.get(k); k = accKey(renamedTo[k]); } return ''; };
  const party = (s) => { const p = String(s || '').split(' – '); for (let i = p.length; i; i--) { const acc = named(p.slice(0, i).join(' – ')); if (acc) return { acc, section: p.slice(i).join(' – ') }; }
    const k = accKey(s), near = k.length > 7 ? [...names].filter(([x]) => x.startsWith(k)) : []; return near.length === 1 ? { acc: near[0][1], section: '' } : null; }; // a name that only got its town added later
  const billAccs = (b) => [b.acc, b.supplier, ...(b.links || []).map((x) => x.acc)].filter(Boolean).map((a) => named(a) || a);
  const only = (list) => (list.length === 1 ? list[0] : null);
  function payment(l, who) {
    const mine = Object.entries(D.money).filter(([, m]) => m.acc === who.acc && accKey(m.section) === accKey(who.section));
    const ed = /^(Payment|Receipt) edited \((.*)\)$/.exec(l.what);
    if (ed) {
      const f = ed[2].split(', '), v = String(l.new).split(' · '); if (f.length !== v.length) return null;
      const is = { date: (m, x) => m.date === x, amount: (m, x) => inr(m.amount) === x, note: (m, x) => (m.note || '–') === x, 'bank/cash': (m, x) => PMODE[modeOf(m)] === x, category: (m, x) => PCAT[catOf(m)] === x };
      return only(mine.filter(([, m]) => (f.includes('jama/karchu') || m.type === (ed[1] === 'Payment' ? 'Paid' : 'Received')) && f.every((k, i) => !is[k] || is[k](m, v[i]))));
    }
    if (!/^₹/.test(l.new)) return null;
    const d = /\((\d\d-\d\d-\d{4})[,)]/.exec(l.what);
    return only(mine.filter(([, m]) => { const sp = splitParts(m); return (!d || m.date === d[1]) && (sp.length > 1 ? sp[0] === m && inr(sp.reduce((t, x) => t + n(x.amount), 0)) === l.new : inr(m.amount) === l.new); }));
  }
  return (l) => {
    const [col, id] = String(l.ref || '').split('/'), where = String(l.where || ''), bill = /bill/i.test(l.what);
    if (col === 'money' && D.money[id]) return { k: 'pay', id };
    if (col === 'bills' && D.bills[id]) return { k: 'bill', id };
    const trip = /^Load #(\d+)/.exec(where); if (trip) return D.loads[trip[1]] ? { k: 'trip', id: trip[1] } : null;
    if (where === 'Godown') return { k: 'godown' };
    const photo = /^Bill (.+?) \((.*)\)$/.exec(where), many = /^Loads ((?:#\d+(?:, )?)+) ?(.*)$/.exec(where), who = party(photo ? photo[2] : many ? many[2] : where);
    if (bill && (who || photo || !many)) {
      const by = who ? who.acc : photo ? photo[2] : where;
      const no = photo ? photo[1] : (/^(.+?) \(/.exec(l.what === 'Purchase bill removed' ? '' : l.new) || [])[1];
      const b = no && only(Object.entries(D.bills).filter(([, x]) => String(x.no) === no && billAccs(x).includes(by)));
      return b ? { k: 'bill', id: b[0] } : who ? { k: 'party', id: who.acc, bills: true } : null;
    }
    if (!who) { const m = payment(l, { acc: where, section: '' }); if (m) return { k: 'pay', id: m[0] }; } // the bank OD account is in no ledger
    if (who) { const m = payment(l, who); return m ? { k: 'pay', id: m[0] } : { k: 'party', id: who.acc }; }
    const left = many && (many[1].match(/\d+/g) || []).filter((no) => D.loads[no]); return left && left.length ? { k: 'trip', id: left[0] } : null;
  };
}
function openLog(id) {
  const t = D.log[id] && logFinder()(D.log[id]); if (!t) return toast('That entry is no longer in the books');
  if (t.k === 'trip') { showLoad(t.id); api.usage.count('trip'); } else if (t.k === 'pay') showPay(t.id); else if (t.k === 'bill') showBillCard(t.id);
  else if (t.k === 'godown') location.hash = '#godown'; else logParty(t.id, t.bills);
}
function logParty(acc, bills) { backParty = acc; pfirm = ''; psub = ''; ltab = bills ? 'bills' : 'entries'; location.hash = '#parties'; }
function showCard(label, title, sub, rows, extra, buttons) {
  document.querySelector('.loadview')?.remove();
  const el = document.createElement('div'); el.className = 'loadview'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', label);
  el.innerHTML = `<div style="max-width:720px;margin:0 auto"><div class="row" style="margin-bottom:10px"><button class="ghost" data-act="closeload">← Back</button><span class="sp"></span>${buttons[0]}</div>
   <div class="card"><h2>${esc(title)}</h2><p class="muted" style="margin:2px 0 8px">${esc(sub)}</p>${rows.filter(([, v]) => v).map(([k, v]) => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:8px 0"><span class="muted">${k}</span><b style="overflow-wrap:anywhere;text-align:right">${esc(v)}</b></div>`).join('')}${extra}
   ${buttons[1] ? `<button class="ghost wide" style="margin-top:12px" ${buttons[1]}</button>` : ''}</div></div>`;
  document.body.appendChild(el); el.scrollTop = 0; el.querySelector('button').focus();
}
function showPay(id) {
  const m = D.money[id]; if (!m) return; if (HTC.isAdjust(m)) return showAdjust(id); const sp = splitParts(m), cat = catOf(m);
  showCard('Payment', inr(sp.length > 1 ? sp.reduce((t, x) => t + n(x.amount), 0) : m.amount), m.acc + (m.section ? ' – ' + m.section : ''), [
    ['Date', m.date], ['Type', m.type === 'Paid' ? 'Paid (Karchu)' : m.type === 'Received' ? 'Received (Jama)' : m.type], sp.length > 1 ? ['Split', splitText(sp)] : [cat === 'pay' ? 'Bank or cash' : 'Category', cat === 'pay' ? PMODE[modeOf(m)] : PCAT[cat]],
    ['Firm', HTC.oneFirm || m.type === 'OD withdrawn' ? '' : FNAME[HTC.firmOf(m.date, m.firm)]], ['Note', m.note && m.note !== m.part ? m.note : '']], sp.length > 1 ? sp.map((x) => { const k = Object.keys(D.money).find((y) => D.money[y] === x); return `<button class="ghost wide" style="margin-top:8px" data-act="payedit" data-id="${esc(k)}">✎ Edit the ${inr(x.amount)} part</button>`; }).join('') : '',
  [sp.length > 1 || m.type === 'OD withdrawn' ? '' : `<button data-act="payedit" data-id="${esc(id)}">✎ Edit payment</button>`, m.type === 'OD withdrawn' ? '' : `data-act="logparty" data-a="${esc(m.acc)}">Open ledger ›`]);
}
function showBillCard(id) {
  const b = D.bills[id]; if (!b) return; const accs = [...new Set((b.links || []).map((x) => x.acc))], acc = b.acc || accs[0] || canonAcc(b.supplier), nos = [...new Set((b.links || []).map((x) => x.load))].filter((no) => D.loads[String(no)]);
  const known = accNames().includes(acc) || !!HTC.ledgers(D)[acc];
  showCard('Purchase bill', 'Purchase bill ' + b.no, b.supplier || acc, [['Date', b.date], ['Weight', n(b.qtl) ? b.qtl + ' Qtl' : ''], ['Rate', n(b.rate) ? `₹${num(b.rate)}/q` : ''], ['Amount', n(b.amount) ? inr(b.amount) : ''], ['Vehicle', vehFmt(b.vehicle)], ['Firm', HTC.oneFirm ? '' : FNAME[HTC.firmOfBill(b, D)]]],
    `${nos.length ? `<div class="row" style="margin-top:10px;flex-wrap:wrap"><span class="muted">${nos.length > 1 ? 'Trips' : 'Trip'}</span>${nos.map(loadBtn).join('')}</div>` : ''}${b.image ? `<button class="alt wide" style="margin-top:12px" data-act="viewbill" data-img="${esc(b.image)}">View bill photo</button>` : '<p class="muted" style="margin-top:10px">No photo</p>'}`,
    [`<button data-act="editbill" data-id="${esc(id)}">✎ Edit bill</button>`, known ? `data-act="logparty" data-v="bills" data-a="${esc(acc)}">Party bills ›` : '']);
}

/* ---------- backup ---------- */
async function downloadBackup() {
  if (!downloads) return toast('Download is not available in this view');
  const data = { app: 'Anjana Lekka', made: new Date().toISOString(), date: TODAY, collections: D, salebills: SB, godown: GD || {} };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  await downloads.save({ filename: `Anjana Lekka backup ${TODAY}.json`, data: blob });
  toast('Backup saved');
}

const q2 = (v) => (Math.round(v * 100) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- godown (More › Godown): what lies in our godown, day by day ---------- */
// Filled by itself from trip lines marked "Godown" (`gd` on a purchase = unloaded there, on a sale = loaded from there).
// Only opening stock and weight loss are typed here. Those are kept in one document, meta/godown, as { e: { <id>: entry } },
// because the database rules and the nightly backup already cover `meta`.
let GD = null, GF = null, gdItem = ''; // typed entries (null until read), the open form, the item shown
const gNum = (v) => n(String(v ?? '').replace(/,/g, ''));
const kgq = (kg) => q2(kg / 100) + ' q';
const GSIDE = { in: 'Opening stock', out: 'Weight loss', exp: 'Expense' }, GEXP = ['Rent', 'Hamali', 'Lorry', 'Other'];
const OLD_DAYS = 15; // stock lying in the godown this many days is shown on Home, under Needs attention
const daysSince = (d) => Math.round((new Date(toIso(TODAY)) - new Date(toIso(d))) / 864e5);
const oldLots = () => HTC.godownStock(D.loads, GD).flatMap((s) => s.lots).filter((l) => daysSince(l.move.date) >= OLD_DAYS);
const oldLotsHtml = (OL) => OL.map(({ move: m, left }) => `<div class="card pend"><div class="row"><span class="k">Old stock in godown</span><span class="sp"></span><span class="muted">${daysSince(m.date)} days</span></div>
  <div style="margin:4px 0 2px"><b>${esc(gdWho(m))}</b></div><div class="muted">${esc(m.item)} · ${kgq(left)} left · unloaded ${esc(m.date)}</div><div class="row" style="margin-top:8px"><a class="btn alt" href="#godown" style="text-decoration:none">Open godown</a></div></div>`).join('');
// Godown expenses. They come off the total profit, not off any one trip.
const gdSpent = (isFirm) => HTC.godownCosts(GD).filter((e) => !isFirm || isFirm(HTC.firmOf(e.date))).reduce((t, e) => t + n(e.amount), 0);
const rq = (v) => '₹' + Math.ceil(v).toLocaleString('en-IN');
const floorParts = (p) => [`buying ${rq(p.buy)}`, p.exp && `godown ${rq(p.exp)}`, p.kirayi && `kirayi ${rq(p.kirayi)}`, p.brok && `brokerage ${rq(p.brok)}`].filter(Boolean).join(' + ');
function floorHtml(item, kg, broker, rate, own) {
  const p = HTC.godownFloor(D.loads, GD, item, brokerRates(), kg, broker, own); if (!p) return '<br>Lowest selling rate: not known until the buying rate is entered.';
  return `<br>Lowest selling rate <b>${rq(p.rate)}/q</b> (${floorParts(p)})${rate && rate < p.rate - 0.5 ? `<br><b class="dr">At ₹${num(rate)} you lose about ${rq(p.rate - rate)} on every quintal.</b>` : ''}`;
}
const gdDesc = (e) => (e.side === 'exp' ? [e.date, 'Godown expense', e.kind, inr(e.amount)].concat(e.note || []).join(', ') : [e.date, e.note || GSIDE[e.side], e.item, (e.side === 'in' ? '+' : '−') + num(e.kg) + ' kg'].concat(e.bags ? num(e.bags) + ' bags' : [], e.rate ? '@' + e.rate : []).join(', '));
// Direct or godown, on every purchase and sale line. act/attrs say which form the tap belongs to.
const gdSeg = (sale, on, act, attrs = '') => `<label>${sale ? 'Stock from' : 'Unloaded at'}</label><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:0">${[['', sale ? 'Direct from mill' : 'Direct to buyer'], ['1', 'Our godown']].map(([v, t]) => `<button type="button" class="${!!v === !!on ? 'on' : ''}" data-act="${act}" ${attrs} data-v="${v}">${t}</button>`).join('')}</div>`;
// For the "check before saving" boxes: the godown before and after, with a warning if the book would go below zero.
function gdChange(loads, G, items) {
  const kg = (S, i) => (S.find((s) => s.item === i) || { kg: 0 }).kg, was = HTC.godownStock(D.loads, GD), now = HTC.godownStock(loads, G);
  return items.map((i) => `<br>${esc(i)} in godown: ${kgq(kg(was, i))} now, <b>${kgq(kg(now, i))}</b> after`).join('') + now.filter((s) => s.low && items.includes(s.item)).map((s) => `<br><b class="dr">${gdLow(s)} Check the weight, or an unload is not entered yet.</b>`).join('');
}
const gdLow = (s) => `${esc(s.item)} goes below zero on ${esc(s.low.date)} (${kgq(s.low.close)}).`;
const hasGd = (L) => !!L && (!!L.gd_load || !!L.gd_back || (L.sales || []).concat(L.purchases || []).some((x) => x.gd));
function gdLoadHtml(L) { // L = the trip as it will be saved
  const old = L.no ? D.loads[String(L.no)] : null; if (!hasGd(L) && !hasGd(old)) return '';
  return gdChange({ ...D.loads, [L.no || 'new']: L }, GD, [...new Set([L].concat(old || []).filter(hasGd).map((x) => x.item))]);
}
function godownFormHtml() {
  const inn = GF.side === 'in', edit = !!GD[GF.id];
  const foot = `<label>Note (optional)</label><input data-g="note" value="${esc(GF.note)}">
   <div class="row" style="margin-top:12px"><button data-act="gdcheck">Check & save</button><button class="ghost" data-act="gdcancel">Cancel</button>${edit ? '<span class="sp"></span><button class="ghost" style="color:var(--bad)" data-act="gddel">Delete</button>' : ''}</div>
   <div id="gdreview"></div></div>`;
  if (GF.side === 'exp') return `<div class="card"><h3>${edit ? 'Edit expense' : 'Godown expense'}</h3><p class="muted" style="margin:4px 0 0">Comes off your total profit. Do not repeat hamali already typed on a trip.</p>
   <div class="seg" style="grid-template-columns:repeat(4,minmax(0,1fr));margin:10px 0 0">${GEXP.map((k) => `<button class="${GF.kind === k ? 'on' : ''}" data-act="gdkind" data-v="${k}">${k}</button>`).join('')}</div>
   <div class="grid"><div><label>Date</label><input type="date" data-g="date" value="${esc(toIso(GF.date))}"></div><div><label>Amount ₹</label><input inputmode="decimal" data-g="amount" value="${esc(GF.amount)}"></div></div>
   ${foot}`;
  return `<div class="card"><h3>${edit ? 'Edit entry' : 'Opening stock or weight loss'}</h3>
   <div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:10px 0 0">${[['in', 'Opening stock (+)'], ['out', 'Weight loss (−)']].map(([k, t]) => `<button class="${GF.side === k ? 'on' : ''}" data-act="gdside" data-v="${k}">${t}</button>`).join('')}</div>
   <div class="grid"><div><label>Date</label><input type="date" data-g="date" value="${esc(toIso(GF.date))}"></div>
   <div><label>Item</label><select data-g="item">${ITEMS.map((i) => `<option ${i === GF.item ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select></div>
   <div><label>Weight kg</label><input inputmode="decimal" data-g="kg" value="${esc(GF.kg)}"></div>
   <div><label>Bags</label><input inputmode="numeric" data-g="bags" value="${esc(GF.bags)}"></div>
   ${inn ? `<div><label>Buying rate ₹/q</label><input inputmode="decimal" data-g="rate" value="${esc(GF.rate)}" placeholder="for the profit"></div>` : ''}</div>
   ${foot}`;
}
const cleanGodown = () => (GF.side === 'exp' ? { side: 'exp', date: GF.date, kind: GF.kind, amount: gNum(GF.amount), note: String(GF.note || '').trim() } : { side: GF.side, date: GF.date, item: GF.item, kg: gNum(GF.kg), bags: gNum(GF.bags), rate: GF.side === 'in' ? gNum(GF.rate) : 0, note: String(GF.note || '').trim() });
function godownReviewHtml(del) {
  const old = GD[GF.id], c = del ? { ...old, removed: true } : cleanGodown();
  return `<div class="doubt" style="margin-top:12px"><b${del ? ' style="color:var(--bad)"' : ''}>${del ? 'Delete this entry?' : 'Check before saving'}</b><br>${esc(gdDesc(c))}${c.side === 'exp' ? '' : gdChange(D.loads, { ...GD, [GF.id]: c }, [...new Set([c.item].concat(old ? old.item : []))])}</div>
   <div class="row" style="margin-top:8px"><button class="warn" data-act="${del ? 'gddel2' : 'gdsave'}">${del ? 'Yes, delete' : 'Confirm & save'}</button></div>`;
}
async function saveGodown(del) {
  const id = GF.id, old = GD[id];
  if (old && old.removed) { GF = null; busy = false; render(); return toast('This entry was deleted on another phone'); }
  const e = del ? { ...old, removed: true } : cleanGodown();
  await db.doc('meta/godown').merge({ e: { [id]: e } }); GD = { ...GD, [id]: e };
  await addLog('Godown', del ? 'Entry deleted' : old ? 'Entry edited' : 'Entry added', old ? gdDesc(old) : '–', del ? 'Deleted' : gdDesc(e));
  toast(del ? 'Entry deleted' : 'Saved'); GF = null; busy = false; render();
}
const gdWho = (m) => (m.id ? m.note || GSIDE[m.side] : m.acc + (m.side === 'out' ? saleTxt(m, ' – ') : m.detail ? ' – ' + m.detail : ''));
function viewGodown() {
  const top = (right) => `${right ? `<div class="row" style="margin-bottom:8px"><span class="sp"></span>${right}</div>` : ''}`;
  if (!GD) return top('') + '<div class="card"><p class="muted">Opening the godown book…</p></div>';
  if (GF) { busy = true; return top('') + godownFormHtml(); }
  const S = HTC.godownStock(D.loads, GD); if (!S.some((s) => s.item === gdItem)) gdItem = '';
  const days = HTC.godownDays(D.loads, GD, gdItem).reverse(), sum = (k) => S.reduce((t, s) => t + s[k], 0);
  const br = brokerRates(), floorLine = (s) => { const p = HTC.godownFloor(D.loads, GD, s.item, br); return `<span class="muted">Lowest selling rate <b>${rq(p.rate)}/q</b> (${floorParts(p)}), plus brokerage</span>`; };
  const X = HTC.godownCosts(GD), left = new Map(S.flatMap((s) => s.lots).map((l) => [l.move.line || l.move.id, l]));
  const lying = (m) => { const l = m.side === 'in' && left.get(m.line || m.id); return l ? `${kgq(l.left)} left, ${daysSince(m.date)} days` : ''; };
  const line = (m) => `<button class="rowbtn" ${m.id ? `data-act="gdedit" data-id="${esc(m.id)}"` : `data-act="openload" data-no="${esc(m.load)}"`}><span class="sp"><b class="one">${esc(gdWho(m))}</b><span class="muted one">${[m.load && tRef(m.load), vehFmt(m.lorry), m.item].filter(Boolean).map(esc).join(' · ')}</span>${lying(m) ? `<span class="muted sm">${lying(m)}</span>` : ''}</span><span class="n">${m.kg || m.id ? `<b class="${m.side === 'in' ? 'okc' : 'dr'}">${m.side === 'in' ? '+' : '−'}${kgq(m.kg)}</b>${m.bags ? `<span class="muted sm">${num(m.bags)} bags</span>` : ''}` : '<span class="cr2">Weight<br>pending</span>'}</span></button>`;
  return top(downloads && days.length ? '<button class="sm" data-act="gdcsv">⬇ Download</button>' : '') + `
   <div class="card"><span class="muted">In godown now</span><div class="bigbal">${kgq(sum('kg'))}</div>
     ${S.map((s) => `<div class="lrow"><span class="sp"><b>${esc(s.item)}</b>${s.cost && s.kg > 0 ? `<span class="muted">bought at ₹${num(s.cost * 100)}/q on average · ${inr(s.value)}</span>${floorLine(s)}` : ''}${s.lots.length ? `<span class="muted">Oldest load: ${daysSince(s.lots[0].move.date)} days${daysSince(s.lots[0].move.date) >= OLD_DAYS ? ' <b class="dr">· sell this first</b>' : ''}</span>` : ''}${s.bags && s.noBags ? `<span class="muted">${s.noBags} ${s.noBags === 1 ? 'entry has' : 'entries have'} no bag count</span>` : ''}</span><span class="n"><b>${kgq(s.kg)}</b>${s.bags ? `<span class="muted">${num(s.bags)} bags</span>` : ''}</span></div>`).join('')}
     ${S.filter((s) => s.low).map((s) => `<div class="doubt dr">${gdLow(s)} An unload is missing or a weight is wrong.</div>`).join('')}</div>
   <div class="pacts"><button data-act="gdadd" data-v="jama">＋ Unload a purchase</button><button data-act="gdadd" data-v="karchu">− Sell from godown</button></div>
   <div class="pacts"><button class="alt" data-act="gdnew" data-v="in">Opening stock or weight loss</button><button class="alt" data-act="gdnew" data-v="exp">Add expense</button></div>
   ${S.length > 1 ? `<div class="seg" style="grid-template-columns:repeat(${S.length + 1},minmax(0,1fr))">${[''].concat(S.map((s) => s.item)).map((i) => `<button class="${gdItem === i ? 'on' : ''}" data-act="gditem" data-v="${esc(i)}">${esc(i || 'All')}</button>`).join('')}</div>` : ''}
   ${days.map((d) => `<div class="card list rows" style="padding-block:12px"><div class="row"><h3>${esc(d.date)}</h3><span class="sp"></span><span class="muted">Opening ${kgq(d.open)}</span></div>
     ${d.moves.map(line).join('')}<p style="margin:8px 0 0;text-align:right"><b>Closing ${kgq(d.close)}</b></p></div>`).join('') || '<div class="card"><p class="muted" style="margin:0">Nothing in the godown book yet. Stock already lying there goes in as opening stock.</p></div>'}
   ${X.length ? `<div class="card list rows" style="padding-block:12px"><div class="row"><h3>Expenses</h3><span class="sp"></span><b>${inr(gdSpent())}</b></div>${X.map((e) => `<button class="rowbtn" data-act="gdedit" data-id="${esc(e.id)}"><span class="sp"><b class="one">${esc(e.kind)}</b><span class="muted one">${esc([e.date, e.note].filter(Boolean).join(' · '))}</span></span><span class="n"><b>${inr(e.amount)}</b></span></button>`).join('')}</div>` : ''}`;
}
async function downloadGodown() {
  const c = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'; let kg = 0;
  const lines = [['Date', 'Item', 'In (qtl)', 'Out (qtl)', 'Bags', 'Party or note', 'Lorry', 'Trip', 'Stock after (qtl)'].map(c).join(',')];
  for (const d of HTC.godownDays(D.loads, GD, gdItem)) for (const m of d.moves) {
    const inn = m.side === 'in'; kg += inn ? m.kg : -m.kg;
    lines.push([m.date, m.item, inn ? q2(m.kg / 100) : '', inn ? '' : q2(m.kg / 100), m.bags || '', gdWho(m), m.lorry, m.load ? tNo(m.load) : '', q2(kg / 100)].map(c).join(','));
  }
  await downloads.save({ filename: `Anjana Godown${gdItem ? ' ' + gdItem : ''} ${TODAY}.csv`, data: new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv' }) });
  toast('Godown list saved');
}

/* ---------- Day sheet (More › Day sheet): one day's entries laid out like a page of the paper daybook ---------- */
// Read only, filled from the trips, goods and payments already saved. Each entry in the order Saketh writes it:
// folio/ broker, party, delivered to, item with Jama or Karchu, weight and rate, lorry number.
// Details in the middle; the final amount goes in the left column for Jama and the right column for Karchu.
let dsDate = '';
// The godown's jama on the day book page. The amount shows only when he wrote a rate; it is in no party's ledger.
const gdDayEntry = (L) => ({ acc: 'Our godown', gd: true, what: L.item, side: 'Jama', amount: HTC.lineValue({ kg: L.gd_load.kg, rate: L.gd_load.rate }), kg: n(L.gd_load.kg), rate: n(L.gd_load.rate), lorry: L.lorry, load: L.no });
// Stock that came back to our godown after a factory rejected it. In kg only: no party's ledger and no total changes.
const gdBackEntry = (L) => ({ acc: 'Our godown', gd: true, back: true, place: 'Came back, factory rejected', what: L.item, side: 'Karchu', amount: 0, kg: n(L.gd_back.kg), rate: 0, lorry: L.lorry, load: L.no });
function dayEntries() {
  const by = {}, add = (date, e) => { if (date) (by[date] = by[date] || []).push(e); };
  for (const L of loadsSorted()) {
    for (const x of L.sales || []) { const [party, to] = saleDet(x); add(x.date || L.date, { acc: x.acc, party, to, what: L.item, side: 'Karchu', place: x.gd ? 'From our godown' : '', amount: HTC.lineValue(x), extra: HTC.extraTxt(x), kg: n(x.kg), rate: n(x.rate), lorry: L.lorry, load: L.no }); }
    const buys = (L.purchases || []).slice(); if (L.gd_load) buys.splice(n(L.gd_load.at ?? buys.length), 0, null); // null = our godown, in the place he wrote it
    for (const x of buys) { if (!x) { add(L.date, gdDayEntry(L)); continue; } const [party, to] = splitDet(x.detail); add(x.date || L.date, { acc: x.acc, party, to, what: L.item, side: 'Jama', place: x.gd ? 'Unloaded at our godown' : '', amount: HTC.lineValue(x), extra: HTC.extraTxt(x, true), kg: n(x.kg), rate: n(x.rate), lorry: L.lorry, load: L.no }); }
    if (L.gd_back) add(L.gd_back.date || L.date, gdBackEntry(L));
  }
  for (const g of Object.values(D.goods)) { const [party, to] = splitDet(g.section); add(g.date, { acc: g.acc, party, to, what: g.part, side: g.side === 'J' ? 'Jama' : 'Karchu', amount: HTC.r2(n(g.qty) * n(g.rate)), qty: n(g.qty), unit: g.unit || '', rate: n(g.rate) }); }
  for (const m of Object.values(D.money).sort((a, b) => n(a.seq) - n(b.seq))) {
    if (m.type !== 'Paid' && m.type !== 'Received') continue;
    const [party, to] = splitDet(m.section);
    add(m.date, { acc: m.acc, party, to, what: HTC.isOld(m) ? HTC.oldName(m) : m.part || m.type, side: m.type === 'Received' ? 'Jama' : 'Karchu', amount: n(m.amount), old: HTC.isOld(m), mode: HTC.isOld(m) ? '' : PMODE[modeOf(m)] });
  }
  return by;
}
const dsAmt = (v) => (Math.round(n(v)) ? num(v) : '');
function daySheetEntry(e, bare) { // bare === true: without the account name, for a page that is already that account's
  const rate = e.rate ? n(e.rate).toLocaleString('en-IN') : '<span class="dswait">rate pending</span>';
  const calc = e.gd && !e.rate ? (e.kg ? num(e.kg) + (e.back ? ' kg, into stock' : ' kg, from stock') : '<span class="dswait">weight pending</span>') : e.old ? '' : e.mode ? e.mode : e.qty != null ? `${e.qty.toLocaleString('en-IN')} ${esc(e.unit)} × ${rate}` : `${e.kg ? num(e.kg) + ' kg' : '<span class="dswait">weight pending</span>'} × ${rate}`;
  const amt = e.load && !(e.kg && e.rate) ? '' : dsAmt(e.amount);
  const body = `<span class="dsm">${bare === true ? '' : `<b>${e.gd ? esc(e.acc) : `${esc(folioOf(e.acc)) || '<span class="dswait">?</span>'}/ ${esc(e.acc)}`}</b>`}${e.party ? `<span>${esc(e.party)}</span>` : ''}${e.to ? `<span>→ ${esc(e.to)}</span>` : ''}<span>${esc(e.what)} – <i class="${e.side === 'Jama' ? 'dsj' : 'dsk'}">${e.side}</i></span></span>
    <span class="dsa dsj">${e.side === 'Jama' ? amt : ''}</span><span class="dsm">${calc}</span><span class="dsa dsk">${e.side === 'Karchu' ? amt : ''}</span>
    ${e.load ? `<span class="dsm">${e.place ? `<span class="dsgd">${esc(e.place)}</span>` : ''}${e.extra ? `<span>${esc(e.extra)}</span>` : ''}<span>${esc(vehFmt(e.lorry)) || '<span class="dswait">lorry no. pending</span>'}</span></span>` : ''}`;
  return e.load ? `<button class="dse" data-act="openload" data-no="${esc(e.load)}">${body}</button>` : `<div class="dse">${body}</div>`;
}

/* ---------- render + events ---------- */
function fitKpis() {
  for (const v of document.querySelectorAll('.kpi .v')) { let f = 24; v.style.fontSize = f + 'px'; while (v.scrollWidth > v.clientWidth && f > 11) { f -= 1; v.style.fontSize = f + 'px'; } }
}
addEventListener('resize', () => fitKpis());
// Puts a drawn page on the screen. A search box that is being typed in stays the same box and only what is around it changes:
// taking it away for a moment closes the iPhone keyboard and loses letters.
function draw(view, html) {
  const box = document.activeElement, act = box && box.dataset.act, T = document.createElement('template'); T.innerHTML = html;
  const twin = act in FILTERS && view.contains(box) && T.content.querySelector(`[data-act="${act}"]`);
  const up = (e, top) => { const p = []; for (; e && e !== top; e = e.parentNode) p.unshift(e); return p; };
  const was = twin ? up(box, view) : [], now = twin ? up(twin, T.content) : [];
  if (!twin || was.length !== now.length) { view.replaceChildren(T.content); return; }
  let old = view, next = T.content;
  was.forEach((e, i) => {
    const w = now[i], before = [], rest = []; let seen = false;
    for (const c of [...next.childNodes]) { if (c === w) seen = true; else (seen ? rest : before).push(c); }
    for (const c of [...old.childNodes]) if (c !== e) c.remove();
    e.before(...before); e.after(...rest);
    if (e !== box) { e.className = w.className; e.style.cssText = w.style.cssText; }
    old = e; next = w;
  });
}
let typeT = 0;
function render() {
  clearTimeout(typeT);
  const h = (location.hash || '#pending').slice(1);
  const seen = VIEW && h === 'add' ? 'parties' : h;
  tab = ['pending', 'add', 'bills', 'parties', 'trips', 'vehicles', 'log', 'more', 'godown', 'payments', 'daysheet', 'dash', ...(HTC.oneFirm ? [] : ['adash']), ...UI.tabs].includes(seen) ? seen : 'pending'; // an old link to a page that is gone opens Home
  for (const a of document.querySelectorAll('.tabs a')) a.classList.toggle('on', a.dataset.t === tab || (a.dataset.also || '').split(' ').includes(tab));
  document.documentElement.className = (document.documentElement.className.replace(/\bontab-\S+/g, '').trim() + ' ontab-' + tab).trim();
  setBadge();
  if (!db) return;
  if (loaded.size < 6) { $('#view').innerHTML = '<div class="card"><p class="muted">Opening your books…</p></div>'; return; }
  fillLists(); HTC.useGodown(D.loads, GD);
  if (FO && (FO.br || FO.nm || FO.adj || tab !== 'pending') && !(tab === 'parties' && openParty === FO.acc)) FO = null;
  if (tab !== 'godown') GF = null;
  if (tab !== 'pending') { PF = null; TW = ''; }
  if (tab !== 'add' && !(tab === 'bills' && B) && !FO && !GF && !PF) busy = false;
  // The new screens draw most pages; these come from here.
  draw($('#view'), UI.page(tab, () => (tab === 'godown' ? viewGodown() : tab === 'bills' ? viewBills() : viewVehicles())));
  UI.after(tab);
  UI.pickers();
  if (tab !== lastTab) { const v = $('#view'); v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); }
  lastTab = tab; countPage();
  fitKpis();
  const chip = $('.chips button:not(.alt)'); if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - chip.parentElement.offsetLeft - 16;
}
// search boxes: which variable each one sets
const FILTERS = { plfilter: (v) => plfilter = v, dfilter: (v) => dfilter = v, lfilter: (v) => lfilter = v, tfilter: (v) => tfilter = v, vfilter: (v) => vfilter = v, pfilter: (v) => pfilter = v, bfilter: (v) => bfilter = v, payfilter: (v) => payfilter = v };
function setPath(obj, path, v) { const p = path.split('.'); let o = obj; for (let i = 0; i < p.length - 1; i++) o = o[isNaN(p[i]) ? p[i] : +p[i]]; o[p[p.length - 1]] = v; }
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.tagName === 'INPUT' && (t.dataset.f === 'lorry' || t.dataset.b === 'vehicle') && t.value !== t.value.toUpperCase()) { const p = t.selectionStart; t.value = t.value.toUpperCase(); try { t.setSelectionRange(p, p); } catch (e) {} }
  if (t.id === 'pe-amt' || t.id === 'adjamt' || /^(amount|split_)/.test(t.dataset.m || '')) amtType(t);
  if (t.dataset.rj && RJ) rejType(t);
  else if (t.dataset.f && F) setPath(F, t.dataset.f, t.type === 'date' ? fromIso(t.value) : t.value);
  else if (t.dataset.m && M) { M[t.dataset.m] = t.type === 'date' ? fromIso(t.value) : t.value; const rv = $('#mreview'); if (rv) rv.innerHTML = ''; if ($('#msplit')) $('#msplit').innerHTML = splitLeftHtml(); } // changed after checking: check again, so the balance shown is never old
  else if (t.dataset.g && GF) { GF[t.dataset.g] = t.type === 'date' ? fromIso(t.value) : t.value; const rv = $('#gdreview'); if (rv) rv.innerHTML = ''; }
  else if (t.dataset.fo && FO) { FO.val = t.value; if (FO.adj && $('#adjlive')) $('#adjlive').innerHTML = adjLive(); }
  else if (t.dataset.adj && FO) FO[t.dataset.adj] = t.type === 'date' ? fromIso(t.value) : t.value;
  else if (t.dataset.pf && PF) PF[t.dataset.pf] = t.value;
  else if (t.dataset.nb && NB) NB[t.dataset.nb] = t.value;
  else if (t.dataset.b && B) B[t.dataset.b] = t.type === 'date' ? fromIso(t.value) : t.value;
  else if (t.dataset.act in FILTERS) { FILTERS[t.dataset.act](t.value); clearTimeout(typeT); typeT = setTimeout(render, 120); } // the list follows when the typing pauses, so no letter waits for it
});
// The firm buttons follow the date, party and trip as they are typed. Only this box is redrawn, so the tap or typing is not lost.
function firmBox() { const x = $('#firmbox'); if (x) x.innerHTML = tab === 'bills' ? (B ? billFirmHtml() : '') : mode === 'load' ? (F ? loadFirmHtml(F) : '') : ''; }
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.classList && t.classList.contains('accpick')) { const inp = t.previousElementSibling; if (inp && t.value) { inp.value = t.value; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } t.value = ''; return; }
  if (t.tagName === 'INPUT' && t.getAttribute('list') === 'accs') { const c = canonAcc(t.value); if (c !== t.value) { t.value = c; t.dispatchEvent(new Event('input', { bubbles: true })); } }
  if (t.dataset.m === 'kind') render();
  if (t.id === 'dsdate' && t.value) { dsDate = fromIso(t.value); render(); }
  if (t.dataset.act === 'dsort') { dsort = t.value; render(); }
  if (t.dataset.act === 'payfrom') { payfrom = t.value; render(); }
  if (t.dataset.act === 'paysort') { paysort = t.value; render(); }
  if (t.dataset.act === 'payto') { payto = t.value; render(); }
  if (t.dataset.act === 'ritem') { ritem = t.value; render(); }
  if (t.dataset.act === 'ptrips') { ptrips = +t.value; render(); }
  if (t.classList && t.classList.contains('billup')) { const f = t.files[0]; if (f) uploadBillPhoto(t.dataset.id, f); }
  if (t.classList && t.classList.contains('billfile')) { billFile = t.files[0] || null; const st = $('#billst'); if (st) st.textContent = billFile ? 'Photo chosen: ' + (billFile.name || 'photo') + (assets ? ' (will be saved with the bill)' : '') : ''; }
  if (t.dataset.f === 'date' || t.dataset.b === 'date' || ['date', 'acc', 'party'].includes(t.dataset.m)) firmBox();
  if (t.dataset.act === 'blink' && B) { const [load, acc, mill] = t.dataset.k.split('|'); B.links = B.links.filter((l) => !linkIs(l, load, acc, mill)); if (t.checked) B.links.push(purLink(load, acc, mill)); firmBox(); }
});
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
  const a = b.dataset.act;
  if (VIEW && EDITS.has(a)) return;
  if (a === 'nbopen') { NB = { on: b.dataset.v, name: '', rate: '' }; render(); $('#nbname')?.focus(); return; }
  if (a === 'nbcancel') { NB = null; render(); return; }
  if (a === 'pfirm') { pfirm = b.dataset.v; render(); return; }
  if (a === 'signout') { ev.preventDefault(); await api.signOut(); return; }
  if (a === 'backup') { ev.preventDefault(); await downloadBackup(); return; }
  if (a === 'gdcsv') { await downloadGodown(); return; }
  try {
    if (a === 'fill') await fillPending(+b.dataset.i);
    else if (a === 'rmbill') { B.askRemove = true; render(); }
    else if (a === 'rmbill2') removeBill().catch((e) => toast('Could not remove: ' + (e.message || e)));
    else if (a === 'gopbills') { backParty = b.dataset.a; ltab = 'bills'; pfirm = 'A'; location.hash = '#parties'; }
    else if (a === 'payside') { payside = b.dataset.v; render(); }
    else if (a === 'payedit') showPayEdit(b.dataset.id);
    else if (a === 'paydel') { if (!D.money[b.dataset.id]) return toast('This payment is already deleted'); $('#pe-del').innerHTML = deletePayHtml(b.dataset.id); $('#pe-del').scrollIntoView({ block: 'center' }); }
    else if (a === 'paydelno') $('#pe-del').innerHTML = '';
    else if (a === 'paydel2') { b.disabled = true; await deletePay(b.dataset.id, !!b.dataset.v); }
    else if (a === 'paymode') { paymode = paymode === b.dataset.v ? 'all' : b.dataset.v; render(); } // tap again to show both
    else if (a === 'lfirm' || a === 'bfirm' || a === 'mfirm') { const o = { lfirm: F, bfirm: B, mfirm: M }[a]; if (o) o.firm = b.dataset.v; for (const q of ['#review', '#mreview']) if ($(q)) $(q).innerHTML = ''; firmBox(); } // changed after checking: check again
    else if (a === 'pefirm') { const w = $('#pe-firm'); w.dataset.v = b.dataset.v; w.dataset.set = '1'; w.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === b.dataset.v)); }
    else if (a === 'pecat') { const w = $('#pe-cat'); w.dataset.v = b.dataset.v; w.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === b.dataset.v)); $('#pe-mode').hidden = b.dataset.v !== 'pay'; }
    else if (a === 'peside') { const w = $('#pe-side'); w.dataset.v = b.dataset.v; w.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === b.dataset.v)); }
    else if (a === 'pemode') { const w = $('#pe-mode'); w.dataset.v = b.dataset.v; w.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === b.dataset.v)); }
    else if (a === 'paysave') await savePay(b.dataset.id);
    else if (a === 'logopen') openLog(b.dataset.id);
    else if (a === 'logparty') logParty(b.dataset.a, b.dataset.v === 'bills');
    else if (a === 'openload') { showLoad(b.dataset.no); api.usage.count('trip'); }
    else if (a === 'adsec') { adSec = b.dataset.v; render(); }
    else if (a === 'adfirm') { adFirm = b.dataset.v; render(); window.scrollTo(0, 0); }
    else if (a === 'adparty') { backParty = b.dataset.a; ltab = 'entries'; location.hash = '#parties'; }
    else if (a === 'closeload') document.querySelector('.loadview')?.remove();
    else if (a === 'nbsave') { b.disabled = true; try { await saveBroker(); } finally { b.disabled = false; } }
    else if (a === 'addline') { F[b.dataset.side].push(b.dataset.side === 'sales' ? { acc: '', detail: '', kg: '', rate: '' } : { acc: '', detail: '', kg: '', rate: '', extra: '', date: '' }); render(); }
    else if (a === 'lpick') { setLineBroker(b.dataset.side, F[b.dataset.side][+b.dataset.i], b.dataset.v); render(); }
    else if (a === 'addgdload') { F.gd_load = { kg: '', bags: '', rate: '', at: F.purchases.length }; render(); }
    else if (a === 'rej') openReject(b.dataset.no);
    else if (a === 'rejset') { RJ[b.dataset.k] = b.dataset.k === 'i' ? +b.dataset.v : b.dataset.v; if (b.dataset.k === 'i') rejStart(); drawReject(); }
    else if (a === 'rejbroker') { setLineBroker('sales', RJ.sale, b.dataset.v); drawReject(); }
    else if (a === 'rejmore') { RJ.more.push({ acc: '', detail: '', kg: '', rate: '', date: '' }); drawReject(); }
    else if (a === 'rejless') { RJ.more.splice(+b.dataset.i, 1); drawReject(); }
    else if (a === 'rejcheck') { $('#rejreview').innerHTML = rejReview(); $('#rejreview').scrollIntoView({ block: 'end', behavior: 'smooth' }); }
    else if (a === 'rejcancel') { const no = RJ && RJ.no; closeReject(); if (no) showLoad(no); }
    else if (a === 'rejsave') { b.disabled = true; await saveReject(); b.disabled = false; }
    else if (a === 'rejkeep' || a === 'rejback') { b.disabled = true; await rejBill(b.dataset.no, b.dataset.fid, a === 'rejback'); }
    else if (a === 'rmgdback') { delete F.gd_back; F.kirayi_override = null; render(); }
    else if (a === 'rmgdload') { delete F.gd_load; render(); }
    else if (a === 'rmline') { NB = null; F[b.dataset.side].splice(+b.dataset.i, 1); render(); }
    else if (a === 'reviewload') { if (lineGap()) toast('Choose the party'); else if (brokBad()) toast('Brokerage must be a number'); else if (extraBad(F.sales.concat(F.purchases))) toast(extraBad(F.sales.concat(F.purchases))); else $('#review').innerHTML = summaryHtml(cleanLoad(F)); }
    else if (a === 'saveload') { b.disabled = true; await saveLoad(b.dataset.join ? +b.dataset.join : null); }
    else if (a === 'deltrip') { const L = D.loads[String(F.no)]; if (!L) return toast('This trip is already deleted'); $('#review').innerHTML = deleteTripHtml(L); $('#review').scrollIntoView({ block: 'center' }); }
    else if (a === 'deltripno') $('#review').innerHTML = '';
    else if (a === 'deltrip2') { b.disabled = true; await deleteTrip(); }
    else if (a === 'cancel') UI.back();
    else if (a === 'savemoney') await saveMoney(false);
    else if (a === 'savemoney2') { b.disabled = true; await saveMoney(true); }
    else if (a === 'editload') { document.querySelector('.loadview')?.remove(); F = JSON.parse(JSON.stringify(D.loads[b.dataset.no])); F.sales = (F.sales || []).map((x) => { const [detail, to] = saleDet(x); return { ...x, detail, to }; }); F.purchases = (F.purchases || []).map((x) => ({ ...x, was: x.acc, wasMill: x.detail || '' })); NB = null; mode = 'load'; location.hash = '#add'; render(); }
    else if (a === 'ibattach') { b.disabled = true; try { await ibAttach(b.dataset.k); } finally { b.disabled = false; } }
    else if (a === 'ibcheck') ibOpen(b.dataset.k);
    else if (a === 'ibdrop') { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to remove'; } else { b.disabled = true; await ibDone(b.dataset.k, 'removed'); render(); toast('Removed from here. The file stays in Drive'); } }
    else if (a === 'newbill') { billFile = null; B = blankBill(); bfilter = ''; render(); }
    else if (a === 'editbill') { billFile = null; B = { id: b.dataset.id, ...JSON.parse(JSON.stringify(D.bills[b.dataset.id])) }; if (B.acc) { B.lump = true; } if (tab === 'parties' && openParty) B.back = openParty; bfilter = ''; location.hash = '#bills'; render(); }
    else if (a === 'tripbill') { // from the trip: the bill form filled from our books, tied to that purchase
      const [no, acc, mill] = b.dataset.k.split('|'), L = D.loads[no], viaB = brokers().includes(acc), xs = ((L && L.purchases) || []).filter((x) => x.acc === acc && (!viaB || (x.detail || '') === mill)); if (!xs.length) return render();
      const kg = xs.reduce((t, x) => t + n(x.kg), 0), one = xs.every((x) => n(x.rate) === n(xs[0].rate));
      billFile = null; bfilter = ''; B = { ...blankBill(), date: xs[0].date || L.date, supplier: (viaB && mill) || acc, vehicle: L.lorry || '', qtl: kg ? kg / 100 : '', rate: one ? xs[0].rate || '' : '', amount: Math.round(xs.reduce((t, x) => t + HTC.lineValue(x), 0)) || '', links: [purLink(L.no, acc, mill)], fromBooks: true, trip: L.no };
      document.querySelector('.loadview')?.remove(); location.hash = '#bills'; render(); window.scrollTo(0, 0);
    }
    else if (a === 'viewbill') showBill(b.dataset.img);
    else if (a === 'cancelbill') { const back = B && B.back, trip = B && B.trip; billFile = null; B = null; busy = false; if (back) { backParty = back; ltab = 'bills'; location.hash = '#parties'; } else if (trip) toTrip(trip); render(); }
    else if (a === 'savebill') { b.disabled = true; try { await saveBill(); } finally { b.disabled = false; } }
    else if (a === 'party') { openParty = b.dataset.a; psub = ''; ltab = 'entries'; render(); window.scrollTo(0, 0); }
    else if (a === 'ltab') { ltab = b.dataset.v; render(); }
    else if (a === 'lumpbill') { billFile = null; B = { ...blankBill(), acc: b.dataset.a, supplier: b.dataset.a, lump: true, back: tab === 'bills' ? '' : b.dataset.a }; bfilter = ''; location.hash = '#bills'; render(); window.scrollTo(0, 0); }
    else if (a === 'foedit') { FO = { acc: b.dataset.a, val: folioOf(b.dataset.a) }; busy = true; render(); const i = $('#foinp'); i.focus(); i.select(); }
    else if (a === 'bredit') { FO = { acc: b.dataset.a, val: String(n(brokerRates()[b.dataset.a])), br: true }; busy = true; render(); const i = $('#brinp'); i.focus(); i.select(); }
    else if (a === 'brsave') await saveBrokerage();
    else if (a === 'nmedit') { FO = { acc: b.dataset.a, val: b.dataset.a, nm: true }; busy = true; render(); $('#nminp').focus(); }
    else if (a === 'nmsave') { b.disabled = true; try { await saveName(); } finally { b.disabled = false; } }
    else if (a === 'adjedit') { FO = { acc: b.dataset.a, val: '', adj: true, side: '', firm: '', date: TODAY, note: '' }; FO.side = adjNow().now < -0.5 ? 'Cr' : 'Dr'; busy = true; render(); $('#adjamt').focus(); }
    else if (a === 'adjside') { FO.side = b.dataset.v; render(); }
    else if (a === 'adjfirm') { FO.firm = b.dataset.v; render(); }
    else if (a === 'adjsave') { b.disabled = true; try { await saveAdjust(); } finally { b.disabled = false; } }
    else if (a === 'adjopen') showAdjust(b.dataset.id);
    else if (a === 'adjrm') { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to remove'; b.classList.replace('ghost', 'warn'); } else { b.disabled = true; await removeAdjust(b.dataset.id); } }
    else if (a === 'focancel') { FO = null; render(); }
    else if (a === 'fosave') await saveFolio();
    else if (a === 'pfedit') { const p = ANP.find((x) => x.k === b.dataset.k), X = BP.x[b.dataset.k] || {}; if (!p) return; PF = { k: p.k, a: X.a || p.a }; busy = true; render(); $('[data-pf]')?.focus(); }
    else if (a === 'pfcancel') { PF = null; render(); }
    else if (a === 'pfsave') { b.disabled = true; try { await savePartyDetails(); } finally { b.disabled = false; } }
    else if (a === 'twask') { TW = b.dataset.k; render(); }
    else if (a === 'twcancel') { TW = ''; render(); }
    else if (a === 'twjoin') { b.disabled = true; await joinTwin(b.dataset.k); }
    else if (a === 'twno') { b.disabled = true; BP = { ...BP, no: BP.no.concat(b.dataset.k) }; await saveBP(); render(); toast('Kept as two buyers'); }
    else if (a === 'veh') { openVeh = b.dataset.v; render(); window.scrollTo(0, 0); }
    else if (a === 'vsize') await setVehSize(openVeh, +b.dataset.v);
    else if (a === 'gdadd') { mode = 'entry'; EN = { side: b.dataset.v, item: gdItem || 'Nukalu', gd: '1' }; location.hash = '#add'; }
    else if (a === 'gdnew') { GF = { id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), side: b.dataset.v, date: TODAY, item: gdItem || 'Nukalu', kg: '', bags: '', rate: '', kind: GEXP[0], amount: '', note: '' }; render(); window.scrollTo(0, 0); }
    else if (a === 'gdedit') { const e = GD[b.dataset.id]; if (!e) return; GF = { ...e, id: b.dataset.id, rate: e.rate || '', bags: e.bags || '' }; render(); window.scrollTo(0, 0); }
    else if (a === 'gdside') { GF.side = b.dataset.v; render(); }
    else if (a === 'gdkind') { GF.kind = b.dataset.v; render(); }
    else if (a === 'gditem') { gdItem = b.dataset.v; render(); }
    else if (a === 'gdcheck') { if (!GF.date) toast('Choose the date'); else if (GF.side === 'exp' && !(gNum(GF.amount) > 0)) toast('Enter the amount'); else if (GF.side !== 'exp' && !(gNum(GF.kg) > 0 || gNum(GF.bags) > 0)) toast('Enter the weight in kg'); else $('#gdreview').innerHTML = godownReviewHtml(false); }
    else if (a === 'gddel') { $('#gdreview').innerHTML = godownReviewHtml(true); $('#gdreview').scrollIntoView({ block: 'center' }); }
    else if (a === 'gdsave' || a === 'gddel2') { b.disabled = true; await saveGodown(a === 'gddel2'); }
    else if (a === 'gdcancel') { GF = null; busy = false; render(); }
    else if (a === 'lgd') { F[b.dataset.side][+b.dataset.i].gd = !!b.dataset.v; render(); }
    else if (a === 'dsday') { dsDate = b.dataset.v; render(); }
    else if (a === 'vback') { openVeh = null; render(); }
    else if (a === 'ledgerpdf') await ledgerPdf(openParty);
    else if (a === 'partiespdf') await partiesPdf();
    else if (a === 'allpdf') { if (b.dataset.v === 'all') pfirm = ''; await allLedgersPdf(b); }
    else if (a === 'billreqpdf') { const f = b.dataset.v || pfirm; await billPdf(b.id, b.textContent, async () => [ST.billReqPdf(b.dataset.a, partyBills(b.dataset.a, f), D, esc, TODAY), `Purchase bills - ${b.dataset.a.replace(/[^A-Za-z0-9 .\-]/g, '').trim()}${f ? ' - ' + FSHORT[f] : ''} - ${TODAY}.pdf`]); }
    else if (a === 'billtotpdf') await billPdf('btpdfbtn', b.textContent, async () => { const { rows, T } = billTotals(); return [ST.billTotalsPdf(rows, T, esc, TODAY), `Purchase bills, all parties total - ${TODAY}.pdf`]; });
    else if (a === 'vehpdf') await billPdf('vehpdfbtn', b.textContent, async () => vehiclePdf());
    else if (a === 'vehdaypdf') { const { d, E } = vehDay(); await billPdf('vehdaypdfbtn', b.textContent, async () => [ST.vehiclesPdf(E, '', d, esc), `Vehicles ${d}.pdf`]); }
    else if (a === 'billsduepdf') await billPdf('bdpdfbtn', b.textContent, async () => [ST.billsDuePdf(billRows(), esc, TODAY, FNAME.A + ' only, ' + (plfilter ? `parties matching "${plfilter}"` : 'all parties'), 'A'), `Purchase bills to come Anjana - ${TODAY}.pdf`]);
    else if (a === 'sbattach') { const w = SB.waiting[+b.dataset.i], sel = $('#sbsel' + b.dataset.i); if (!w) return; if (!sel || !sel.value) return toast('Choose the trip first'); b.disabled = true; await attachSale(+sel.value, w, 'Sale bill attached by hand'); SB.waiting = SB.waiting.filter((x) => x !== w); await saveSB(); toast('Bill ' + w.no + ' attached to ' + tRef(sel.value, true)); render(); }
    else if (a === 'sbok') { b.disabled = true; await sbOk(b.dataset.no, JSON.parse(b.dataset.bills)); toast('Marked OK'); render(); }
    else if (a === 'sbignore') { const w = SB.waiting[+b.dataset.i]; if (!w) return; SB.waiting = SB.waiting.filter((x) => x !== w); SB.ignored = (SB.ignored || []).concat(w.fid); await saveSB(); toast('Bill ' + w.no + ' ignored'); render(); }
  } catch (e) { toast('Could not save: ' + (e.message || 'try again')); b.disabled = false; }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ['foinp', 'brinp', 'nminp', 'adjamt', 'pfa'].includes(ev.target.id)) { ev.preventDefault(); $({ brinp: '[data-act=brsave]', nminp: '[data-act=nmsave]', adjamt: '[data-act=adjsave]', pfa: '[data-act=pfsave]' }[ev.target.id] || '[data-act=fosave]').click(); } });
let swY = null;
document.addEventListener('touchstart', (e) => { const lv = e.target.closest && e.target.closest('.loadview:not(#rejview)'); swY = lv && lv.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
document.addEventListener('touchend', (e) => { if (swY == null) return; const dy = e.changedTouches[0].clientY - swY; swY = null; if (dy > 90) document.querySelector('.loadview')?.remove(); }, { passive: true });
addEventListener('hashchange', () => { document.querySelector('.loadview')?.remove(); openParty = backParty; backParty = null; openVeh = null; render(); if (backTrip) { const no = backTrip; backTrip = null; showLoad(no); } });


// Phone view of wide tables: label each cell with its column name.
new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(document.body, { childList: true, subtree: true });

/* ---------- the new screens ---------- */
// new.js draws them with the books, the forms and the saving code of this file, so there is one place that saves.
UI = window.LekkaNew({
  api, db, VIEW, STARTED, plural, D, $, esc, inr, num, toIso, ITEMS, FNAME, FSHORT, PWAY, MTYPES,
  addLog, brokers, brokerRates, accNames, accKey, canonAcc, saleDet, detNames, loadsSorted, sameDay, vehFmt, VSIZES, vehGroups, vehSize, sizeName, sizeIcon, waitW, tRef, tripsTxt, logNos, tripWord, logFinder,
  firmBal, balTxt, gstWarn, catOf, modeOf, splitParts, amtIn, folioOf, kgq, gdSpent, tripsTable, dayEntries, daySheetEntry, dsAmt, partyBills, partyBillsHtml, partiesShown, folioForm, brokForm, nameForm, adjForm,
  cleanLoad, setLineBroker, saveLoad, deleteTrip, newBroker(on) { NB = { on, name: '', rate: '' }; }, get NB() { return NB; }, blankLoad, blankMoney, saveMoney, amtIn, splitIn, wayName, amtFmt, amtWords, moneyWho, moneyFirm, noWay, splitLeftHtml, balAfterHtml, newBrokerHtml, fillPending, floorHtml, gdLoadHtml, gdLoadTxt, gdLoadFloor, gdDayEntry, noKg, loadBody,
  attachMade, waitAgain, set claim(v) { claim = v; }, get ANB() { return ANB; },
  rejHtml, rejCount, billNo, oldLotsHtml, oldLots, sbDiffHtml, sbDiffs, sbWaitingHtml, ibList, ibHtml, noFolio, folioPendingHtml, twins, twinsHtml, toFill, toFillHtml, newFromBills, viewBillTotals, viewPayments, viewFirmDash, viewDash, viewDashPage, loadFormHtml, render,
  get F() { return F; }, set F(v) { F = v; }, get M() { return M; }, set M(v) { M = v; }, get EN() { return EN; }, set EN(v) { EN = v; }, set NB(v) { NB = v; },
  get mode() { return mode; }, set mode(v) { mode = v; }, get busy() { return busy; }, set busy(v) { busy = v; }, get tab() { return tab; }, get B() { return B; }, get GF() { return GF; }, get FO() { return FO; }, get SB() { return SB; }, get GD() { return GD; },
  get openParty() { return openParty; }, set openParty(v) { openParty = v; }, get openVeh() { return openVeh; }, set openVeh(v) { openVeh = v; }, get ltab() { return ltab; }, set ltab(v) { ltab = v; }, get psub() { return psub; }, set psub(v) { psub = v; },
  get pside() { return pside; }, set pside(v) { pside = v; }, get pfirm() { return pfirm; }, set pfirm(v) { pfirm = v; }, partyLedgers, openLedger, pfirmSeg, pdfName, get pfilter() { return pfilter; }, set pfilter(v) { pfilter = v; }, get tfilter() { return tfilter; }, set tfilter(v) { tfilter = v; }, get lfilter() { return lfilter; }, get dsDate() { return dsDate; }, set dsDate(v) { dsDate = v; },
});

/* ---------- start: listen to the database ---------- */
// Old names that had the delivered-to place typed inside the party name: [party, delivered to].
// Vyshnavi Traders sold straight to Madhucon (Saketh 22-12). Fixed while reading, so the saved books are not rewritten.
const RENAME = { 'Sri phanindra enterprises -sentini bio products': ['Sri Phanindra Enterprises', 'Sentini Bio Products'] };
function tidy(c, v) {
  const nm = (a) => (RENAME[a] ? RENAME[a][0] : a);
  const line = (x) => (x.acc === 'Vyshnavi Traders' && x.detail === 'Madhucon' ? { ...x, detail: ' – Madhucon' } : RENAME[x.acc] ? { ...x, acc: nm(x.acc), detail: x.detail || RENAME[x.acc][1] } : x);
  if (c === 'accounts') return RENAME[v.name] ? { ...v, name: nm(v.name) } : v;
  if (c === 'loads') return { ...v, sales: (v.sales || []).map(line), purchases: (v.purchases || []).map((x) => (RENAME[x.acc] ? { ...x, acc: nm(x.acc) } : x)) };
  if (RENAME[v.acc]) v = { ...v, acc: nm(v.acc) };
  if (c === 'bills' && (v.links || []).some((l) => RENAME[l.acc])) v = { ...v, links: v.links.map((l) => ({ ...l, acc: nm(l.acc) })) };
  return v;
}
for (const c of Object.keys(D)) {
  db.collection(c).onSnapshot((snap) => {
    const m = {}; for (const d of snap.docs) { const v = tidy(c, d.data()); if (v.removed && (c === 'bills' || c === 'loads' || c === 'money')) continue; m[d.id] = v; } D[c] = m; /* removed bills, trips and undone payments stay in the database, hidden here */ loaded.add(c);
    if (c === 'loads') setTimeout(() => tryWaiting(), 400);
    if (!busy) render(); else soft();
  }, (e) => { console.warn('Could not read ' + c, e); loaded.add(c); render(); toast('Could not read ' + c + ': ' + (e.code || e.message)); });
}
// Saketh, 30 Dec 2026: this party is a broker too. Done once, when someone who can edit opens the app. No brokerage was told, so it
// starts at 0; he changes it on the party's page like any broker's. This function can be deleted once it is done.
async function brokerOnce() {
  const id = 'a013', a = D.accounts[id]; if (VIEW || !a || a.broker != null || n(a.brokerage)) return;
  let did = false;
  await db.rewrite(['accounts/' + id], (p, v) => { did = v.broker == null && !n(v.brokerage); return did ? { ...v, broker: true } : null; });
  if (did) await addLog(a.name, 'Made a broker', 'Party', 'Broker, no brokerage yet');
}
setTimeout(() => brokerOnce().catch((e) => console.warn('Will be tried again on the next opening', e)), 6000);
showUpd();
db.doc('meta/updated').onSnapshot((s) => { if (s.exists) showUpd(s.data().at); }, () => {});
db.doc('meta/salebills').onSnapshot((s) => { if (s.exists) { const d = s.data() || {}; SB = { waiting: Array.isArray(d.waiting) ? d.waiting : [], ignored: Array.isArray(d.ignored) ? d.ignored : [] }; } soft(); }, () => {});
db.doc('meta/billinbox').onSnapshot((s) => { const d = (s.exists && s.data()) || {}; IB = { items: d.items || {}, mills: d.mills || {}, folder: d.folder || '' }; soft(); }, () => {});
db.doc('meta/billparties').onSnapshot((s) => { const d = (s.exists && s.data()) || {}; BP = { x: d.x || {}, no: d.no || [] }; soft(); }, () => {});
db.doc('meta/godown').onSnapshot((s) => { GD = (s.exists && s.data().e) || {}; soft(); }, (e) => { console.warn('Could not read the godown book', e); toast('Could not read the godown book: ' + (e.code || e.message)); });
db.doc('meta/vehicles').onSnapshot((s) => { VS = (s.exists && s.data().size) || {}; soft(); }, () => {});
api.onStatus(() => { if (tab === 'more') render(); });
if (gd) {
  // new sale bills from Drive: on open, every 15 minutes, and when the app comes back to the screen
  const go = () => { if (loaded.size >= 6) { syncSaleBills.last = Date.now(); syncSaleBills(); } else setTimeout(go, 1000); };
  setTimeout(go, 1500);
  setInterval(() => { if (document.visibilityState === 'visible') go(); }, 15 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - (syncSaleBills.last || 0) > 5 * 60 * 1000) go(); });
}
render();
}
