// Run: node assistant/tests.js   Made-up entries only. Google, Telegram, Claude, Gemini and Sarvam are stand-ins.
const fs = require('fs'), vm = require('vm'), zlib = require('zlib'), path = require('path'), at = (p) => fs.readFileSync(path.join(__dirname, p), 'utf8');
let bad = 0; const ok = (name, v, show) => { console.log((v ? 'ok   ' : 'FAIL ') + name + (v || show === undefined ? '' : ' ' + JSON.stringify(show))); if (!v) bad++; };
const B1 = 'Sample Broker One', M1 = 'Sample Rice Mill A', M2 = 'Lakshmi Rice Mill, Town A', M3 = 'Lakshmi Rice Mill, Town B';
const S = { accounts: { a1: { name: B1, broker: true, brokerage: 10, folio: '20' }, a2: { name: M1, folio: '11' }, a3: { name: M2 }, a4: { name: M3 }, a5: { name: 'Plain Feeds' } }, goods: {}, money: {}, bills: {}, loads: {}, meta: { updated: { at: 't1' }, godown: { e: {} }, salebills: { waiting: [] } }, photos: { p77: { data: 'data:image/jpeg;base64,' + Buffer.from('JPEG').toString('base64') } } };
S.loads[1] = { no: 1, date: '16-12-2026', lorry: 'TG04T1111', item: 'Nukalu', sales: [{ acc: B1, detail: 'Alpha Agencies – Big Plant', kg: 20000, rate: 3000 }], purchases: [{ acc: M1, kg: 20000, rate: 2800 }], sale_bills: [{ no: '0049', date: '16-12-2026', party: 'Alpha Agencies → Big Plant', qtl: 200, amount: 600000, url: 'https://drive.google.com/file/d/HTFILE/view' }] };
S.loads[2] = { no: 2, date: '24-12-2026', lorry: 'AP16T2222', item: 'Nukalu', sales: [{ acc: B1, detail: 'Beta Traders – Big Plant', kg: 10000, rate: 3100 }], purchases: [{ acc: M2, kg: 10000, rate: 2900 }], sale_bills: [{ no: 'ATC/24DEC26/002', fid: 'atc-0006', date: '24-12-2026', qtl: 100, amount: 310000 }] };
S.loads[3] = { no: 3, date: '26-12-2026', lorry: 'TG04T3333', item: 'Chiru', sales: [], purchases: [{ acc: M1, kg: 3000, rate: 2500, gd: true }] };
S.loads[4] = { no: 4, date: '28-12-2026', lorry: 'TG04T1111', item: 'Chiru', sales: [{ acc: 'Plain Feeds', detail: '', kg: 0, rate: 2700 }], purchases: [{ acc: M1, kg: 5000, rate: 2500 }] };
S.loads['9-deleted-x'] = { no: 9, removed: true, date: '28-12-2026', sales: [{ acc: 'Ghost Party', kg: 1000, rate: 1 }] };
S.money.m1 = { type: 'Received', acc: B1, section: 'Alpha Agencies', amount: 250000, date: '24-12-2026', mode: 'bank', seq: 1, part: 'Received (mill a/c / cash)', firm: 'H' };
S.money.m2 = { type: 'Paid', acc: M1, amount: 100000, date: '25-12-2026', mode: 'cash', seq: 2, part: 'Paid (mill a/c / cash)' };
S.bills.b1 = { no: '77', date: '16-12-2026', acc: M1, supplier: M1, qtl: 200, amount: 560000, image: 'p77', links: [{ load: 1, acc: M1 }] };
const own = { gst: '36GTZPM7704M1ZK' };
const APP = [{ _id: '0006', inv: 'ATC/24DEC26/002', dt: '2026-12-24', vn: 'AP 16 T 2222', qtl: 100, amt: 310000, drive: { id: 'F6' }, driveEdited: { id: 'F6E' }, f: { firm: own, b: { n: 'BETA TRADERS' }, c: { n: 'BIG PLANT' }, dth: 'SAMPLE' } }, { _id: '0007', inv: 'ATC/27DEC26/003', dt: '2026-12-27', vn: 'X', qtl: 5, amt: 5000, cancelled: { why: 'x' }, drive: { id: 'F7' }, f: { firm: own, b: { n: 'BETA TRADERS' }, same: true } }, { _id: '0001', inv: 'ATC/20DEC26/001', dt: '2026-12-20', amt: 1, f: { firm: { gst: 'OLD' }, b: { n: 'BETA TRADERS' } } }];

/* stand-ins */
const enc = (v) => (v == null ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } });
const props = { TELEGRAM_TOKEN: 'T', CLAUDE_KEY: 'C', SARVAM_KEY: 'V', PROJECT_ID: 'p', HOOK_KEY: 'hook', WEB_URL: 'https://script.google.com/macros/s/abc/exec' }, mem = {}, sent = [], asked = []; let reads = 0, script = [], heard = 'hello', logs = [];
const blob = (b, type, name) => ({ b: Buffer.from(b), type, name, getBytes() { return this.b; }, getDataAsString() { return this.b.toString('utf8'); }, setName(x) { this.name = x; return this; }, setContentType(x) { this.type = x; return this; }, getAs(x) { return blob('PDF:' + this.b, x, this.name); } });
const res = (code, o) => ({ getResponseCode: () => code, getContentText: () => (typeof o === 'string' ? o : JSON.stringify(o)), getBlob: () => blob('OGG') });
function fetch(url, o = {}) {
  if (url.includes('firestore')) { reads++; const [c, id] = url.split('/documents/')[1].split('?')[0].split('/'); if (id) return S[c] && S[c][id] ? res(200, { fields: enc(S[c][id]).mapValue.fields }) : res(404, {}); return res(200, { documents: Object.entries(S[c] || {}).map(([k, v]) => ({ name: 'x/' + k, fields: enc(v).mapValue.fields })) }); }
  if (url.startsWith('https://htb2347.github.io/HTB/')) return res(200, at('../' + url.split('/HTB/')[1]));
  if (url.includes('script.google.com')) return res(200, { ok: true, bills: APP });
  if (url.includes('api.telegram.org/file')) return res(200, '');
  if (url.includes('api.telegram.org')) { const m = url.split('/').pop(), p = o.contentType ? JSON.parse(o.payload) : o.payload; sent.push([m, p]); return res(200, { ok: true, result: m === 'getMe' ? { username: 'bot' } : m === 'getFile' ? { file_path: 'v.ogg' } : {} }); }
  if (url.includes('speech-to-text')) { asked.push(['hear', o.payload]); return res(200, { transcript: heard }); }
  if (url.includes('api.anthropic.com')) { const q = JSON.parse(o.payload), r = script.shift(); asked.push(['claude', q]); const a = typeof r === 'function' ? r(q) : r; return a.code ? res(a.code, a) : res(200, { stop_reason: a.tool ? 'tool_use' : 'end_turn', content: a.tool ? [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'tool_use', id: 'u1', name: a.tool, input: a.input }] : [{ type: 'text', text: a }] }); }
  if (url.includes('generativelanguage')) { const q = JSON.parse(o.payload), a = script.shift(); asked.push(['gemini', q, url]); if (a.code) return res(a.code, a.body); return res(200, { candidates: [{ finishReason: a.end || 'STOP', content: { role: 'model', parts: a.parts || [{ text: a }] } }] }); }
  throw new Error('no stand-in for ' + url);
}
const fmt = (d, tz, p) => (p === 'dd-MM-yyyy' ? '02-01-2027' : 'Saturday, 2027-01-02');
const ctx = { console: { log: (x) => logs.push(x), warn() {}, error: (x) => logs.push('ERR ' + x) }, UrlFetchApp: { fetch }, HtmlService: { createHtmlOutput: (x) => x }, ScriptApp: { getOAuthToken: () => 't' }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, DriveApp: { getFileById: (id) => ({ getBlob: () => blob('DRIVE ' + id, 'application/pdf') }), getRootFolder: () => ({ getName: () => 'x' }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; } }) }, CacheService: { getScriptCache: () => ({ get: (k) => mem[k] || null, put: (k, v) => { if (v.length > 1e5) throw new Error('big'); mem[k] = v; }, putAll: (o) => Object.assign(mem, o) }) },
  Utilities: { sleep() {}, formatDate: fmt, getUuid: () => require('crypto').randomUUID(), newBlob: blob, gzip: (b) => blob(zlib.gzipSync(b.b)), ungzip: (b) => blob(zlib.gunzipSync(b.b)), base64Encode: (b) => Buffer.from(b).toString('base64'), base64Decode: (s) => Buffer.from(s, 'base64') } };
vm.createContext(ctx); vm.runInContext(at('Books.gs') + '\n' + at('Code.gs') + '\nglobalThis.X = { books_, strange_ };', ctx);

/* look-ups */
const B = ctx.X.books_(), T = B.tools, files = [], send = (f) => files.push(f); let r;
r = T.party_balance({ party: 'sample broker one' }); ok('broker balance', r.balance === 'they owe us ₹6,60,000' && r.hanuman_part === 'they owe us ₹3,50,000' && r.anjana_part === 'they owe us ₹3,10,000', r);
ok('behind the broker', r.parties_behind_this_broker.join('|') === 'ALPHA AGENCIES: they owe us ₹3,50,000|BETA TRADERS: they owe us ₹3,10,000', r);
r = T.party_balance({ party: 'alpha agencies' }); ok('party behind a broker', r.party === 'Alpha Agencies (through Sample Broker One)' && r.balance === 'they owe us ₹3,50,000', r);
r = T.party_balance({ party: 'Lakshmi Rice Mill' }); ok('two mills: asks', r.more_than_one_party_fits && r.more_than_one_party_fits.length === 2, r);
r = T.party_balance({ party: 'Nobody Mills' }); ok('unknown name is not guessed', r.not_found === 'Nobody Mills', r);
ok('deleted trip hidden', T.party_balance({ party: 'Ghost Party' }).not_found === 'Ghost Party');
r = T.party_balance({ party: M1 }); ok('mill balance', r.balance === 'we owe them ₹6,60,000', r);
r = T.trips({}); ok('trips and godown entries', r.trips === 3 && r.godown_entries_not_counted_as_trips === 1 && r.waiting_for_weight_not_in_the_money === 1 && r.sales_of_these_trips === '₹9,10,000', r);
ok('trip numbers as in Lekka', /^Trip 3, 28-12/.test(r.list_newest_first[0]) && /^Godown entry G1/.test(r.list_newest_first[1]), r.list_newest_first);
r = T.trips({ from: '2026-12-20', to: '2026-12-26', firm: 'anjana' }); ok('trips by date', r.trips === 1, r); ok('trips by lorry', T.trips({ lorry: '1111' }).trips === 2); ok('trips to a place', T.trips({ party: 'Big Plant' }).trips === 2); ok('trips of a party behind a broker', T.trips({ party: 'Beta Traders' }).trips === 1);
r = T.totals({ firm: 'hanuman' }); ok('totals', r.sales === '₹6,00,000' && r.purchases === '₹5,60,000' && r.profit === '₹22,000', r);
r = T.payments({ type: 'paid' }); ok('payments', r.total_paid === '₹1,00,000' && r.number_received === 0, r);
r = T.sale_bills({ party: 'Beta Traders', latest_only: true, send_files: true }, send); ok('last bill, not a cancelled one, corrected copy', r.bills_found === 1 && /002/.test(r.list_newest_first[0]) && files[0].id === 'F6E', [r, files]);
ok('old firm bills stay out', T.sale_bills({ firm: 'anjana' }, send).bills_found === 2); ok('bill by number', T.sale_bills({ bill_number: '49' }, send).bills_found === 1); ok('bills of a broker', T.sale_bills({ party: B1 }, send).bills_found === 2);
r = T.purchase_bills({ party: M1, send_files: true }, send); ok('purchase bill photo', files[1].kind === 'photo' && r.total_amount === '₹5,60,000', r);
r = T.statement({ party: 'Alpha Agencies' }, send); ok('statement of a party behind a broker is the broker\'s', files[2].acc === B1 && /no ledger of its own/.test(r.note), r);
ok('godown', /Chiru: 3,000 kg/.test(T.godown_stock().items[0]), T.godown_stock()); ok('pending', T.pending().pending_items === 1); r = T.all_balances({}); ok('all balances', r.total_they_owe_us === '₹6,60,000' && r.total_we_owe === '₹9,50,000', r);
const html = B.statementHtml(B1, ''); ok('statement has no flex boxes left', !/<div class=(head|info|sec|fban|bal|foot|stop)>/.test(html) && /3,10,000\.00/.test(html)); if (process.argv[2]) { fs.writeFileSync(process.argv[2] + '/broker.html', html); fs.writeFileSync(process.argv[2] + '/mill.html', B.statementHtml(M1, '')); }

/* the bot */
let uid = 0; const msg = (id, m, k = 'hook', same) => { sent.length = 0; asked.length = 0; return ctx.doPost({ parameter: { k }, postData: { contents: JSON.stringify({ update_id: same || ++uid, message: { from: { id }, chat: { id, type: 'private' }, ...m } }) } }); };
msg(5, { text: 'balance?' }); ok('stranger gets silence', !sent.length && !asked.length);
ctx.pairSaketh(); const code = /start=(\w+)/.exec(logs.pop())[1]; msg(5, { text: '/start ' + code }, 'wrong'); ok('wrong address key', !sent.length && !props.USERS);
msg(5, { text: '/start ' + code }); ok('link lets one person in', sent.length === 1 && JSON.parse(props.USERS)[5].name === 'Saketh'); msg(6, { text: '/start ' + code }); ok('link works once', !sent.length && !JSON.parse(props.USERS)[6]);
ctx.doPost({ parameter: { k: 'hook' }, postData: { contents: JSON.stringify({ update_id: 900, message: { from: { id: 5 }, chat: { id: -7, type: 'group' }, text: 'hi' } }) } }); ok('never in a group', !sent.length);
script = [{ tool: 'party_balance', input: { party: 'Alpha Agencies' } }, 'Alpha Agencies owes us ₹3,50,000.']; reads = 0; msg(5, { text: 'Alpha balance?' }); ok('question answered', sent.some(([m, p]) => m === 'sendMessage' && p.text === 'Alpha Agencies owes us ₹3,50,000.'), sent); ok('books come from the cache', reads === 1, reads);
const first = asked.find((a) => a[0] === 'claude')[1]; ok('request settings', first.model === 'claude-haiku-5-5' && first.system[0].cache_control && !('temperature' in first) && /Alpha Agencies \(through/.test(first.system[0].text));
ok('tool result goes back with the thinking block', asked[1][1].messages.at(-2).content[0].type === 'thinking' && asked[1][1].messages.at(-1).content[0].tool_use_id === 'u1');
msg(5, { text: 'x' }, 'hook', uid); ok('same question twice is answered once', !sent.length);
script = ['ok']; msg(5, { text: 'and last week?' }); ok('remembers the talk', asked[0][1].messages.length === 3);
script = [{ tool: 'all_balances', input: {} }, 'Total is ₹9,99,999.', 'They owe us ₹6,60,000.']; msg(5, { text: 'total?' }); ok('made-up figure is sent back once', sent.at(-1)[1].text === 'They owe us ₹6,60,000.', sent);
script = [{ tool: 'all_balances', input: {} }, 'Total is ₹9,99,999.', 'Total is ₹9,99,999.']; msg(5, { text: 'total?' }); ok('and marked if it stays', /Check in Lekka/.test(sent.at(-1)[1].text));
script = [{ tool: 'ask_choice', input: { question: 'Which?', options: [M2, M3] } }]; msg(5, { text: 'lakshmi' }); ok('buttons', sent.at(-1)[1].reply_markup.keyboard.length === 2);
script = [{ tool: 'statement', input: { party: M1 } }, 'Coming.']; msg(5, { text: 'statement' }); ok('statement file', sent.at(-1)[0] === 'sendDocument' && /^Statement - Sample Rice Mill A - 02-01-2027\.pdf$/.test(sent.at(-1)[1].document.name), sent.at(-1)[1]);
script = [{ tool: 'toString', input: {} }, 'Sorry.']; msg(5, { text: 'x' }); ok('unknown tool is refused', asked[1][1].messages.at(-1).content[0].is_error === true);
script = [{ code: 400, error: { message: 'Your credit balance is too low' } }]; msg(5, { text: 'x' }); ok('credit finished is said', /credit is finished/.test(sent.at(-1)[1].text));
ctx.pairFather(); msg(8, { text: '/start ' + /start=(\w+)/.exec(logs.pop())[1] }); heard = 'ఆల్ఫా బ్యాలెన్స్ ఎంత'; script = ['మొదటి వాక్యం.\n\nరెండోది']; msg(8, { voice: { file_id: 'f', duration: 5 } });
ok('voice: shows what it heard', sent.some(([, p]) => p.text === '🎤 ' + heard)); const names = JSON.parse(asked[0][1].keyterms); ok('voice: names expected, no commas in them', names.length > 3 && names.length <= 50 && names.includes('Alpha Agencies') && names.includes('Lakshmi Rice Mill Town A') && !names.some((x) => /[,;]/.test(x)), names); ok('voice question, written answer', sent.at(-1)[0] === 'sendMessage' && /రెండోది/.test(sent.at(-1)[1].text) && asked.length === 2);
msg(8, { voice: { file_id: 'f', duration: 40 } }); ok('long voice note', /30 seconds/.test(sent.at(-1)[1].text));
/* the free plan: Gemini answers and listens */
props.CLAUDE_KEY = 'PASTE HERE'; props.SARVAM_KEY = ' paste here '; props.GEMINI_KEY = 'G';
const call = { functionCall: { id: 'g1', name: 'party_balance', args: { party: 'Alpha Agencies' } }, thoughtSignature: 'SIG' };
script = [{ parts: [{ text: 'hm', thought: true }, call] }, 'Alpha Agencies owes us ₹3,50,000.']; msg(5, { text: 'Alpha?' }); ok('Gemini answers', sent.at(-1)[1].text === 'Alpha Agencies owes us ₹3,50,000.', sent);
const g2 = asked[1][1].contents; ok('its own parts go back unchanged, then the result', g2.at(-2).role === 'model' && g2.at(-2).parts[1].thoughtSignature === 'SIG' && g2.at(-1).parts[0].functionResponse.id === 'g1' && g2.at(-1).parts[0].functionResponse.name === 'party_balance' && /3,50,000/.test(JSON.stringify(g2.at(-1))), g2.slice(-2));
ok('no empty parameters', asked[0][1].tools[0].functionDeclarations.find((t) => t.name === 'pending').parameters === undefined && !asked.some((a) => a[0] === 'claude'));
script = [{ parts: [{ functionCall: { name: 'all_balances' } }, { functionCall: { name: 'pending' } }] }, 'Total is ₹9,99,999.', 'They owe us ₹6,60,000.']; msg(5, { text: 'total?' }); ok('two look-ups at once, and the figure check', sent.at(-1)[1].text === 'They owe us ₹6,60,000.' && asked[1][1].contents.at(-1).parts.map((x) => x.functionResponse.name).join() === 'all_balances,pending');
script = [{ code: 503, body: 'busy' }, 'ok']; msg(5, { text: 'x' }); ok('busy once: tried again', sent.at(-1)[1].text === 'ok');
script = [{ code: 429, body: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }]; msg(5, { text: 'x' }); ok('free day limit is said', /free questions for today/.test(sent.at(-1)[1].text));
script = [{ end: 'SAFETY', parts: [] }]; msg(5, { text: 'x' }); ok('no answer is said', /could not finish/.test(sent.at(-1)[1].text));
script = ['ఆల్ఫా ఎంత', 'మొదటి']; msg(8, { voice: { file_id: 'f', duration: 5 } });
ok('Gemini hears', sent.some(([, p]) => p.text === '🎤 ఆల్ఫా ఎంత') && asked[0][1].contents[0].parts[0].inlineData && sent.at(-1)[1].text === 'మొదటి', sent);
script = ['NOTHING']; msg(8, { voice: { file_id: 'f', duration: 5 } }); ok('silence is not a question', /could not hear/.test(sent.at(-1)[1].text));
/* the day book at 5 AM: the stand-in clock says 24-12-2026 */
const realDate = ctx.Utilities.formatDate; ctx.Utilities.formatDate = (d, tz, p) => (p === 'dd-MM-yyyy' ? '24-12-2026' : 'Thursday'); sent.length = 0; ctx.dailyDayBook();
ok('day book goes to everybody let in', sent.length === 2 * Object.keys(JSON.parse(props.USERS)).length && sent.length > 2 && sent[0][0] === 'sendDocument' && sent[0][1].chat_id === '5' && sent[0][1].document.name === 'Day book 24-12-2026.pdf', sent); ok('day book totals', /Jama ₹5,40,000, Karchu ₹3,10,000/.test(sent[0][1].caption), sent[0][1].caption);
const vp = sent[sent.length - 1][1], vt = vp.document.b.toString('utf8').replace(/<style[\s\S]*?<\/style>/, '');
ok('vehicle page too', vp.document.name === 'Vehicles 24-12-2026.pdf' && /AP 16 T 2222/.test(vt) && /10,000 kg/.test(vt), vp.caption); ok('vehicle page has no rate or amount', !/₹|3,100|2,900|3,10,000/.test(vt + vp.caption), vp.caption);
if (process.argv[2]) fs.writeFileSync(process.argv[2] + '/day.html', sent[0][1].document.b.toString('utf8').slice(4)); ctx.Utilities.formatDate = realDate;
props.COUNT = JSON.stringify({ 'COUNT02-01-2027': 200 }); msg(5, { text: 'x' }); ok('day limit', /limit of 200/.test(sent.at(-1)[1].text) && !asked.length);
ctx.removeEveryone(); msg(5, { text: 'x' }); ok('removed people get silence', !sent.length);
S.loads = {}; mem && Object.keys(mem).forEach((k) => delete mem[k]); let threw = false; try { ctx.X.books_(); } catch (e) { threw = true; } ok('empty books are an error, not an answer', threw);
console.log(bad ? bad + ' failed' : 'all passed'); process.exitCode = bad ? 1 : 0;
