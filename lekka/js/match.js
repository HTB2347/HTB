// Anjana Lekka – the parties of the Bills app against the names in our books. Only works things out: app.js draws and saves.
const PM = (() => {
  const squash = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const flat = (t) => squash(t).replace(/x/g, 'ksh'); // laxmi = lakshmi
  const core = (t) => flat(String(t || '').trim().replace(/^(sri|sree|shri|shree|m\/s\.?)\s+/i, ''));
  const slug = (t) => squash(t).slice(0, 60);
  const nice = (t) => String(t || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
  // One name simply longer than the other ("Alcowave" and "ALCOWAVE ETHANOL"), or spelt the same.
  const exact = (a, b) => { const [p, q] = [core(a), core(b)].sort((x, y) => x.length - y.length); return !!p && (p === q || (p.length >= 5 && q.startsWith(p))); };
  // Last letter of a GST number is worked out from the other 14, so a wrongly typed one is caught.
  function gstBad(g) {
    const t = String(g || '').toUpperCase().replace(/\s/g, ''), A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (/^[A-Z]{5}\d{4}[A-Z]$/.test(t)) return 'This is a PAN, not a GST number';
    if (t.length !== 15) return `A GST number has 15 letters and numbers, this has ${t.length}`;
    if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(t)) return 'This GST number is not in the right form';
    let s = 0; for (let i = 0; i < 14; i++) { const v = A.indexOf(t[i]) * (i % 2 ? 2 : 1); s += Math.floor(v / 36) + (v % 36); }
    return A[(36 - (s % 36)) % 36] === t[14] ? '' : 'One letter or number in this GST number is wrong';
  }
  // Every party of the Bills app once: the saved ones, and those on our own bills (billed: true).
  function billParties(raw, bills) {
    const m = new Map();
    const put = (P, billed) => { if (!P || !slug(P.n)) return; const k = slug(P.n), o = m.get(k) || { k, n: String(P.n).trim(), a: '', s: '', g: '', billed: false }; for (const f of ['a', 's', 'g']) if (!o[f]) o[f] = String(P[f] || '').trim().replace(/\s+/g, ' '); o.billed = o.billed || !!billed; m.set(k, o); };
    for (const P of raw || []) put(P); // the saved party has the latest details
    for (const b of bills || []) { put(b.buyer, true); put(b.cons, true); }
    return [...m.values()];
  }
  // Which of them no name in the books stands for. `learned`: slugs of bill buyers whose bill is already on a trip.
  // A name only close to one in the books (a letter or two off) counts as the same, unless that one belongs to another bill party:
  // Dhanalakshmi and Dhanyalakshmi are two firms.
  function fresh(parties, names, learned) {
    const own = new Set(names.filter((x) => parties.some((p) => exact(p.n, x))));
    return parties.filter((p) => !learned.has(p.k) && !names.some((x) => exact(p.n, x) || (!own.has(x) && HTC.sameName(p.n, x))));
  }
  // What is still to be filled for a party on our bills. X = what was typed in Lekka for it.
  function missing(p, X = {}) {
    const g = X.g || p.g, a = X.a || p.a, out = [];
    if (!X.nogst) { if (!g) out.push('GST number'); else if (gstBad(g)) out.push('right GST number'); }
    if (!a) out.push('town');
    return out;
  }
  // One buyer written in two ways: trips through the same broker whose bills name the same buyer and town.
  // Bills on a trip with several buyers do not tell which line is whose, so they are left out.
  function twins(loads, bills, isBroker, secOf) {
    const by = new Map(), B = new Map(bills.map((b) => [b.fid, b]));
    for (const L of loads) {
      const x = (L.sales || [])[0]; if (!x || L.sales.length !== 1 || !isBroker(x.acc)) continue;
      for (const s of L.sale_bills || []) {
        const b = B.get(s.fid); if (!b || !b.buyer || !b.buyer.n) continue;
        const [party, to] = HTC.splitDet(x.detail); if (!party && !HTC.sameName(to, b.buyer.n)) continue; // sold direct: the place must itself be the buyer
        const id = x.acc + '|' + slug(b.buyer.n) + '|' + slug(b.town), key = party ? secOf(x.detail) : 'to:' + squash(to);
        if (!by.has(id)) by.set(id, { acc: x.acc, buyer: b.buyer.n, town: b.town, V: new Map() });
        const V = by.get(id).V; if (!V.has(key)) V.set(key, { key, name: party || to, direct: !party, bills: [], trips: [] });
        const v = V.get(key); if (!v.bills.includes(b.no)) v.bills.push(b.no); if (!v.trips.includes(L.no)) v.trips.push(L.no);
      }
    }
    const out = [];
    for (const g of by.values()) {
      if (g.V.size < 2) continue;
      // Keep the name that most trips have, counting the ones with no bill too. A place is never kept as the name.
      const all = [...g.V.values()].map((v) => ({ ...v, uses: loads.filter((L) => (L.sales || []).some((x) => x.acc === g.acc && isVariant(x, v, secOf))).length }));
      const keep = all.filter((v) => !v.direct).sort((a, b) => b.uses - a.uses)[0]; if (!keep) continue;
      for (const v of all) if (v !== keep) out.push({ id: [slug(g.acc), squash(v.key), squash(keep.key)].join('_'), acc: g.acc, buyer: g.buyer, town: g.town, from: v, keep });
    }
    return out;
  }
  function isVariant(x, v, secOf) { const [party, to] = HTC.splitDet(x.detail); return v.direct ? !party && squash(to) === v.key.slice(3) : !!party && secOf(x.detail) === v.key; }
  // The same line under the name that is kept. Where it was delivered stays, unless that place was the buyer's own name.
  function joinLine(x, t, secOf) {
    if (x.acc !== t.acc || !isVariant(x, t.from, secOf)) return x;
    const [, to] = HTC.splitDet(x.detail); return { ...x, detail: t.keep.name + (to && !t.from.direct ? ' – ' + to : '') };
  }
  return { slug, nice, exact, gstBad, billParties, fresh, missing, twins, joinLine };
})();
