/**
 * Day sheet by e-mail: every morning around 5 AM IST, yesterday's page of the daybook, laid out like
 * More › Day sheet in the app (dayEntries and viewDaySheet in js/app.js; keep the two the same).
 * Uses readCollection and prop from Code.gs.
 *
 * Script property DAYSHEET_TO: comma-separated addresses. They are kept there only, never in this public repo.
 * Script property DAYSHEET_TEST: where testDaySheet() sends yesterday's page right now.
 * Run setupDaySheet() once to start the daily mail.
 */
const DS = (() => {
  const n = (v) => +v || 0;
  const r2 = (v) => Math.round(v * 100) / 100;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  // Indian grouping, 12,34,567.5 (written out so it does not depend on the server's locale data)
  const inr = (v) => {
    const [a, b] = String(r2(Math.abs(n(v)))).split('.');
    const head = a.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',');
    return (n(v) < 0 ? '-' : '') + (head ? head + ',' : '') + a.slice(-3) + (b ? '.' + b : '');
  };
  const num = (v) => inr(Math.round(n(v)));
  const extraTxt = (x, purchase) => (n(x.extra) ? `${x.extraFor || (purchase ? 'mamulu/hamali' : 'Extra')} ${n(x.extra) < 0 ? '−' : '+'}₹${inr(Math.abs(n(x.extra)))}` : '');
  const lineValue = (l) => r2(n(l.kg) * n(l.rate) / 100 + n(l.extra));
  const splitDet = (d) => { const [p, ...t] = String(d || '').split(/ [–-] /); return [p.trim(), t.join(' – ').trim()]; };
  const vehFmt = (v) => { const m = String(v || '').match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{3,4})$/); return m ? m.slice(1).filter(Boolean).join(' ') : (v || ''); };
  // Same fixes the app makes while reading (tidy in js/app.js).
  const RENAME = { 'Sri phanindra enterprises -sentini bio products': ['Sri Phanindra Enterprises', 'Sentini Bio Products'] };
  const nm = (a) => (RENAME[a] ? RENAME[a][0] : a);
  // Old balances, transfers and settlements (isOld and oldName in js/calc.js): no money moved, so no Bank/Cash.
  const isOld = (m) => m.part === 'Transfer' || m.part === 'Settlement' || m.part === 'Old balance' || /^old balance$/i.test(String(m.note || '').trim());
  const oldName = (m) => {
    const t = String(m.note || '').trim();
    if (m.part === 'Settlement') return 'Settlement' + (t && !/^settlement$/i.test(t) ? ' – ' + t : '');
    if (m.part === 'Transfer') return t || 'Transfer';
    return t && !/^old balance$/i.test(t) ? t : 'Old balance';
  };

  /** Entries of one day (DD-MM-YYYY), in the app's order. */
  function entries(D, day) {
    const E = [], accounts = Object.values(D.accounts);
    const isBroker = (acc) => accounts.some((a) => nm(a.name) === acc && (a.broker === true || n(a.brokerage) > 0));
    const folio = (acc) => accounts.filter((a) => nm(a.name) === acc).map((a) => String(a.folio == null ? '' : a.folio).trim()).find(Boolean) || '';
    const add = (date, e) => { if (date === day) E.push(Object.assign(e, { folio: folio(e.acc) })); };
    const loads = Object.values(D.loads).filter((L) => !L.removed).sort((a, b) => n(a.no) - n(b.no));
    for (const L of loads) {
      const trip = (x) => ({ load: L.no, what: L.item, lorry: L.lorry, kg: n(x.kg), rate: n(x.rate), amount: lineValue(x) });
      for (const x of L.sales || []) {
        const acc = nm(x.acc), detail = x.detail || (RENAME[x.acc] || [])[1] || '';
        const direct = x.acc === 'Vyshnavi Traders' && detail === 'Madhucon';
        const [party, to] = direct ? ['', detail] : isBroker(acc) ? splitDet(detail) : ['', detail.trim()];
        add(x.date || L.date, Object.assign(trip(x), { acc, party, to, side: 'Karchu', place: x.gd ? 'From our godown' : '', extra: extraTxt(x) }));
      }
      const buys = (L.purchases || []).slice(), g = L.gd_load; if (g) buys.splice(g.at == null ? buys.length : n(g.at), 0, null); // null = our godown
      for (const x of buys) {
        if (!x) { add(L.date, Object.assign(trip({ kg: g.kg, rate: g.rate }), { acc: 'Our godown', gd: true, party: '', to: '', side: 'Jama', extra: '' })); continue; }
        const [party, to] = splitDet(x.detail);
        add(x.date || L.date, Object.assign(trip(x), { acc: nm(x.acc), party, to, side: 'Jama', place: x.gd ? 'Unloaded at our godown' : '', extra: extraTxt(x, true) }));
      }
      if (L.gd_back) add(L.gd_back.date || L.date, Object.assign(trip({ kg: L.gd_back.kg }), { acc: 'Our godown', gd: true, back: true, place: 'Came back, factory rejected', party: '', to: '', side: 'Karchu', extra: '' }));
    }
    for (const g of Object.values(D.goods)) {
      const [party, to] = splitDet(g.section);
      add(g.date, { acc: nm(g.acc), party, to, what: g.part, side: g.side === 'J' ? 'Jama' : 'Karchu', amount: r2(n(g.qty) * n(g.rate)), qty: n(g.qty), unit: g.unit || '', rate: n(g.rate) });
    }
    for (const m of Object.values(D.money).sort((a, b) => n(a.seq) - n(b.seq))) {
      if (m.type !== 'Paid' && m.type !== 'Received') continue;
      const [party, to] = splitDet(m.section), old = isOld(m);
      add(m.date, { acc: nm(m.acc), party, to, what: old ? oldName(m) : m.part || m.type, side: m.type === 'Received' ? 'Jama' : 'Karchu', amount: n(m.amount), old, mode: old ? '' : m.mode === 'bank' ? 'Bank' : 'Cash' });
    }
    return E;
  }

  const waiting = (e) => e.load && !(e.kg && e.rate); // a trip line without weight or rate has no amount yet
  const total = (E, side) => E.reduce((t, e) => t + (e.side === side && !waiting(e) ? Math.round(n(e.amount)) : 0), 0);

  const GREEN = '#1b7a3d', RED = '#b3261e';
  const wait = (t) => `<span style="color:${RED}">${t}</span>`;
  const cell = (html, side, more) => `<td valign="bottom" align="${side === 'Jama' ? 'left' : 'right'}" style="width:24%;padding:10px 8px;white-space:nowrap;font-weight:bold;color:${side === 'Jama' ? GREEN : RED};${more || ''}">${html}</td>`;
  function row(e) {
    const rate = e.rate ? inr(e.rate) : wait('rate pending');
    const calc = e.gd && !e.rate ? (e.kg ? num(e.kg) + (e.back ? ' kg, into stock' : ' kg, from stock') : wait('weight pending')) : e.old ? '' : e.mode || (e.qty != null ? `${inr(e.qty)} ${esc(e.unit)} × ${rate}` : `${e.kg ? num(e.kg) + ' kg' : wait('weight pending')} × ${rate}`);
    const lines = [
      e.gd ? `<b>${esc(e.acc)}</b>` : `<b>${esc(e.folio) || wait('?')}/ ${esc(e.acc)}</b>`,
      esc(e.party),
      e.to ? '→ ' + esc(e.to) : '',
      `${esc(e.what)} – <b style="color:${e.side === 'Jama' ? GREEN : RED}">${e.side}</b>`,
      calc,
      e.place ? `<b>${esc(e.place)}</b>` : '',
      esc(e.extra),
      e.load ? esc(vehFmt(e.lorry)) || wait('lorry no. pending') : '',
    ].filter(Boolean).join('<br>');
    const amt = !waiting(e) && Math.round(n(e.amount)) ? num(e.amount) : '';
    const line = 'border-top:1px solid #c9d8e6;';
    return `<tr>${cell(e.side === 'Jama' ? amt : '', 'Jama', line)}<td style="padding:10px 8px;border-left:1px solid #d9837b;border-right:1px solid #d9837b;${line}">${lines}</td>${cell(e.side === 'Karchu' ? amt : '', 'Karchu', line)}</tr>`;
  }
  function html(E, day, weekday) {
    const mid = (t) => `<td align="center" style="padding:10px 8px;border-left:1px solid #d9837b;border-right:1px solid #d9837b">${t}</td>`;
    const none = `<tr><td colspan="3" align="center" style="padding:24px 8px;border-top:1px solid #c9d8e6;color:#666">Nothing written on this day.</td></tr>`;
    const rule = 'border-top:1px solid #222;border-bottom:3px double #222;';
    return `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222;max-width:640px">
<h2 style="font-size:18px;margin:0 0 10px">Anjana Trading Company – Day sheet</h2>
<table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;background:#fffdf6;border:1px solid #ddd;font-size:15px;line-height:1.5">
<tr>${cell('Jama', 'Jama')}${mid(`${esc(weekday)} <b>${esc(day)}</b>`)}${cell('Karchu', 'Karchu')}</tr>
${E.map(row).join('\n') || none}
<tr>${cell(num(total(E, 'Jama')), 'Jama', rule)}${mid('<b>Total</b>')}${cell(num(total(E, 'Karchu')), 'Karchu', rule)}</tr>
</table>
<p style="font-size:13px;color:#666">From Anjana Lekka, as saved this morning. <a href="https://htb2347.github.io/HTB/lekka/#daysheet">Open the day sheet in Lekka</a></p></div>`;
  }
  function text(E, day, weekday) {
    return [`Day sheet, ${weekday} ${day}`, ''].concat(
      E.map((e) => `${e.gd ? '' : (e.folio || '?') + '/ '}${[e.acc, e.party, e.to && '→ ' + e.to].filter(Boolean).join(', ')}: ${e.what}, ${e.side} ${e.gd && !e.rate && e.kg ? num(e.kg) + (e.back ? ' kg into stock' : ' kg from stock') : waiting(e) ? '(weight or rate pending)' : num(e.amount)}${e.mode ? ' ' + e.mode : ''}${e.place ? ' (' + e.place + ')' : ''}`),
      E.length ? '' : ['Nothing written on this day.', ''],
      `Total: Jama ${num(total(E, 'Jama'))}, Karchu ${num(total(E, 'Karchu'))}`).join('\n');
  }
  return { entries, total, html, text, num };
})();

/** Mails one day's page. Without a date it is yesterday (India has no clock changes, so 24 hours back is always yesterday). */
function sendDaySheet(to, date) {
  const y = date || new Date(Date.now() - 24 * 60 * 60 * 1000);
  const f = (p) => Utilities.formatDate(y, 'Asia/Kolkata', p);
  const day = f('dd-MM-yyyy'), weekday = f('EEEE'), D = {};
  ['loads', 'goods', 'money', 'accounts'].forEach((c) => { D[c] = readCollection(c); });
  const E = DS.entries(D, day);
  MailApp.sendEmail({ to, name: 'Anjana Lekka', subject: `Day sheet ${day} (${weekday})`, body: DS.text(E, day, weekday), htmlBody: DS.html(E, day, weekday) });
}
function dailyDaySheet() {
  const to = prop('DAYSHEET_TO');
  if (!to) throw new Error('Script property DAYSHEET_TO is empty');
  sendDaySheet(to);
}
function testDaySheet() { sendDaySheet(prop('DAYSHEET_TEST')); }
function setupDaySheet() {
  ScriptApp.getProjectTriggers().forEach((t) => { if (t.getHandlerFunction() === 'dailyDaySheet') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyDaySheet').timeBased().everyDays(1).atHour(5).nearMinute(0).inTimezone('Asia/Kolkata').create(); // Google runs it within 15 minutes of 5:00
}
