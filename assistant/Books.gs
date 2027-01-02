/**
 * Anjana Assistant: what it can look up in Lekka and Bills. It only reads; nothing here saves anything.
 * Every amount is worked out by Lekka's own code (lekka/js/calc.js and statement.js, loaded from our site), never by the AI.
 * makeBooks(data, HTC, ST, today) gives { names, tools }. It uses no Google service, so it is tested with sample entries (tests.js).
 *   data = { loads, money, goods, bills, accounts, meta } as in the database; saleBills() gives the Bills app's bills.
 */
function makeBooks(data, HTC, ST, today, saleBills) {
  const n = HTC.n, FN = { A: 'Anjana Trading Company', H: 'Hanuman Traders (old books)' };
  /* ----- the same clean-up Lekka does while reading (tidy in js/app.js; keep the two the same) ----- */
  const RENAME = { 'Sri phanindra enterprises -sentini bio products': ['Sri Phanindra Enterprises', 'Sentini Bio Products'] };
  const nm = (a) => (RENAME[a] ? RENAME[a][0] : a);
  const line = (x) => (x.acc === 'Vyshnavi Traders' && x.detail === 'Madhucon' ? { ...x, detail: ' – Madhucon' } : RENAME[x.acc] ? { ...x, acc: nm(x.acc), detail: x.detail || RENAME[x.acc][1] } : x);
  const fix = {
    accounts: (v) => ({ ...v, name: nm(v.name) }), goods: (v) => ({ ...v, acc: nm(v.acc) }), money: (v) => ({ ...v, acc: nm(v.acc) }),
    bills: (v) => ({ ...v, acc: nm(v.acc), links: (v.links || []).map((l) => ({ ...l, acc: nm(l.acc) })) }),
    loads: (v) => ({ ...v, sales: (v.sales || []).map(line), purchases: (v.purchases || []).map((x) => ({ ...x, acc: nm(x.acc) })) }),
  };
  const D = {};
  for (const c in fix) { D[c] = {}; for (const id in data[c] || {}) { const v = data[c][id]; if (v.removed && (c === 'bills' || c === 'loads' || c === 'money')) continue; D[c][id] = fix[c](v); } }
  const GD = ((data.meta || {}).godown || {}).e || {};
  HTC.useGodown(D.loads, GD);

  const rates = {}; for (const a of Object.values(D.accounts)) rates[a.name] = n(a.brokerage);
  const isBroker = (acc) => ST.isBroker(acc, D);
  const LG = HTC.ledgers(D);
  const loads = Object.values(D.loads).sort((a, b) => n(a.no) - n(b.no));
  const shown = new Map(); { let t = 0, g = 0; for (const L of loads) shown.set(L, HTC.isTrip(L) ? String(++t) : 'G' + ++g); } // trip numbers as Lekka shows them

  /* ----- writing figures ----- */
  const group = (v) => { const s = String(Math.abs(v)).split('.'), h = s[0].slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ','); return (v < 0 ? '-' : '') + (h ? h + ',' : '') + s[0].slice(-3) + (s[1] ? '.' + s[1] : ''); };
  const rs = (v) => '₹' + group(Math.round(v)), kg = (v) => group(HTC.r2(v)) + ' kg';
  const bal = (b) => (b > 0.5 ? `they owe us ${rs(b)}` : b < -0.5 ? `we owe them ${rs(-b)}` : 'settled, nothing due');
  const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
  const inDates = (d, q) => { const k = HTC.dkey(d); return (!q.from || k >= q.from.replace(/-/g, '')) && (!q.to || k <= q.to.replace(/-/g, '')); };
  const period = (q) => (q.from || q.to ? `${q.from ? q.from.split('-').reverse().join('-') : 'the start'} to ${q.to ? q.to.split('-').reverse().join('-') : 'today'}` : 'all dates');
  const firm = (q) => (q.firm === 'anjana' ? 'A' : q.firm === 'hanuman' ? 'H' : '');
  const firmTxt = (f) => (f ? FN[f] : 'both firms');
  const LIMIT = 40; // lines given to the AI for one list; the counts and totals are always of everything

  /* ----- names. kind: account = has its own ledger, behind = a party behind a broker, place = where a load was delivered ----- */
  const sq = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/x/g, 'ksh').replace(/^(sri|sree|shri|shree|ms)(?=.{4})/, '');
  const names = [], seen = new Set();
  const put = (x) => { const k = x.kind + '|' + (x.acc || '') + '|' + sq(x.name); if (x.name && !seen.has(k)) { seen.add(k); names.push(x); } };
  for (const a of [...Object.keys(LG), ...Object.values(D.accounts).map((x) => x.name)]) put({ kind: 'account', name: a, acc: a });
  for (const L of loads.slice().reverse()) {
    for (const x of L.sales || []) { const [p, to] = isBroker(x.acc) ? HTC.splitDet(x.detail) : ['', x.detail]; put({ kind: 'behind', name: p, acc: x.acc }); put({ kind: 'place', name: String(to || '').trim() }); }
    for (const x of L.purchases || []) put({ kind: 'behind', name: HTC.splitDet(x.detail)[0], acc: x.acc });
  }
  const label = (x) => (x.kind === 'behind' ? `${x.name} (through ${x.acc})` : x.kind === 'place' ? `${x.name} (delivery place)` : x.name);
  // One name, or a question back. Never a silent guess between two parties.
  function find(text, kinds = ['account', 'behind', 'place']) {
    const t = String(text || '').trim(), m = /^(.*) \((?:through (.*)|delivery place)\)$/.exec(t);
    const all = names.filter((x) => kinds.includes(x.kind));
    if (m) { const x = all.find((y) => y.name === m[1] && (m[2] ? y.kind === 'behind' && y.acc === m[2] : y.kind === 'place')); if (x) return { x }; }
    const q = sq(t); if (!q) return { err: { not_found: t } };
    // An account with exactly this name wins over the same name behind a broker; the answer says which one it is.
    const same = all.filter((x) => sq(x.name) === q), acc = same.filter((x) => x.kind === 'account');
    if (acc.length === 1) return { x: acc[0], also: same.filter((x) => x !== acc[0]).map(label) };
    if (same.length === 1) return { x: same[0] };
    const near = same.length ? same : all.filter((x) => (q.length >= 3 && sq(x.name).includes(q)) || HTC.sameName(t, x.name));
    if (near.length === 1) return { x: near[0] };
    if (near.length) return { err: { more_than_one_party_fits: near.slice(0, 8).map(label), do_next: 'Ask the person which one, with ask_choice.' } };
    return { err: { not_found: t, do_next: 'Say this name is not in Lekka. Do not guess.' } };
  }
  const onLine = (x, w, buy) => (w.kind === 'account' ? x.acc === w.acc : w.kind === 'behind' ? x.acc === w.acc && ST.secOf(HTC.splitDet(x.detail)[0]) === ST.secOf(w.name) : !buy && sq(x.detail).endsWith(sq(w.name)));
  const onTrip = (L, w) => (L.sales || []).some((x) => onLine(x, w)) || (L.purchases || []).some((x) => onLine(x, w, true));
  const rowsOf = (w, f) => ((LG[w.acc] || {}).rows || []).filter((e) => (!f || e.firm === f) && (w.kind === 'account' || ST.secKey(w.acc, D, e) === ST.secOf(w.name)));
  const entry = (e) => `${e.date}: ${e.part}${e.lorry ? ', lorry ' + e.lorry : ''}${e.qty ? ', ' + (e.unit === 'bags' ? group(e.qty) + ' bags' : kg(e.qty)) : ''}${e.rate ? ' at ₹' + group(e.rate) : ''}, ${rs(e.karchu || e.jama)}${e.note ? ' (' + e.note + ')' : ''}`;
  const signed = (rows) => HTC.r2(sum(rows, (e) => e.karchu - e.jama));

  /* ----- the look-ups ----- */
  const T = {
    party_balance(q) {
      const r = find(q.party, ['account', 'behind']); if (r.err) return r.err;
      const w = r.x, f = firm(q), rows = rowsOf(w, f); if (!rows.length) return { party: label(w), books: firmTxt(f), result: 'No entries in these books' };
      const out = { party: label(w), books: firmTxt(f), balance: bal(signed(rows)), number_of_entries: rows.length };
      if (!f && !HTC.oneFirm) for (const k of ['A', 'H']) { const R = rows.filter((e) => e.firm === k); if (R.length) out[k === 'A' ? 'anjana_part' : 'hanuman_part'] = bal(signed(R)); }
      if (w.kind === 'account' && isBroker(w.acc)) { const by = {}; for (const e of rows) { const k = ST.secKey(w.acc, D, e); by[k] = (by[k] || 0) + e.karchu - e.jama; } out.parties_behind_this_broker = Object.entries(by).filter(([, b]) => Math.abs(b) > 0.5).map(([k, b]) => `${k}: ${bal(b)}`); }
      out.latest_entries = rows.slice(-6).reverse().map(entry);
      if (r.also && r.also.length) out.same_name_also = r.also;
      return out;
    },
    all_balances(q) {
      const f = firm(q), L = Object.values(HTC.ofFirm(LG, f)), dr = L.filter((x) => x.side === 'Dr').sort((a, b) => b.balance - a.balance), cr = L.filter((x) => x.side === 'Cr').sort((a, b) => b.balance - a.balance);
      const top = (a) => a.slice(0, LIMIT).map((x) => `${x.acc}: ${rs(x.balance)}`), out = { books: firmTxt(f), total_they_owe_us: rs(sum(dr, (x) => x.balance)), parties_who_owe_us: dr.length, total_we_owe: rs(sum(cr, (x) => x.balance)), parties_we_owe: cr.length };
      if (q.side !== 'we_owe') out.who_owes_us = top(dr); if (q.side !== 'they_owe') out.whom_we_owe = top(cr);
      return out;
    },
    trips(q) {
      const f = firm(q); let w = null;
      if (q.party) { const r = find(q.party); if (r.err) return r.err; w = r.x; }
      const lorry = String(q.lorry || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), no = String(q.trip_number || '').toUpperCase().replace(/[^G0-9]/g, '');
      const hit = loads.filter((L) => (!f || HTC.firmOfLoad(L) === f) && (!w || onTrip(L, w)) && (!lorry || String(L.lorry || '').includes(lorry)) && (!q.item || sq(L.item).includes(sq(q.item))) && (!no || shown.get(L) === no) && inDates(L.date, q));
      const real = hit.filter(HTC.isTrip), wait = (L) => (L.sales || []).some((x) => !n(x.kg)), C = hit.map((L) => [L, HTC.loadCalc(L, rates)]);
      const party = (x, buy) => `${x.acc}${x.detail ? (/^ – /.test(x.detail) ? '' : ' – ') + x.detail : ''} ${n(x.kg) ? kg(x.kg) : 'weight pending'}${n(x.rate) ? ` at ₹${group(n(x.rate))} a quintal` : ', rate pending'}${buy && x.gd ? ', unloaded at our godown' : x.gd ? ', from our godown' : ''}`;
      const out = { period: period(q), books: firmTxt(f), ...(w ? { party: label(w) } : {}), trips: real.length, ...(hit.length > real.length ? { godown_entries_not_counted_as_trips: hit.length - real.length } : {}) };
      const done = C.filter(([L]) => !wait(L)); // as on Lekka's Profit page: a trip whose weight has not come is not in the money
      if (hit.length) Object.assign(out, { weight_sold: kg(sum(C, ([, c]) => c.sk)), ...(w && w.kind !== 'place' ? { weight_of_this_party: kg(sum(hit, (L) => sum([...(L.sales || []).filter((x) => onLine(x, w)), ...(L.purchases || []).filter((x) => onLine(x, w, true))], (x) => n(x.kg)))) } : {}), sales_of_these_trips: rs(sum(done, ([, c]) => c.sv)), profit_of_these_trips: rs(sum(done, ([, c]) => c.profit)), ...(done.length < C.length ? { waiting_for_weight_not_in_the_money: C.length - done.length } : {}) });
      out.list_newest_first = C.slice().sort((a, b) => HTC.dkey(b[0].date).localeCompare(HTC.dkey(a[0].date)) || n(b[0].no) - n(a[0].no)).slice(0, hit.length > 12 && !q.details ? 12 : LIMIT).map(([L, c]) => `${HTC.isTrip(L) ? 'Trip ' : 'Godown entry '}${shown.get(L)}, ${L.date}, ${L.lorry || 'lorry pending'}, ${L.item}. Sold: ${(L.sales || []).map((x) => party(x)).join('; ') || 'nothing'}. Bought: ${(L.purchases || []).map((x) => party(x, true)).join('; ') || 'nothing'}${L.gd_load ? `; from our godown ${kg(L.gd_load.kg)}` : ''}. ${HTC.inward(L) ? '' : wait(L) ? 'Profit not known yet' : 'Profit ' + rs(c.profit)}${(L.sale_bills || []).length ? '. Bill ' + L.sale_bills.map((b) => b.no).join(', ') : ''}`);
      if (out.list_newest_first.length < hit.length) out.list_note = `Only the newest ${out.list_newest_first.length} are listed; the totals are of all`;
      return out;
    },
    payments(q) {
      const f = firm(q); let w = null;
      if (q.party) { const r = find(q.party, ['account', 'behind']); if (r.err) return r.err; w = r.x; }
      const M = Object.values(D.money).filter((m) => (m.type === 'Paid' || m.type === 'Received') && !HTC.isOld(m) && (!q.type || m.type.toLowerCase() === q.type) && (!f || HTC.firmOf(m.date, m.firm) === f) && inDates(m.date, q) && (!w || (m.acc === w.acc && (w.kind === 'account' || ST.secOf(m.section) === ST.secOf(w.name)))))
        .sort((a, b) => HTC.dkey(b.date).localeCompare(HTC.dkey(a.date)) || n(b.seq) - n(a.seq));
      const of = (t) => M.filter((m) => m.type === t);
      return { period: period(q), books: firmTxt(f), ...(w ? { party: label(w) } : {}), total_received: rs(sum(of('Received'), (m) => n(m.amount))), number_received: of('Received').length, total_paid: rs(sum(of('Paid'), (m) => n(m.amount))), number_paid: of('Paid').length,
        list_newest_first: M.slice(0, LIMIT).map((m) => `${m.date}: ${m.type === 'Paid' ? 'paid to' : 'received from'} ${m.acc}${m.section ? ' – ' + m.section : ''} ${rs(n(m.amount))}, ${m.mode === 'bank' ? 'bank' : 'cash'}${m.note ? ' (' + m.note + ')' : ''}`), ...(M.length > LIMIT ? { list_note: `Only the newest ${LIMIT} are listed; the totals are of all` } : {}) };
    },
    sale_bills(q, send) {
      let w = null, text = String(q.party || '').trim();
      if (text) { const r = find(text); if (r.x) w = r.x; else if (r.err.more_than_one_party_fits) return r.err; }
      const tc = (t) => String(t || '').trim().toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
      const fileId = (u) => (/\/file\/d\/([^/?]+)/.exec(String(u || '')) || [])[1] || '', B = [];
      for (const r of saleBills()) { // the Bills app; only bills on the present GST number, as in Lekka
        const F = r.f || {}; if (!r.inv || !r.dt || (F.firm || {}).gst !== HTC.ANJANA_GSTIN) continue;
        const d = r.driveEdited || r.drive || {}; B.push({ firm: 'A', no: String(r.inv), date: r.dt.split('-').reverse().join('-'), buyer: tc((F.b || {}).n || r.party), to: F.same ? '' : tc((F.c || {}).n), via: tc(F.dth), lorry: String(r.vn || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), qtl: n(r.qtl), amount: n(r.amt), file: d.id || fileId(d.url), cancelled: !!r.cancelled });
      }
      const old = (b) => { if (b.fid && /^atc-/.test(b.fid)) return; const [buyer, to] = String(b.party || '').split(' → '); if (!B.some((x) => x.firm === 'H' && x.no === String(b.no))) B.push({ firm: 'H', no: String(b.no), date: b.date, buyer, to: to || '', via: '', lorry: b.vehicle || '', qtl: n(b.qtl), amount: n(b.amount), file: fileId(b.url) }); };
      for (const L of loads) for (const b of L.sale_bills || []) old(b);
      for (const b of ((data.meta || {}).salebills || {}).waiting || []) if (b.firm !== 'A') old(b);
      const f = firm(q), want = String(q.bill_number || '').split('/').pop().replace(/\D/g, '').replace(/^0+/, ''), last = (s) => s.split('/').pop().replace(/^0+/, '');
      const tripNos = w ? new Set(loads.filter((L) => (L.sales || []).some((x) => onLine(x, w))).flatMap((L) => (L.sale_bills || []).map((b) => String(b.no)))) : new Set();
      const named = (b) => !text || tripNos.has(b.no) || [b.buyer, b.to, b.via].some((t) => t && (HTC.sameName(w ? w.name : text, t) || sq(t).includes(sq(w ? w.name : text))));
      const hit = B.filter((b) => (!f || b.firm === f) && inDates(b.date, q) && (!want || last(b.no) === want) && named(b)).sort((a, b) => HTC.dkey(b.date).localeCompare(HTC.dkey(a.date)) || n(last(b.no)) - n(last(a.no)));
      const live = hit.filter((b) => !b.cancelled), pick = q.latest_only ? (live.length ? live : hit).slice(0, 1) : hit;
      const out = { period: period(q), books: firmTxt(f), ...(text ? { party: w ? label(w) : text } : {}), bills_found: pick.length, total_without_cancelled: rs(sum(pick.filter((b) => !b.cancelled), (b) => b.amount)), list_newest_first: pick.slice(0, LIMIT).map((b) => `Bill ${b.no}, ${b.date}, ${b.firm === 'A' ? 'Anjana' : 'Hanuman'}, ${b.buyer}${b.to ? ' → ' + b.to : ''}${b.via ? ', through ' + b.via : ''}, lorry ${b.lorry || 'not written'}, ${group(b.qtl)} quintals, ${rs(b.amount)}${b.cancelled ? ', CANCELLED' : ''}`) };
      if (q.send_files) sending(out, pick, (b) => (b.file ? { kind: 'drive', id: b.file, name: `Bill ${b.no.replace(/\//g, '-')}${b.cancelled ? ' CANCELLED' : ''}.pdf` } : null), send);
      return out;
    },
    purchase_bills(q, send) {
      let w = null; if (q.party) { const r = find(q.party, ['account', 'behind']); if (r.err) return r.err; w = r.x; }
      const f = firm(q), by = (b) => b.acc || [...new Set((b.links || []).map((l) => l.acc))].join(' + ') || b.supplier || '', want = String(q.bill_number || '').trim().toLowerCase();
      const mine = (b) => !w || (w.kind === 'account' ? by(b).split(' + ').includes(w.acc) || HTC.sameName(w.name, b.supplier) : (b.links || []).some((l) => l.acc === w.acc && l.mill && sq(l.mill) === sq(w.name)) || HTC.sameName(w.name, b.supplier));
      const hit = Object.values(D.bills).filter((b) => (!f || HTC.firmOfBill(b, D) === f) && mine(b) && inDates(b.date, q) && (!want || String(b.no).toLowerCase() === want || String(b.no).split('/').pop().replace(/^0+/, '') === want.split('/').pop().replace(/^0+/, ''))).sort((a, b) => HTC.dkey(b.date).localeCompare(HTC.dkey(a.date)));
      const pick = q.latest_only ? hit.slice(0, 1) : hit;
      const out = { period: period(q), books: firmTxt(f), ...(w ? { party: label(w) } : {}), bills_found: pick.length, total_weight: group(HTC.r2(sum(pick, (b) => n(b.qtl)))) + ' quintals', total_amount: rs(sum(pick, (b) => n(b.amount))), list_newest_first: pick.slice(0, LIMIT).map((b) => `Bill ${b.no || 'no number'}, ${b.date}, ${b.supplier || by(b)}, ${group(n(b.qtl))} quintals, ${rs(n(b.amount))}${b.image ? '' : ', no photo saved'}`) };
      if (q.send_files) sending(out, pick, (b) => (b.image ? { kind: 'photo', id: b.image, name: `${b.supplier || by(b)} bill ${b.no || ''}.jpg`.replace(/[\\/:*?"<>|]/g, '-') } : null), send);
      return out;
    },
    statement(q, send) {
      const r = find(q.party, ['account', 'behind']); if (r.err) return r.err;
      const w = r.x, f = firm(q), rows = ((LG[w.acc] || {}).rows || []).filter((e) => !f || e.firm === f); if (!rows.length) return { party: label(w), books: firmTxt(f), result: 'No entries in these books, so there is no statement' };
      send({ kind: 'statement', acc: w.acc, firm: f, name: `Statement - ${w.acc.replace(/[^A-Za-z0-9 .\-]/g, '').trim()}${f ? (f === 'A' ? ' - Anjana' : ' - Hanuman') : ''} - ${today}.pdf` });
      return { statement_pdf_is_being_sent: w.acc, books: firmTxt(f), from: rows[0].date, to: rows[rows.length - 1].date, entries: rows.length, balance: bal(signed(rows)), ...(w.kind === 'behind' ? { note: `${w.name} has no ledger of its own. The PDF is the statement of the broker ${w.acc}, with a section for ${w.name}.`, balance_of_this_party: bal(signed(rowsOf(w, f))) } : {}) };
    },
    totals(q) {
      const f = firm(q), Ls = loads.filter((L) => (!f || HTC.firmOfLoad(L) === f) && inDates(L.date, q)); let sv = 0, pv = 0, sk = 0, pk = 0, mg = 0, kr = 0, bk = 0, pf = 0, wait = 0;
      for (const L of Ls) { const c = HTC.loadCalc(L, rates); sk += c.sk; pk += c.pk; if ((L.sales || []).some((x) => !n(x.kg))) { wait++; continue; } sv += c.sv; pv += c.buy; mg += c.margin; kr += c.kirayi; bk += c.brok; pf += c.profit; }
      const gx = sum(HTC.godownCosts(GD).filter((e) => inDates(e.date, q) && (!f || HTC.firmOf(e.date, e.firm) === f)), (e) => n(e.amount));
      return { period: period(q), books: firmTxt(f), trips: Ls.filter(HTC.isTrip).length, sales: rs(sv), weight_sold: kg(sk), purchases: rs(pv), weight_bought: kg(pk), margin: rs(mg), kirayi_estimate: rs(kr), brokerage: rs(bk), ...(gx ? { godown_expenses: rs(gx) } : {}), profit: rs(pf - gx), ...(wait ? { trips_waiting_for_weight_not_in_the_money: wait } : {}) };
    },
    godown_stock() {
      const S = HTC.godownStock(D.loads, GD); if (!S.length) return { result: 'Nothing is written in the godown book' };
      return { as_on: today, items: S.map((s) => `${s.item}: ${kg(s.kg)}, ${group(s.bags)} bags, ${s.cost == null ? 'buying rate not known' : `average cost ₹${group(HTC.r2(s.cost * 100))} a quintal, worth ${rs(s.value)}`}`), total_worth: rs(sum(S, (s) => s.value)) };
    },
    pending() { const P = HTC.pending(D); return { pending_items: P.length, list: P.slice(-LIMIT).reverse().map((p) => `${p.kind}: ${p.date}, ${p.lorry || 'lorry pending'}, ${p.party}, ${p.detail}`) }; },
  };
  // Files: at most 5 at a time, and the answer says what could not be sent.
  function sending(out, list, file, send) {
    const F = list.map(file), ok = F.filter(Boolean); ok.slice(0, 5).forEach(send);
    out.files_being_sent = ok.slice(0, 5).map((x) => x.name); if (F.length > ok.length) out.without_a_saved_file = F.length - ok.length; if (ok.length > 5) out.files_note = `Only the newest 5 of ${ok.length} files are sent; ask with dates for the others`;
  }

  /* ----- statement page for Google's HTML to PDF converter, which has no flex boxes: those become tables ----- */
  const ROWS = ['stop', 'head', 'info', 'fban', 'sec', 'bal', 'foot'];
  function toTables(html) {
    for (const cls of ROWS) for (let at = 0; (at = html.indexOf(`<div class=${cls}>`, at)) >= 0;) {
      const start = at + `<div class=${cls}>`.length, re = /<(\/?)(div|span|b|i)\b[^>]*>|<img[^>]*>|<br>/g, kids = []; re.lastIndex = start;
      let depth = 0, from = start, end = -1, m;
      while ((m = re.exec(html))) {
        if (!m[2]) { if (!depth && /^<img/.test(m[0])) { kids.push(html.slice(from, re.lastIndex)); from = re.lastIndex; } continue; }
        if (!m[1]) { if (!depth && m.index > from) { kids.push(html.slice(from, m.index)); from = m.index; } depth++; } else if (depth) { if (!--depth) { kids.push(html.slice(from, re.lastIndex)); from = re.lastIndex; } } else { if (m.index > from) kids.push(html.slice(from, m.index)); end = re.lastIndex; break; }
      }
      if (end < 0) break;
      const t = `<table class="x ${cls}"><tr>${kids.filter((k) => k.trim()).map((k, i) => `<td class="c${i}">${k}</td>`).join('')}</tr></table>`;
      html = html.slice(0, at) + t + html.slice(end); at += `<table class="x ${cls}"><tr>`.length;
    }
    return html;
  }
  const CSS = `@page{size:A4;margin:11mm 10mm}body{font-family:Arial,sans-serif;font-size:9pt;color:#1c1c1c;margin:0}table{width:100%;border-collapse:collapse}.g{color:#560e19}
.x td{border:none;font-size:9pt;vertical-align:top;padding:5px 10px}.stop td{font-size:8pt;font-weight:bold;color:#560e19;padding:0 0 3px}.stop .c1,.fban .c1,.sec .c1{text-align:right}
.head img{width:70px}.head .c0{width:80px}.head .c1{text-align:center;padding-right:85px}h1{margin:0;font-size:20pt;color:#560e19}.a{font-weight:bold;color:#560e19;font-size:10pt}.p{font-style:italic;color:#560e19}
.title{text-align:center;background-color:#560e19;color:#fff;font-weight:bold;font-size:12pt;padding:5px}.info td{width:50%}.lbl{color:#555}.info,.bal,.words{border-bottom:1px solid #560e19}
.ent th{background-color:#fbf3e2;color:#560e19;font-size:7.8pt;padding:4px 3px;text-align:left;border-bottom:1px solid #560e19}.ent td{padding:4px 3px;border-bottom:1px solid #eee3d3;font-size:8.2pt;vertical-align:top}.ent tr{page-break-inside:avoid}
.ent th.c,.ent td.c,.vc{text-align:center}.ent th.r,.ent td.r{text-align:right}.ent td.r{white-space:nowrap}.ent .tot td,.ent .gt td{font-weight:bold;background-color:#fbf3e2;border-top:1px solid #560e19}
.fban{background-color:#560e19}.fban td{color:#fff}.fban .c0{font-size:12pt}.sec{background-color:#fbf3e2}.sec td{color:#560e19;font-weight:bold;font-size:10pt}.sec .c1{font-weight:normal;font-size:9pt}
.bal .c1{text-align:right;font-size:15pt;font-weight:bold;color:#560e19}.words{padding:6px 10px}.foot td{width:50%;padding-top:8px}.foot .c1{text-align:center}.sig{padding-top:36px;color:#560e19}.note{font-size:8pt;color:#555}.small{font-size:7.5pt;color:#777;text-align:center;padding-top:5px}`;
  const TH = '<thead><tr><th width="4%">No.</th><th width="9%">Date</th><th width="23%">Particulars</th><th width="11%">Vehicle No.</th><th width="10%" class=r>Qty</th><th width="8%" class=r>Rate</th><th width="11%" class=r>Credit / Jama (₹)</th><th width="11%" class=r>Debit / Karchu (₹)</th><th width="13%" class=r>Balance (₹)</th></tr></thead>';
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  function statementHtml(acc, f) {
    const S = ST.build(acc, D, esc, today, f); let out = S.head, open = false;
    const close = () => { if (open) out += '</tbody></table>'; open = false; };
    for (const b of S.blocks) {
      if (b.t === 'page') { close(); out += '<div style="page-break-before:always"></div>'; } else if (b.t === 'row') { if (!open) out += `<table class=ent>${TH}<tbody>`; open = true; out += b.h; } else { close(); out += b.h.replace('<table>', '<table class=ent>'); }
    }
    close();
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${toTables(out.replace(/<div class="box">/g, '') + S.end)}<div class=small>This is a computer generated statement.</div></body></html>`;
  }
  // The day's lorries with weights only: the same page as Lekka's Vehicles PDF (ST.vehicles). E = DS.entries of that day.
  function vehiclesHtml(E, when) {
    const S = ST.vehicles(E, '', when, esc);
    return { html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${toTables(S.head.replace('<div class="box">', ''))}<table class=ent>${S.th}<tbody>${S.blocks.map((b) => b.h).join('')}</tbody></table><div class=small>${S.note}</div></body></html>`, trips: S.trips, loaded: S.loaded, delivered: S.delivered };
  }
  return { names, label, tools: T, statementHtml, vehiclesHtml };
}
