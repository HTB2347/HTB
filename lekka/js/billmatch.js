// Anjana Lekka – a mill's bill shared in the Drive folder "Bills inbox" against our books. Only works things out: app.js draws and saves.
// The bill was read by apps-script/BillInbox.gs: { no, date, supplier, gstin, buyer, buyerGstin, vehicle, qtl, rate, amount }.
const BM = (() => {
  const n = HTC.n, squash = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const day = (d) => { const [a, b, c] = String(d || '').split('-').map(Number); return c ? Date.UTC(c, b - 1, a) / 864e5 : NaN; };
  // The last letter of a GST number is worked out from the other 14, so a number read wrongly is found out.
  function gstOk(g) {
    const C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', s = squash(g); if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]{3}$/.test(s)) return false;
    let t = 0; for (let i = 0; i < 14; i++) { const p = C.indexOf(s[i]) * (i % 2 ? 2 : 1); t += Math.floor(p / 36) + (p % 36); }
    return C[(36 - (t % 36)) % 36] === s[14];
  }
  // Two lorry numbers: 2 = the same, 1 = one letter or digit read differently, 0 = another lorry.
  function lorry(a, b) {
    const p = squash(a), q = squash(b); if (!p || !q) return 0; if (p === q) return 2;
    return p.length === q.length && p.length >= 8 && [...p].filter((c, i) => c !== q[i]).length === 1 ? 1 : 0;
  }
  // Every purchase once per trip and mill (two lines of one mill on a trip are one purchase here).
  function group(lines) {
    const m = new Map();
    for (const p of lines) {
      const k = [p.load, p.acc, p.mill].join('|'), g = m.get(k) || { load: p.load, acc: p.acc, mill: p.mill || '', date: p.date, lorry: p.lorry, firm: p.firm, kg: 0, amt: 0, noKg: false, noRate: false };
      g.kg += n(p.kg); g.amt += HTC.lineValue(p); g.noKg = g.noKg || !n(p.kg); g.noRate = g.noRate || !n(p.rate); m.set(k, g);
    }
    return [...m.values()];
  }
  // "Sri Sai Modern Rice Mill" on a bill is "Sri Sai RM" in the books.
  const bare = (t) => String(t || '').replace(/\b(modern|m?rm|ri|raw|(par)?boiled|paddy|merchants?)\b/gi, ' ');
  const same = (a, b) => HTC.sameName(bare(a), bare(b));
  // `who` = { acc, mill } he chose earlier for this mill's GST number. Without it, the names are compared.
  const isMill = (g, it, who) => (who ? g.acc === who.acc && (!who.mill || g.mill === who.mill) : same(it.supplier, g.mill || g.acc));
  // The trips a bill can be for, best first. `sure` = one trip, and the mill, the lorry and the date all agree on it.
  function find(it, lines, who) {
    const out = [];
    for (const g of group(lines)) {
      const mill = isMill(g, it, who), v = lorry(it.vehicle, g.lorry), gap = Math.abs(day(it.date) - day(g.date)), near = gap <= 3, undated = isNaN(gap);
      const weight = !g.noKg && n(it.qtl) > 0 && Math.abs(n(it.qtl) * 100 - g.kg) <= Math.max(50, g.kg * 0.01);
      if (!(mill ? gap <= 15 || (undated && (v || weight)) : v === 2 && (near || undated))) continue; // no date read: shown as a choice, never sure
      // No lorry on the bill: the mill, the day and the weight together tell the trip.
      const sure = mill && near && (v === 2 || (v === 1 && weight) || (!squash(it.vehicle) && gap <= 1 && weight));
      out.push({ ...g, sure, exact: gap === 0 && weight, score: (mill ? 8 : 0) + v * 3 + (near ? 3 - gap : 0) + (weight ? 2 : 0) });
    }
    out.sort((a, b) => b.score - a.score);
    let S = out.filter((g) => g.sure);
    if (S.length > 1 && S.filter((g) => g.exact).length === 1) S = S.filter((g) => g.exact); // the same lorry came again a day later: the day and the weight tell
    return { sure: S.length === 1 ? S[0] : null, list: out };
  }
  // The same bill saved before: its number, its mill, and its date or amount.
  function saved(it, bills) {
    const no = squash(it.no); if (!no) return null;
    const sum = (b) => n(it.amount) > 0 && Math.abs(n(b.amount) - n(it.amount)) <= 1, load = (b) => n(it.qtl) > 0 && Math.abs(n(b.qtl) - n(it.qtl)) < 0.02;
    // Same number, weight and amount: the name need not agree. When one of the two was not read, the date must agree instead.
    const twin = (b) => (sum(b) && load(b)) || (!!it.date && b.date === it.date && ((sum(b) && !n(it.qtl)) || (load(b) && !n(it.amount))));
    return bills.find(([, b]) => squash(b.no) === no && (twin(b) || ((b.date === it.date || sum(b))
      && ((it.gstin && b.gstin === it.gstin) || [b.supplier, b.acc, ...(b.links || []).flatMap((l) => [l.mill, l.acc])].some((t) => t && same(t, it.supplier)))))) || null;
  }
  // In whose name the bill is: 'A' ours, 'X' another GST number, '?' not on the bill or not read well.
  const buyer = (it) => (!gstOk(it.buyerGstin) ? '?' : squash(it.buyerGstin) === HTC.ANJANA_GSTIN ? 'A' : 'X');
  return { squash, gstOk, find, saved, buyer };
})();
