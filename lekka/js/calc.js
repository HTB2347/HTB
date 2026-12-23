// Anjana Lekka – calculation rules (ledgers, trip profit, pending list). Same rules as the Claude version.
const HTC = (() => {
  const n = (v) => +v || 0;
  const r2 = (v) => Math.round(v * 100) / 100;
  const dkey = (d) => { const [dd, mm, yy] = String(d || '').split('-'); return (yy || '2026') + (mm || '00') + (dd || '00'); };
  // Which firm an entry belongs to: H = Hanuman Traders (old books), A = Anjana Trading Company (Saketh's own GSTIN).
  // Anjana's first day, DD-MM-YYYY (Saketh, 23-12-2026). Entries from this day are Anjana's unless their own `firm`
  // ('H' or 'A', chosen with the buttons on trips, payments and bills) says otherwise. Empty = one firm, no split.
  const ANJANA_FROM = '23-12-2026';
  // Saketh's own firm: GSTIN and the day its GST registration starts (certificate of 23-12-2026).
  const ANJANA_GSTIN = '36GTZPM7704M1ZK', GST_FROM = '23-12-2026';
  const oneFirm = !ANJANA_FROM;
  const firmOf = (d, own) => oneFirm ? 'H' : own === 'H' || own === 'A' ? own : dkey(d) < dkey(ANJANA_FROM) ? 'H' : 'A';
  // A trip is one firm's, its sales and purchases together. A purchase bill follows the trip it is attached to.
  const firmOfLoad = (L) => firmOf(L.date, L.firm);
  const firmOfBill = (b, D) => { const L = (b.links || []).map((l) => (D.loads || {})[String(l.load)]).find(Boolean); return firmOf(b.date, b.firm || (L ? firmOfLoad(L) : '')); };
  const NOKIRAYI = ['Laavu nukalu', 'Big beyyam'];
  function lineValue(l) { return r2(n(l.kg) * n(l.rate) / 100 + n(l.extra)); }
  function loadCalc(L, brokerRate) {
    const sk = (L.sales || []).reduce((s, x) => s + n(x.kg), 0);
    const pk = (L.purchases || []).reduce((s, x) => s + n(x.kg), 0);
    const sv = (L.sales || []).reduce((s, x) => s + lineValue(x), 0);
    const pv = (L.purchases || []).reduce((s, x) => s + lineValue(x), 0);
    let kirayi;
    if (NOKIRAYI.includes(L.item)) kirayi = 0;
    else if (L.kirayi_override != null && L.kirayi_override !== '') kirayi = n(L.kirayi_override);
    else kirayi = Math.round(sk / 1000 * (sk >= 5500 ? 800 : 500));
    let brok = 0;
    for (const x of L.sales || []) brok += n(x.kg) / 100 * n(brokerRate[x.acc]);
    for (const x of L.purchases || []) brok += n(x.kg) / 100 * n(brokerRate[x.acc]);
    brok = Math.round(brok);
    const margin = Math.round(sv) - Math.round(pv);
    return { sk, pk, sv: Math.round(sv), pv: Math.round(pv), gap: sk - pk, margin, kirayi, brok, profit: margin - kirayi - brok };
  }
  // An old balance written into the books: it moves the party's balance but no money was paid or received.
  // Chosen as the type on the Payment form, or an older entry whose note is just "Old balance".
  // A transfer between accounts, and a settlement that closes or adjusts a balance, work the same way, each in its own category.
  // isOld is true for all three: none is bank or cash.
  const isTransfer = (m) => m.part === 'Transfer';
  const isSettlement = (m) => m.part === 'Settlement';
  const isOld = (m) => isTransfer(m) || isSettlement(m) || m.part === 'Old balance' || /^old balance$/i.test(String(m.note || '').trim());
  // What an old balance is called: its own description when it has one, otherwise "Old balance".
  const oldName = (m) => { const t = String(m.note || '').trim(); return isSettlement(m) ? 'Settlement' + (t && !/^settlement$/i.test(t) ? ' – ' + t : '') : isTransfer(m) ? t || 'Transfer' : t && !/^old balance$/i.test(t) ? t : 'Old balance'; };
  const direct = (d) => String(d || '').startsWith(' – '); // broker sold straight to the place, no party in between
  // ledger entries per account, in date order (same order rules as the Excel)
  function ledgers(D) {
    const E = [];
    let seq = 0;
    const loads = Object.values(D.loads || {}).sort((a, b) => n(a.no) - n(b.no));
    for (const L of loads) {
      for (const x of L.sales || []) {
        seq++;
        E.push({ acc: x.acc, firm: firmOfLoad(L), date: L.date, k: dkey(L.date), seq, part: `${L.item} sold${x.detail ? (direct(x.detail) ? '' : ' – ') + x.detail : ''} – Karchu`, direct: direct(x.detail), lorry: L.lorry, qty: n(x.kg), rate: n(x.rate), extra: 0, jama: 0, karchu: lineValue(x), note: n(x.kg) ? '' : 'Weight pending', load: L.no });
      }
      for (const x of L.purchases || []) {
        seq++;
        const d = x.date || L.date;
        E.push({ acc: x.acc, firm: firmOfLoad(L), date: d, k: dkey(d), seq, part: `${L.item} purchased${x.detail ? ' – ' + x.detail : ''} – Jama`, lorry: L.lorry, qty: n(x.kg), rate: n(x.rate), extra: n(x.extra), jama: lineValue(x), karchu: 0, note: n(x.extra) ? 'mamulu/hamali adj.' : (n(x.kg) ? '' : 'Weight pending'), load: L.no });
      }
    }
    for (const g of Object.values(D.goods || {})) {
      const v = r2(n(g.qty) * n(g.rate));
      E.push({ acc: g.acc, firm: firmOf(g.date, g.firm), section: g.section || '', date: g.date, k: dkey(g.date), seq: g.side === 'K' ? seq + 0.5 : seq + 0.4, part: g.part + (g.side === 'J' ? ' – Jama' : ' – Karchu'), lorry: '', qty: n(g.qty), unit: g.unit, rate: n(g.rate), extra: 0, jama: g.side === 'J' ? v : 0, karchu: g.side === 'K' ? v : 0, note: g.note || '' });
    }
    for (const m of Object.values(D.money || {})) {
      if (m.type !== 'Paid' && m.type !== 'Received') continue;
      E.push({ acc: m.acc, firm: firmOf(m.date, m.firm), section: m.section || '', date: m.date, k: dkey(m.date), seq: 1000 + n(m.seq), part: (isOld(m) ? oldName(m) : m.part) + (m.type === 'Received' ? ' – Jama' : ' – Karchu'), lorry: '', qty: 0, rate: 0, extra: 0, jama: m.type === 'Received' ? n(m.amount) : 0, karchu: m.type === 'Paid' ? n(m.amount) : 0, note: isOld(m) ? '' : m.note || '', settle: isSettlement(m) });
    }
    const by = {};
    for (const e of E) (by[e.acc] = by[e.acc] || []).push(e);
    const out = {};
    for (const [acc, rows] of Object.entries(by)) {
      rows.sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : a.seq - b.seq);
      let bal = 0, J = 0, K = 0;
      for (const e of rows) { bal = r2(bal + e.karchu - e.jama); J += e.jama; K += e.karchu; e.bal = bal; }
      const b = r2(K - J);
      out[acc] = { acc, rows, jama: r2(J), karchu: r2(K), balance: Math.abs(b), side: b > 0.5 ? 'Dr' : b < -0.5 ? 'Cr' : 'Nil' };
    }
    return out;
  }
  function pending(D) {
    const P = [];
    const loads = Object.values(D.loads || {}).sort((a, b) => n(a.no) - n(b.no));
    for (const L of loads) {
      if (!L.lorry) P.push({ kind: 'Vehicle pending', load: L.no, field: 'lorry', date: L.date, lorry: '', party: (L.sales || []).concat(L.purchases || []).map((x) => x.acc).join(' / '), detail: L.item });
      (L.sales || []).forEach((x, i) => {
        if (!n(x.kg)) P.push({ kind: 'Sale weight pending', load: L.no, field: 'sales.' + i + '.kg', date: L.date, lorry: L.lorry, party: x.acc + (x.detail ? ' – ' + x.detail : ''), detail: `${L.item}, sold @ ₹${n(x.rate).toLocaleString('en-IN')}/q` });
        if (!n(x.rate)) P.push({ kind: 'Sale rate pending', load: L.no, field: 'sales.' + i + '.rate', date: L.date, lorry: L.lorry, party: x.acc, detail: `${L.item}, ${n(x.kg).toLocaleString('en-IN')} kg` });
      });
      (L.purchases || []).forEach((x, i) => {
        if (!n(x.kg)) P.push({ kind: 'Purchase weight pending', load: L.no, field: 'purchases.' + i + '.kg', date: x.date || L.date, lorry: L.lorry, party: x.acc, detail: `${L.item}, bought @ ₹${n(x.rate).toLocaleString('en-IN')}/q` });
        if (!n(x.rate)) P.push({ kind: 'Purchase rate pending', load: L.no, field: 'purchases.' + i + '.rate', date: x.date || L.date, lorry: L.lorry, party: x.acc, detail: `${L.item}, ${n(x.kg).toLocaleString('en-IN')} kg` });
      });
    }
    // Bills don't have to be matched to trips (Saketh 19-12), so an unmatched bill is not a pending item.
    return P;
  }
  // "Party – Delivered to" → [party, delivered to]. A plain hyphen with spaces around it counts too.
  const splitDet = (d) => { const [p, ...t] = String(d || '').split(/ [–-] /); return [p.trim(), t.join(' – ').trim()]; };
  return { isTransfer, isSettlement, isOld, oldName, splitDet, n, r2, dkey, oneFirm, ANJANA_FROM, ANJANA_GSTIN, GST_FROM, firmOf, firmOfLoad, firmOfBill, lineValue, loadCalc, ledgers, pending, NOKIRAYI };
})();
