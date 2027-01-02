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
  const perTon = (kg) => (kg >= 5500 ? 800 : 500); // kirayi estimate, ₹ per tonne: lorry or small vehicle
  // Brokerage of one line, ₹ per quintal: its own `brok` when one was typed on the trip (0 counts), otherwise the broker's usual rate.
  const brokRate = (x, brokerRate) => (x.brok != null && x.brok !== '' ? n(x.brok) : n(brokerRate[x.acc]));
  function lineValue(l) { return r2(n(l.kg) * n(l.rate) / 100 + n(l.extra)); }
  // The extra amount on a trip line (hamali, loading, mamulu…), on top of weight × rate: "hamali +₹500", '' when there is none.
  // Purchase lines from before `extraFor` was asked are mamulu/hamali.
  const extraTxt = (x, purchase) => (n(x.extra) ? `${x.extraFor || (purchase ? 'mamulu/hamali' : 'Extra')} ${n(x.extra) < 0 ? '−' : '+'}₹${Math.abs(n(x.extra)).toLocaleString('en-IN')}` : '');
  const lineNote = (x, purchase) => [n(x.kg) ? '' : 'Weight pending', extraTxt(x, purchase)].filter(Boolean).join(' · ');
  // ---- Godown. A purchase line with `gd` was unloaded into the godown, a sale line with `gd` was loaded out of it.
  // `gd_load` on a trip, { kg, bags }, is the part of the lorry loaded from our godown, written as a jama next to the mills (Saketh 29-12).
  // It has no party: the buyer's karchu holds the whole weight, and nobody is owed for it. `rate` is the cost he wrote for it, ₹/q;
  // without one the average buying rate counts. `at` = how many mill jamas he wrote before it, for the order on the day book page.
  // Stock movements that are not trips (opening stock, weight loss) are entries of their own, in G: { id: { side, date, item, kg, bags, rate, note } }.
  // G also holds the godown's expenses: { side: 'exp', date, kind, amount, note }.
  // A lorry a factory rejected and that came back to us is `gd_back` on its trip, { kg, bags, date, gc }: stock coming in on that date. It is valued
  // at what the lorry was bought for, and the mills' lines stay as they were. gc = ₹/q counted for the gd_load part, kept so it cannot drift.
  const ownCost = (L) => n(L.gd_load && L.gd_load.rate) || n(L.gd_back && L.gd_back.gc);
  // What the load brought back is worth. Nothing of it sold: the whole cost. A part sold: that many kg at the lorry's average cost.
  function backValue(L, gl) { // gl = cost of the gd_load part, ₹
    if (!L.gd_back) return 0;
    const P = (L.purchases || []).filter((x) => !x.gd), cost = P.reduce((t, x) => t + lineValue(x), 0) + gl, kg = P.reduce((t, x) => t + n(x.kg), 0) + n(L.gd_load && L.gd_load.kg);
    return !(L.sales || []).some((x) => !x.gd) ? cost : kg ? Math.min(cost, cost * n(L.gd_back.kg) / kg) : 0;
  }
  const backName = (L) => { const r = (L.rejected || []).filter((x) => x.to === 'godown').pop(); return 'Returned' + (r ? ': ' + r.acc : ''); };
  // All movements, oldest first; on one day the unloads come before the loads.
  function godownMoves(loads, G, item) {
    const M = [];
    for (const L of Object.values(loads || {})) for (const [side, lines] of [['in', L.purchases], ['out', L.sales]]) for (const x of lines || []) {
      if (x.gd) M.push({ side, date: (side === 'in' && x.date) || L.date, item: L.item, kg: n(x.kg), bags: n(x.bags), value: n(x.rate) ? lineValue(x) : 0, acc: x.acc, detail: x.detail || '', lorry: L.lorry || '', load: L.no, line: x });
    }
    for (const L of Object.values(loads || {})) if (L.gd_load) {
      const S = L.sales || [], one = S.length === 1;
      M.push({ side: 'out', date: L.date, item: L.item, kg: n(L.gd_load.kg), bags: n(L.gd_load.bags), value: 0, acc: [...new Set(S.map((x) => x.acc))].join(' + '), detail: (one && S[0].detail) || '', lorry: L.lorry || '', load: L.no, line: L.gd_load, own: ownCost(L) });
    }
    for (const L of Object.values(loads || {})) if (L.gd_back) {
      const known = (L.purchases || []).every((x) => x.gd || (n(x.kg) && n(x.rate))) && (!L.gd_load || ownCost(L));
      M.push({ side: 'in', date: L.gd_back.date || L.date, item: L.item, kg: n(L.gd_back.kg), bags: n(L.gd_back.bags), value: known ? r2(backValue(L, L.gd_load ? n(L.gd_load.kg) * ownCost(L) / 100 : 0)) : 0, acc: backName(L), detail: '', lorry: L.lorry || '', load: L.no, line: L.gd_back });
    }
    for (const [id, e] of Object.entries(G || {})) if (e && !e.removed && e.side !== 'exp') M.push({ side: e.side, date: e.date, item: e.item, kg: n(e.kg), bags: n(e.bags), value: r2(n(e.kg) * n(e.rate) / 100), note: e.note || '', id });
    return M.filter((m) => !item || m.item === item).sort((a, b) => dkey(a.date).localeCompare(dkey(b.date)) || (a.side === b.side ? n(a.load) - n(b.load) : a.side === 'in' ? -1 : 1));
  }
  // One row per day, oldest first, with what lay in the godown before and after.
  function godownDays(loads, G, item) {
    const days = []; let kg = 0;
    for (const m of godownMoves(loads, G, item)) {
      let d = days[days.length - 1];
      if (!d || d.date !== m.date) { d = { date: m.date, open: kg, moves: [] }; days.push(d); }
      d.moves.push(m); d.close = kg = r2(kg + (m.side === 'out' ? -m.kg : m.kg));
    }
    return days;
  }
  // What lies in the godown now, per item, and its average buying cost (₹ per kg, moving average over the unloads whose rate is known).
  // low = the first day the book goes below zero (more loaded out than unloaded): an entry is missing or wrong.
  // bags = bags in the godown by the entries; noBags = how many entries have a weight but no bag count.
  // lots = the loads still lying there, taking the oldest as sold first: [{ move, left (kg) }].
  // each(line, cost) is told the cost of every sale out of the godown, null when no buying rate is known yet.
  function godownStock(loads, G, each = () => {}) {
    const M = godownMoves(loads, G);
    return [...new Set(M.map((m) => m.item))].map((item) => {
      let ck = 0, cv = 0, cost = null, bags = 0, noBags = 0; const lots = []; // kg and value behind the average
      for (const m of M) {
        if (m.item !== item) continue;
        bags += m.side === 'in' ? m.bags : -m.bags; if (m.kg && !m.bags) noBags++;
        if (m.side === 'in') { if (m.kg) lots.push({ move: m, left: m.kg }); } else for (let k = m.kg; k > 0 && lots.length;) { const t = Math.min(k, lots[0].left); k = r2(k - t); lots[0].left = r2(lots[0].left - t); if (lots[0].left <= 0) lots.shift(); }
        if (m.side === 'in') { if (m.kg && m.value) { ck += m.kg; cv += m.value; cost = cv / ck; } } else { if (m.line) each(m.line, cost); const left = Math.max(0, ck - m.kg), rest = cv - m.kg * n(m.own) / 100; ck = left;
          // Sold at a cost he wrote himself: the stock still there keeps the rest of the value, so the total profit stays right.
          if (m.own && left && rest > 0) { cv = rest; cost = cv / ck; } else cv = ck * (cost || 0); }
      }
      const days = godownDays(loads, G, item), kg = days[days.length - 1].close;
      return { item, kg, bags, noBags, lots, cost, value: Math.round(Math.max(0, kg) * (cost || 0)), low: days.find((d) => d.close < 0) || null };
    });
  }
  const godownCosts = (G) => Object.entries(G || {}).filter(([, e]) => e && !e.removed && e.side === 'exp').map(([id, e]) => ({ ...e, id })).sort((a, b) => dkey(b.date).localeCompare(dkey(a.date)));
  // The kirayi paid to bring mill stock straight to the godown counts with the expenses.
  // Lowest rate (₹/q) at which stock sold from the godown makes no loss: average buying rate and buying brokerage, the godown's
  // expenses so far spread over every quintal unloaded so far, and the kirayi and brokerage of this sale. null = buying rate not known.
  function godownFloor(loads, G, item, brokerRate, kg = 0, broker = '', own = 0) { // own = the cost he wrote for this stock, in place of the average
    const s = godownStock(loads, G).find((x) => x.item === item); if (!own && (!s || s.cost == null)) return null;
    const I = godownMoves(loads, G).filter((m) => m.side === 'in'), mine = I.filter((m) => m.item === item), sum = (a, f) => a.reduce((t, m) => t + f(m), 0), all = sum(I, (m) => m.kg);
    const buy = (own || s.cost * 100) + sum(mine, (m) => m.kg * brokRate(m.line || m, brokerRate)) / (sum(mine, (m) => m.kg) || 1);
    const p = { buy, exp: all ? (sum(godownCosts(G), (e) => n(e.amount)) + sum(Object.values(loads || {}).filter((L) => inward(L) && !L.gd_back), (L) => n(L.kirayi_extra))) / all * 100 : 0, kirayi: NOKIRAYI.includes(item) ? 0 : perTon(kg || 5500) / 10, brok: n(brokerRate[broker]) };
    for (const k in p) p[k] = Math.ceil(r2(p[k])); // whole rupees, so the parts add up to the rate shown
    return { ...p, rate: p.buy + p.exp + p.kirayi + p.brok };
  }
  // Works out the godown cost of every saved sale line, for loadCalc. Called whenever the books are drawn.
  // A line not saved yet (the form) uses today's average of its item.
  let gdCost = new WeakMap(), gdNow = {};
  function useGodown(loads, G) { gdCost = new WeakMap(); const S = godownStock(loads, G, (x, c) => gdCost.set(x, c)); gdNow = {}; for (const s of S) gdNow[s.item] = s.cost; return S; }
  const inward = (L) => !(L.sales || []).length && (!!L.gd_back || (L.purchases || []).some((x) => x.gd)); // only brought stock to the godown: no profit or loss yet
  // Counted as a trip? Not when every line is our godown's (only unloaded into it or loaded out of it, Saketh 25-12). A direct sale or purchase on it makes it a trip.
  const isTrip = (L) => { const a = (L.sales || []).concat(L.purchases || []); return L.gd_load ? (L.purchases || []).some((x) => !x.gd) : !a.length || a.some((x) => !x.gd); };
  function loadCalc(L, brokerRate) {
    const sk = (L.sales || []).reduce((s, x) => s + n(x.kg), 0);
    const pk = (L.purchases || []).reduce((s, x) => s + n(x.kg), 0);
    const sv = (L.sales || []).reduce((s, x) => s + lineValue(x), 0);
    // Stock unloaded into the godown is not this trip's cost; stock sold from the godown costs what it was bought for.
    // When no buying rate is known the line counts with no margin (noCost), never as pure profit.
    const buy = (L.purchases || []).reduce((s, x) => s + lineValue(x), 0), gdIn = (L.purchases || []).reduce((s, x) => s + (x.gd ? lineValue(x) : 0), 0);
    let gdOut = 0, glCost = 0, noCost = false;
    for (const x of L.sales || []) if (x.gd) { const c = gdCost.has(x) ? gdCost.get(x) : gdNow[L.item]; if (c == null) { noCost = true; gdOut += lineValue(x); } else gdOut += r2(n(x.kg) * c); }
    const direct = (lines) => (lines || []).reduce((s, x) => s + (x.gd ? 0 : n(x.kg)), 0), gk = L.gd_load ? n(L.gd_load.kg) : 0; // gk = kg loaded from the godown as a jama
    if (L.gd_load) {
      const own = ownCost(L), c = own ? own / 100 : gdCost.has(L.gd_load) ? gdCost.get(L.gd_load) : gdNow[L.item], ds = direct(L.sales);
      if (c == null) { noCost = true; gdOut += ds ? r2((L.sales || []).reduce((s, x) => s + (x.gd ? 0 : lineValue(x)), 0) * gk / ds) : 0; } else gdOut += glCost = r2(gk * c);
    }
    const back = L.gd_back ? n(L.gd_back.kg) : 0, backV = backValue(L, glCost); // came back to our godown: stock, not a cost of this trip
    const pv = buy - gdIn + gdOut - backV;
    let kirayi;
    if (NOKIRAYI.includes(L.item)) kirayi = 0;
    else if (L.kirayi_override != null && L.kirayi_override !== '') kirayi = n(L.kirayi_override);
    else kirayi = Math.round(sk / 1000 * perTon(sk));
    const kx = n(L.kirayi_extra); kirayi += kx; // the extra run after a factory rejected the load
    let brok = 0;
    for (const x of L.sales || []) brok += n(x.kg) / 100 * brokRate(x, brokerRate);
    for (const x of L.purchases || []) brok += n(x.kg) / 100 * brokRate(x, brokerRate);
    brok = Math.round(brok);
    const margin = Math.round(sv) - Math.round(pv);
    return { sk, pk, gk, sv: Math.round(sv), pv: Math.round(pv), buy: Math.round(buy), gdIn: Math.round(gdIn), gdOut: Math.round(gdOut), noCost, gap: direct(L.sales) - direct(L.purchases) - gk + back, back, backV: Math.round(backV), kx, margin, kirayi, brok, profit: margin - kirayi - brok };
  }
  // ---- A factory rejected the load (Saketh, 1 Jan 2027: nothing stays in that factory's ledger, the trip keeps a note).
  // i = its sale line. o = { kept: kg it did take, to: 'party' or 'godown', date, extra: more kirayi, sale: the new sale line, back: { kg, bags }, kir: kirayi so far }.
  // more = mill lines loaded on top for the new party. Gives the trip as it will be saved. The mills' lines on it are never touched.
  const freshCost = (L) => { const c = L.gd_load ? (gdCost.has(L.gd_load) ? gdCost.get(L.gd_load) : gdNow[L.item]) : null; return c == null ? 0 : r2(c * 100); };
  function reject(L, i, o) {
    const x = L.sales[i], kept = n(o.kept), c = { ...L, sales: L.sales.slice() };
    const stay = kept ? [{ ...x, kg: kept, ...(n(x.rate) ? {} : { rate: n(o.krate) }), ...(x.gd && n(x.bags) && n(x.kg) ? { bags: Math.round(n(x.bags) * kept / n(x.kg)) } : {}) }] : [];
    const next = o.to === 'party' ? [{ ...o.sale, ...(o.date !== L.date ? { date: o.date } : {}), ...(x.gd ? { gd: true, bags: n(x.bags) - n((stay[0] || {}).bags) } : {}) }] : [];
    const more = (o.to === 'party' && o.more) || [];
    if (more.length) {
      c.purchases = (L.purchases || []).concat(more.map((m) => ({ ...m, date: m.date === L.date ? '' : m.date })));
      if (x.gd) { // only what came from our godown counts out of its stock; the mill's part is a line of its own
        const all = n(o.sale.kg), mine = n(x.kg) ? n(x.kg) - kept : Math.max(0, all - more.reduce((t, m) => t + n(m.kg), 0)), { gd, bags, ...rest } = next[0];
        next[0].kg = mine; next.push({ ...rest, kg: Math.max(0, r2(all - mine)) });
      }
    }
    c.sales.splice(i, 1, ...stay, ...next);
    let extra = n(L.kirayi_extra) + n(o.extra);
    if (o.to === 'godown') {
      if (!x.gd) { const b = L.gd_back || {}; c.gd_back = { kg: r2(n(b.kg) + n(o.back.kg)), bags: n(b.bags) + n(o.back.bags), date: o.date, ...(L.gd_load && !n(L.gd_load.rate) ? { gc: n(b.gc) || freshCost(L) } : {}) }; }
      // With less or nothing sold the kirayi can no longer be worked out from the weight sold, so it is kept as he gave it.
      if (NOKIRAYI.includes(L.item)) extra += n(o.kir); else c.kirayi_override = n(o.kir);
    }
    if (extra) c.kirayi_extra = extra;
    c.rejected = (L.rejected || []).concat({ acc: x.acc, detail: x.detail || '', date: o.date, to: o.to, kg: n(x.kg), rate: n(x.rate), ...(kept ? { kept } : {}), ...(more.length ? { more: more.map((m) => m.acc + (m.detail ? ' – ' + m.detail : '')) } : {}), ...(o.bills && o.bills.length ? { bills: o.bills } : {}) });
    return c;
  }
  // The dates a trip was sold on: a load sold again after a rejection has its own. Our bills are matched by these.
  const saleDates = (L) => ((L.sales || []).length ? [...new Set(L.sales.map((x) => x.date || L.date))] : L.gd_back ? [] : [L.date]);
  // An old balance written into the books: it moves the party's balance but no money was paid or received.
  // Chosen as the type on the Payment form, or an older entry whose note is just "Old balance".
  // A transfer between accounts, and a settlement that closes or adjusts a balance, work the same way, each in its own category.
  // isOld is true for all three: none is bank or cash.
  const isTransfer = (m) => m.part === 'Transfer';
  const isSettlement = (m) => m.part === 'Settlement';
  const isOld = (m) => isTransfer(m) || isSettlement(m) || m.part === 'Old balance' || /^old balance$/i.test(String(m.note || '').trim());
  // A correction typed on the party's page to make its balance the same as the paper ledger: { type: 'Adjusted', side: 'J' or 'K' }.
  // It has a type of its own, so only the ledgers count it. Bank, cash, profit, the day book and "Ledger to copy" leave it out:
  // the paper book is already right.
  const isAdjust = (m) => m.type === 'Adjusted';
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
        const d = x.date || L.date;
        E.push({ acc: x.acc, firm: firmOfLoad(L), date: d, k: dkey(d), seq, part: `${L.item} sold${x.detail ? (direct(x.detail) ? '' : ' – ') + x.detail : ''} – Karchu`, direct: direct(x.detail), lorry: L.lorry, qty: n(x.kg), rate: n(x.rate), extra: n(x.extra), extraTxt: extraTxt(x), jama: 0, karchu: lineValue(x), note: lineNote(x), load: L.no });
      }
      for (const x of L.purchases || []) {
        seq++;
        const d = x.date || L.date;
        E.push({ acc: x.acc, firm: firmOfLoad(L), date: d, k: dkey(d), seq, part: `${L.item} purchased${x.detail ? ' – ' + x.detail : ''} – Jama`, lorry: L.lorry, qty: n(x.kg), rate: n(x.rate), extra: n(x.extra), extraTxt: extraTxt(x, true), jama: lineValue(x), karchu: 0, note: lineNote(x, true), load: L.no });
      }
    }
    for (const g of Object.values(D.goods || {})) {
      const v = r2(n(g.qty) * n(g.rate));
      E.push({ acc: g.acc, firm: firmOf(g.date, g.firm), section: g.section || '', date: g.date, k: dkey(g.date), seq: g.side === 'K' ? seq + 0.5 : seq + 0.4, part: g.part + (g.side === 'J' ? ' – Jama' : ' – Karchu'), lorry: '', qty: n(g.qty), unit: g.unit, rate: n(g.rate), extra: 0, jama: g.side === 'J' ? v : 0, karchu: g.side === 'K' ? v : 0, note: g.note || '' });
    }
    for (const [id, m] of Object.entries(D.money || {})) {
      if (isAdjust(m)) { const v = n(m.amount), J = m.side === 'J'; E.push({ acc: m.acc, firm: firmOf(m.date, m.firm), section: m.section || '', date: m.date, k: dkey(m.date), seq: 1000 + n(m.seq), part: 'Adjustment' + (J ? ' – Jama' : ' – Karchu'), lorry: '', qty: 0, rate: 0, extra: 0, jama: J ? v : 0, karchu: J ? 0 : v, note: m.note || '', adj: id }); }
      if (m.type !== 'Paid' && m.type !== 'Received') continue;
      E.push({ acc: m.acc, firm: firmOf(m.date, m.firm), section: m.section || '', date: m.date, k: dkey(m.date), seq: 1000 + n(m.seq), part: (isOld(m) ? oldName(m) : m.split ? `${m.part.replace(/ \(.*\)$/, '')} (${m.mode === 'bank' ? 'bank' : 'cash'})` : m.part) + (m.type === 'Received' ? ' – Jama' : ' – Karchu'), lorry: '', qty: 0, rate: 0, extra: 0, jama: m.type === 'Received' ? n(m.amount) : 0, karchu: m.type === 'Paid' ? n(m.amount) : 0, note: isOld(m) ? '' : m.note || '', pay: id });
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
  // The same ledgers with only one firm's entries ('A' or 'H') and that firm's own balance. '' gives them unchanged.
  function ofFirm(LG, f) {
    if (!f) return LG;
    const out = {};
    for (const x of Object.values(LG)) {
      let bal = 0, J = 0, K = 0;
      const rows = x.rows.filter((e) => e.firm === f).map((e) => { bal = r2(bal + e.karchu - e.jama); J += e.jama; K += e.karchu; return { ...e, bal }; });
      const b = r2(K - J);
      if (rows.length) out[x.acc] = { acc: x.acc, rows, jama: r2(J), karchu: r2(K), balance: Math.abs(b), side: b > 0.5 ? 'Dr' : b < -0.5 ? 'Cr' : 'Nil' };
    }
    return out;
  }
  function pending(D) {
    const P = [];
    const loads = Object.values(D.loads || {}).sort((a, b) => n(a.no) - n(b.no));
    for (const L of loads) {
      if (!L.lorry) P.push({ kind: 'Vehicle pending', load: L.no, field: 'lorry', date: L.date, lorry: '', party: (L.sales || []).concat(L.purchases || []).map((x) => x.acc).join(' / '), detail: L.item });
      (L.sales || []).forEach((x, i) => {
        if (!n(x.kg)) P.push({ kind: 'Sale weight pending', load: L.no, field: 'sales.' + i + '.kg', date: x.date || L.date, lorry: L.lorry, party: x.acc + (x.detail ? ' – ' + x.detail : ''), detail: `${L.item}, sold @ ₹${n(x.rate).toLocaleString('en-IN')}/q` });
        if (!n(x.rate)) P.push({ kind: 'Sale rate pending', load: L.no, field: 'sales.' + i + '.rate', date: x.date || L.date, lorry: L.lorry, party: x.acc, detail: `${L.item}, ${n(x.kg).toLocaleString('en-IN')} kg` });
      });
      (L.purchases || []).forEach((x, i) => {
        if (!n(x.kg)) P.push({ kind: 'Purchase weight pending', load: L.no, field: 'purchases.' + i + '.kg', date: x.date || L.date, lorry: L.lorry, party: x.acc, detail: `${L.item}, bought${x.detail ? ' from ' + x.detail : ''} @ ₹${n(x.rate).toLocaleString('en-IN')}/q` });
        if (!n(x.rate)) P.push({ kind: 'Purchase rate pending', load: L.no, field: 'purchases.' + i + '.rate', date: x.date || L.date, lorry: L.lorry, party: x.acc, detail: `${L.item}, ${n(x.kg).toLocaleString('en-IN')} kg` });
      });
    }
    for (const L of loads) if (L.gd_load && !n(L.gd_load.kg)) P.push({ kind: 'Godown weight pending', load: L.no, field: 'gd_load.kg', date: L.date, lorry: L.lorry, party: 'Our godown', detail: `${L.item}, loaded from our godown` });
    // Bills don't have to be matched to trips (Saketh 19-12), so an unmatched bill is not a pending item.
    return P;
  }
  // "Party – Delivered to" → [party, delivered to]. A plain hyphen with spaces around it counts too.
  const splitDet = (d) => { const [p, ...t] = String(d || '').split(/ [–-] /); return [p.trim(), t.join(' – ').trim()]; };
  // ---- Our sale bill against its trip. Bills attach by date + vehicle only, so buyer, weight and amount are compared here.
  // Same buyer? The trip often has a short name ("Madhucon") and the bill the full one, so titles (Sri, M/s, Pvt Ltd) are left out,
  // small spelling differences pass, and the shorter name only has to be inside the longer one.
  const NOISE = new Set(['sri', 'sree', 'shri', 'shree', 'ms', 'm', 's', 'pvt', 'private', 'ltd', 'limited', 'llp', 'co', 'company', 'and', 'the', 'of', 'unit']);
  const TRADE = /^(trader|trading|enterprise|industr|product|food|feed|agro|agenc|rice|mill|distiller|farm|poultr|sugar|power|bio|store)/;
  const near = (a, b) => { // same word, one letter off allowed from 5 letters, two from 8
    const max = Math.min(a.length, b.length), lim = max >= 8 ? 2 : max >= 5 ? 1 : 0;
    if (a === b) return true; if (!lim || Math.abs(a.length - b.length) > lim) return false;
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const nx = [i]; for (let j = 1; j <= b.length; j++) nx[j] = Math.min(nx[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = nx; }
    return row[b.length] <= lim;
  };
  function sameName(a, b) {
    const words = (t) => String(t || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), sq = (w) => w.join('');
    const A = words(a), B = words(b); if (!A.length || !B.length) return false; if (sq(A) === sq(B)) return true;
    const own = (w) => w.filter((x) => !NOISE.has(x) && !TRADE.test(x)), trade = (w) => w.filter((x) => !NOISE.has(x) && TRADE.test(x)).map((x) => x.match(TRADE)[1].replace('trading', 'trader'));
    const [p, q] = [own(A), own(B)].sort((x, y) => x.length - y.length); if (!p.length) return false;
    const [ps, qs] = [sq(p), sq(q)].sort((x, y) => x.length - y.length);
    if (!p.every((x) => q.some((y) => near(x, y))) && !near(ps, qs) && !(ps.length >= 4 && qs.startsWith(ps))) return false;
    const ta = trade(A), tb = trade(B); // "Lakshmi Traders" and "Lakshmi Feeds" are two buyers
    return !ta.length || !tb.length || ta.some((x) => tb.includes(x));
  }
  const KG_OK = 5, RS_OK = 10; // smaller differences are rounding
  // Buyer named on a bill ("Buyer → Consignee") against one sale line. A broker with no party behind it does not tell the buyer: nothing to compare.
  function buyerFits(b, x, isBroker) {
    const [buyer, cons] = String(b.party || '').split(' → '); if (!buyer.trim()) return true;
    const broker = isBroker(x.acc), [party, to] = broker ? splitDet(x.detail) : [x.acc, String(x.detail || '').trim()];
    if (!party && !to) return true;
    return [party, to, x.acc].some((t) => sameName(t, buyer)) || (!party && sameName(to, cons));
  }
  function billCompare(bills, lines, isBroker) {
    const sum = (a, f) => r2(a.reduce((t, x) => t + f(x), 0)), noKg = lines.some((x) => !n(x.kg)), noRate = lines.some((x) => !n(x.rate));
    const bkg = sum(bills, (b) => n(b.qtl) * 100), kg = sum(lines, (x) => n(x.kg)), bamt = sum(bills, (b) => n(b.amount)), extra = sum(lines, (x) => n(x.extra)), amt = sum(lines, lineValue);
    const buyer = !bills.every((b) => lines.some((x) => buyerFits(b, x, isBroker)));
    const weight = !noKg && bills.every((b) => n(b.qtl)) && Math.abs(bkg - kg) > KG_OK;
    // The extra amount (hamali etc.) may or may not be on the bill. A few kg of rounding moves the amount by its own value.
    const tol = RS_OK + (weight || noKg ? 0 : Math.abs(bkg - kg) * Math.max(...lines.map((x) => n(x.rate))) / 100);
    const amount = !noKg && !noRate && bills.every((b) => n(b.amount)) && Math.min(Math.abs(bamt - amt), Math.abs(bamt - amt + extra)) > tol;
    return { bills, lines, bkg, kg, bamt, amt, extra, noKg, noRate, buyer, weight, amount, bad: buyer || weight || amount, score: (buyer ? 10 : 0) + (weight ? 1 : 0) + (amount ? 1 : 0) };
  }
  // What does not agree on one trip, [] when all is fine. `ok` on a bill = Saketh said the difference is fine.
  // One sale line: all its bills together must make the line. Several lines: each bill may be for one line, one party's lines or all of
  // them, and the closest is taken; bills that together make the whole trip are fine too.
  function billDiffs(L, isBroker = () => false) {
    const bills = L.sale_bills || [], lines = L.sales || []; if (!bills.length || !lines.length || bills.every((b) => b.ok)) return [];
    const whole = billCompare(bills, lines, isBroker); if (!whole.bad) return []; if (lines.length === 1) return [whole];
    const sets = [...lines.map((x) => [x]), ...[...new Set(lines.map((x) => x.acc))].map((a) => lines.filter((x) => x.acc === a)), lines];
    return bills.filter((b) => !b.ok).map((b) => sets.map((s) => billCompare([b], s, isBroker)).reduce((m, c) => (c.score < m.score || (c.score === m.score && Math.abs(c.bkg - c.kg) < Math.abs(m.bkg - m.kg)) ? c : m))).filter((c) => c.bad);
  }
  return { reject, saleDates, buyerFits, ofFirm, sameName, billDiffs, extraTxt, brokRate, godownCosts, godownFloor, godownDays, godownStock, useGodown, inward, isTrip, isTransfer, isSettlement, isOld, isAdjust, oldName, splitDet, n, r2, dkey, oneFirm, ANJANA_FROM, ANJANA_GSTIN, GST_FROM, firmOf, firmOfLoad, firmOfBill, lineValue, loadCalc, ledgers, pending, NOKIRAYI };
})();
