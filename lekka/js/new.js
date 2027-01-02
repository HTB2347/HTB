// Anjana Lekka – the new screens (index.html): one lorry on one page, in the order of the day book.
// Only what is shown lives here. Balances, profit and saving are the ones in calc.js and app.js, handed over as X,
// so the current app (index.html) and this one keep the same books in the same way.
window.LekkaNew = (X) => {
  const { D, $, esc, inr, num } = X, n = HTC.n;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wide = matchMedia('(min-width:900px)');
  const pad = (v) => String(v).padStart(2, '0');
  // Worked out each time, not once: the app can stay open past midnight.
  const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`; };
  const openedOn = day();
  const nice = (d) => (d === day() ? 'Today' : d === day(1) ? 'Yesterday' : d);
  const num0 = (v) => n(String(v ?? '').replace(/[,₹\s]/g, ''));
  const title = (k) => k.replace(/\b([A-Z])([A-Z]+)/g, (m, a, b) => a + b.toLowerCase());
  const squash = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0c00-\u0c7f]/g, '');
  const icon = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const chip = (act, v, label, on, cls = '') => `<button type="button" class="${on ? 'on' : ''} ${cls}" aria-pressed="${!!on}" data-n="${act}" data-v="${esc(v)}">${label}</button>`;
  const split = (a, b, cls = '') => (wide.matches ? `<div class="split ${cls}"><div class="pane">${a}</div><div class="pane">${b}</div></div>` : a + b);
  const colour = (b) => (b > 0.5 ? 'bdr' : b < -0.5 ? 'bcr' : '');
  const owes = (b) => (b > 0.5 ? 'They owe us' : b < -0.5 ? 'We owe them' : 'Settled');

  /* ---------- message with Undo ---------- */
  let undo = null, noteT;
  function note(text, back) {
    undo = back || null; const e = $('#note');
    e.innerHTML = `<span>${esc(text)}</span>${back ? '<button type="button" data-n="undo">Undo</button>' : ''}`; e.hidden = false;
    $('#toast').style.display = 'none'; clearTimeout(noteT); noteT = setTimeout(() => { e.hidden = true; undo = null; }, back ? 12000 : 4000);
  }

  /* ---------- search sheet: every long list opens here, in place of the dropdowns ---------- */
  let sheet = null; // { items: [{ v, t, s }], pick(v), fresh: 'word for a new name' or '' }
  function openSheet(o) {
    sheet = o; $('#sheet')?.remove();
    const e = document.createElement('div'); e.id = 'sheet'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', o.title);
    e.innerHTML = `<div class="box"><div class="shead"><b>${esc(o.title)}</b><button type="button" class="ghost" data-n="shclose">Close</button></div><input id="shq" type="search" autocomplete="off" placeholder="${esc(o.hint || 'Type a few letters')}" aria-label="${esc(o.title)}"><div id="shl"></div></div>`;
    document.body.appendChild(e); sheetList(); $('#shq').focus();
  }
  function sheetList() {
    const q = $('#shq').value.trim(), k = squash(q), hit = sheet.items.filter((i) => !k || squash(i.t + i.s).includes(k)), same = sheet.items.some((i) => squash(i.t) === k);
    sheet.shown = hit;
    $('#shl').innerHTML = hit.slice(0, 80).map((i, j) => `<button type="button" class="item" data-n="shpick" data-v="${j}"><span><b>${esc(i.t)}</b>${i.s ? `<small>${esc(i.s)}</small>` : ''}</span></button>`).join('')
      + (sheet.fresh && k && !same && !/^\d*ton$/.test(k) ? `<button type="button" class="item new" data-n="shnew"><span><b>Use “${esc(q)}”</b><small>${esc(sheet.fresh)}</small></span></button>` : '')
      + (!hit.length && !sheet.fresh ? '<p class="muted">Nothing matches that.</p>' : '');
  }
  const closeSheet = () => { $('#sheet')?.remove(); sheet = null; };

  /* ---------- what is used most, so it can be a button ---------- */
  const age = (i, len) => 1 / (1 + (len - 1 - i) / 12); // a lorry from last week counts more than one from last month
  function ranked(add) { const m = new Map(), Ls = X.loadsSorted(); Ls.forEach((L, i) => add(L, (key, val) => { const e = m.get(key) || { val, s: 0 }; e.s += age(i, Ls.length); m.set(key, e); })); return [...m.values()].sort((a, b) => b.s - a.s).map((e) => e.val); }
  const topBuyers = () => ranked((L, put) => { for (const x of L.sales || []) { const [party, to] = X.saleDet(x); put(x.acc + '|' + (x.detail || ''), { acc: x.acc, party, to, broker: X.brokers().includes(x.acc) }); } });
  const isBroker = (acc) => X.brokers().includes(acc);
  const topMills = () => ranked((L, put) => { for (const x of L.purchases || []) if (!isBroker(x.acc)) put(x.acc, x.acc); });
  // The same with the broker, for the buttons: [account, mill]. The account is the broker when the rice came through one, and the mill is behind it.
  const topBuys = () => ranked((L, put) => { for (const x of L.purchases || []) { const v = [x.acc, isBroker(x.acc) ? x.detail || '' : '']; put(v.join('|'), v); } });
  // Every mill in the books, for the box behind a broker.
  const millNames = () => [...new Set(topMills().concat(topBuys().map(([, m]) => m), X.accNames().filter((a) => !isBroker(a))))].filter(Boolean);
  const topLorries = () => ranked((L, put) => { if (L.lorry) put(L.lorry, L.lorry); });
  // All lorries for the search sheet, one size after another. Typing "20 ton" there shows only those.
  const lorryItems = () => X.vehGroups(topLorries()).flatMap(([s, l]) => l.map((v) => ({ v, t: X.vehFmt(v), s: X.sizeName(s) })));
  // The rate this buyer or mill had last time for the item. 0 when there was none.
  function lastRate(side, test, item) { const Ls = X.loadsSorted(); for (let i = Ls.length - 1; i >= 0; i--) if (Ls[i].item === item) for (const x of Ls[i][side] || []) if (n(x.rate) && test(x)) return n(x.rate); return 0; }
  // What this buyer took last time, so the item is right before it is tapped.
  function lastItem(x) { const L = X.loadsSorted().reverse().find((T) => (T.sales || []).some((s) => { const [p, t] = X.saleDet(s); return s.acc === x.acc && p === (x.detail || '') && t === (x.to || ''); })); return L && L.item; }
  const saleRate = (x, item) => lastRate('sales', (s) => { const [p, t] = X.saleDet(s); return s.acc === x.acc && (X.brokers().includes(s.acc) ? p === (x.detail || '') : true) && t === (x.to || ''); }, item);
  // Through a broker, the rate of that mill; the broker's last rate while the mill is new or not chosen.
  const buyRate = (x, item) => (x.detail && isBroker(x.acc) && lastRate('purchases', (p) => p.acc === x.acc && p.detail === x.detail, item)) || lastRate('purchases', (p) => p.acc === x.acc, item);

  /* ---------- New lorry ---------- */
  let SL = null, U = null, saving = false; // SL = the lorry being written, U = how its form is opened
  const blankSale = () => ({ acc: '', detail: '', to: '', kg: '', rate: '', extra: '', extraFor: '' });
  const blankBuy = (acc = '') => ({ acc, detail: '', kg: '', rate: '', extra: '', extraFor: '', date: '' });
  const freshUI = () => ({ more: false, typed: {}, date: false, auto: {}, sure: '' });
  const newSlip = () => { SL = { ...X.blankLoad(), date: day(), sales: [blankSale()], purchases: [] }; U = freshUI(); };
  // The lorry is only being unloaded at our godown: no buyer, and every jama goes there. A mill added to it goes there too (Saketh, 2 Jan 2027).
  const toGodown = () => !SL.gd_load && !SL.sales.some((x) => x.acc || x.kg || x.rate) && (!SL.sales.length || SL.purchases.length > 0) && SL.purchases.every((x) => x.gd);
  const started = () => SL && (SL.lorry || SL.note || SL.gd_load || SL.purchases.length || SL.sales.some((x) => x.acc || x.kg || x.rate));
  /* A trip from a sale bill waiting on Home: date, vehicle, buyer, item, weight and rate come from the bill; the mills are added by him.
     The bill writes names its own way (VINAYAKA BROKERS, ALCOWAVE ETHANOL), so the name already used in the books is looked up. */
  function billSale(b, skip) { // skip = a trip whose buyer is not the one on its bill yet

    const [buyer, cons = ''] = b.party.split(' → '), flat = (t) => squash(t).replace(/x/g, 'ksh'); // laxmi = lakshmi
    const same = (a, b) => HTC.sameName(String(a).replace(/x/gi, 'ksh'), String(b).replace(/x/gi, 'ksh')) || (flat(b).length > 4 && flat(a).includes(flat(b)));
    const past = X.ANB.map((o) => ({ o, L: Object.values(D.loads).find((L) => (L.sale_bills || []).some((x) => x.fid === o.fid)) })).filter((p) => p.L && p.L.no !== skip && p.L.sales.length === 1).map((p) => ({ o: p.o, x: p.L.sales[0] }));
    const via = b.via ? X.brokers().find((a) => same(a, b.via)) || (past.filter((p) => squash(p.o.via) === squash(b.via) && X.brokers().includes(p.x.acc)).pop() || { x: {} }).x.acc : '';
    const inTown = (t) => (b.town || '').split(/[\s,]+/).some((w) => w.length > 4 && String(t).split(/[\s,]+/).some((v) => v.length > 4 && same(v, w)));
    let best = null;
    for (const c of topBuyers()) {
      const name = c.broker ? c.party : c.acc, who = name || c.to, before = past.some((p) => p.x.acc === c.acc && p.o.party === b.party && p.o.town === b.town && X.saleDet(p.x).join('|') === [c.party, c.to].join('|'));
      if (!before && !same(who, buyer)) continue;
      const s = (flat(who) === flat(buyer) ? 5 : 0) + (cons && same(c.to, cons) ? 4 : 0) + (inTown(who) ? 4 : 0) + (before ? 3 : 0) + (via && c.acc === via ? 1 : 0);
      if (!best || s > best.s) best = { ...c, name, s };
    }
    const place = !cons ? (best && !best.name ? best.to : '') : best && same(best.to, cons) ? best.to : (topBuyers().find((c) => same(c.to, cons)) || { to: cons }).to;
    const acc = via || (best && best.broker ? best.acc : ''), name = best ? best.name : buyer;
    return acc ? { acc, detail: name, to: place } : { acc: X.canonAcc(name || buyer), detail: '', to: place };
  }
  const billItem = (t) => (/chee|chir|cher/i.test(t) ? 'Chiru' : /la+vu/i.test(t) ? 'Laavu nukalu' : /big/i.test(t) ? 'Big beyyam' : 'Nukalu');
  function fromBill(fid) {
    const b = X.SB.waiting.find((x) => x.fid === fid); if (!b) return note('This bill is already on a trip');
    const keep = started() ? JSON.stringify([SL, U]) : '', who = billSale(b), goods = (b.items || []).filter((x) => x.kg || x.rate), items = goods.length ? goods : [{ name: '', kg: HTC.r2(n(b.qtl) * 100), rate: n(b.qtl) ? HTC.r2(n(b.amount) / n(b.qtl)) : 0 }];
    newSlip(); SL.date = b.date; SL.lorry = b.vehicle; SL.item = billItem(items[0].name); U.item = true;
    SL.sales = items.map((x) => ({ ...blankSale(), ...who, kg: String(x.kg || ''), rate: String(x.rate || '') }));
    U.bill = { fid, no: b.no, via: b.via || '', mixed: new Set(items.map((x) => billItem(x.name))).size > 1 };
    go('add'); if (keep) note('The lorry you were writing was replaced', async () => { [SL, U] = JSON.parse(keep); go('add'); return 'Your earlier lorry is back.'; });
  }
  // The godown page opens this form for stock coming in or going out.
  function fromGodown() {
    const e = X.EN; if (!e || !e.gd) return; X.EN = null; newSlip(); SL.item = e.item; U.more = true;
    if (e.side === 'jama') { SL.sales = []; SL.purchases = [{ ...blankBuy(), gd: true }]; U.typed['purchases.0'] = true; } else SL.sales[0].gd = true;
  }
  // The first jama rate he typed himself (not one filled in by the app). The jamas after it take the same rate until he types another.
  const typedBuy = () => SL.purchases.findIndex((x, i) => String(x.rate).trim() && U.auto['purchases.' + i] !== String(x.rate));
  // The godown's jama counts too: when it was written first with a rate, the mills after it take that rate.
  const leadRate = () => {
    const f = typedBuy(), g = SL.gd_load;
    if (g && num0(g.rate) && (f < 0 || g.at <= f)) return { rate: String(num0(g.rate)), from: g.at };
    return f >= 0 ? { rate: SL.purchases[f].rate, from: f + 1 } : null;
  };
  const fillRates = () => { const lead = leadRate(); for (const side of ['sales', 'purchases']) SL[side].forEach((x, i) => { const k = side + '.' + i, r = !x.acc ? 0 : side === 'sales' ? saleRate(x, SL.item) : lead && i >= lead.from ? lead.rate : buyRate(x, SL.item); if (r && (x.rate === '' || U.auto[k] === String(x.rate))) { x.rate = String(r); U.auto[k] = String(r); } else if (!r && U.auto[k] && U.auto[k] === String(x.rate)) { x.rate = ''; delete U.auto[k]; } }); };
  // A jama rate is being typed: the jamas below it change with it, without redrawing the box he is typing in.
  function carryRate(i) {
    if (i >= 0) delete U.auto['purchases.' + i]; const lead = leadRate(); if (!lead) return; // i = -1: the godown's own rate
    SL.purchases.forEach((x, j) => { const k = 'purchases.' + j; if (j < lead.from || j === i || !x.acc || (x.rate !== '' && U.auto[k] !== String(x.rate))) return; x.rate = U.auto[k] = String(lead.rate); const box = $(`#purchases${j}rate`); if (box) box.value = x.rate; });
  }
  // A jama is taken off: the ones after it move up. If its rate was the one carried, the next jama keeps that rate as the first.
  function dropBuy(i) {
    const first = typedBuy(), rate = String((SL.purchases[i] || {}).rate), auto = {};
    for (const [k, v] of Object.entries(U.auto)) { const [side, j] = k.split('.'); if (side !== 'purchases' || +j < i) auto[k] = v; else if (+j > i) auto[`purchases.${j - 1}`] = v; }
    SL.purchases.splice(i, 1); U.auto = auto; if (SL.gd_load && i < SL.gd_load.at) SL.gd_load.at--;
    if (first === i && auto['purchases.' + i] === rate) delete auto['purchases.' + i];
  }
  const nums = (side, x, i) => {
    const p = `${side}.${i}`, last = x.acc ? (side === 'sales' ? saleRate : buyRate)(x, SL.item) : 0;
    const kg = `<div><label for="${side}${i}kg">Weight, kg</label><input id="${side}${i}kg" inputmode="decimal" autocomplete="off" data-f="${p}.kg" value="${esc(x.kg)}" placeholder="Blank if not known"></div>`;
    const rate = `<div><label for="${side}${i}rate">Rate ₹/q${last ? `, last ₹${num(last)}` : ''}</label><input id="${side}${i}rate" inputmode="decimal" autocomplete="off" data-f="${p}.rate" value="${esc(x.rate)}"></div>`;
    return `<div class="g2">${kg + rate}</div>`;
  };
  const extras = (side, x, i) => (!U.more ? '' : `<div class="extra"><div class="chips2">${side === 'sales' && SL.gd_load && !x.gd ? '' : chip('gd', `${side}.${i}`, side === 'sales' ? 'From our godown' : 'Unloaded at our godown', x.gd)}</div>
    <div class="g2">${x.gd ? `<div><label>Bags</label><input inputmode="numeric" data-f="${side}.${i}.bags" value="${esc(x.bags || '')}"></div>` : ''}<div><label>Extra amount ₹</label><input inputmode="decimal" data-f="${side}.${i}.extra" value="${esc(x.extra || '')}" placeholder="on top of the bill"></div>
    <div><label>Extra is for</label><input data-f="${side}.${i}.extraFor" value="${esc(x.extraFor || '')}" placeholder="hamali, mamulu…"></div>${X.brokers().includes(x.acc) ? `<div><label>Brokerage ₹/q, this trip</label><input inputmode="decimal" data-f="${side}.${i}.brok" value="${esc(x.brok ?? '')}" placeholder="usual ₹${n(X.brokerRates()[x.acc])}"></div>` : ''}</div></div>`);
  const buyerLabel = (b) => `${b.broker ? `<small>${esc(b.acc)}</small>` : ''}${esc(b.party || (b.broker ? 'Direct' : b.acc))}${b.to ? `<small>to ${esc(b.to)}</small>` : ''}`;
  const isBuyer = (x, b) => x.acc === b.acc && (b.broker ? (x.detail || '') === b.party : true) && (x.to || '') === b.to;
  function saleHtml(x, i) {
    const typed = U.typed['sales.' + i], top = topBuyers(), show = top.slice(0, wide.matches ? 7 : 5), isB = X.brokers().includes(x.acc);
    if (x.acc && !show.some((b) => isBuyer(x, b))) show.unshift({ acc: x.acc, party: isB ? x.detail : '', to: x.to || '', broker: isB });
    const pickers = `<div class="typed"><label>Broker</label><div class="chips2">${chip('brk', i + '|', 'None', !isB)}${X.brokers().map((b) => chip('brk', i + '|' + b, esc(b.replace(/ \(.*\)/, '')), x.acc === b)).join('')}</div>${X.newBrokerHtml('sales.' + i)}
      <label>Billed to</label><input list="${isB ? 'dets' : 'accs'}" data-f="sales.${i}.${isB ? 'detail' : 'acc'}" data-br="${isB ? esc(x.acc) : ''}" value="${esc(isB ? x.detail : x.acc)}" placeholder="${isB ? 'Blank if the broker sold it direct' : 'Party name'}">
      <label>Delivered to</label><input list="tos" data-f="sales.${i}.to" data-br="${isB ? esc(x.acc) : ''}" value="${esc(x.to || '')}" placeholder="Where the lorry is unloaded"></div>`;
    return `<div class="who"><p class="lb">Karchu${SL.sales.length > 1 ? ' ' + (i + 1) : ''} <small>sold to</small></p>${typed ? pickers + `<button type="button" class="link" data-n="untype" data-v="${i}">Back to the usual buyers</button>` : `<div class="chips2 b3">${show.map((b, j) => chip('buyer', i + '|' + JSON.stringify([b.acc, b.party, b.to]), buyerLabel(b), isBuyer(x, b))).join('')}${chip('buyers', i, 'Other<small>search or new</small>', false)}</div>`}
      ${i ? `<button type="button" class="link bad" data-n="rmsale" data-v="${i}">Remove this buyer</button>` : ''}</div>`;
  }
  function millHtml(x, i) {
    const isB = X.brokers().includes(x.acc);
    return `<div class="mill"><div class="mt"><b>${SL.purchases.length + (SL.gd_load ? 1 : 0) > 1 ? `<small>Jama ${i + 1 + (SL.gd_load && SL.gd_load.at <= i ? 1 : 0)}</small>` : ''}${isB ? `<small>${esc(x.acc)}</small>${esc(x.detail || 'Which mill?')}` : x.acc ? esc(x.acc) : 'Which mill?'}</b><button type="button" class="link bad" data-n="rmmill" data-v="${i}">Remove</button></div>
     ${U.typed['purchases.' + i] && !x.acc ? `<button type="button" class="alt wide" data-n="mills" data-v="${i}">Choose the mill</button>` : ''}
     ${isB || x.detail ? `<label>${isB ? 'Mill behind the broker' : 'Party behind them'}</label><input list="${isB ? 'mills' : 'dets'}" data-f="purchases.${i}.detail" data-br="${esc(x.acc)}" value="${esc(x.detail)}">` : ''}
     ${nums('purchases', x, i)}
     <button type="button" class="link" data-n="via" data-v="${i}">${isB ? `Through ${esc(x.acc)}, brokerage ₹${HTC.brokRate({ ...x, brok: String(x.brok ?? '').trim() }, X.brokerRates())}/q. Change` : 'Bought through a broker?'}</button>${X.NB && X.NB.on === 'purchases.' + i ? X.newBrokerHtml(X.NB.on) : ''}${extras('purchases', x, i)}</div>`;
  }
  // The part of the lorry loaded from our godown: a jama with a weight, bags and a rate if he wants one, and no party.
  const inGodown = () => { const s = HTC.godownStock(D.loads, X.GD).find((g) => g.item === SL.item); return s ? s.kg : 0; };
  function godownHtml() {
    const g = SL.gd_load, s = HTC.godownStock(D.loads, X.GD).find((v) => v.item === SL.item), avg = s && s.cost ? num(s.cost * 100) : ''; if (!g) return '';
    return `<div class="mill"><div class="mt"><b>${SL.purchases.length ? `<small>Jama ${g.at + 1}</small>` : ''}Our godown</b><button type="button" class="link bad" data-n="rmgodown">Remove</button></div>
     <div class="g2"><div><label for="gdkg">Weight, kg</label><input id="gdkg" inputmode="decimal" autocomplete="off" data-f="gd_load.kg" value="${esc(g.kg || '')}" placeholder="Blank if not known"></div><div><label for="gdrate">Rate ₹/q</label><input id="gdrate" inputmode="decimal" autocomplete="off" data-f="gd_load.rate" value="${esc(g.rate || '')}" placeholder="${avg ? 'Average ' + avg : 'Buying rate'}"></div>
     <div><label for="gdbags">Bags</label><input id="gdbags" inputmode="numeric" autocomplete="off" data-f="gd_load.bags" value="${esc(g.bags || '')}"></div></div>
     <p class="muted hint">${avg ? `Leave the rate blank to use the godown’s average, ₹${avg}/q.` : 'The godown has no buying rate yet, so type one here.'}</p></div>`;
  }
  function slipHtml() {
    const used = topLorries(), show = (U.size ? used.filter((v) => X.vehSize(v) === U.size) : used).slice(0, U.size ? 8 : 5); if (SL.lorry && !show.includes(SL.lorry)) show.unshift(SL.lorry);
    const mills = topBuys().filter(([a, m]) => !SL.purchases.some((x) => x.acc === a && (!isBroker(a) || x.detail === m))).slice(0, 8), usual = [day(), day(1)].includes(SL.date);
    const jamas = SL.purchases.length + (SL.gd_load ? 1 : 0), gdChip = SL.gd_load || SL.sales.some((x) => x.gd) ? '' : chip('godown', '', `Our godown<small>${esc(X.kgq(inGodown()))} there</small>`, false);
    const form = `${U.bill ? `<p class="frombill">Filled from bill <b>${esc(U.bill.no)}</b>${U.bill.via ? `, through ${esc(U.bill.via)}` : ''}. Check the buyer and add the mill. If the factory weight is still to come, clear the weight.${U.bill.mixed ? ' <b>This bill has two different items, but a trip has one. Check the item.</b>' : ''}</p>` : ''}<p class="muted hint">Same order as your day book. Leave a weight blank if you don’t know it yet. Home will ask for it.</p>
     <div class="chips2">${chip('date', day(), 'Today', SL.date === day())}${chip('date', day(1), 'Yesterday', SL.date === day(1))}${chip('odate', '', usual ? 'Other date' : esc(SL.date), !usual)}</div>${U.date || !usual ? `<input type="date" data-f="date" aria-label="Date" value="${esc(X.toIso(SL.date))}" style="margin-top:8px">` : ''}
     ${SL.sales.map(saleHtml).slice(0, 1).join('')}
     <p class="lb">Item</p><div class="chips2">${X.ITEMS.map((t) => chip('item', t, esc(t), SL.item === t)).join('')}</div>
     ${SL.sales.length ? `<div style="margin-top:12px">${nums('sales', SL.sales[0], 0)}</div>${extras('sales', SL.sales[0], 0)}` : ''}
     ${SL.sales.slice(1).map((x, j) => saleHtml(x, j + 1) + nums('sales', x, j + 1) + extras('sales', x, j + 1)).join('')}
     ${U.more ? `<button type="button" class="link" data-n="addsale">${SL.sales.length ? 'Add another buyer on this lorry' : 'Add a buyer'}</button>` : ''}
     <p class="lb">Vehicle</p><div class="chips2 sizes" role="group" aria-label="Vehicle size">${X.VSIZES.map((s) => chip('vsize', s, X.sizeIcon(s) + X.sizeName(s), U.size === s)).join('')}</div><div class="chips2">${show.map((v) => chip('lorry', v, esc(X.vehFmt(v)), SL.lorry === v)).join('')}${chip('lorries', '', 'Other', false)}</div>
     <p class="lb">Jama <small>${jamas ? `${jamas} on this lorry` : 'bought from. One lorry can have many, tap each mill'}</small></p>${(() => { const m = SL.purchases.map(millHtml); if (SL.gd_load) m.splice(SL.gd_load.at, 0, godownHtml()); return m.join(''); })()}${jamas ? '<p class="addj">+ Add another jama</p>' : ''}
     <div class="chips2">${gdChip}${mills.map((m) => chip('buy', JSON.stringify(m), m[1] ? `<small>${esc(m[0])}</small>${esc(m[1])}` : esc(m[0]) + (isBroker(m[0]) ? '<small>broker</small>' : ''), false)).join('')}${chip('mills', 'new', 'Other<small>search or new</small>', false)}</div>
     ${SL.purchases.length && toGodown() ? `<label for="gdkir">Kirayi to our godown ₹ (if any)</label><input id="gdkir" inputmode="decimal" autocomplete="off" data-f="kirayi_extra" value="${esc(SL.kirayi_extra || '')}" placeholder="what the lorry was paid">` : ''}`;
    const foot = `<div id="live">${liveHtml()}</div><div id="dosave">${saveHtml()}</div>
     <button type="button" class="ghost wide" data-n="more">${U.more ? 'Hide extra, godown, firm and note' : 'Extra amount, godown, firm, note'}</button>
     ${U.more ? `<div class="morebox">${HTC.oneFirm ? '' : `<label>Firm (GST)</label><div class="chips2">${['A', 'H'].map((f) => chip('firm', f, esc(X.FNAME[f]), HTC.firmOfLoad(SL) === f)).join('')}</div>${X.gstWarn(HTC.firmOfLoad(SL), SL.date)}`}<label>Note</label><input data-f="note" value="${esc(SL.note)}"></div>` : ''}
     ${started() ? '<button type="button" class="link bad" data-n="clear">Clear this page</button>' : ''}`;
    return split(form, (wide.matches ? '<h3>As it goes in the day book</h3>' : '') + foot, 'slip');
  }
  const slipClean = () => { const c = JSON.parse(JSON.stringify(SL)); if (!toGodown()) delete c.kirayi_extra; for (const x of c.sales.concat(c.purchases)) { x.kg = num0(x.kg); x.rate = num0(x.rate); } return X.cleanLoad(c); };
  function liveHtml() {
    const c = slipClean(), k = HTC.loadCalc(c, X.brokerRates()), known = new Set(X.accNames().map(X.accKey));
    const fresh = [...new Set(c.sales.concat(c.purchases).map((x) => x.acc))].filter((a) => !known.has(X.accKey(a)));
    const waitS = c.sales.some((x) => !x.kg), waitP = c.purchases.concat(c.gd_load || []).some((x) => !x.kg), hasP = c.purchases.length || c.gd_load, direct = !c.sales.concat(c.purchases).some((x) => x.gd);
    const small = c.sales.concat(c.purchases, c.gd_load || []).find((x) => x.kg && x.kg < 200);
    const weight = (kg, wait) => (kg ? num(kg) + ' kg' : '') + (wait ? ' <small>weight to come</small>' : '');
    const row = (a, b, cls = '') => `<div><span>${a}</span><b class="${cls}">${b}</b></div>`;
    const jamas = !wide.matches ? [] : c.purchases.map((x) => { const [party, to] = HTC.splitDet(x.detail); return X.daySheetEntry({ acc: x.acc, party, to, what: c.item, side: 'Jama', amount: HTC.lineValue(x), extra: HTC.extraTxt(x, true), kg: x.kg, rate: x.rate, lorry: c.lorry, load: 'new' }); });
    if (wide.matches && c.gd_load) jamas.splice(c.gd_load.at, 0, X.daySheetEntry({ ...X.gdDayEntry(c), load: 'new' }));
    const book = !wide.matches ? '' : `<div class="dspage mini">${c.sales.map((x) => { const [party, to] = X.saleDet(x); return X.daySheetEntry({ acc: x.acc, party, to, what: c.item, side: 'Karchu', amount: HTC.lineValue(x), extra: HTC.extraTxt(x), kg: x.kg, rate: x.rate, lorry: c.lorry, load: 'new' }); }).join('')}${jamas.join('') || (c.sales.length ? '' : '<div class="dse"><span class="dsm muted">Fills in as you type.</span></div>')}</div>`;
    return `${book}<div class="sum">${c.sales.length ? row('Total karchu weight', weight(k.sk, waitS)) : ''}${hasP ? row('Total jama weight', weight(k.pk + k.gk, waitP)) : ''}
      ${row('Sale', c.sales.length ? inr(k.sv) : '–')}${row(c.gd_load ? 'Purchase, with godown cost' : 'Purchase', hasP ? inr(toGodown() ? k.buy : k.pv) : '–')}${k.kx ? row('Kirayi', inr(k.kx)) : ''}
      ${direct && k.sk && (k.pk || k.gk) && !waitS && !waitP && k.gap ? row('Weight difference', `${k.gap > 0 ? '+' : '−'}${num(Math.abs(k.gap))} kg`, Math.abs(k.gap) > 300 ? 'bcr' : '') : ''}
      ${c.sales.length && hasP && !waitS && !waitP ? row('Profit after kirayi and brokerage', inr(k.profit), k.profit < 0 ? 'bcr' : 'bdr') : ''}
      ${HTC.oneFirm ? '' : row('Firm', esc(X.FSHORT[HTC.firmOfLoad(c)]))}</div>
      ${small ? `<p class="warnline">${num(small.kg)} kg looks too small. Weights are in kg, not tonnes.</p>` : ''}
      ${fresh.length ? `<p class="warnline">New name in the books: ${fresh.map(esc).join(', ')}</p>` : ''}
      ${c.sales.filter((x) => x.gd).map((x) => `<div class="doubt">${X.floorHtml(c.item, c.sales.reduce((t, s) => t + s.kg, 0), x.acc, x.rate)}</div>`).join('')}${c.gd_load && c.sales.length ? `<div class="doubt">${X.gdLoadFloor(c).replace(/^<br>/, '')}</div>` : ''}${X.gdLoadHtml(c)}`;
  }
  function saveHtml() {
    const m = X.sameDay(SL.date, SL.lorry);
    return m ? `<p class="warnline">${esc(X.vehFmt(m.lorry))} is already in ${esc(X.tRef(m.no, true))} on ${esc(nice(m.date)).toLowerCase()}.</p><button type="button" class="go" data-n="save" data-v="${esc(m.no)}">Add to ${esc(X.tRef(m.no, true))}</button><button type="button" class="alt wide" data-n="save" data-v="">Save as a new trip</button>` : '<button type="button" class="go" data-n="save" data-v="">Save this lorry</button>';
  }
  const refresh = () => { if ($('#live')) $('#live').innerHTML = liveHtml(); };
  async function saveSlip(join) {
    if (saving) return;
    const c = slipClean();
    if (SL.sales.concat(SL.purchases).some((x) => !String(x.acc).trim() && (num0(x.kg) || num0(x.rate) || num0(x.extra)))) return note(SL.sales.some((x) => !x.acc && (num0(x.kg) || num0(x.rate))) ? 'Choose who it was sold to' : 'Choose the mill');
    if (toGodown() && String(SL.kirayi_extra || '').trim() && !/^[\d,.₹\s]+$/.test(SL.kirayi_extra)) return note('Kirayi must be a number');
    if (!c.sales.length && !c.purchases.length && !c.gd_load) return note('Choose the buyer or a mill first');
    // Half a lorry is allowed (the mills are often written later), but not by mistake.
    const gdOnly = c.sales.concat(c.purchases).every((x) => x.gd), half = join || gdOnly || c.gd_load || c.sales.some((x) => x.gd) ? '' : !c.sales.length ? 'No buyer chosen. Tap Save again to save only the jama.' : !c.purchases.length ? 'No mill chosen. Tap Save again to save only the karchu.' : '';
    if (half && U.sure !== half) { U.sure = half; return note(half); }
    const keep = JSON.stringify([SL, U]), was = join ? JSON.parse(JSON.stringify(D.loads[String(join)])) : null, had = new Set(Object.keys(D.loads));
    for (const x of SL.sales.concat(SL.purchases)) { x.kg = num0(x.kg) || ''; x.rate = num0(x.rate) || ''; }
    if (!toGodown()) delete SL.kirayi_extra;
    saving = true; $$('[data-n=save]').forEach((b) => { b.disabled = true; });
    try {
      const bill = U.bill; X.claim = bill ? bill.fid : '';
      X.F = SL; await X.saveLoad(join ? +join : null);
      if (X.F) return; // not saved: saveLoad has said why
      SL = null;
      const no = join || Object.keys(D.loads).find((k) => !had.has(k)), took = bill && await X.attachMade(no, bill.fid);
      if (bill) X.render();
      note((join ? `Added to ${X.tRef(no, true)}` : `${X.tRef(no)} saved`) + (took ? `, bill ${String(took.no).split('/').pop()} attached` : ''), async () => {
        if (was) { await X.db.doc('loads/' + no).set(was); D.loads[String(no)] = was; await X.addLog(`Load #${no} ${was.lorry || ''}`.trim(), 'Undo: the lines just added were taken back', '–', '–'); }
        else { X.F = { no }; await X.deleteTrip(); }
        if (took) await X.waitAgain(took);
        [SL, U] = JSON.parse(keep); go('add'); return 'Taken back. The page is filled as before.';
      });
    } finally { saving = false; X.claim = ''; $$('[data-n=save]').forEach((b) => { b.disabled = false; }); }
  }

  /* ---------- Whom to call: who owes us, how much and since when ---------- */
  const daysOf = (d) => Math.round((new Date(X.toIso(day()) + 'T00:00') - new Date(X.toIso(d) + 'T00:00')) / 864e5);
  // What was received clears the oldest sales first; the date of the oldest entry still not cleared.
  function oldest(rows) { let left = rows.reduce((t, e) => t + e.karchu - e.jama, 0), d = ''; for (let i = rows.length - 1; i >= 0 && left > 0.5; i--) if (rows[i].karchu) { d = rows[i].date; left -= rows[i].karchu; } return d; }
  // Buyers who owe us, longest waiting first. A mill that has our money in advance is kept apart: it sends rice, not money.
  // A broker's parties are worked out one by one, because each payment is written under the party it was for.
  function calls() {
    const got = {}; for (const m of Object.values(D.money)) if (m.type === 'Received' && !HTC.isOld(m) && (!got[m.acc] || HTC.dkey(m.date) >= HTC.dkey(got[m.acc].date))) got[m.acc] = m;
    const out = [];
    for (const x of Object.values(HTC.ledgers(D))) {
      if (x.side !== 'Dr') continue;
      const c = { acc: x.acc, amt: x.balance, buyer: x.rows.some((e) => e.load && e.karchu), last: got[x.acc], firm: { H: 0, A: 0 }, subs: [] };
      for (const e of x.rows) c.firm[e.firm] += e.karchu - e.jama;
      if (ST.isBroker(x.acc, D)) {
        const S = new Map(); for (const e of x.rows) { const k = ST.secKey(x.acc, D, e); if (!S.has(k)) S.set(k, []); S.get(k).push(e); }
        for (const [k, rows] of S) { const amt = rows.reduce((t, e) => t + e.karchu - e.jama, 0); if (Math.abs(amt) > 0.5) c.subs.push({ k, amt, since: oldest(rows) }); }
        c.subs.sort((a, b) => b.amt - a.amt);
      }
      const since = c.subs.filter((s) => s.amt > 0.5).map((s) => s.since).concat(c.subs.length ? [] : oldest(x.rows)).sort((a, b) => HTC.dkey(a).localeCompare(HTC.dkey(b)))[0];
      out.push({ ...c, since, days: daysOf(since) });
    }
    return out.sort((a, b) => b.buyer - a.buyer || b.days - a.days || b.amt - a.amt);
  }
  const subName = (k) => (k === 'OTHER ENTRIES' ? 'Not written under any party' : title(k));
  // The WhatsApp message, in Telugu (Saketh chose the words, 26 Dec 2026): thanks for the last payment, what is pending, one question.
  function callText(c) {
    const L = ['నమస్తే అండి,', 'అంజన ట్రేడింగ్ కంపెనీ నుండి.', ''], old = !HTC.oneFirm && c.firm.H > 0.5 && c.firm.A <= 0.5 ? ' (హనుమాన్ ట్రేడర్స్ బిల్లులు)' : '', bye = ['', 'ధన్యవాదాలు 🙏'];
    if (!c.buyer) return L.concat(`మీ దగ్గర మా అడ్వాన్స్ *${inr(c.amt)}* ఉంది.`, '', 'సరుకు ఎప్పుడు పంపగలరో దయచేసి చెప్పండి.', bye).join('\n');
    if (c.last) L.push(`${c.last.date} న పంపిన ${inr(c.last.amount)} కు ధన్యవాదాలు.`);
    L.push(`మీ పెండింగ్ బ్యాలెన్స్ *${inr(c.amt)}*${old}.`);
    if (c.subs.length > 1) L.push('', ...c.subs.map((s) => `${s.k === 'OTHER ENTRIES' ? 'ఇతర చెల్లింపులు' : title(s.k)}: ${s.amt < 0 ? '−' : ''}${inr(Math.abs(s.amt))}`), '');
    L.push(`అన్నిటికన్నా పాత బిల్లు ${c.since} తేదీది.`, '', 'పేమెంట్ ఎప్పుడు పంపగలరో దయచేసి చెప్పండి.', bye);
    return L.flat().join('\n');
  }
  const callHtml = (c, full) => `<div class="call"><button type="button" class="bname" data-n="ledger" data-v="${esc(c.acc)}"><b>${esc(c.acc)} ›</b><span class="due"><b class="${c.buyer ? 'bdr' : ''}">${inr(c.amt)}</b> · ${c.days > 0 ? X.plural(c.days, 'day', 'days') : 'today'}</span><span class="muted">${c.buyer ? (c.last ? `Last paid ${inr(c.last.amount)} on ${c.last.date}` : 'No payment entered yet') : 'Our advance with them'}</span></button>${wide.matches ? '' : `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(callText(c))}" aria-label="WhatsApp message for ${esc(c.acc)}">WhatsApp</a>`}${full && c.subs.length > 1 ? `<div class="csubs">${c.subs.map((s) => `<div><span>${esc(subName(s.k))}</span><span>${s.amt < 0 ? 'extra paid ' : ''}${inr(Math.abs(s.amt))}${s.amt > 0 ? ` · ${X.plural(daysOf(s.since), 'day', 'days')}` : ''}</span></div>`).join('')}</div>` : ''}</div>`;
  function callsPage() {
    const all = calls(), buy = all.filter((c) => c.buyer), adv = all.filter((c) => !c.buyer), sum = (l) => inr(l.reduce((t, c) => t + c.amt, 0));
    return `<div class="col"><p class="muted hint">Longest waiting first. The days are counted from the oldest bill that is not paid yet.${wide.matches ? '' : ' WhatsApp opens with the message written; choose the person and send.'}</p>
      <h3>Buyers who owe us<span>${sum(buy)}</span></h3><div class="calls">${buy.map((c) => callHtml(c, true)).join('') || '<p class="muted">No buyer owes us anything.</p>'}</div>
      ${adv.length ? `<h3>Our advance with mills<span>${sum(adv)}</span></h3><p class="muted hint">We paid them more than the rice they sent.</p><div class="calls">${adv.map((c) => callHtml(c, true)).join('')}</div>` : ''}</div>`;
  }

  /* ---------- Home ---------- */
  function buyerName(L) { const x = (L.sales || [])[0]; if (!x) return HTC.inward(L) ? L.purchases.map((p) => p.acc).join(' + ') + ' → Godown' : (L.rejected || []).length ? L.rejected[L.rejected.length - 1].acc + ', rejected' : (L.purchases || []).map((p) => p.acc).join(' + ') || 'Empty entry'; return L.sales.map((s) => X.saleDet(s)[0] || s.acc).join(' + '); }
  function tripLine(L, br, sel) {
    const c = HTC.loadCalc(L, br), wait = X.noKg(L), inn = HTC.inward(L), gd = inn && !L.gd_back, kg = inn ? c.pk + c.gk : c.sk, x = (L.sales || [])[0], [party, to] = x ? X.saleDet(x) : ['', ''];
    const bills = (L.sale_bills || []).map((b) => String(b.no).split('/').pop()).join(', ');
    return `<button type="button" class="ln ${sel ? 'sel' : ''}" data-act="openload" data-no="${esc(L.no)}"><span><b>${esc(buyerName(L))}</b><small>${esc([X.tRef(L.no), nice(L.date), X.vehFmt(L.lorry) || 'no vehicle yet'].join(' · '))}</small><small>${esc([L.item, kg ? num(kg) + ' kg' : x || !(L.rejected || []).length ? 'weight to come' : '', L.gd_back || (!x && (L.rejected || []).length) ? 'rejected, back in godown' : '', party ? x.acc : '', to ? 'to ' + to : ''].filter(Boolean).join(' · '))}</small></span><span class="amt ${wait ? 'cr2' : gd ? '' : c.profit < 0 ? 'bcr' : 'bdr'}">${wait ? 'Weight' : gd ? 'In godown' : inr(c.profit)}<small>${wait ? 'to come' : gd ? 'no sale yet' : 'profit'}${bills ? ' · bill ' + esc(bills) : ''}</small></span></button>`;
  }
  function askHtml(p, i) { // one missing weight, rate or vehicle
    const kg = p.field.endsWith('kg'), sale = p.field.startsWith('sales'), L = D.loads[String(p.load)] || {}, x = p.field === 'lorry' ? null : p.field === 'gd_load.kg' ? { acc: 'Our godown' } : (L[p.field.split('.')[0]] || [])[+p.field.split('.')[1]] || {};
    const who = x ? (sale ? X.saleDet(x)[0] || x.acc : x.acc) : '', q = p.field === 'lorry' ? 'Which vehicle was it?' : kg ? `${who}: what was the weight?` : `${who}: what was the rate?`;
    const buys = kg && sale ? (L.purchases || []).concat(L.gd_load || []) : [], other = buys.reduce((t, y) => t + n(y.kg), 0), some = buys.some((y) => !n(y.kg));
    return `<div class="ask"><b>${esc(q)}</b><small>${esc([X.tRef(p.load), nice(p.date), X.vehFmt(p.lorry), p.field === 'lorry' ? p.party : p.detail].filter(Boolean).join(' · '))}</small>${other ? `<p class="buyt"><span>Total purchase weight${buys.length > 1 ? ` <small>${buys.length} ${L.gd_load ? 'jamas' : 'mills'}${some ? ', some still to come' : ''}</small>` : ''}</span><b>${num(other)} kg</b></p>` : ''}
      <div class="row1"><input id="pv${i}" aria-label="${esc(q)}" ${p.field === 'lorry' ? 'autocapitalize="characters" placeholder="Vehicle number"' : `inputmode="decimal" placeholder="${kg ? 'Weight in kg' : 'Rate ₹ per quintal'}"`}><button type="button" data-n="fill" data-v="${i}">Save</button></div></div>`;
  }
  function homeHtml() {
    const br = X.brokerRates(), G = Object.values(HTC.ledgers(D)), sum = (s) => G.filter((x) => x.side === s).reduce((t, x) => t + x.balance, 0);
    const F = { H: [0, 0], A: [0, 0] };
    for (const x of G) { const fb = { H: 0, A: 0 }; for (const e of x.rows) fb[e.firm] += e.karchu - e.jama; for (const f of ['H', 'A']) { if (fb[f] > 0.5) F[f][0] += fb[f]; else if (fb[f] < -0.5) F[f][1] -= fb[f]; } }
    const P = HTC.pending(D), T = X.twins(), F2 = X.toFill(), IBX = X.ibList(), extra = X.ibHtml(IBX) + X.rejHtml() + X.oldLotsHtml(X.oldLots()) + X.sbDiffHtml(X.sbDiffs()) + X.sbWaitingHtml() + X.twinsHtml(T) + X.toFillHtml(F2) + X.folioPendingHtml(X.noFolio()), count = P.length + IBX.length + X.rejCount() + X.oldLots().length + X.sbDiffs().length + X.SB.waiting.length + X.noFolio().length + T.length + F2.length;
    const gd = HTC.godownStock(D.loads, X.GD).filter((s) => s.kg);
    const C = calls().filter((c) => c.buyer);
    let profit = -X.gdSpent(), done = 0, wait = 0; const pf = { H: -X.gdSpent((f) => f === 'H'), A: -X.gdSpent((f) => f === 'A') };
    for (const L of Object.values(D.loads)) { const t = HTC.isTrip(L); if (X.waitW(L)) { if (t) wait++; continue; } const p = HTC.loadCalc(L, br).profit; profit += p; pf[HTC.firmOfLoad(L)] += p; if (t) done++; }
    const left = `<div class="two"><button type="button" data-n="side" data-v="Dr"><span>They owe us</span><b class="bdr">${inr(sum('Dr'))}</b></button><button type="button" data-n="side" data-v="Cr"><span>We owe</span><b class="bcr">${inr(sum('Cr'))}</b></button></div>
      ${HTC.oneFirm ? '' : `<table class="firms"><tbody>${[['A', 'Anjana'], ['H', 'Hanuman (old)']].map(([f, t]) => `<tr><th scope="row">${t}</th><td>${inr(F[f][0])}</td><td>${inr(F[f][1])}</td></tr>`).join('')}</tbody></table>`}
      ${started() ? '<button type="button" class="alt wide" data-n="go" data-v="add">Finish the lorry you were writing</button>' : ''}
      ${C.length ? `<h3>Whom to call<a href="#calls">See all</a></h3><div class="calls">${C.slice(0, 3).map((c) => callHtml(c)).join('')}</div>` : ''}
      <h3>${count ? `${count} to finish` : 'Nothing to finish'}</h3>${P.map(askHtml).join('')}${extra}${count ? '' : '<p class="muted">Every weight, rate, vehicle and bill is in.</p>'}`;
    const right = `<h3>Latest lorries<a href="#trips">See all</a></h3><div class="lines">${X.loadsSorted().slice(wide.matches ? -8 : -4).reverse().map((L) => tripLine(L, br)).join('') || '<p class="muted">No lorries yet.</p>'}</div>
      <a class="gdline" href="#dash"><span>Profit so far<small>${X.plural(done, 'trip', 'trips')}${wait ? `, ${wait} more waiting for weight` : ''}${HTC.oneFirm ? '' : `<br>Anjana ${inr(pf.A)} · old Hanuman ${inr(pf.H)}`}</small></span><b class="${profit < 0 ? 'bcr' : 'bdr'}">${inr(profit)}</b></a>
      ${gd.length ? `<a class="gdline" href="#godown"><span>In the godown now</span><b>${gd.map((s) => esc(s.item) + ' ' + X.kgq(s.kg)).join(', ')}</b></a>` : ''}${wide.matches ? '' : '<h3>Books and reports</h3>' + tiles()}`;
    return split(left, right + `<p class="muted hint">Business started ${X.STARTED}</p>`);
  }
  const REPORTS = [['daysheet', 'Day book page', 'tick it against your book'], ['copy', 'Ledger to copy', 'the day, party by party'], ['dash', 'Profit', 'by firm, item and lorry'], ['bills', 'Purchase bills', 'every Anjana bill, with photo'], ['godown', 'Godown', 'stock in and out'], ['vehicles', 'Vehicles', 'every trip of a lorry'], ['log', 'Change log', 'what was saved, and when'], ['more', 'Settings', 'backup, sign out']];
  const tiles = () => `<div class="tiles">${REPORTS.map(([h, t, s]) => `<a href="#${h}"><b>${t}</b><small>${s}</small></a>`).join('')}</div>`;

  /* ---------- Trips ---------- */
  let selTrip = null;
  function tripsHtml() {
    const br = X.brokerRates(), all = X.loadsSorted().reverse(), k = squash(X.tfilter);
    const txt = (L) => squash([X.tRef(L.no), L.date, nice(L.date), L.lorry, L.item, ...(L.sales || []).flatMap((x) => [x.acc, x.detail]), ...(L.purchases || []).flatMap((x) => [x.acc, x.detail])].join(' '));
    const shown = all.filter((L) => !k || txt(L).includes(k)), kg = shown.reduce((t, L) => t + HTC.loadCalc(L, br).sk, 0);
    if (wide.matches && !D.loads[String(selTrip)]) selTrip = shown[0] && shown[0].no;
    const L = D.loads[String(selTrip)];
    const list = `<input type="search" data-act="tfilter" aria-label="Search trips" placeholder="Lorry, party, item, date or trip number" value="${esc(X.tfilter)}"><p class="muted hint">${k ? `${X.tripsTxt(shown)} · ${num(kg)} kg sold` : X.tripsTxt(all)}</p><div class="lines">${shown.map((T) => tripLine(T, br, wide.matches && L && T.no === L.no)).join('') || '<p class="muted">No lorry matches that.</p>'}</div><a class="link" href="#triptable">See all trips as a table</a>`;
    return wide.matches ? split(list, L ? `<div class="tripv">${X.loadBody(L)}</div>` : '', 'l') : list;
  }

  /* ---------- Money ---------- */
  const freshMoney = (kind) => { X.M = { ...X.blankMoney(), date: day(), mode: '', kind: kind || 'Received' }; moneyMore = false; };
  let moneyMore = false;
  const moneyName = (m) => m.section || m.acc;
  // A broker we do not sell through may be paid with no mill chosen (M.whole), for example one amount for many mills.
  const own = (b) => !Object.values(D.loads).some((L) => (L.sales || []).some((x) => x.acc === b));
  // Everyone a payment can be for: each party, and behind a broker each of the parties the broker sells to.
  function payees() {
    const out = [], B = X.brokers();
    for (const a of X.accNames()) { if (!B.includes(a)) { out.push({ v: JSON.stringify(['', a]), t: a, s: '' }); continue; }
      const names = X.detNames(a, 0); if (Object.values(D.loads).some((L) => (L.sales || []).some((x) => x.acc === a && String(x.detail || '').startsWith(' – ')))) names.push('Direct sales');
      if (own(a)) out.push({ v: JSON.stringify([a, '']), t: a, s: 'broker, no mill chosen' });
      for (const p of names) out.push({ v: JSON.stringify([a, p]), t: p, s: 'through ' + a }); }
    return out;
  }
  function recentPayees() {
    const out = []; for (const m of Object.values(D.money).sort((a, b) => (b.type === X.M.kind) - (a.type === X.M.kind) || n(b.seq) - n(a.seq))) { if (m.type === 'OD withdrawn' || HTC.isAdjust(m)) continue; const isB = X.brokers().includes(m.acc), v = JSON.stringify(isB ? [m.acc, m.section || ''] : ['', m.acc]); if (isB && !m.section && !own(m.acc)) continue; if (!out.some((o) => o.v === v)) out.push({ v, t: m.section && isB ? m.section : m.acc, s: isB ? (m.section ? m.acc : 'broker') : '' }); if (out.length === 6) break; }
    return out;
  }
  function payLine([id, m]) {
    const jama = m.type === 'Received', cat = X.catOf(m), sp = X.splitParts(m);
    return `<button type="button" class="ln" data-act="payedit" data-id="${esc(id)}"><span><b>${esc(moneyName(m))}</b><small>${esc([jama ? 'Received, jama' : m.type === 'Paid' ? 'Paid, karchu' : m.type, cat === 'pay' ? (X.modeOf(m) === 'bank' ? 'Bank' : 'Cash') : m.part, nice(m.date), m.section ? m.acc : ''].filter(Boolean).join(' · '))}</small>${m.note && m.note !== m.part ? `<small>${esc(m.note)}</small>` : ''}${sp.length > 1 ? `<small>Part of ${inr(sp.reduce((t, x) => t + n(x.amount), 0))}</small>` : ''}</span><span class="amt ${jama ? 'bdr' : 'bcr'}">${jama ? '+' : '−'}${inr(m.amount)}</span></button>`;
  }
  function moneyLive() {
    const M = X.M, w = X.moneyWho(), amt = X.amtIn(M.amount), type = X.MTYPES[M.kind][0];
    if (type === 'OD withdrawn') return '';
    if (!w.acc || !X.accNames().includes(w.acc)) return w.acc ? `<div class="doubt">New name in the books: <b>${esc(w.acc)}</b></div>` : '';
    return `<div class="doubt">${X.balAfterHtml(w.acc, w.section, type, amt)}</div>`;
  }
  const savingIn = () => (HTC.oneFirm || X.M.kind === 'OD withdrawn' ? '' : `Saving in ${X.moneyFirm() === 'A' ? 'Anjana' : 'old Hanuman dues'}`);
  function moneyHtml() {
    if (!X.M) freshMoney();
    const M = X.M, plain = ['Received', 'Paid'].includes(M.kind), who = M.broker ? M.party || (M.whole ? M.broker : '') : M.acc, cur = JSON.stringify(M.broker ? [M.broker, M.party] : ['', M.acc]), rec = recentPayees(), od = M.kind === 'OD withdrawn';
    if (who && !rec.some((r) => r.v === cur)) rec.unshift({ v: cur, t: who, s: M.broker && !M.party ? 'broker' : M.broker });
    const latest = Object.entries(D.money).filter(([, m]) => !HTC.isAdjust(m)).sort((a, b) => HTC.dkey(b[1].date).localeCompare(HTC.dkey(a[1].date)) || n(b[1].seq) - n(a[1].seq)).slice(0, 15);
    const form = `<div class="g2 big2">${chip('kind', 'Received', 'Received<small>jama</small>', M.kind === 'Received')}${chip('kind', 'Paid', 'Paid<small>karchu</small>', M.kind === 'Paid')}</div>
      ${moneyMore || !plain ? `<label>Kind of entry</label><select data-m="kind" aria-label="Kind of entry">${Object.keys(X.MTYPES).map((k) => `<option ${k === M.kind ? 'selected' : ''}>${k}</option>`).join('')}</select>` : ''}
      ${od ? '' : `<p class="lb">Party</p><div class="chips2">${rec.map((r) => chip('payee', r.v, `${r.s ? `<small>${esc(r.s)}</small>` : ''}${esc(r.t)}`, r.v === cur && who)).join('')}${chip('payees', '', 'Other<small>search or new</small>', false)}</div>`}
      <p class="lb"><label for="mamt" class="inl">Amount</label></p><input id="mamt" class="money" inputmode="decimal" autocomplete="off" data-m="amount" placeholder="₹" value="${X.amtFmt(M.amount)}"><p class="amtwords" id="mamt-words">${X.amtWords(M.amount)}</p>
      ${X.noWay() ? '' : `<p class="lb">Bank or cash?</p><div class="chips2">${[['bank', 'Bank'], ['cash', 'Cash'], ['transfer', 'Transfer'], ['split', 'Split']].map(([k, t]) => chip('way', k, t, M.mode === k)).join('')}</div>
       ${M.mode === 'split' ? `<div class="g2">${Object.keys(X.PWAY).map((k) => `<div><label>${k[0].toUpperCase() + k.slice(1)} ₹</label><input inputmode="decimal" data-m="split_${k}" value="${X.amtFmt(M['split_' + k])}" placeholder="0"></div>`).join('')}</div><p id="msplit">${X.splitLeftHtml()}</p>` : ''}`}
      <p class="lb">Date</p><div class="chips2">${chip('mdate', day(), 'Today', M.date === day())}${chip('mdate', day(1), 'Yesterday', M.date === day(1))}<input type="date" data-m="date" aria-label="Date" value="${esc(X.toIso(M.date))}"></div>
      <div id="mlive">${moneyLive()}</div>
      ${moneyMore ? `${HTC.oneFirm || od ? '' : `<label>This payment is for</label><div class="chips2">${[['A', 'Anjana'], ['H', 'Old Hanuman dues']].map(([f, t]) => chip('mfirm', f, t, X.moneyFirm() === f)).join('')}</div>`}<label>Note</label><input data-m="note" value="${esc(M.note)}">${od ? '' : X.newBrokerHtml('money')}` : ''}
      <button type="button" class="go" data-n="savemoney">Save payment</button><p class="muted hint" id="mfirm">${savingIn()}</p><button type="button" class="ghost wide" data-n="mmore">${moneyMore ? 'Hide options' : 'More options'}</button><div id="mreview" hidden></div>`;
    return split(form, `<h3>Latest payments<a href="#allpay">See all</a></h3><div class="lines">${latest.map(payLine).join('') || '<p class="muted">No payments yet.</p>'}</div>`);
  }
  // Save payment opens this page first: everything that will be written, to read once. Nothing is saved until Confirm.
  function checkPayment() {
    if (saving) return; const M = X.M, w = X.moneyWho();
    if (M.kind !== 'OD withdrawn' && !w.acc) return note('Choose the party');
    if (M.broker && !w.section && !M.whole) return note('Choose the party behind ' + M.broker);
    if (!(X.amtIn(M.amount) > 0)) return note('Type the amount');
    if (!X.noWay() && !M.mode) return note('Bank or cash?');
    const amt = X.amtIn(M.amount), parts = !X.noWay() && M.mode === 'split' ? X.splitIn().filter(([, v]) => v) : [];
    if (M.mode === 'split' && !X.noWay() && HTC.r2(parts.reduce((t, [, v]) => t + v, 0)) !== HTC.r2(amt)) return note('Cash, bank and transfer must add up to ' + inr(amt));
    const od = M.kind === 'OD withdrawn', row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`, rs = (v) => '₹' + X.amtFmt(v);
    const way = parts.length ? parts.map(([k, v]) => `${X.wayName(k)} ${rs(v)}`).join('<br>') : X.noWay() ? '' : X.wayName(M.mode);
    const e = document.createElement('div'); e.id = 'sheet'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Check this payment');
    e.innerHTML = `<div class="box check" tabindex="-1"><div class="shead"><b>Check this payment</b><button type="button" class="ghost" data-n="shclose">Close</button></div>
      <div class="cbody"><p class="camt ${X.MTYPES[M.kind][0] === 'Received' ? 'bdr' : 'bcr'}">${rs(amt)}</p><p class="amtwords">${X.amtWords(amt)}</p>
      <dl>${row('Type', M.kind === 'Received' ? 'Received (jama)' : M.kind === 'Paid' ? 'Paid (karchu)' : esc(M.kind))}${od ? '' : row('Party', esc(w.section || w.acc))}${w.section ? row('Broker', esc(w.acc)) : ''}${way ? row(parts.length > 1 ? 'Split' : 'Bank or cash', way) : ''}${row('Date', esc(`${M.date}, ${new Date(X.toIso(M.date) + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long' })}`))}${HTC.oneFirm || od ? '' : row('For', X.moneyFirm() === 'A' ? 'Anjana' : 'Old Hanuman dues')}${M.note.trim() ? row('Note', esc(M.note.trim())) : ''}</dl>${moneyLive()}</div>
      <button type="button" class="go" data-n="confirmpay">Confirm and save</button><button type="button" class="alt wide" data-n="shclose">Go back and change</button></div>`;
    $('#note').hidden = true; closeSheet(); sheet = { check: true }; // an old message would cover the Confirm button
    document.body.appendChild(e); $('.box', e).focus(); // not on Confirm, so a long press of Enter cannot save by itself
  }
  async function savePayment() {
    if (saving || !(sheet && sheet.check)) return; const M = X.M, w = X.moneyWho();
    closeSheet(); const had = new Set(Object.keys(D.money)); saving = true;
    try {
      await X.saveMoney(true);
      const ids = Object.keys(D.money).filter((k) => !had.has(k)); if (!ids.length) return; // saveMoney has said why
      const party = w.acc; freshMoney(M.kind === 'Paid' ? 'Paid' : 'Received'); X.busy = false; X.render();
      note('Payment saved', async () => {
        // Nothing can be deleted in the database: the entry stays there, marked removed, with no amount or date, so the books and the day sheet mail leave it out.
        for (const id of ids) { const m = D.money[id]; if (!m) continue; await X.db.doc('money/' + id).set({ ...m, was: { amount: m.amount, date: m.date }, amount: 0, date: '', removed: true, removedOn: day() }); delete D.money[id]; }
        await X.addLog(party, 'Undo: payment taken back', inr(X.amtIn(M.amount)), 'Removed'); X.M = M; X.render(); return 'Taken back. The page is filled as before.';
      });
    } finally { saving = false; }
  }

  /* ---------- Parties ---------- */
  // Parties behind the brokers, with what each one owes, so a search finds them too.
  function behind(LG) { const out = []; for (const b of X.brokers()) { const by = new Map(); for (const e of (LG[b] || { rows: [] }).rows) { const k = ST.secKey(b, D, e); by.set(k, (by.get(k) || 0) + e.karchu - e.jama); } for (const [k, v] of by) out.push({ b, k, v }); } return out; }
  function partiesHtml() {
    const LG = X.partyLedgers(), folio = {}; for (const a of Object.values(D.accounts)) folio[a.name] = a.folio;
    if (wide.matches && !X.openLedger(LG)) X.openParty = Object.values(LG).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)).map((x) => x.acc)[0] || null;
    const open = X.openParty && X.openLedger(LG);
    if (open && !wide.matches) return partyHtml(open);
    const { all, shown } = X.partiesShown(LG, folio), q = squash(X.pfilter), sums = (s) => all.filter((x) => x.side === s).reduce((t, x) => t + x.balance, 0);
    const subs = q ? behind(LG).filter((s) => squash(s.k).includes(q)) : [];
    const nb = X.pside === 'all' && !X.pfirm ? X.newFromBills().filter((a) => !q || squash(a.name).includes(q)) : [];
    const list = `<input type="search" data-act="pfilter" aria-label="Search parties" placeholder="Name of mill, buyer or folio" value="${esc(X.pfilter)}">
      ${X.pfirmSeg()}<div class="chips2 sides">${[['all', 'All'], ['Dr', `They owe us<small>${inr(sums('Dr'))}</small>`], ['Cr', `We owe<small>${inr(sums('Cr'))}</small>`], ['Nil', 'Settled']].map(([k, t]) => chip('side', k, t, X.pside === k)).join('')}</div>
      <div class="lines">${subs.map((s) => `<button type="button" class="ln" data-n="sub" data-v="${esc(JSON.stringify([s.b, s.k]))}"><span><b>${esc(title(s.k))}</b><small>through ${esc(s.b)}</small></span><span class="amt ${colour(s.v)}">${Math.abs(s.v) > 0.5 ? inr(Math.abs(s.v)) : 'Nil'}<small>${owes(s.v)}</small></span></button>`).join('')}
      ${shown.map((x) => `<button type="button" class="ln ${open && open.acc === x.acc ? 'sel' : ''}" data-act="party" data-a="${esc(x.acc)}"><span><b>${esc(x.acc)}</b><small>${esc([ST.isBroker(x.acc, D) ? `Broker, ₹${n(X.brokerRates()[x.acc])}/q` : '', folio[x.acc] ? 'Folio ' + folio[x.acc] : 'No folio'].filter(Boolean).join(' · '))}</small></span><span class="amt ${x.side === 'Dr' ? 'bdr' : x.side === 'Cr' ? 'bcr' : 'muted'}">${x.side === 'Nil' ? 'Nil' : inr(x.balance)}<small>${x.side === 'Dr' ? 'They owe us' : x.side === 'Cr' ? 'We owe them' : 'Settled'}</small></span></button>`).join('') || (subs.length || nb.length ? '' : '<p class="muted">No party matches that.</p>')}</div>
      ${nb.length ? `<h3>New from Bills</h3><div class="lines">${nb.map((a) => `<div class="ln"><span><b>${esc(a.name)}</b><small>${esc([a.address, a.gstin ? 'GST ' + a.gstin : ''].filter(Boolean).join(' · ') || 'No details yet')}</small></span><span class="amt muted"><small>No entries yet</small></span></div>`).join('')}</div>` : ''}
      <div class="pacts" style="margin-top:12px"><button type="button" class="alt" data-act="partiespdf" id="ppdfbtn">⬇ Balances PDF</button><button type="button" class="alt" data-act="allpdf">⬇ All ledgers PDF</button></div>`;
    return wide.matches ? split(list, open ? partyHtml(open) : '', 'l') : list;
  }
  let logRows = 40; // "Show all" lasts until another page opens; Back brings it again (see follow)
  function partyHtml(x) {
    let rows = x.rows.map((e) => ({ e })), chips = '';
    const broker = ST.isBroker(x.acc, D);
    if (broker) {
      rows.forEach((r) => { r.k = ST.secKey(x.acc, D, r.e); });
      const keys = [...new Set(rows.map((r) => r.k))].sort(ST.secOrder); if (!keys.includes(X.psub)) X.psub = '';
      if (keys.length > 1) chips = `<div class="chips2 subs">${chip('psub', '', 'All', !X.psub)}${keys.map((k) => { const b = rows.filter((r) => r.k === k).reduce((t, r) => t + r.e.karchu - r.e.jama, 0); return chip('psub', k, `${esc(title(k))}<small>${Math.abs(b) > 0.5 ? inr(Math.abs(b)) : 'Nil'}</small>`, X.psub === k); }).join('')}</div>`;
      if (X.psub) rows = rows.filter((r) => r.k === X.psub);
    }
    const two = !HTC.oneFirm && new Set(x.rows.map((e) => e.firm)).size > 1;
    let run = 0; for (const r of rows) { run += r.e.karchu - r.e.jama; r.bal = run; }
    const key = broker ? X.psub : '', H = X.firmBal(x.acc, 'H', key), A = X.firmBal(x.acc, 'A', key), folio = X.folioOf(x.acc);
    // A payment names the mill or party behind the broker it was for: "Paid to …" (Saketh, 27 Dec 2026).
    const what = (e) => { const t = e.part.replace(/ – (Karchu|Jama)$/, '').replace(' sold – ', ' sold to '), sec = e.pay && broker ? e.section : ''; return !sec ? t : /^Paid \(/.test(t) ? 'Paid to ' + sec : /^Received \(/.test(t) ? 'Received from ' + sec : `${t} – ${sec}`; };
    const line = ({ e, bal }) => { const lorry = !!e.load, pay = e.pay && !X.VIEW, tap = lorry || e.adj || pay, amt = e.karchu || e.jama;
      return `<${lorry ? `button type="button" data-act="openload" data-no="${esc(e.load)}"` : e.adj ? `button type="button" data-act="adjopen" data-id="${esc(e.adj)}"` : pay ? `button type="button" data-act="payedit" data-id="${esc(e.pay)}"` : 'div'} class="ln"><span><b>${esc(what(e))}</b><small>${esc([nice(e.date), e.qty ? `${num(e.qty)} ${e.unit === 'bags' ? 'bags' : 'kg'} × ₹${num(e.rate)}` : '', X.vehFmt(e.lorry), lorry ? X.tRef(e.load) : '', two ? X.FSHORT[e.firm] : ''].filter(Boolean).join(' · '))}</small>${e.note ? `<small>${esc(e.note)}</small>` : ''}<small>${Math.abs(bal) > 0.5 ? `Balance ${inr(Math.abs(bal))}, ${bal > 0 ? 'they owe us' : 'we owe them'}` : 'Balance nil'}</small></span><span class="amt">${amt ? inr(amt) : '–'}<small>${e.karchu ? 'Karchu' : e.jama ? 'Jama' : 'weight to come'}</small></span></${tap ? 'button' : 'div'}>`; };
    const bills = X.partyBills(x.acc, X.pfirm), due = bills.buys.length || bills.bills.length;
    const detail = X.FO ? `<div class="foedit">${X.FO.adj ? X.adjForm() : X.FO.nm ? X.nameForm(x.acc) : X.FO.br ? X.brokForm(x.acc) : X.folioForm(x.acc)}</div>` : `<div class="details"><button type="button" class="ghost" data-act="foedit" data-a="${esc(x.acc)}">${folio ? 'Change folio ' + esc(folio) : 'Add folio'}</button><button type="button" class="ghost" data-act="nmedit" data-a="${esc(x.acc)}">Edit name</button><button type="button" class="ghost" data-act="adjedit" data-a="${esc(x.acc)}">Adjust balance</button></div>`;
    return `${wide.matches ? `<h2>${esc(x.acc)}</h2>` : X.pfirmSeg()}<p class="muted" style="margin:0">${owes(run)}${X.pfirm ? ` · ${X.FSHORT[X.pfirm]} only` : ''}${X.psub && broker ? ' · ' + esc(title(X.psub)) : ''}</p><p class="bigbal ${colour(run)}">${Math.abs(run) > 0.5 ? inr(Math.abs(run)) : 'Nil'}</p>
      ${HTC.oneFirm || X.pfirm || (Math.abs(H) < 0.5 && Math.abs(A) < 0.5) ? '' : `<p class="muted hint">Anjana: ${X.balTxt(A)}<br>Hanuman (old): ${X.balTxt(H)}</p>`}
      <div class="acts"><button type="button" data-n="pay" data-v="Received">Received</button><button type="button" data-n="pay" data-v="Paid">Paid</button><button type="button" class="alt" data-act="ledgerpdf" id="pdfbtn">${X.pdfName()}</button></div>
      ${broker && !X.FO ? `<div class="brokline"><span>Brokerage <b>₹${n(X.brokerRates()[x.acc])}</b> per quintal</span><button type="button" class="ghost" data-act="bredit" data-a="${esc(x.acc)}">Change</button></div>` : ''}${detail}
      ${chips}${due ? `<div class="chips2 tabs2">${chip('ltab', 'entries', 'Entries', X.ltab !== 'bills')}${chip('ltab', 'bills', 'Purchase bills', X.ltab === 'bills')}</div>` : ''}
      ${X.ltab === 'bills' && due ? X.partyBillsHtml(x.acc) : `<div class="lines">${rows.map(line).join('') || `<p class="muted">No ${X.pfirm ? X.FSHORT[X.pfirm] + ' ' : ''}entries yet.</p>`}</div>`}`; // oldest first, like the paper ledger and the PDF (Saketh, 26 Dec 2026)
  }

  /* ---------- Day book page, with ticks against the paper book ---------- */
  let ticks = {};
  // What was ticked is remembered with its figures: when an entry changes, its tick goes away and it has to be checked again.
  const mark = (es) => { let h = 5381; for (const c of JSON.stringify(es.map((e) => [e.acc, e.party, e.to, e.what, e.side, Math.round(n(e.amount)), e.kg, e.rate, e.lorry, e.mode]))) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
  function dayGroups(d) {
    const g = new Map(); for (const e of X.dayEntries()[d] || []) { const k = e.load ? String(e.load) : 'other'; if (!g.has(k)) g.set(k, []); g.get(k).push(e); }
    return [...g].map(([k, es]) => { const key = d.replace(/-/g, '') + '_' + k; return { key, es, pay: k === 'other', sig: mark(es), ok: ticks[key] === mark(es) }; });
  }
  function dayHtml() {
    const days = Object.keys(X.dayEntries()).sort((a, b) => HTC.dkey(a).localeCompare(HTC.dkey(b))), d = X.dsDate || (days.includes(day()) ? day() : days[days.length - 1] || day()), k = HTC.dkey(d);
    const prev = days.filter((v) => HTC.dkey(v) < k).pop(), next = days.find((v) => HTC.dkey(v) > k), G = dayGroups(d), done = G.filter((g) => g.ok).length;
    const total = (side) => G.flatMap((g) => g.es).reduce((t, e) => t + (e.side === side && !(e.load && !(e.kg && e.rate)) ? Math.round(n(e.amount)) : 0), 0);
    const step = (to, t, l) => `<button type="button" class="ghost" data-act="dsday" data-v="${esc(to || '')}" aria-label="${l}" ${to ? '' : 'disabled'}>${t}</button>`;
    const wd = new Date(X.toIso(d) + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long' });
    return `<div class="col"><div class="dsnav">${step(prev, '‹', 'Earlier day')}<input type="date" id="dsdate" aria-label="Day" value="${esc(X.toIso(d))}">${step(next, '›', 'Later day')}</div>
      <p class="muted hint">${G.length ? done === G.length ? 'Everything on this day matches your book.' : `${done} of ${G.length} ticked.${X.VIEW ? '' : ' Tick each one when it is the same as your paper book.'}` : 'Nothing written on this day.'}</p>
      <div class="dspage"><div class="dse dshead"><b class="dsa dsj">Jama</b><span class="dsm">${esc(wd)} <b>${esc(d)}</b></span><b class="dsa dsk">Karchu</b></div>
      ${G.map((g) => g.es.map(X.daySheetEntry).join('') + `<button type="button" class="tick ${g.ok ? 'on' : ''}" aria-pressed="${g.ok}" data-n="tick" data-v="${esc(g.key)}" data-s="${esc(g.sig)}">${g.ok ? '✓ Same as my book' : g.pay ? 'Tick the payments' : 'Tick this lorry'}</button>`).join('')}
      <div class="dse dstot"><b class="dsa dsj">${X.dsAmt(total('Jama')) || '0'}</b><b class="dsm">Total</b><b class="dsa dsk">${X.dsAmt(total('Karchu')) || '0'}</b></div></div></div>`;
  }

  /* ---------- Ledger to copy: the day's entries party by party, for writing the paper ledger ---------- */
  // Asked for as a temporary page (Saketh, 26 Dec 2026), until the paper ledger stops. To take it off: this block, `copy` in REPORTS, NAMES, page() and tabs, and its line in index.html.
  const copyKey = (d, acc) => 'L' + d.replace(/-/g, '') + '_' + X.accKey(acc);
  function copyGroups(d, E = X.dayEntries()) { // our godown (e.gd) has no ledger page
    const g = new Map(); for (const e of E[d] || []) { if (e.gd) continue; if (!g.has(e.acc)) g.set(e.acc, []); g.get(e.acc).push(e); }
    const page1 = (a) => parseInt((X.folioOf(a).match(/\d+/) || ['99999'])[0], 10);
    return [...g].map(([acc, es]) => { const key = copyKey(d, acc), sig = mark(es); return { acc, es, key, sig, ok: ticks[key] === sig }; }).sort((a, b) => page1(a.acc) - page1(b.acc) || a.acc.localeCompare(b.acc));
  }
  // One entry the way he writes it in the paper ledger: buyer, place, item, weight x rate with the amount beside it, lorry.
  // Columns in his order: date, details, jama, karchu. What is not known yet is left empty.
  const short = (d) => d.replace(/-\d\d(\d\d)$/, '-$1');
  function ledgerEntry(e, d) {
    const amt = e.load && !(e.kg && e.rate) ? '' : X.dsAmt(e.amount), L = (t, a = '') => `<span class="lgm">${t}</span>${a}`;
    const rate = (r) => (r ? n(r) + '/-' : ''), side = e.side.toLowerCase();
    const calc = e.old ? '' : e.mode ? esc(e.mode) : e.qty != null ? `${n(e.qty)} ${esc(e.unit)} x ${rate(e.rate)}` : `<i class="lgw">${e.kg ? Math.round(n(e.kg)) : ''}</i> x ${rate(e.rate)}`;
    const what = `${esc(e.what)} <b class="${e.side === 'Jama' ? 'dsj' : 'dsk'}">${side}</b>`, A = `<span class="lga ${e.side === 'Jama' ? 'lgj dsj' : 'lgk dsk'}">${amt}</span>`;
    const body = `<span class="lgd">${esc(short(d))}</span>${e.party ? L(esc(e.party)) : ''}${e.to ? L(esc(e.to)) : ''}${calc ? L(what) + L(calc, A) : L(what, A)}${e.extra ? L(esc(e.extra)) : ''}${e.load && e.lorry ? L(esc(X.vehFmt(e.lorry))) : ''}`;
    return e.load ? `<button type="button" class="lge" data-act="openload" data-no="${esc(e.load)}">${body}</button>` : `<div class="lge">${body}</div>`;
  }
  function copyHtml() {
    const E = X.dayEntries(), days = Object.keys(E).sort((a, b) => HTC.dkey(a).localeCompare(HTC.dkey(b))), d = X.dsDate || (days.includes(day()) ? day() : days[days.length - 1] || day()), k = HTC.dkey(d);
    const prev = days.filter((v) => HTC.dkey(v) < k).pop(), next = days.find((v) => HTC.dkey(v) > k), G = copyGroups(d, E), left = G.filter((g) => !g.ok), LG = HTC.ledgers(D);
    const step = (to, t, l) => `<button type="button" class="ghost" data-act="dsday" data-v="${esc(to || '')}" aria-label="${l}" ${to ? '' : 'disabled'}>${t}</button>`;
    // A day he already wrote from here, where an entry was added or changed afterwards.
    const late = days.filter((v) => v !== d && Object.keys(ticks).some((t) => ticks[t] && t.startsWith('L' + v.replace(/-/g, '') + '_'))).map((v) => [v, copyGroups(v, E).filter((g) => !g.ok).length]).filter(([, c]) => c);
    const name = (acc) => `${esc(X.folioOf(acc)) || '<span class="dswait">?</span>'}/ ${esc(acc)}`;
    const upTo = (acc, f) => ((LG[acc] || {}).rows || []).filter((e) => f(e.k)).reduce((t, e) => t + e.karchu - e.jama, 0);
    const bal = (v) => (Math.abs(v) > 0.5 ? `${num(Math.abs(v))} ${v > 0 ? 'karchu' : 'jama'}` : 'nil');
    const tick = (g, t) => `<button type="button" class="tick ${g.ok ? 'on' : ''}" aria-pressed="${g.ok}" data-n="tick" data-v="${esc(g.key)}" data-s="${esc(g.sig)}">${t}</button>`;
    return `<div class="col copy"><div class="dsnav">${step(prev, '‹', 'Earlier day')}<input type="date" id="dsdate" aria-label="Day" value="${esc(X.toIso(d))}">${step(next, '›', 'Later day')}</div>
      ${late.length ? `<div class="doubt">Still to write from other days:<div class="chips2">${late.map(([v, c]) => `<button type="button" data-act="dsday" data-v="${esc(v)}">${esc(v)}<small>${X.plural(c, 'party', 'parties')}</small></button>`).join('')}</div></div>` : ''}
      <p class="muted hint">${!G.length ? 'No ledger to update on this day.' : !left.length ? `All ${G.length} ledgers of this day are written.` : `${X.plural(left.length, 'ledger', 'ledgers')} to write${left.length < G.length ? `, ${G.length - left.length} done` : ''}. In folio order.`}</p>
      ${left.length > 1 ? `<div class="chips2">${left.map((g) => chip('copyto', g.key, name(g.acc), false)).join('')}</div>` : ''}
      ${left.map((g) => `<h3 class="lgh" id="c-${esc(g.key)}">${name(g.acc)}</h3><div class="lgpage"><div class="lge lghead"><span class="lgd">Date</span><span class="lgm">Details</span><span class="lga lgj dsj">Jama</span><span class="lga lgk dsk">Karchu</span></div>${g.es.map((e) => ledgerEntry(e, d)).join('')}</div>
        <p class="muted lgbal">Balance before: ${bal(upTo(g.acc, (v) => v < k))}<br>Balance after: <b>${bal(upTo(g.acc, (v) => v <= k))}</b></p>${tick(g, 'Written in my ledger')}`).join('')}
      ${left.length < G.length ? `<h3>Written</h3><div class="cdone">${G.filter((g) => g.ok).map((g) => tick(g, `✓ ${name(g.acc)}<small>tap to open again</small>`)).join('')}</div>` : ''}</div>`;
  }

  /* ---------- reports: the same pages as before, one month at a time where they are long ---------- */
  let month = null; const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthOf = (d) => { const [, m, y] = String(d || '').split('-'); return y ? y + m : ''; };
  const inMonth = (d) => month === null || monthOf(d) === month;
  function months(dates) {
    const all = [...new Set(dates.map(monthOf).filter(Boolean))].sort().reverse(); if (!all.includes(month)) month = all[0] || null;
    return all.length < 2 ? '' : `<div class="chips2 months">${all.map((m) => chip('month', m, `${MON[+m.slice(4) - 1]} ${m.slice(0, 4)}`, m === month)).join('')}</div>`;
  }
  function logHtml() {
    const all = Object.entries(D.log).map(([id, l]) => ({ ...l, id })).sort((a, b) => n(b.n) - n(a.n)), find = X.logFinder(), q = X.lfilter.trim().toLowerCase(), head = months(all.map((l) => l.when)), w = (s) => esc(X.tripWord(X.logNos(s)));
    const rows = all.filter((l) => (q ? [l.when, l.where, X.logNos(l.where), l.what, l.old, l.new].join(' ').toLowerCase().includes(q) : inMonth(l.when)));
    return `<div class="col"><p class="muted hint">What was saved, and when. Tap a line to open it.</p><input type="search" data-act="lfilter" aria-label="Search the change log" placeholder="Party, trip, date or what changed" value="${esc(X.lfilter)}">${q ? '' : head}
      <div class="lines">${rows.slice(0, logRows).map((l) => { const go = find(l), tag = go ? 'button' : 'div'; return `<${tag} class="ln"${go ? ` type="button" data-act="logopen" data-id="${esc(l.id)}"` : ''}><span><b>${w(l.where)}${go ? ' ›' : ''}</b><small>${w(l.what)}</small><small>${l.old && l.old !== '–' ? w(l.old) + ' → ' : ''}${w(l.new)}</small></span><span class="amt"><small>${esc(nice(l.when))}<br>${esc(l.at || '')}</small></span></${tag}>`; }).join('') || '<p class="muted">Nothing matches that.</p>'}</div>${rows.length > logRows ? `<button type="button" class="ghost wide" data-n="allrows">Show all ${rows.length}</button>` : ''}</div>`;
  }
  const settingsHtml = () => `<div class="col">${wide.matches ? '' : '<h3>Books and reports</h3>' + tiles().replace(/<a href="#more">.*?<\/a>/, '')}<h3>Settings</h3><div class="lines">
      <button type="button" class="ln" data-act="allpdf" data-v="all"><span><b>All ledgers PDF</b><small>Every party in folio order, with an index in front. Good to print at month end.</small></span></button>
      <button type="button" class="ln" data-act="backup"><span><b>Download backup</b><small>All your books in one file. A copy also goes to Drive every night.</small></span></button>
      <button type="button" class="ln" data-act="signout"><span><b>Sign out</b><small>${esc(X.api.email)}</small></span></button></div>
      <p class="muted hint">${X.VIEW ? 'View only. You can see and download everything.' : X.api.online() ? 'Online. What you save reaches the other phones at once.' : 'No internet. What you save is kept here and sent when it is back.'}</p><p class="muted hint">Lekka counts which pages each account opens, so the most used ones can be made easier.</p></div>`;

  /* ---------- pages ---------- */
  let then = null; // runs once the next page is about to be drawn (used to open a party, trip or lorry on it)
  // Back: the page you came from, on every page but Home. The app has no browser button when it is opened from the home screen.
  // Each place keeps how far it was scrolled (pos), so Back opens it where it was left.
  const trail = []; let here = null, form = false, land = null; // land: where the page being drawn must open
  history.scrollRestoration = 'manual';
  const place = (tab) => ({ tab, party: tab === 'parties' && !wide.matches ? X.openParty : null, veh: tab === 'vehicles' ? X.openVeh : null });
  const samePlace = (a, b) => a && b && a.tab === b.tab && a.party === b.party && a.veh === b.veh;
  const posNow = () => ({ y: scrollY, panes: $$('.pane').map((p) => p.scrollTop), rows: logRows, party: shownParty });
  function follow(tab) { // called while the page being left is still on the screen
    const inForm = !!((tab === 'add' && X.mode === 'load' && X.F && X.F !== SL) || (tab === 'bills' && X.B) || (tab === 'godown' && X.GF)), was = form;
    land = null; if (here && !was) here.pos = posNow();
    form = inForm; if (form) { if (!was) land = {}; return; } // a form is left with Cancel or Save, never come back to
    const p = place(tab), last = trail[trail.length - 1]; if (samePlace(p, here)) { if (was) land = here.pos; return; }
    if (samePlace(p, last)) { trail.pop(); land = last.pos; } else { if (here) trail.push(here); land = {}; }
    if (tab === 'pending') trail.length = 0;
    here = p; logRows = land.rows || 40;
    if (tab === 'parties' && wide.matches && !X.openParty && land.party) X.openParty = land.party;
  }
  const go = (h, f) => { then = f || null; if (location.hash === '#' + h) { X.render(); } else location.hash = '#' + h; };
  const scrolls = {}; let lastKey = '', shownParty = null;
  const keyOf = (tab) => tab + '|' + (tab === 'parties' ? X.openParty || '' : tab === 'trips' ? selTrip || '' : '');
  function page(tab, old) {
    if (then) { const f = then; then = null; f(); }
    $$('.pane').forEach((p, i) => { scrolls[i] = p.scrollTop; }); follow(tab);
    if (tab === 'add') {
      if (X.mode === 'load' && X.F && X.F !== SL) { X.busy = true; return `<div class="col">${X.loadFormHtml()}</div>`; }
      X.mode = 'entry'; fromGodown(); if (!SL) newSlip(); X.F = SL; X.busy = true; fillRates(); return slipHtml();
    }
    if (tab === 'payments' && X.VIEW) return `<div class="col">${X.viewPayments()}</div>`;
    if (tab === 'payments') { X.busy = !!(X.M && (X.M.amount || X.M.acc || X.M.broker)); return moneyHtml(); }
    if (tab === 'pending') return homeHtml();
    if (tab === 'trips') return tripsHtml();
    if (tab === 'parties') return partiesHtml();
    if (tab === 'daysheet') return dayHtml();
    if (tab === 'copy') return copyHtml();
    if (tab === 'billtotals') return `<div class="col">${X.viewBillTotals()}</div>`;
    if (tab === 'log') return logHtml();
    if (tab === 'more') return settingsHtml();
    if (tab === 'calls') return callsPage();
    if (tab === 'allpay') return `<div class="col">${X.viewPayments()}</div>`;
    if (tab === 'triptable') return `<div class="wideold">${X.tripsTable()}</div>`;
    if (tab === 'dash' || tab === 'adash') return `<div class="wideold">${HTC.oneFirm ? X.viewDashPage() : X.viewFirmDash() + X.viewDash()}</div>`;
    return `<div class="${tab === 'vehicles' ? 'wideold' : 'col'}">${old()}</div>`;
  }
  const NAMES = { pending: 'Lekka', trips: 'Trips', add: 'New lorry', payments: 'Money', parties: 'Parties', daysheet: 'Day book page', copy: 'Ledger to copy', billtotals: 'All parties total', dash: 'Profit', adash: 'Profit', bills: 'Purchase bills', godown: 'Godown', vehicles: 'Vehicles', log: 'Change log', more: 'Settings', allpay: 'All payments', calls: 'Whom to call', triptable: 'All trips' };
  function after(tab) {
    const edit = tab === 'add' && X.F && X.F !== SL, inParty = tab === 'parties' && X.openParty && !wide.matches, sub = inParty || edit || X.openVeh || !['pending', 'trips', 'add', 'payments', 'parties'].includes(tab);
    document.documentElement.classList.toggle('ui-split', !!$('.split'));
    $('#hdt').textContent = inParty ? X.openParty : edit ? 'Edit ' + X.tRef(X.F.no, true) : wide.matches && tab === 'pending' ? 'Home' : NAMES[tab] || 'Lekka';
    $('#hdl').hidden = tab !== 'pending' || wide.matches; $('#hdb').hidden = tab === 'pending';
    $('.tabs').classList.toggle('sub', !!sub); $$('.tabs a').forEach((a) => a.toggleAttribute('aria-current', a.classList.contains('on')));
    const key = keyOf(tab), panes = $$('.pane');
    if (key === lastKey) panes.forEach((p, i) => { p.scrollTop = scrolls[i] || 0; }); else if (key.split('|')[0] === lastKey.split('|')[0] && panes[0]) panes[0].scrollTop = scrolls[0] || 0; // another party or trip: keep the list where it was
    lastKey = key; shownParty = tab === 'parties' ? X.openParty : null;
    if (land) { panes.forEach((p, i) => { if (land.panes) p.scrollTop = land.panes[i] || 0; }); scrollTo(0, land.y || 0); land = null; }
  }
  // Long lists: the box itself opens the search sheet.
  function pickers() { for (const i of $$('input[list]')) { i.dataset.list = i.getAttribute('list'); i.removeAttribute('list'); i.readOnly = true; i.classList.add('pickbox'); i.dataset.n = 'pickbox'; if (!i.placeholder) i.placeholder = 'Choose'; }
    for (const i of $$('input[data-f=lorry]')) if (!i.dataset.n && !i.closest('.split')) { i.readOnly = true; i.classList.add('pickbox'); i.dataset.n = 'pickbox'; i.dataset.list = 'lorries'; } }
  function pickbox(inp) {
    const l = inp.dataset.list, br = inp.dataset.br || '', isAcc = l === 'accs', set = (v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); if (X.tab === 'add' && X.F === SL) { U.auto = U.auto || {}; X.render(); } };
    const names = l === 'lorries' ? lorryItems() : (isAcc ? X.accNames() : l === 'mills' ? millNames() : X.detNames(br, l === 'tos' ? 1 : 0)).map((v) => ({ v, t: v, s: '' }));
    openSheet({ title: l === 'lorries' ? 'Vehicle' : l === 'tos' ? 'Delivered to' : isAcc ? 'Party' : l === 'mills' ? 'Mill behind the broker' : 'Party behind the broker', items: (inp.value ? [{ v: '', t: 'Leave it blank', s: '' }] : []).concat(names), fresh: l === 'lorries' ? 'New vehicle' : 'New name', pick: (v) => set(l === 'lorries' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '') : v) });
  }
  function searchAll() {
    const LG = HTC.ledgers(D), bal = (b) => (Math.abs(b) > 0.5 ? `${owes(b)} ${inr(Math.abs(b))}` : 'Settled');
    openSheet({ title: 'Search', hint: 'Party, lorry or trip number', items: [
      ...Object.values(LG).map((x) => ({ v: ['p', x.acc], t: x.acc, s: bal(x.karchu - x.jama) })), ...behind(LG).map((s) => ({ v: ['s', s.b, s.k], t: title(s.k), s: `through ${s.b} · ${bal(s.v)}` })),
      ...topLorries().map((v) => ({ v: ['v', v], t: X.vehFmt(v), s: X.tripsTxt(Object.values(D.loads).filter((L) => L.lorry === v)) })), ...X.loadsSorted().reverse().map((L) => ({ v: ['t', L.no], t: X.tRef(L.no), s: `${L.date} · ${buyerName(L)}` }))],
    pick: ([k, a, b]) => (k === 'v' ? go('vehicles', () => { X.openVeh = a; }) : k === 't' ? openTrip(a) : go('parties', () => { X.pfirm = ''; X.openParty = a; X.psub = b || ''; X.ltab = 'entries'; })) });
  }
  function openTrip(no) { if (wide.matches) { X.tfilter = ''; go('trips', () => { selTrip = no; }); } else { const b = document.createElement('button'); b.dataset.act = 'openload'; b.dataset.no = no; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); } }
  const openLoad = (L) => { if (!wide.matches || X.tab !== 'trips') return false; selTrip = L.no; X.render(); return true; };

  /* ---------- taps ---------- */
  const redraw = () => X.render();
  const ACT = {
    async undo() { const f = undo; if (!f) return; undo = null; $('#note').hidden = true; try { note(await f()); } catch (e) { note('Could not take it back: ' + (e.message || 'try again')); } },
    shclose: closeSheet, shpick(v) { const s = sheet, i = s.shown[+v]; closeSheet(); s.pick(i.v); }, shnew() { const s = sheet, v = $('#shq').value.trim(); closeSheet(); s.pick(v, true); },
    pickbox(v, b) { pickbox(b); }, search: searchAll, ledger(v) { go('parties', () => { X.pfirm = ''; X.openParty = v; X.psub = ''; X.ltab = 'entries'; }); }, go: (v) => go(v),
    hback() {
      if (X.tab === 'bills' && X.B) return $('#view [data-act=cancelbill]').click();
      if (X.tab === 'godown' && X.GF) return $('#view [data-act=gdcancel]').click();
      const to = form ? here : trail[trail.length - 1] || (X.tab === 'parties' && X.openParty && !wide.matches ? { tab: 'parties' } : X.openVeh ? { tab: 'vehicles' } : { tab: 'pending' });
      if (X.tab === 'add' && X.F !== SL) { X.F = null; X.busy = false; X.mode = 'entry'; }
      go(to ? to.tab : 'pending', () => { if (!to) return; if (to.tab === 'parties' && !wide.matches) X.openParty = to.party || null; if (to.tab === 'vehicles') X.openVeh = to.veh || null; });
    },
    date(v) { SL.date = v; U.date = false; redraw(); }, odate() { U.date = true; redraw(); $('input[data-f=date]')?.focus(); },
    buyer(v) { const at = v.indexOf('|'), i = +v.slice(0, at), [acc, party, to] = JSON.parse(v.slice(at + 1)), x = SL.sales[i]; delete x.brok; x.acc = acc; x.detail = X.brokers().includes(acc) ? party : ''; x.to = to; if (!U.item && !i) SL.item = lastItem(x) || SL.item; redraw(); if (!x.kg) $(`#sales${i}kg`)?.focus({ preventScroll: true }); },
    buyers(i) { openSheet({ title: 'Sold to', items: [{ v: null, t: 'New buyer', s: 'type the broker, billed to and delivered to' }, ...topBuyers().map((b) => ({ v: b, t: b.party || b.acc, s: [b.broker && b.party ? b.acc : '', b.to ? 'to ' + b.to : ''].filter(Boolean).join(' · ') }))], pick: (b) => { if (b) return ACT.buyer(`${i}|${JSON.stringify([b.acc, b.party, b.to])}`); Object.assign(SL.sales[i], { acc: '', detail: '', to: '' }); U.typed['sales.' + i] = true; redraw(); } }); },
    untype(i) { delete U.typed['sales.' + i]; redraw(); },
    brk(v) { const [i, b] = v.split('|'), x = SL.sales[+i], had = X.brokers().includes(x.acc); delete x.brok; if (b) { if (!had) x.detail = x.acc; x.acc = b; } else if (had) { x.acc = x.detail; x.detail = ''; } redraw(); },
    item(v) { SL.item = v; U.item = true; redraw(); }, lorry(v) { SL.lorry = SL.lorry === v ? '' : v; redraw(); },
    vsize(v) { U.size = U.size === +v ? 0 : +v; redraw(); },
    lorries() { openSheet({ title: 'Vehicle', hint: 'Number, or its last four digits', items: lorryItems(), fresh: 'New vehicle', pick: (v) => { SL.lorry = v.toUpperCase().replace(/[^A-Z0-9]/g, ''); redraw(); } }); },
    buy(v) { const [acc, mill] = JSON.parse(v); const i = ACT.mill(acc); if (mill) { SL.purchases[i].detail = mill; redraw(); } },
    mill(v) { let i = SL.purchases.findIndex((x) => !x.acc); if (i >= 0) SL.purchases[i].acc = v; else { i = SL.purchases.push({ ...blankBuy(v), ...(toGodown() ? { gd: true } : {}) }) - 1; } redraw(); $(`#purchases${i}kg`)?.focus({ preventScroll: true }); return i; }, // a jama still waiting for its mill takes it
    mills(at) { openSheet({ title: 'Bought from', items: [...new Set(topMills().concat(X.accNames()))].map((v) => ({ v, t: v, s: [isBroker(v) ? 'Broker' : '', X.folioOf(v) ? 'Folio ' + X.folioOf(v) : ''].filter(Boolean).join(' · ') })), fresh: 'New party', pick: (v) => { const acc = X.canonAcc(v); if (at === 'new') ACT.mill(acc); else { SL.purchases[+at].acc = acc; redraw(); } } }); },
    // The broker a jama came through. It is then in the broker's ledger, under the mill, with no account for the mill itself (Saketh, 27 Dec 2026).
    via(i) {
      const x = SL.purchases[+i], used = topBuys().map(([a]) => a).filter(isBroker);
      openSheet({ title: 'Bought through', items: [...(isBroker(x.acc) ? [{ v: '', t: 'No broker', s: 'straight from the mill' }] : []), ...[...new Set(used.concat(X.brokers()))].map((v) => ({ v, t: v, s: `₹${n(X.brokerRates()[v])}/q` })), { v: null, t: 'New broker', s: 'type the name and the brokerage' }],
        pick: (v) => { if (v !== null) { X.setLineBroker('purchases', x, v); return redraw(); } X.newBroker('purchases.' + i); redraw(); $('#nbname')?.focus(); } });
    },
    godown() { SL.gd_load = { kg: '', bags: '', rate: '', at: SL.purchases.length }; redraw(); $('#gdkg')?.focus({ preventScroll: true }); }, rmgodown() { delete SL.gd_load; redraw(); },
    rmmill(i) { X.NB = null; dropBuy(+i); redraw(); }, rmsale(i) { SL.sales.splice(+i, 1); for (const k of Object.keys(U.auto)) if (k.startsWith('sales.')) delete U.auto[k]; delete U.typed['sales.' + i]; redraw(); }, addsale() { SL.sales.push(blankSale()); redraw(); },
    gd(v) { const [s, i] = v.split('.'), x = SL[s][+i]; if (x.gd) delete x.gd; else x.gd = true; redraw(); }, firm(v) { SL.firm = v; redraw(); }, more() { U.more = !U.more; redraw(); },
    clear() { const keep = JSON.stringify([SL, U]); newSlip(); redraw(); note('Page cleared', async () => { [SL, U] = JSON.parse(keep); go('add'); return 'Filled as before.'; }); }, save: saveSlip, billtrip: fromBill,
    async fill(v) {
      const p = HTC.pending(D)[+v], no = p && String(p.load), was = no && JSON.parse(JSON.stringify(D.loads[no])); if (!p || saving) return; saving = true;
      try { await X.fillPending(+v); } finally { saving = false; }
      if (was && JSON.stringify(was) !== JSON.stringify(D.loads[no])) note('Saved', async () => { await X.db.doc('loads/' + no).set(was); D.loads[no] = was; await X.addLog(`Load #${no} ${was.lorry || ''}`.trim(), 'Undo: ' + p.kind.replace(' pending', '') + ' taken back', '–', 'Pending again'); X.render(); return 'Taken back.'; });
    },
    side(v) { X.pside = v; if (X.tab === 'parties') redraw(); else X.pfirm = '', go('parties'); }, sub(v) { const [a, k] = JSON.parse(v); X.openParty = a; X.psub = k; X.ltab = 'entries'; redraw(); scrollTo(0, 0); }, psub(v) { X.psub = v; redraw(); }, ltab(v) { X.ltab = v; redraw(); }, allrows() { logRows = 1e6; redraw(); },
    pay(kind) { const acc = X.openParty; freshMoney(kind); if (X.pfirm) X.M.firm = X.pfirm; if (X.brokers().includes(acc)) { X.M.broker = acc; X.M.party = X.psub ? X.detNames(acc, 0).find((p) => ST.secKey(acc, D, { section: p }) === X.psub) || title(X.psub) : ''; const N = X.detNames(acc, 0); if (X.psub === 'OTHER ENTRIES') X.M.party = ''; else if (!X.psub && N.length === 1 && own(acc)) X.M.party = N[0]; X.M.whole = !X.M.party && own(acc); } else X.M.acc = acc; go('payments'); },
    kind(v) { X.M.kind = v; redraw(); }, way(v) { X.M.mode = v; redraw(); }, mdate(v) { X.M.date = v; redraw(); }, mfirm(v) { X.M.firm = v; redraw(); }, mmore() { moneyMore = !moneyMore; redraw(); }, savemoney: checkPayment, confirmpay: savePayment,
    payee(v) { const [b, p] = JSON.parse(v); X.M.broker = b; X.M.whole = !!b && !p; if (b) { X.M.party = p; X.M.acc = ''; } else { X.M.acc = p; X.M.party = ''; } redraw(); },
    payees() { openSheet({ title: 'Payment for', items: payees(), fresh: 'New party', pick: (v, fresh) => ACT.payee(fresh ? JSON.stringify(['', X.canonAcc(v)]) : v) }); },
    copyto(key) { document.getElementById('c-' + key)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
    async tick(key, b) { const was = ticks[key], on = was === b.dataset.s; ticks[key] = on ? '' : b.dataset.s; redraw(); await X.db.doc('meta/daybook').merge({ ticks: { [key]: ticks[key] } }); },
    month(v) { month = v; redraw(); },
  };
  document.addEventListener('click', async (ev) => {
    if (ev.target.id === 'sheet') return closeSheet();
    const b = ev.target.closest('[data-n]'); if (!b || !ACT[b.dataset.n] || (X.VIEW && ['pay', 'fill', 'tick', 'save', 'savemoney', 'confirmpay', 'billtrip'].includes(b.dataset.n))) return;
    try { await ACT[b.dataset.n](b.dataset.v, b); } catch (e) { note('Could not save: ' + (e.message || 'try again')); }
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target; if (t.id === 'shq') return sheetList();
    if (X.F === SL && t.dataset.f) { U.sure = ''; const jama = t.dataset.f.match(/^purchases\.(\d+)\.rate$/); if (jama) carryRate(+jama[1]); else if (t.dataset.f === 'gd_load.rate') carryRate(-1); refresh(); }
    if (t.dataset.m && X.tab === 'payments') { X.busy = true; if ($('#mlive')) $('#mlive').innerHTML = moneyLive(); if ($('#mfirm')) $('#mfirm').textContent = savingIn(); }
  });
  document.addEventListener('change', (ev) => { const t = ev.target; if ((t.dataset.f === 'date' && X.F === SL) || (t.dataset.m === 'date' && X.tab === 'payments')) X.render(); });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { if (sheet) return closeSheet(); $('.loadview')?.remove(); }
    if (ev.key === 'Enter' && ev.target.id === 'shq') { ev.preventDefault(); $('#shl .item')?.click(); } else if (ev.key === 'Enter' && /^pv\d+$/.test(ev.target.id)) ev.target.nextElementSibling.click();
    else if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey) && !sheet) $('[data-n=save],[data-n=savemoney]')?.click();
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.dataset && ev.target.dataset.n === 'pickbox') { ev.preventDefault(); pickbox(ev.target); }
  });
  addEventListener('hashchange', () => { closeSheet(); });
  document.addEventListener('click', (ev) => { if (ev.target.closest('.tabs a')) for (const t of trail) t.pos = {}; }, true); // a tap on the menu opens a page from the top; only Back returns to the place
  wide.addEventListener('change', () => X.render());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && day() !== openedOn && !started() && !X.busy) location.reload(); }); // a new day: the app's own dates are set when it opens
  X.db.doc('meta/daybook').onSnapshot((s) => { ticks = (s.exists && s.data().ticks) || {}; if (X.tab === 'daysheet' || X.tab === 'copy') X.render(); }, () => {});

  return { tabs: ['copy', 'billtotals', 'allpay', 'triptable', 'calls'], page, after, pickers, openLoad, billSale, note, inMonth, back: () => ACT.hback() };
};
