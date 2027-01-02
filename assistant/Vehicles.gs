/**
 * The day's lorries with weights only, never a rate or an amount. E is DS.entries of that day (lekka/apps-script/DaySheet.gs),
 * so it holds the same trips as the day book. Tables only, for Google's HTML to PDF converter.
 */
function vehicleSheet(E, day, weekday) {
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const kg = (v) => { const a = String(Math.round(+v || 0)), h = a.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ','); return (h ? h + ',' : '') + a.slice(-3) + ' kg'; };
  const veh = (v) => { const m = String(v || '').match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{3,4})$/); return m ? m.slice(1).filter(Boolean).join(' ') : v || ''; };
  const red = (t) => `<span style="color:#b3261e">${t}</span>`, trips = new Map();
  E.filter((e) => e.load).forEach((e) => { if (!trips.has(e.load)) trips.set(e.load, { lorry: e.lorry, item: e.what, Jama: [], Karchu: [] }); trips.get(e.load)[e.side].push(e); });
  const T = [...trips.values()], sum = (side) => T.reduce((t, x) => t + x[side].reduce((s, e) => s + (+e.kg || 0), 0), 0);
  const td = 'padding:9px 8px;border:1px solid #c9d8e6;', head = (t, w) => `<td style="${td}width:${w};background:#eef4ee"><b>${t}</b></td>`;
  const side = (L) => `<td valign="top" style="${td}">${L.map((e) => `${esc([e.acc, e.party].filter(Boolean).join(', '))}${e.to ? '<br>→ ' + esc(e.to) : ''}${e.place ? '<br>' + esc(e.place) : ''}<br><b>${e.kg ? kg(e.kg) : red('weight pending')}</b>`).join('<br><br>') || '–'}</td>`;
  const rows = T.map((x, i) => `<tr><td valign="top" align="center" style="${td}">${i + 1}</td><td valign="top" style="${td}"><b>${esc(veh(x.lorry)) || red('lorry no. pending')}</b><br>${esc(x.item)}</td>${side(x.Jama)}${side(x.Karchu)}</tr>`).join('\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#222">
<h2 style="font-size:18px;margin:0">Anjana Trading Company – Vehicles</h2><p style="margin:2px 0 10px">${esc(weekday)} <b>${esc(day)}</b></p>
<table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;font-size:14px;line-height:1.5">
<tr>${head('No.', '6%')}${head('Vehicle', '22%')}${head('Loaded from', '36%')}${head('Delivered to', '36%')}</tr>
${rows || `<tr><td colspan="4" align="center" style="${td}color:#666">No vehicles on this day.</td></tr>`}
${T.length ? `<tr><td colspan="2" style="${td}border-top:2px solid #222"><b>Total: ${T.length} ${T.length === 1 ? 'trip' : 'trips'}</b></td><td style="${td}border-top:2px solid #222"><b>${kg(sum('Jama'))}</b></td><td style="${td}border-top:2px solid #222"><b>${kg(sum('Karchu'))}</b></td></tr>` : ''}
</table></div>`;
  return { html, trips: T.length, loaded: kg(sum('Jama')), delivered: kg(sum('Karchu')) };
}
