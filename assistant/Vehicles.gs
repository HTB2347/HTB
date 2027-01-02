/**
 * The day's lorries with weights only, never a rate or an amount. E is DS.entries of that day (lekka/apps-script/DaySheet.gs),
 * so it holds the same trips as the day book. page is pageHtml of Books.gs: the party statement's letterhead, colours and tables.
 */
function vehicleSheet(E, day, weekday, page) {
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const kg = (v) => { const a = String(Math.round(+v || 0)), h = a.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ','); return (h ? h + ',' : '') + a.slice(-3) + ' kg'; };
  const veh = (v) => { const m = String(v || '').match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{3,4})$/); return m ? m.slice(1).filter(Boolean).join(' ') : v || ''; };
  const red = (t) => `<span style="color:#b3261e">${t}</span>`, byLoad = new Map();
  E.filter((e) => e.load).forEach((e) => { if (!byLoad.has(e.load)) byLoad.set(e.load, { lorry: e.lorry, item: e.what, Jama: [], Karchu: [] }); byLoad.get(e.load)[e.side].push(e); });
  const T = [...byLoad.values()], sum = (side) => T.reduce((t, x) => t + x[side].reduce((s, e) => s + (+e.kg || 0), 0), 0);
  // A lorry with two mills or two buyers takes one line for each, so every weight stands beside its own name.
  const side = (e) => (e ? `<td style="padding-left:10px">${esc([e.acc, e.party].filter(Boolean).join(', '))}${e.to ? '<br>→ ' + esc(e.to) : ''}${e.place ? '<br>' + esc(e.place) : ''}</td><td class=r><b>${e.kg ? kg(e.kg) : red('pending')}</b></td>` : '<td></td><td></td>');
  const rows = T.map((x, i) => Array.from({ length: Math.max(x.Jama.length, x.Karchu.length) }, (_, k) => `<tr>${k ? '<td></td><td></td><td></td>' : `<td class=c>${i + 1}</td><td><b>${esc(veh(x.lorry)) || red('Lorry no. pending')}</b></td><td>${esc(x.item)}</td>`}${side(x.Jama[k])}${side(x.Karchu[k])}</tr>`).join('')).join('\n');
  const trips = `${T.length} ${T.length === 1 ? 'trip' : 'trips'}`, loaded = kg(sum('Jama')), delivered = kg(sum('Karchu'));
  const info = `<div class=info><div><span class=lbl>Date</span>: <b>${esc(day)}</b> (${esc(weekday)})<br><span class=lbl>Vehicles</span>: <b>${trips}</b></div><div><span class=lbl>Total loaded</span>: <b>${loaded}</b><br><span class=lbl>Total delivered</span>: <b>${delivered}</b></div></div>`;
  const body = `<table class=ent><thead><tr><th width="5%" class=c>No.</th><th width="15%">Vehicle No.</th><th width="9%">Item</th><th width="24%" style="padding-left:10px">Loaded from</th><th width="11%" class=r>Weight</th><th width="25%" style="padding-left:10px">Delivered to</th><th width="11%" class=r>Weight</th></tr></thead><tbody>
${rows || '<tr><td colspan="7" class=c>No vehicles on this day.</td></tr>'}
${T.length ? `<tr class=tot><td></td><td colspan="3" class=r>Total – ${trips}</td><td class=r>${loaded}</td><td></td><td class=r>${delivered}</td></tr>` : ''}</tbody></table>`;
  return { html: page('VEHICLES OF THE DAY', info, body, 'Weights only. Computer generated from our books.'), trips: T.length, loaded, delivered };
}
