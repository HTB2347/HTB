// Anjana Lekka – party statement PDF (Classic ledger A4 format; party-wise format for brokers).
const ST = (() => {
  const LOGO = 'data:image/jpeg;base64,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';
  const ADDR = { 'Vinayaka Brokers': 'VIJAYAWADA, Andhra Pradesh', 'Soma Venkanna (Suryapeta)': 'SURYAPETA' };
  const NAME = { 'Soma Venkanna (Suryapeta)': 'SOMA VENKANNA' };
  const SEC = { 'Dhanalakshmi Agencies': 'DHANALAKSHMI AGENCIES, VIJAYAWADA', 'Dhanyalakshmi Agencies': 'DHANYALAKSHMI AGENCIES, VIJAYAWADA', 'Sri Lakshmi Agencies': 'SRI LAKSHMI AGENCIES, VISSANNAPET',
    'Vaibhava Lakshmi Poultry, Bayyanagudem': 'VAIBHAVA LAKSHMI POULTRY – BAYYANAGUDEM', 'Vaibhava Lakshmi Poultry, Chittiala': 'VAIBHAVA LAKSHMI POULTRY – CHITTIALA', 'Sri Srinivasa Traders': 'SRI SRINIVASA TRADERS',
    'Daaji agencies': 'DAAJI AGENCIES', 'Sri Rama Anjaneya RI': 'SRI RAMANJANEYA AGRO INDUSTRIES', 'Sri Ramanjaneya Agro Ind': 'SRI RAMANJANEYA AGRO INDUSTRIES', 'Hanuman RI Medepalli': 'HANUMAN RICE INDUSTRIES, MEDEPALLI' };
  const ORDER = ['DHANALAKSHMI AGENCIES, VIJAYAWADA', 'DHANYALAKSHMI AGENCIES, VIJAYAWADA', 'SRI LAKSHMI AGENCIES, VISSANNAPET', 'VAIBHAVA LAKSHMI POULTRY – BAYYANAGUDEM', 'VAIBHAVA LAKSHMI POULTRY – CHITTIALA', 'SRI SRINIVASA TRADERS', 'SRI RAMANJANEYA AGRO INDUSTRIES', 'HANUMAN RICE INDUSTRIES, MEDEPALLI'];
  const secOf = (detail) => { const [k, to] = HTC.splitDet(detail); if (!k && to) return 'DIRECT SALES'; return k ? (SEC[k] || k.toUpperCase()) : 'OTHER ENTRIES'; };
  const inr = (v) => { const s = Math.abs(v).toFixed(2); let [i, d] = s.split('.'); if (i.length > 3) { const h = i.slice(-3); let r = i.slice(0, -3); const p = []; while (r.length > 2) { p.unshift(r.slice(-2)); r = r.slice(0, -2); } if (r) p.unshift(r); i = p.join(',') + ',' + h; } return i + '.' + d; };
  const ones = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' '), tens = '_ _ Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');
  const w2 = (n) => n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
  const w3 = (n) => { const s = []; if (n >= 100) { s.push(ones[Math.floor(n / 100)] + ' Hundred'); n %= 100; } if (n) s.push(w2(n)); return s.join(' '); };
  const words = (v, paise = 0) => { let n = Math.round(Math.abs(v)); const o = []; for (const [dv, nm] of [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand']]) if (n >= dv) { const q = Math.floor(n / dv); o.push((q < 100 ? w2(q) : w3(q)) + ' ' + nm); n %= dv; } if (n) o.push(w3(n)); return 'Rupees ' + (o.join(' ') || (paise ? 'Zero' : '')) + (paise ? ` and ${w2(paise)} Paise` : '') + ' Only'; };
  const veh = (v) => { const m = String(v || '').match(/^([A-Z]{2})(\d{2})([A-Z]+)(\d+)$/); return m ? m.slice(1).join(' ') : (v || ''); };
  const qty = (e) => e.qty ? (e.unit === 'bags' ? `${Math.round(e.qty).toLocaleString('en-IN')} bags` : `${(e.qty / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Qtl`) : '';
  const rate = (e) => e.rate ? Number(e.rate).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
  const bs = (b) => Math.abs(b) > 0.5 ? `${inr(b)} ${b > 0 ? 'Dr' : 'Cr'}` : 'Nil';
  const CSS = `.stp{width:718px;height:1039px;overflow:hidden;background:#fff;font-family:Arial,'Liberation Sans',sans-serif;font-size:9.5pt;color:#1c1c1c;box-sizing:border-box;line-height:1.25}
.stp *{box-sizing:border-box;min-width:0}.stp .g{color:#560e19}.stp .stop{display:flex;justify-content:space-between;font-size:8pt;font-weight:bold;color:#560e19;margin-bottom:3px}
.stp .box{border:1.2px solid #560e19}.stp .head{display:flex;align-items:center;padding:8px 12px;border-bottom:1.2px solid #560e19}.stp .head img{width:74px}.stp .head .t{flex:1;text-align:center;padding-right:74px}
.stp .head h1{margin:0;font-size:22pt;letter-spacing:1px;color:#560e19;line-height:1.1}.stp .head .a{font-weight:bold;color:#560e19;font-size:10pt;margin-top:3px}.stp .head .p{font-style:italic;color:#560e19;margin-top:3px}
.stp .title{text-align:center;background:#560e19;color:#fff;font-weight:bold;font-size:12pt;padding:5px;letter-spacing:1.5px}.stp .info{display:flex;border-bottom:1.2px solid #560e19}.stp .info>div{flex:1;padding:7px 12px;line-height:1.55}
.stp .info>div+div{border-left:1.2px solid #560e19}.stp .lbl{color:#555;display:inline-block;width:112px;white-space:nowrap}.stp table{width:100%;border-collapse:collapse;table-layout:fixed}
.stp th{background:#fbf3e2;color:#560e19;font-size:7.9pt;padding:5px 3px;line-height:1.2;vertical-align:bottom;border-bottom:1.2px solid #560e19;border-right:1px solid #d9c3a5;text-align:left}.stp td{padding:5px 3px;border-bottom:1px solid #eee3d3;border-right:1px solid #eee3d3;font-size:8.6pt;vertical-align:top;overflow-wrap:anywhere}
.stp th:last-child,.stp td:last-child{border-right:none}.stp .c{text-align:center}.stp .vc{text-align:center;white-space:nowrap}.stp .r{text-align:right;white-space:nowrap}
.stp tr.tot td{font-weight:bold;background:#fdf8ef;border-top:1.2px solid #560e19;border-bottom:1.2px solid #560e19}.stp tr.gt td{font-weight:bold;background:#fbf3e2;font-size:9.5pt;border-top:1.2px solid #560e19}
.stp .sec{background:#fbf3e2;color:#560e19;font-weight:bold;font-size:10pt;padding:5px 12px;border-top:1.2px solid #560e19;border-bottom:1.2px solid #560e19;display:flex;justify-content:space-between}.stp .sec span{font-weight:normal;font-size:9pt}
.stp .fban{background:#560e19;color:#fff;padding:7px 12px;display:flex;justify-content:space-between;align-items:baseline;border-top:1.2px solid #560e19}.stp .fban b{font-size:12.5pt;letter-spacing:1px}.stp .fban span{font-size:8.6pt;opacity:.9}
.stp .bal{display:flex;border-bottom:1.2px solid #560e19}.stp .bal>div{padding:9px 12px}.stp .bal .kk{flex:1}.stp .bal .vv{font-size:15pt;font-weight:bold;color:#560e19;text-align:center;min-width:230px;border-left:1.2px solid #560e19}
.stp .words{padding:6px 12px;border-bottom:1.2px solid #560e19}.stp .foot{display:flex}.stp .foot>div{flex:1;padding:8px 12px;min-height:${'${FOOT}'}px}.stp .foot>div+div{border-left:1.2px solid #560e19;text-align:center;position:relative}
.stp .sig{position:absolute;bottom:8px;left:0;right:0;color:#560e19}.stp .note{font-size:8pt;color:#555;line-height:1.5}.stp .small{font-size:7.5pt;color:#777;text-align:center;margin-top:5px}.stp .kv{display:flex}.stp .kv span:first-child{width:62px}.stp .kv span:nth-child(2){width:12px}`;
  const TH = `<thead><tr><th style="width:4%">No.</th><th style="width:9.6%">Date</th><th>Particulars</th><th style="width:11%">Vehicle No.</th><th style="width:9.6%" class=r>Qty</th><th style="width:8%" class=r>Rate</th><th style="width:11.5%" class=r>Credit / Jama<br>(₹)</th><th style="width:11.5%" class=r>Debit / Karchu<br>(₹)</th><th style="width:13%" class=r>Balance (₹)</th></tr></thead>`;
  // Every PDF carries Anjana's name (Saketh, 23-12-2026). With HTC.oneFirm there is one section and no split by
  // firm; a note says the GSTIN applies from HTC.GST_FROM, because older entries are from before it. Without it, entries are sectioned by firm (HTC.firmOf).
  const LH = () => `<div class=stop><span>GSTIN: ${HTC.ANJANA_GSTIN}</span><span>Cell : 81067 77006 · info@anjanagroups.com</span></div><div class="box">
 <div class=head><img src="${LOGO}"><div class=t><h1>ANJANA TRADING COMPANY</h1><div class=a>Karaigudem, VM Banjar, Khammam District, Telangana – 507302</div><div class=p>anjanagroups.com</div></div></div>`;
  const ONE = HTC.oneFirm, FROM = HTC.ANJANA_FROM, SIGN = 'ANJANA TRADING COMPANY';
  // [HTC.firmOf key, heading, name, dates]
  const FIRMS = ONE ? [['H', 'ANJANA TRADING COMPANY', 'Anjana Trading Company', '']]
    : [['H', 'HANUMAN TRADERS', 'Hanuman Traders', 'old books'], ['A', 'ANJANA TRADING COMPANY', 'Anjana Trading Company', `from ${FROM}`]];
  const REGNOTE = `Our GSTIN ${HTC.ANJANA_GSTIN} is valid from ${HTC.GST_FROM}. Entries before that date are from before this registration.`;
  const FIRMNOTE = ONE ? REGNOTE
    : `Hanuman Traders is our old books. Anjana Trading Company, GSTIN ${HTC.ANJANA_GSTIN}, does our business from ${FROM}.`;
  // Section heading: "SECTION 1 – HANUMAN TRADERS" when there are two sections, or just the firm's name when there is one.
  const secName = (no, NM, two) => two ? `SECTION ${no} – ${NM}` : NM;
  function header(esc, TODAY, title, party, addr, folio, period, closing) {
    return `${LH()}
 <div class=title>${title}</div><div class=info><div><b class=g>Party Account:</b><br><b style="font-size:11pt">${esc(party)}</b><br>${esc(addr)}<br><span class=lbl>Our Ledger Folio</span>: ${esc(folio)}</div>
 <div><span class=lbl>Statement Date</span>: <b>${esc(TODAY)}</b><br><span class=lbl>Period</span>: <b>${esc(period)}</b><br><span class=lbl>Closing Balance</span>: <b>₹ ${closing}</b></div></div>`;
  }
  // One firm asked for: say which, so nobody takes it for the whole account.
  const onlyNote = (f) => { const F = FIRMS.find(([k]) => k === f); return `This statement has only the ${F[2]} entries${f === 'A' ? ` (from ${FROM}, GSTIN ${HTC.ANJANA_GSTIN})` : ''}.`; };
  function ending(esc, label, bal, only = '', note = FIRMNOTE) {
    return `<div class=bal><div class=kk><b>${esc(label)}</b></div><div class=vv>₹ ${inr(bal)}</div></div><div class=words><b>Amount in words:</b> ${words(bal)}</div>
 <div class=foot><div class=note><b class=g>Please note</b><br>${only ? `1. ${onlyNote(only)}<br>2. ` : note ? `1. ${note}<br>2. ` : ''}Any difference may be informed to us within 7 days; otherwise the balance will be treated as confirmed.</div>
 <div>for <b class=g>${SIGN}</b><div class=sig>Authorised Signatory</div></div></div>`;
  }
  // blocks: {t:'row', h:html} rows go in a table; {t:'div', h:html, keep:true} plain blocks
  function paginate(host, headHtml, blocks, endHtml, th = TH, note = 'This is a computer generated statement.') {
    const pages = []; let page, box, tbody;
    const newPage = (first) => {
      page = document.createElement('div'); page.className = 'stp'; host.appendChild(page); pages.push(page);
      page.innerHTML = first ? headHtml + '</div>' : '<div class="box"></div>';
      box = page.querySelector('.box'); tbody = null;
    };
    const fits = () => page.scrollHeight <= page.clientHeight;
    const table = () => { const t = document.createElement('table'); t.innerHTML = th + '<tbody></tbody>'; box.appendChild(t); tbody = t.querySelector('tbody'); };
    newPage(true);
    for (const b of blocks) {
      if (b.t === 'page') { if (box.children.length > (pages.length === 1 ? 4 : 0)) newPage(false); tbody = null; continue; }
      if (b.t === 'row') {
        if (!tbody) table();
        tbody.insertAdjacentHTML('beforeend', b.h); const tr = tbody.lastElementChild;
        if (!fits()) { tr.remove(); if (!tbody.children.length) tbody.parentElement.remove(); newPage(false); table(); tbody.insertAdjacentHTML('beforeend', b.h); }
      } else {
        tbody = null; const d = document.createElement('div'); d.innerHTML = b.h; const nodes = [...d.childNodes]; nodes.forEach((x) => box.appendChild(x));
        if (!fits()) { nodes.forEach((x) => x.remove()); newPage(false); nodes.forEach((x) => box.appendChild(x)); }
        if (b.newTable) tbody = null;
      }
    }
    const e = document.createElement('div'); e.innerHTML = endHtml; box.appendChild(e);
    const small = document.createElement('div'); small.className = 'small'; small.textContent = note; page.appendChild(small);
    if (!fits()) { e.remove(); small.remove(); newPage(false); box.appendChild(e); page.appendChild(small); }
    return pages;
  }
  const newPdf = () => new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  async function addPages(pdf, pages, first, quality) {
    for (let i = 0; i < pages.length; i++) {
      const c = await window.html2canvas(pages[i], { scale: 2, backgroundColor: '#ffffff', logging: false });
      if (i || !first) pdf.addPage();
      pdf.addImage(c.toDataURL('image/jpeg', quality), 'JPEG', 10, 11, 190, 190 * c.height / c.width);
      c.width = c.height = 0; // a phone runs out of memory if every page's picture is kept
    }
  }
  async function render(pages) { const pdf = newPdf(); await addPages(pdf, pages, true, 0.92); return pdf.output('blob'); }
  // Sub-party (section) of one ledger row of a broker account, same as in the party-wise statement.
  function secKey(acc, D, e) {
    if (!e.load) return secOf(e.section);
    const L = D.loads[String(e.load)] || {}; const ls = (e.jama ? L.purchases : L.sales) || [];
    const line = ls.find((l) => l.acc === acc && (l.detail || '') && e.part.includes(l.detail)) || ls.find((l) => l.acc === acc && !l.detail) || ls.find((l) => l.acc === acc) || {};
    return secOf(line.detail);
  }
  const fixedAddr = (acc) => ADDR[acc] || '';
  const isBroker = (acc, D) => { const A = Object.values(D.accounts).find((a) => a.name === acc) || {}; return A.broker === true || HTC.n(A.brokerage) > 0; };
  const secOrder = (a, b) => { const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b); };
  // A rice mill: we buy from them and never sell to them. Their statement is one running account, not split by firm, because they come to us for
  // all their payment (Saketh, 2 Jan 2027).
  const isMill = (acc, D) => { const has = (k) => Object.values(D.loads).some((L) => !L.removed && (L[k] || []).some((x) => x.acc === acc)); return !isBroker(acc, D) && has('purchases') && !has('sales'); };
  function build(acc, D, esc, today, firm = '') { // firm: 'A' or 'H' for that firm's entries only, with a line on the page that says so
    const x = HTC.ofFirm(HTC.ledgers(D), firm)[acc], only = firm && !ONE ? firm : ''; const A = Object.values(D.accounts).find((a) => a.name === acc) || {};
    const broker = A.broker === true || HTC.n(A.brokerage) > 0, folio = A.folio || '–';
    let addr = ADDR[acc] || A.address || '', pname = NAME[acc] || acc;
    if (!ADDR[acc] && !A.address) { const m = pname.match(/^(.*?)\s+(KLR|TLD|Medepalli|Kallur|Tallada|Wyra|Narsapuram|Bhimavaram|Sujathanagar|\(TPG\))$/);
      if (m) { const P = { KLR: 'KALLUR, Khammam Dt., Telangana', TLD: 'TALLADA, Khammam Dt., Telangana', Medepalli: 'MEDEPALLI, Khammam Dt., Telangana', Kallur: 'KALLUR, Khammam Dt., Telangana', Tallada: 'TALLADA, Khammam Dt., Telangana' }; addr = P[m[2]] || m[2].replace(/[()]/g, '').toUpperCase(); pname = m[1]; } }
    const party = pname.replace(/\bRI\b/, 'Rice Industries').toUpperCase();
    const rows = x.rows, period = rows.length ? `${rows[0].date} to ${rows[rows.length - 1].date}` : '';
    const nice = party.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
    const mill = !ONE && !only && isMill(acc, D), both = !mill && new Set(rows.map((e) => e.firm)).size > 1 ? ' (both firms)' : only ? ` (${FIRMS.find(([k]) => k === only)[2]})` : '';
    const label = x.side === 'Dr' ? `Total balance receivable from ${nice}${both}` : x.side === 'Cr' ? `Total balance payable to ${nice}${both}` : 'Account settled – Nil balance';
    const tr = (i, e, part, bal, tag = '') => `<tr><td class=c>${i}</td><td>${esc(e.date)}</td><td>${esc(part)}${tag}${e.extraTxt ? `<br><span style="color:#777">${esc(e.extraTxt)}</span>` : ''}</td><td class=vc>${esc(veh(e.lorry))}</td><td class=r>${qty(e)}</td><td class=r>${rate(e)}</td><td class=r>${e.jama ? inr(e.jama) : ''}</td><td class=r>${e.karchu ? inr(e.karchu) : ''}</td><td class=r>${bs(bal)}</td></tr>`;
    const signed = x.karchu - x.jama;
    if (mill) {
      let bal = 0; const blocks = rows.map((e, i) => { bal += e.karchu - e.jama; return { t: 'row', h: tr(i + 1, e, e.part, bal) }; });
      blocks.push({ t: 'row', h: `<tr class=tot><td></td><td colspan=5 class=r>Closing balance</td><td class=r>${inr(x.jama)}</td><td class=r>${inr(x.karchu)}</td><td class=r>${bs(signed)}</td></tr>` });
      return { title: 'STATEMENT OF ACCOUNT', head: header(esc, today, 'STATEMENT OF ACCOUNT', party, addr, folio, period, bs(signed)), blocks, end: ending(esc, label, x.balance, '', REGNOTE) };
    }
    if (!broker) {
      // Two separate sections, one per firm, each on its own page with its OWN running balance, so the party's
      // accounts staff can post each into their Hanuman Traders and Anjana Trading Company accounts. Combined total at the end.
      const blocks = [], fsum = [];
      const secs = FIRMS.map((F) => ({ F, fr: rows.filter((e) => e.firm === F[0]) })).filter((s) => s.fr.length);
      for (const { F: [f, NM, nm, when], fr } of secs) {
        if (fsum.length) blocks.push({ t: 'page' });
        blocks.push({ t: 'div', h: `<div class=fban><b>${secName(fsum.length + 1, NM, secs.length > 1)}</b><span>${ONE ? '' : `${when} · `}${fr.length} entr${fr.length === 1 ? 'y' : 'ies'}</span></div>`, newTable: true });
        let bal = 0, fj = 0, fk = 0;
        fr.forEach((e, i) => { bal += e.karchu - e.jama; fj += e.jama; fk += e.karchu; blocks.push({ t: 'row', h: tr(i + 1, e, e.part.replace(' sold – ', ' sold to '), bal) }); });
        blocks.push({ t: 'row', h: `<tr class=tot><td></td><td colspan=5 class=r>Closing balance – ${nm}</td><td class=r>${inr(fj)}</td><td class=r>${inr(fk)}</td><td class=r>${bs(fk - fj)}</td></tr>` });
        fsum.push([nm, when, fj, fk, fk - fj]);
      }
      if (fsum.length > 1) {
        blocks.push({ t: 'div', h: `<div class=sec>COMBINED SUMMARY – BOTH FIRMS</div><table><thead><tr><th style="width:5%" class=c>No.</th><th>Books of</th><th style="width:16%" class=r>Credit / Jama<br>(₹)</th><th style="width:16%" class=r>Debit / Karchu<br>(₹)</th><th style="width:19%" class=r>Balance (₹)</th></tr></thead><tbody>${fsum.map((r, i) => `<tr><td class=c>${i + 1}</td><td><b>${r[0]}</b> <span style="color:#777">(${r[1]})</span></td><td class=r>${inr(r[2])}</td><td class=r>${inr(r[3])}</td><td class=r>${bs(r[4])}</td></tr>`).join('')}<tr class=gt><td></td><td>Total – both firms</td><td class=r>${inr(x.jama)}</td><td class=r>${inr(x.karchu)}</td><td class=r>${bs(signed)}</td></tr></tbody></table>` });
      }
      return { title: 'STATEMENT OF ACCOUNT', head: header(esc, today, 'STATEMENT OF ACCOUNT', party, addr, folio, period, bs(signed)), blocks, end: ending(esc, label, x.balance, only) };
    }
    // broker: one section per party behind the broker
    const S = new Map();
    for (const e of rows) {
      let key = secKey(acc, D, e), part;
      if (e.load) { const L = D.loads[String(e.load)]; const line = (e.jama ? L.purchases : L.sales).find((l) => l.acc === acc && (l.detail || '') && e.part.includes(l.detail)) || (e.jama ? L.purchases : L.sales).find((l) => l.acc === acc) || {}; const mill = HTC.splitDet(line.detail)[1]; part = `${L.item} ${e.jama ? 'purchased' : 'sold'}${mill ? ' to ' + mill : ''} – ${e.jama ? 'Jama' : 'Karchu'}`; }
      else { part = /^Received \(mill/.test(e.part) ? 'Received (mill a/c) – Jama' : /^Paid \(mill/.test(e.part) ? 'Paid – Karchu' : /^QC papers/.test(e.part) ? 'QC papers, ADs, gunnies, passing, patta, QC – Karchu' : e.part; }
      if (!S.has(key)) S.set(key, []); S.get(key).push({ e, part });
    }
    const keys = [...S.keys()].sort(secOrder);
    // Two separate sections, one per firm (each on its own page): inside each, one sub-section per party behind the broker.
    const blocks = [], fsum = []; let G = 0;
    const nm2 = (k) => esc(k.replace(/\b([A-Z])([A-Z]+)/g, (m, a, b) => a + b.toLowerCase()).replace(/\bMs\b/, 'MS'));
    const sumTable = (title, list, totLabel, tot) => `<div class=sec>${title}</div><table><thead><tr><th style="width:6%">No.</th><th>Party</th><th style="width:12%" class=c>Vehicles</th><th style="width:30%" class=r><span style="font-weight:normal;font-size:7.8pt">Cr = Jama &nbsp;·&nbsp; Dr = Karchu</span><br>Balance (₹)</th></tr></thead><tbody>${list.map((s, i) => `<tr><td class=c>${i + 1}</td><td>${s[3] || esc(s[0])}</td><td class=c>${s[1]}</td><td class=r>${bs(s[2])}</td></tr>`).join('')}<tr class=gt><td></td><td>${totLabel}</td><td class=c>${list.reduce((a, s) => a + s[1], 0)}</td><td class=r>${bs(tot)}</td></tr></tbody></table>`;
    const ofFirm = (k, f) => S.get(k).filter((r) => r.e.firm === f);
    const secs = FIRMS.map((F) => ({ F, fk: keys.filter((k) => ofFirm(k, F[0]).length) })).filter((s) => s.fk.length);
    for (const { F: [f, NM, nm, when], fk } of secs) {
      if (fsum.length) blocks.push({ t: 'page' });
      const nE = fk.reduce((t, k) => t + S.get(k).filter((r) => r.e.firm === f).length, 0);
      blocks.push({ t: 'div', h: `<div class=fban><b>${secName(fsum.length + 1, NM, secs.length > 1)}</b><span>${ONE ? '' : `${when} · `}${nE} entr${nE === 1 ? 'y' : 'ies'}</span></div>`, newTable: true });
      const summ = []; let FG = 0;
      fk.forEach((k, si) => {
        const L = ofFirm(k, f), nv = L.filter((r) => r.e.lorry).length; let bal = 0;
        blocks.push({ t: 'div', h: `<div class=sec>${si + 1}. ${esc(k)}<span>${nv} vehicle${nv === 1 ? '' : 's'}</span></div>` });
        L.forEach((r, i) => { bal += r.e.karchu - r.e.jama; blocks.push({ t: 'row', h: tr(i + 1, r.e, r.part, bal) }); });
        blocks.push({ t: 'row', h: `<tr class=tot><td></td><td colspan=5 class=r>Total – ${nm2(k)}</td><td></td><td></td><td class=r>${bs(bal)}</td></tr>` });
        summ.push([k, nv, bal]); FG += bal;
      });
      blocks.push({ t: 'div', h: sumTable(`${secs.length > 1 ? `SECTION ${fsum.length + 1} ` : ''}SUMMARY – ${NM}, PARTY-WISE`, summ, `Total – ${nm}`, FG) });
      fsum.push([nm, summ.reduce((a, s) => a + s[1], 0), FG, `<b>${nm}</b> <span style="color:#777">(${when})</span>`]); G += FG;
    }
    if (fsum.length > 1) blocks.push({ t: 'div', h: sumTable('COMBINED SUMMARY – BOTH FIRMS', fsum, `${esc(party)} – TOTAL, BOTH FIRMS`, G) });
    return { title: 'STATEMENT OF ACCOUNT – PARTY-WISE', head: header(esc, today, 'STATEMENT OF ACCOUNT – PARTY-WISE', party, addr, folio, period, bs(G)), blocks, end: ending(esc, label, Math.abs(G), only), broker: true };
  }
  // Runs work(host) with a hidden sheet of A4 width on the page, the logo loaded.
  async function onSheet(foot, work) {
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-10000px;top:0;width:718px;z-index:-1';
    const st = document.createElement('style'); st.textContent = CSS.replace('${FOOT}', foot); host.appendChild(st); document.body.appendChild(host);
    try {
      host.insertAdjacentHTML('beforeend', `<div class=stp style="height:auto"><img src="${LOGO}"></div>`);
      await Promise.all([...host.querySelectorAll('img')].map((im) => im.complete || new Promise((r) => { im.onload = im.onerror = r; }))); host.lastElementChild.remove();
      return await work(host);
    } finally { host.remove(); }
  }
  const make = (s) => onSheet(s.broker ? '74' : '100', (host) => render(paginate(host, s.head, s.blocks, s.end, s.th, s.note)));
  const pdf = (acc, D, esc, today, firm) => make(build(acc, D, esc, today, firm));
  // Every party's statement in one file, in the order of list (folio), with an index of folios and page numbers in front.
  // Parties are drawn one at a time and taken away again, so the phone holds one party's pages, not all of them.
  const allPdf = (list, folio, D, esc, today, firm, step) => onSheet('74', async (host) => {
    const pdf = newPdf(), at = []; let pages = 0;
    const clear = () => { for (const p of host.querySelectorAll('.stp')) p.remove(); };
    const index = () => {
      const th = '<thead><tr><th style="width:10%" class=c>Folio</th><th>Party</th><th style="width:22%" class=r>Balance (₹)</th><th style="width:11%" class=c>Page</th></tr></thead>';
      const sum = (s) => list.filter((x) => x.side === s).reduce((t, x) => t + x.balance, 0);
      const head = `<style>.stp td{padding:3.5px 3px}</style>${LH()}<div class=title>ALL LEDGERS – IN FOLIO ORDER</div><div class=info><div><span class=lbl>As on</span>: <b>${esc(today)}</b><br><span class=lbl>Parties</span>: <b>${list.length}</b></div><div><span class=lbl>Entries of</span>: <b>${firm ? FIRMS.find(([k]) => k === firm)[2] : ONE ? 'Anjana Trading Company' : 'Hanuman Traders and Anjana'}</b><br><span class=lbl>Parties owe us</span>: <b>₹ ${inr(sum('Dr'))} Dr</b><br><span class=lbl>We owe parties</span>: <b>₹ ${inr(sum('Cr'))} Cr</b></div></div>`;
      const blocks = list.map((x, i) => ({ t: 'row', h: `<tr><td class=c>${esc(folio[x.acc] || '–')}</td><td>${esc(x.acc)}</td><td class=r>${x.side === 'Nil' ? 'Nil' : inr(x.balance) + ' ' + x.side}</td><td class=c>${at[i] || ''}</td></tr>` }));
      return paginate(host, head, blocks, '', th, 'Prepared from our books. Computer generated.');
    };
    const front = index().length; clear(); // how many pages the index takes, so the page numbers in it are right
    for (let i = 0; i < list.length; i++) {
      step(i + 1); await new Promise((r) => setTimeout(r)); // lets the screen show the progress
      const s = build(list[i].acc, D, esc, today, firm), P = paginate(host, s.head, s.blocks, s.end);
      at[i] = front + pages + 1; P.forEach((p, k) => { p.querySelector('.small')?.remove(); p.insertAdjacentHTML('beforeend', `<div class=small style="position:absolute;bottom:0;left:0;right:0">Folio ${esc(folio[list[i].acc] || '–')} · ${esc(list[i].acc)} · page ${at[i] + k}</div>`); p.style.position = 'relative'; });
      await addPages(pdf, P, !pages, 0.85); pages += P.length; clear();
    }
    const I = index(); await addPages(pdf, I, false, 0.85);
    for (let i = 0; i < I.length; i++) pdf.movePage(pages + 1 + i, 1 + i);
    return pdf.output('blob');
  });
  // All-parties balance summary. list = ledgers shown on the Parties tab ({acc, jama, karchu, balance, side}).
  function summary(list, folio, esc, today, view, firm = '') {
    const one = ONE || !!firm; // one balance column
    // Balance split by firm (Hanuman Traders, Anjana Trading Company), then the total. One balance column when HTC.oneFirm.
    const th = `<thead><tr><th style="width:6%" class=c>No.</th><th style="width:7%" class=c>Folio</th><th>Party</th>${one ? '' : '<th style="width:18%" class=r>Hanuman Traders<br>balance (₹)</th><th style="width:18%" class=r>Anjana Trading Co.<br>balance (₹)</th>'}<th style="width:${one ? 24 : 18}%" class=r>${one ? 'Balance' : 'Total balance'}<br>(₹)</th></tr></thead>`;
    const fbal = (x) => { const o = { H: 0, A: 0 }; for (const e of x.rows || []) o[e.firm] += e.karchu - e.jama; return o; };
    const FB = list.map(fbal), tH = FB.reduce((a, o) => a + o.H, 0), tA = FB.reduce((a, o) => a + o.A, 0);
    const dr = list.filter((x) => x.side === 'Dr'), cr = list.filter((x) => x.side === 'Cr');
    const sDr = dr.reduce((a, x) => a + x.balance, 0), sCr = cr.reduce((a, x) => a + x.balance, 0), net = sDr - sCr;
    const head = `<style>.stp td{padding:3.5px 3px}</style>${LH()}
 <div class=title>PARTY BALANCES – SUMMARY</div><div class=info><div><span class=lbl>Showing</span>: <b>${esc(view)}</b><br><span class=lbl>Parties</span>: <b>${list.length}</b><br><span class=lbl>As on</span>: <b>${esc(today)}</b></div>
 <div><span class=lbl style="width:150px">Parties owe us (Karchu)</span>: <b>₹ ${inr(sDr)}</b> <span style="color:#555">(${dr.length})</span><br><span class=lbl style="width:150px">We owe parties (Jama)</span>: <b>₹ ${inr(sCr)}</b> <span style="color:#555">(${cr.length})</span><br><span class=lbl style="width:150px">Net balance</span>: <b>₹ ${bs(net)}</b>${one ? '' : `<br><span class=lbl style="width:150px">Net – Hanuman Traders</span>: <b>₹ ${bs(tH)}</b><br><span class=lbl style="width:150px">Net – Anjana</span>: <b>₹ ${bs(tA)}</b>`}</div></div></div>`;
    const fb = (o, f) => (list.length && Math.abs(o[f]) > 0.5) ? bs(o[f]) : '–';
    const blocks = list.map((x, i) => ({ t: 'row', h: `<tr><td class=c>${i + 1}</td><td class=c>${esc(folio[x.acc] || '')}</td><td>${esc(x.acc)}</td>${one ? '' : `<td class=r>${fb(FB[i], 'H')}</td><td class=r>${fb(FB[i], 'A')}</td>`}<td class=r><b>${x.side === 'Nil' ? 'Nil' : inr(x.balance) + ' ' + x.side}</b></td></tr>` }));
    blocks.push({ t: 'row', h: `<tr class=gt><td></td><td></td><td class=r>Total (net)</td>${one ? '' : `<td class=r>${bs(tH)}</td><td class=r>${bs(tA)}</td>`}<td class=r>${bs(net)}</td></tr>` });
    const end = '';
    return { head, blocks, end, th, note: `Prepared from our books${ONE ? '' : ` (Hanuman Traders: old books; Anjana Trading Company: from ${FROM})`}. Computer generated.` };
  }
  const summaryPdf = (list, folio, esc, today, view, firm) => make(summary(list, folio, esc, today, view, firm));
  // Purchase bills: shared top part (letterhead + title + info box). Box stays open for paginate.
  const q2 = (v) => (Math.round(v * 100) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const lh = () => LH();
  // One party: what we bought, which bills came, how much bill is still needed (to send to the rice mill).
  // P = partyBills(acc) from the app: {buys, bills, bq, ba, gq, ga, dq, da, ok}
  function billReq(acc, P, D, esc, today) {
    const A = Object.values(D.accounts).find((a) => a.name === acc) || {};
    const party = (NAME[acc] || acc).replace(/\bRI\b/, 'Rice Industries').toUpperCase();
    const more = P.dq < 0 || P.da < 0;
    const th = `<thead><tr><th style="width:5%" class=c>No.</th><th style="width:11%">Date</th><th>Particulars</th><th style="width:13%" class=vc>Vehicle No.</th><th style="width:11%" class=r>Qty (Qtl)</th><th style="width:9%" class=r>Rate</th><th style="width:15%" class=r>Amount (₹)</th></tr></thead>`;
    const bills = [...P.bills].sort((a, b) => HTC.dkey(a[1].date).localeCompare(HTC.dkey(b[1].date)));
    const need = P.ok ? 'All bills received' : more ? `Excess billed: ${q2(Math.abs(P.dq))} Qtl · ₹ ${inr(Math.abs(P.da))}` : `${q2(P.dq)} Qtl · ₹ ${inr(P.da)}`;
    const head = lh() + `<div class=title>PURCHASE BILLS – STATEMENT</div><div class=info><div><b class=g>Party:</b><br><b style="font-size:11pt">${esc(party)}</b><br>${esc(A.address || ADDR[acc] || '')}${A.folio ? `<br><span class=lbl>Our Ledger Folio</span>: ${esc(A.folio)}` : ''}</div>
 <div><span class=lbl>Date</span>: <b>${esc(today)}</b><br><span class=lbl>Purchases</span>: <b>${P.buys.length} lines</b><br><span class=lbl>Bills we have</span>: <b>${P.bills.length ? 'No. ' + bills.map(([, b]) => esc(b.no)).join(', ') : 'None yet'}</b><br><span class=lbl>${more ? 'Difference' : 'Bills still needed'}</span>: <b>${need}</b></div></div>`;
    const buys = [...P.buys].sort((a, b) => HTC.dkey(a.date).localeCompare(HTC.dkey(b.date)) || HTC.n(a.load) - HTC.n(b.load));
    // Mills must bill each firm separately, so purchases and bills are sectioned by firm (HTC.firmOf).
    const blocks = [], sum = [];
    let si = 0;
    const twoFirms = new Set(buys.map((p) => p.firm).concat(bills.map(([, b]) => b.firm))).size > 1;
    for (const [f, NM, nm, when] of FIRMS) {
      const fb = buys.filter((p) => p.firm === f), fg = bills.filter(([, b]) => b.firm === f);
      if (!fb.length && !fg.length) continue;
      if (si) blocks.push({ t: 'page' });
      const L = String.fromCharCode(65 + si++);
      const bq = fb.reduce((t, p) => t + HTC.n(p.kg) / 100, 0), ba = fb.reduce((t, p) => t + HTC.lineValue(p), 0);
      const gq = fg.reduce((t, [, b]) => t + HTC.n(b.qtl), 0), ga = fg.reduce((t, [, b]) => t + HTC.n(b.amount), 0);
      blocks.push({ t: 'div', h: `<div class=fban><b>${secName(L, NM, twoFirms)}</b><span>${ONE ? '' : `${when} · `}bills in this name</span></div>`, newTable: true });
      blocks.push({ t: 'row', h: `<tr><td></td><td colspan=6><b>Our purchases from you</b></td></tr>` });
      fb.forEach((p, i) => blocks.push({ t: 'row', h: `<tr><td class=c>${i + 1}</td><td>${esc(p.date)}</td><td>${esc(p.item || '')}${p.mill ? `<br><span style="color:#777">${esc(p.mill)}</span>` : ''}${HTC.extraTxt(p, true) ? `<br><span style="color:#777">${esc(HTC.extraTxt(p, true))}</span>` : ''}</td><td class=vc>${esc(veh(p.lorry))}</td><td class=r>${q2(HTC.n(p.kg) / 100)}</td><td class=r>${p.rate ? rate(p) : ''}</td><td class=r>${inr(HTC.lineValue(p))}</td></tr>` }));
      blocks.push({ t: 'row', h: `<tr class=tot><td></td><td colspan=3 class=r>Total purchases – ${nm}</td><td class=r>${q2(bq)}</td><td></td><td class=r>${inr(ba)}</td></tr>` });
      blocks.push({ t: 'row', h: `<tr><td></td><td colspan=6><b>Bills we have from you</b></td></tr>` });
      if (!fg.length) blocks.push({ t: 'row', h: `<tr><td></td><td colspan=6 style="color:#777">No bills received yet.</td></tr>` });
      fg.forEach(([, b], i) => blocks.push({ t: 'row', h: `<tr><td class=c>${i + 1}</td><td>${esc(b.date)}</td><td>Bill No. ${esc(b.no)}</td><td class=vc>${esc(veh(b.vehicle))}</td><td class=r>${q2(HTC.n(b.qtl))}</td><td class=r>${b.rate ? rate(b) : ''}</td><td class=r>${HTC.n(b.amount) ? inr(b.amount) : ''}</td></tr>` }));
      if (fg.length) blocks.push({ t: 'row', h: `<tr class=tot><td></td><td colspan=3 class=r>Total bills received – ${nm}</td><td class=r>${q2(gq)}</td><td></td><td class=r>${inr(ga)}</td></tr>` });
      sum.push([nm, bq, ba, gq, ga]);
    }
    const r = (l, q, a, cls = '') => `<tr class="${cls}"><td colspan=4 class=r>${l}</td><td class=r>${q}</td><td></td><td class=r>${a}</td></tr>`;
    blocks.push({ t: 'div', h: `<div class=sec>${ONE ? '' : `${String.fromCharCode(65 + si)}. `}SUMMARY – BILLS STILL NEEDED${ONE ? '' : ', FIRM-WISE'}</div>`, newTable: true });
    for (const [nm, bq, ba, gq, ga] of sum) {
      const dq = Math.round((bq - gq) * 100) / 100, da = Math.round(ba - ga), ok = !dq && !da;
      blocks.push({ t: 'row', h: r(`${nm}: purchases`, q2(bq), inr(ba)) });
      blocks.push({ t: 'row', h: r(`${nm}: bills we have`, q2(gq), inr(ga)) });
      blocks.push({ t: 'row', h: r(ok ? `${nm}: all bills received` : dq < 0 || da < 0 ? `${nm}: excess billed` : `${nm}: bills still needed`, q2(Math.abs(dq)), inr(Math.abs(da)), 'gt') });
    }
    const end = `<div class=foot><div class=note><b class=g>Please note</b><br>${P.ok ? 'All purchase bills are received. Thank you.' : more ? 'The bills received are more than our purchases. Kindly check.' : 'We have the bills listed above. Kindly send purchase bills for the balance quantity and amount still needed' + (ONE ? '.' : ' in the right firm\'s name.')}<br>${ONE ? `Bills should be in the name of Anjana Trading Company. Use GSTIN ${HTC.ANJANA_GSTIN} only for purchases from ${HTC.GST_FROM}.` : `Bills should be in the name of the firm shown on each section. Anjana Trading Company's GSTIN is ${HTC.ANJANA_GSTIN}, only for purchases from ${HTC.GST_FROM}.`}</div>
 <div>for <b class=g>${SIGN}</b><div class=sig>Authorised Signatory</div></div></div>`;
    return { head, blocks, end, th, note: 'This is a computer generated statement.', broker: true };
  }
  const billReqPdf = (acc, P, D, esc, today) => make(billReq(acc, P, D, esc, today));
  // All parties: which party still has to send bills and how much (for the family).
  // rows = [{a, P}] as shown on the Bills tab.
  function billsDue(rows, esc, today, view, firm = '') { // firm: 'A' or 'H' for that firm's bills only
    // Mills bill each firm separately, so the list has a section per firm (one section when HTC.oneFirm).
    const fP = (P, f) => {
      const buys = P.buys.filter((p) => p.firm === f), bills = P.bills.filter(([, b]) => b.firm === f);
      const bq = buys.reduce((t, p) => t + HTC.n(p.kg) / 100, 0), ba = buys.reduce((t, p) => t + HTC.lineValue(p), 0);
      const gq = bills.reduce((t, [, b]) => t + HTC.n(b.qtl), 0), ga = bills.reduce((t, [, b]) => t + HTC.n(b.amount), 0);
      const dq = Math.round((bq - gq) * 100) / 100, da = Math.round(ba - ga);
      return { buys, bills, bq, ba, gq, ga, dq, da, ok: buys.length && !dq && !da };
    };
    const one = ONE || !!firm;
    const S = FIRMS.filter(([x]) => !firm || x === firm).map(([f, NM, nm, when]) => {
      const due = rows.map((r) => ({ a: r.a, P: fP(r.P, f) })).filter((r) => r.P.buys.length && !r.P.ok);
      const T = due.reduce((t, { P }) => ({ bq: t.bq + P.bq, ba: t.ba + P.ba, gq: t.gq + P.gq, ga: t.ga + P.ga, dq: t.dq + Math.max(P.dq, 0), da: t.da + Math.max(P.da, 0) }), { bq: 0, ba: 0, gq: 0, ga: 0, dq: 0, da: 0 });
      return { f, NM, nm, when, due, T };
    });
    const T = S.reduce((t, x) => ({ bq: t.bq + x.T.bq, ga: t.ga + x.T.ga, gq: t.gq + x.T.gq, ba: t.ba + x.T.ba, dq: t.dq + x.T.dq, da: t.da + x.T.da }), { bq: 0, ba: 0, gq: 0, ga: 0, dq: 0, da: 0 });
    const nDue = new Set(S.flatMap((x) => x.due.map((r) => r.a))).size;
    const th = `<thead><tr><th style="width:5%" class=c>No.</th><th>Party</th><th style="width:10%" class=r>Bought<br>(Qtl)</th><th style="width:10%" class=r>Billed<br>(Qtl)</th><th style="width:11%" class=r>Bill to come<br>(Qtl)</th><th style="width:15%" class=r>Bought<br>(₹)</th><th style="width:15%" class=r>Bill to come<br>(₹)</th></tr></thead>`;
    const head = `<style>.stp td{padding:4px 3px}</style>` + lh() + `<div class=title>PURCHASE BILLS TO COME – SUMMARY</div><div class=info><div><span class=lbl>Showing</span>: <b>${esc(view)}</b><br><span class=lbl>Parties</span>: <b>${nDue}</b> still to send bills<br><span class=lbl>As on</span>: <b>${esc(today)}</b></div>
 <div>${S.map((x) => `<span class=lbl style="width:150px">To come – ${x.nm.split(' ')[0]}</span>: <b>${q2(x.T.dq)} Qtl · ₹ ${inr(x.T.da)}</b>`).join('<br>')}${one ? '' : `<br><span class=lbl style="width:150px">To come – both firms</span>: <b>${q2(T.dq)} Qtl · ₹ ${inr(T.da)}</b>`}</div></div>`;
    const blocks = [];
    S.forEach((x, si) => {
      if (si) blocks.push({ t: 'page' });
      blocks.push({ t: 'div', h: `<div class=fban><b>${secName(String.fromCharCode(65 + si), x.NM, !one)}</b><span>${one ? '' : `${x.when} · `}bills in this name</span></div>`, newTable: true });
      x.due.forEach(({ a, P }, i) => blocks.push({ t: 'row', h: `<tr><td class=c>${i + 1}</td><td>${esc(a)}${P.bills.length ? `<br><span style="color:#666;font-size:7.6pt">Bills we have: ${P.bills.map(([, b]) => esc(b.no)).join(', ')}</span>` : ''}</td><td class=r>${q2(P.bq)}</td><td class=r>${q2(P.gq)}</td><td class=r><b>${q2(Math.abs(P.dq))}</b>${P.dq < 0 ? ' more' : ''}</td><td class=r>${inr(P.ba)}</td><td class=r><b>${inr(Math.abs(P.da))}</b>${P.da < 0 ? ' more' : ''}</td></tr>` }));
      if (!x.due.length) blocks.push({ t: 'row', h: `<tr><td></td><td colspan=6>All bills received for ${x.nm}.</td></tr>` });
      blocks.push({ t: 'row', h: `<tr class=gt><td></td><td class=r>Total – ${x.nm}</td><td class=r>${q2(x.T.bq)}</td><td class=r>${q2(x.T.gq)}</td><td class=r>${q2(x.T.dq)}</td><td class=r>${inr(x.T.ba)}</td><td class=r>${inr(x.T.da)}</td></tr>` });
    });
    if (!one) blocks.push({ t: 'div', h: `<div class=sec>COMBINED – BOTH FIRMS</div>`, newTable: true });
    if (!one) blocks.push({ t: 'row', h: `<tr class=gt><td></td><td class=r>Total – both firms</td><td class=r>${q2(T.bq)}</td><td class=r>${q2(T.gq)}</td><td class=r>${q2(T.dq)}</td><td class=r>${inr(T.ba)}</td><td class=r>${inr(T.da)}</td></tr>` });
    return { head, blocks, end: '', th, note: 'Bill weights are compared only; they never change the ledgers. Prepared from our books.' };
  }
  // Every party in one table: bought, bills received, bills to come. rows and T as on the "All parties total" page (Anjana only).
  function billTotals(rows, T, esc, today) {
    const th = `<thead><tr><th style="width:5%" class=c>No.</th><th>Party</th><th style="width:9%" class=r>Bought<br>(Qtl)</th><th style="width:14%" class=r>Bought<br>(₹)</th><th style="width:9%" class=r>Billed<br>(Qtl)</th><th style="width:14%" class=r>Billed<br>(₹)</th><th style="width:10%" class=r>To come<br>(Qtl)</th><th style="width:14%" class=r>To come<br>(₹)</th></tr></thead>`;
    const head = `<style>.stp td{padding:4px 3px}</style>` + LH() + `<div class=title>PURCHASE BILLS – ALL PARTIES TOTAL</div><div class=info><div><span class=lbl>Parties</span>: <b>${rows.length}</b><br><span class=lbl>As on</span>: <b>${esc(today)}</b></div><div><span class=lbl>Purchases</span>: <b>₹ ${inr(T.ba)}</b><br><span class=lbl>Bills to come</span>: <b>₹ ${inr(T.da)}</b></div></div>`;
    const more = (v, t) => `<b>${t}</b>${v < 0 ? ' more' : ''}`;
    const blocks = rows.map(({ a, P }, i) => ({ t: 'row', h: `<tr><td class=c>${i + 1}</td><td>${esc(a)}</td><td class=r>${q2(P.bq)}</td><td class=r>${inr(P.ba)}</td><td class=r>${q2(P.gq)}</td><td class=r>${inr(P.ga)}</td><td class=r>${more(P.dq, q2(Math.abs(P.dq)))}</td><td class=r>${more(P.da, inr(Math.abs(P.da)))}</td></tr>` }));
    blocks.push({ t: 'row', h: `<tr class=gt><td></td><td class=r>Total</td><td class=r>${q2(T.bq)}</td><td class=r>${inr(T.ba)}</td><td class=r>${q2(T.gq)}</td><td class=r>${inr(T.ga)}</td><td class=r>${q2(T.dq)}</td><td class=r>${inr(T.da)}</td></tr>` });
    return { head, blocks, end: '', th, note: 'Anjana purchases only. Bill weights are compared only; they never change the ledgers.', broker: true };
  }
  const billTotalsPdf = (rows, T, esc, today) => make(billTotals(rows, T, esc, today));
  const billsDuePdf = (rows, esc, today, view, firm) => make(billsDue(rows, esc, today, view, firm));
  // Vehicles with weights only, never a rate or an amount (Saketh, 2 Jan 2027). E = day book entries (dayEntries in app.js, DS.entries in
  // apps-script/DaySheet.gs). lorry = '' for the lorries of one day; else every trip of that lorry, each entry with its date.
  // The Telegram bot (assistant/) draws the same page from this.
  function vehicles(E, lorry, when, esc) {
    const kg = (v) => Math.round(v).toLocaleString('en-IN') + ' kg', red = (t) => `<span style="color:#b3261e">${t}</span>`, by = new Map();
    for (const e of E) if (e.load) { if (!by.has(e.load)) by.set(e.load, { lorry: e.lorry, item: e.what, date: e.date, Jama: [], Karchu: [] }); by.get(e.load)[e.side].push(e); }
    const T = [...by.values()], sum = (side) => T.reduce((t, x) => t + x[side].reduce((s, e) => s + (Number(e.kg) || 0), 0), 0);
    // A lorry with two mills or two buyers takes one line for each, so every weight stands beside its own name.
    const side = (e) => e ? `<td style="padding-left:10px">${esc([e.acc, e.party].filter(Boolean).join(', '))}${e.to ? '<br>→ ' + esc(e.to) : ''}${e.place ? '<br>' + esc(e.place) : ''}</td><td class=r><b>${Number(e.kg) ? kg(e.kg) : red('pending')}</b></td>` : '<td></td><td></td>';
    const first = (x) => lorry ? esc(x.date) : `<b>${esc(veh(x.lorry)) || red('Lorry no. pending')}</b>`;
    const blocks = T.flatMap((x, i) => Array.from({ length: Math.max(x.Jama.length, x.Karchu.length) }, (_, k) => ({ t: 'row', h: `<tr>${k ? '<td></td><td></td><td></td>' : `<td class=c>${i + 1}</td><td>${first(x)}</td><td>${esc(x.item)}</td>`}${side(x.Jama[k])}${side(x.Karchu[k])}</tr>` })));
    const trips = `${T.length} ${T.length === 1 ? 'trip' : 'trips'}`, loaded = kg(sum('Jama')), delivered = kg(sum('Karchu'));
    blocks.push({ t: 'row', h: T.length ? `<tr class=tot><td></td><td colspan=3 class=r>Total – ${trips}</td><td class=r>${loaded}</td><td></td><td class=r>${delivered}</td></tr>` : '<tr><td colspan=7 class=c>No vehicles on this day.</td></tr>' });
    const head = `${LH()}<div class=title>${lorry ? 'VEHICLE TRIPS' : 'VEHICLES OF THE DAY'}</div><div class=info><div>${lorry ? `<span class=lbl>Vehicle No.</span>: <b>${esc(veh(lorry))}</b><br><span class=lbl>Period</span>: <b>${esc(when)}</b>` : `<span class=lbl>Date</span>: <b>${esc(when)}</b><br><span class=lbl>Vehicles</span>: <b>${trips}</b>`}</div><div><span class=lbl>Total loaded</span>: <b>${loaded}</b><br><span class=lbl>Total delivered</span>: <b>${delivered}</b></div></div>`;
    const th = `<thead><tr><th style="width:5%" class=c>No.</th><th style="width:${lorry ? 12 : 15}%">${lorry ? 'Date' : 'Vehicle No.'}</th><th style="width:9%">Item</th><th style="padding-left:10px">Loaded from</th><th style="width:11.5%" class=r>Weight</th><th style="padding-left:10px">Delivered to</th><th style="width:11.5%" class=r>Weight</th></tr></thead>`;
    return { head, blocks, end: '', th, note: 'Weights only. Computer generated from our books.', broker: true, trips, loaded, delivered };
  }
  const vehiclesPdf = (...a) => make(vehicles(...a));
  return { vehicles, vehiclesPdf, words, pdf, build, summaryPdf, allPdf, billReqPdf, billsDuePdf, billTotalsPdf, secKey, secOf, isBroker, secOrder, fixedAddr };
})();
