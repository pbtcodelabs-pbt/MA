/* 🛟 MA#200 (مالک کا حکم، 28 دسمبر 2026 — «گاہک بیک اپ نہیں لیتے، نقل ہمارے سرور پر ہو»): PBT محفوظ نقل — نمونہ مدرسہ MD#287۔
   نقل خود بنتی ہے (ہوم، مکتبہ، ڈائری تینوں صفحوں پر)؛ واپسی صرف maktaba.html پر اور صرف ہیلپ ڈیسک کی منظوری سے۔ سرور: AIO ریپو `cloudflare-worker/appbk.js`۔
   نقل میں: کتابیں، حوالے، مضامین (لمبا متن IndexedDB `art_*` سے)، پروگرام، ڈائری (jsm_*)، پہچان، سیٹنگیں (MA_EXTRA)۔
   نقل میں نہیں: ID کی چابی، پن، لائسنس، ڈرائیو کی اجازت؛ سکین صفحات اور پروگرام کے اشتہار (IndexedDB) — ان کا صرف حوالہ جاتا ہے۔ */
(function () {
  'use strict';
  const U = 'https://aio-pos-verify.pbtcodelabs.workers.dev/appbk', K = 'maktaba-aziz-srvbk', DATA = 'maktaba-aziz-data-v1', BRAND = 'maktaba-aziz-brand', EVERY = 15 * 60e3;
  const app = () => !!window.MA_DRIVE_HOST;   // واپسی والی اسکرینیں صرف جہاں پورا مکتبہ چل رہا ہو
  let busy = false, ask = null, tm = 0, chg = 0, wt = 0, line = () => {};   // line: maktaba.html پر نیچے بنتا ہے
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const J = k => { try { return JSON.parse(get(k) || 'null'); } catch (e) { return null; } };
  const me = () => { const m = J('maIdV1') || {}; return m.id && m.dev && !m.out && !m.mv ? m : null; };
  const st = () => J(K) || {};
  const save = x => { try { localStorage.setItem(K, JSON.stringify(x)); } catch (e) {} };
  const p2 = n => String(n).padStart(2, '0'), nf = n => Number(n || 0).toLocaleString('en-US');
  const when = t => { const d = new Date(t); return `${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()}  ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  async function post(b) {
    const m = me(); if (!m) throw new Error('id'); if (navigator.onLine === false) throw new Error('offline');
    const r = await fetch(U, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ app: 'MA', id: m.id, dev: m.dev }, b)) }); return r.json();
  }
  const pipe = async (u, t) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = ((a << 5) + a) ^ c; b = (Math.imul(b, 31) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

  // ---------- ریکارڈ جمع کرنا ----------
  const len = a => Array.isArray(a) ? a.length : 0;
  const diaryN = o => { try { return len(JSON.parse((o || {}).jsm_diary_data || '{}').entries); } catch (e) { return 0; } };
  const count = d => len(d.books) + len(d.notes) + len(d.progs) + len(d.articles) + len(d.topics) + diaryN(d.diary);
  // لمبے مضمون: ڈیٹا میں `idb:art_<id>`، متن IndexedDB میں۔ الماری نہ کھلے تو غلطی — ادھوری نقل نہیں بھیجتے
  async function bodies(ids) {
    const o = {}; if (!ids.length) return o;
    const db = await new Promise((res, rej) => { const r = indexedDB.open('maktaba-aziz-img', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    try { await new Promise((res, rej) => { const t = db.transaction('img', 'readonly'), s = t.objectStore('img'); ids.forEach(k => { const q = s.get(k); q.onsuccess = () => { if (typeof q.result === 'string') o[k] = q.result; }; }); t.oncomplete = res; t.onerror = t.onabort = () => rej(t.error); }); }
    finally { db.close(); }
    return o;
  }
  async function collect() {
    const d = J(DATA) || {}, REF = /^idb:(art_.+)$/;
    if (Array.isArray(d.articles)) {
      const id = a => (REF.exec((a && a.body) || '') || [])[1], tx = await bodies(d.articles.map(id).filter(Boolean));
      d.articles.forEach(a => { const k = id(a); if (k && tx[k] != null) a.body = tx[k]; });
    }
    if (Array.isArray(d.progs)) d.progs.forEach(p => { if (p && typeof p.poster === 'string' && p.poster.indexOf('data:') === 0) p.poster = 'idb:pp_' + p.id; });
    const dy = {}; try { Object.keys(localStorage).sort().forEach(k => { if (k.indexOf('jsm_') === 0) dy[k] = get(k); }); } catch (e) {}
    if (Object.keys(dy).length) d.diary = dy;
    const br = J(BRAND); if (br) d.brand = br;
    if (window.MA_EXTRA) d.extra = window.MA_EXTRA.pack();
    return d;
  }

  // ---------- نقل بھیجنا ----------
  /* تازگی (مدرسہ MD#291 — «آخری کام رہ جاتا تھا»): ہر 15 منٹ؛ ایپ سے نکلتے وقت (hid) 3 منٹ؛ ریکارڈ بدلنے کے ڈیڑھ منٹ بعد؛ ڈرائیو بیک اپ کے ساتھ فوراً */
  async function push(force, hid) {
    const m = me(); if (!m || busy || ask || navigator.onLine === false) return false;
    let S = st(); const now = Date.now(); if (S.id !== m.id) S = { id: m.id };
    if (typeof CompressionStream !== 'function') { S.err = 'old_webview'; save(S); line(); return false; }
    if (!force && S.at && now - S.at < (hid || chg ? 3 * 60e3 : EVERY)) return false;
    if (!force && S.next && now < S.next) return false;
    busy = true;
    try {
      const d = await collect(), n = count(d); if (!n) return false;   // خالی فون کی نقل کبھی نہیں
      const tx = JSON.stringify(d), h = hash(tx); if (!force && S.h === h) return false;
      /* یہاں «کوشش ہوئی» نہیں لکھتے (MA#203): صفحہ بند / بدلتے وقت بھیجنا ادھورا رہ جاتا ہے، پہلے اسی سے اگلی کوششیں رکی رہتی تھیں؛ وقفہ صرف اصل ناکامی پر */
      const z = await pipe(new TextEncoder().encode(JSON.stringify({ v: 1, app: 'MA', at: now, n, data: d })), new CompressionStream('gzip'));
      const r = await post({ op: 'put', n, size: tx.length, data: b64(z) });
      if (!r || !r.ok) { if (!r || r.reason !== 'soon') { S.next = now + 10 * 60e3; S.err = (r && r.reason) || 'server'; } else delete S.err; save(S); line(); return false; }   // soon = ایک منٹ پہلے ہی بنی ہے
      save({ id: m.id, at: r.bk.at, n, h }); chg = 0; window.MA_SRVBK.late = false; line(); return true;
    } catch (e) { S.net = Date.now(); S.next = S.net + 2 * 60e3; S.nm = String((e && e.message) || e).slice(0, 60); save(S); line(); return false; } finally { busy = false; }
  }
  setTimeout(() => push(), 8000); setInterval(() => push(), 3 * 60e3); window.addEventListener('online', () => setTimeout(() => push(), 5000));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(false, true); });
  /* ڈائری اور ہوم میں تبدیلی کا کوئی اشارہ نہیں آتا، اس لیے ریکارڈ خود دیکھتے ہیں؛ آخری تبدیلی کے 90 سیکنڈ بعد نقل */
  const seen = () => [get(DATA), get('jsm_diary_data')]; let last = seen();
  setInterval(() => { const x = seen(); if (x[0] !== last[0] || x[1] !== last[1]) { last = x; chg = Date.now(); } else if (chg && Date.now() - chg > 90e3) push(); }, 15e3);
  window.MA_SRVBK = { push, collect, count, state: st };
  /* MA#209 (عبدالحفیظ صاحب کا حکم، 2 جنوری 2027): گوگل ڈرائیو کی یاد دہانی (help/bk.js) میں «ڈیٹا واپس نہیں آئے گا» غلط تھا، نقل سرور پر بھی ہے۔ سچے جملے صرف تب جب اس ID کی نقل بن چکی ہو اور کوئی خرابی نہ ہو */
  const SCAN = 'سکین صفحات اور سرورق اس میں نہیں ہوتے، وہ صرف آپ کی اپنی گوگل ڈرائیو میں محفوظ ہوتے ہیں۔';
  if (window.PBT_BK) window.PBT_BK.tx = () => {
    const m = me(), S = st(), o = { in: 'آپ کا ریکارڈ خود محفوظ ہوتا رہے گا', inP: 'کتابوں، حوالوں، مضامین اور ڈائری کی نقل انٹرنیٹ ملتے ہی ہمارے سرور پر خود بنتی ہے۔ ' + SCAN };
    if (m && S.id === m.id && (S.at || S.sat) && !S.err) { o.nv = 'آپ کی گوگل ڈرائیو ابھی نہیں جڑی'; o.nvP = 'آپ کے ریکارڈ کی نقل ہمارے پاس محفوظ ہے۔ ' + SCAN; o.dueP = 'نیا کام ابھی آپ کی گوگل ڈرائیو پر محفوظ نہیں ہوا۔ ریکارڈ کی نقل ہمارے پاس خود بنتی رہتی ہے۔ ' + SCAN; }
    return o;
  };
  if (!document.getElementById('backupBox')) return;   // ہوم اور ڈائری پر صرف نقل

  // ---------- واپسی (maktaba.html) ----------
  const css = document.createElement('style');
  css.textContent = `#maSrv{position:fixed;inset:0;z-index:2147483040;background:rgba(3,37,30,.86);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl}
  #maSrv .b{background:#fffaf0;color:#14463a;border-radius:20px;max-width:390px;width:100%;max-height:92vh;overflow:auto;box-sizing:border-box;padding:16px;text-align:center;line-height:2;font-size:16.5px;border:3px solid #c9a84e}
  #maSrv h3{margin:0;font-weight:400;font-size:23px;line-height:2;color:#0e6b4f}
  .maSrvN{font:700 15px/1.6 Arial,sans-serif;direction:ltr;display:inline-block}
  #maSrv .r{display:flex;align-items:center;gap:10px;width:100%;margin-top:7px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;padding:5px 10px;font:inherit;font-size:15px;text-align:right;cursor:pointer;color:inherit}
  #maSrv .r.on{border:2px solid #16a34a;background:#f0fdf4}#maSrv .r i{flex:none;width:18px;height:18px;border-radius:50%;border:2px solid #94a3b8;box-sizing:border-box}#maSrv .r.on i{border:6px solid #16a34a}
  #maSrv .g{display:block;width:100%;margin-top:12px;border:0;border-radius:14px;background:#16a34a;color:#fff;font:inherit;font-size:19px;line-height:1.8;padding:7px;cursor:pointer}
  #maSrv .x{display:block;width:100%;margin-top:7px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;font:inherit;font-size:15px;padding:4px;cursor:pointer;color:#334155}#maSrv button:disabled{opacity:.55}#maSrv .e{color:#b91c1c;font-size:15px}
  .maSrvC{margin:8px 0;padding:6px 10px;border:2px dashed #0284c7;border-radius:14px;background:#f0f9ff;color:#075985;line-height:1.9;font-size:15px}.maSrvC b{display:block;direction:ltr;font:900 36px/1.3 Arial,sans-serif;letter-spacing:8px;color:#0c4a6e}
  #maSrvLine,#maScanLine{border:1.5px solid #86c79b;background:#f0fdf4;border-radius:12px;padding:6px 12px 10px;font-size:15px;line-height:2;color:#14532d;text-align:center}#maSrvLine small,#maScanLine small{display:block;text-wrap:balance;overflow-wrap:anywhere;font-size:13.5px;line-height:1.9;color:#475569}
  #maScanLine{border-color:#93b4e8;background:#f3f7ff;color:#1e3a6e}#maScanLine.wait{border-color:#e6c36a;background:#fffaeb;color:#6b4a0a}#maScanLine button{border-color:#4285f4;color:#1a56c4}#maScanLine button:disabled{opacity:.55}
  #maSrvLine.bad{border-color:#f87171;background:#fef2f2;color:#991b1b}
  .maSrvT{margin:8px 0;border:2px solid #86efac;background:#f0fdf4;border-radius:14px;padding:4px 12px;text-align:right}.maSrvT div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed #bbf7d0}.maSrvT div:last-child{border:0}.maSrvT span{color:#475569;flex:none}.maSrvT b{font-weight:400;color:#14532d;text-align:left}.maSrvT b[dir]{font:700 16px/2 Arial,sans-serif}
  #maSrv .p{background:#fef2f2;border:1.5px solid #fca5a5;border-radius:12px;color:#991b1b;padding:3px 10px;font-size:17.5px}
  #maSrvLine button,#maScanLine button{display:block;width:100%;margin-top:5px;border:1.5px solid #16a34a;border-radius:18px;background:#fff;color:#166534;padding:3px 8px;font:inherit;font-size:16px;cursor:pointer}`;
  document.head.appendChild(css);
  const $ = i => document.getElementById(i);
  function box(h) { let o = $('maSrv'); if (!o) { o = document.createElement('div'); o.id = 'maSrv'; o.setAttribute('role', 'dialog'); document.body.appendChild(o); } o.innerHTML = '<div class="b">' + h + '</div>'; return o; }
  function shut() { clearTimeout(tm); const o = $('maSrv'); if (o) o.remove(); }
  function info(t) { box(`<h3>🛟 ریکارڈ واپس</h3><div>${t}</div><button type="button" class="x">✕ بند کریں</button>`).querySelector('.x').onclick = shut; }
  const fresh = async () => { const S = st(), m = me(); let x = false; try { if (m && S.id === m.id && S.h) { const d = await collect(); x = !!count(d) && hash(JSON.stringify(d)) !== S.h; } } catch (e) {} window.MA_SRVBK.late = x; line(); if (x) push(); };
  line = () => {
    const o = $('maSrvLine'), m = me(); if (!o) return; o.hidden = !m; if (!m) return;
    const S = st(), mine = S.id === m.id, t = mine ? S.at || S.sat : 0, bad = mine && S.err;
    const at = t ? `<span class="maSrvN">${when(t)}</span> · <span class="maSrvN">${nf(S.n)}</span> اندراجات` : '';
    const WHY = { old_webview: 'فون کا Android System WebView پرانا ہے، Play Store سے اپڈیٹ کریں', too_big: 'ریکارڈ بہت بڑا ہے', none: 'یہ ID اس موبائل پر نہیں ملی' };
    o.classList.toggle('bad', !!bad);
    o.innerHTML = bad ? `⚠️ <b>PBT محفوظ نقل نہیں بن رہی</b><br>وجہ: ${WHY[S.err] || 'سرور نے نقل نہیں لی'} <span class="maSrvN">(${E(S.err)})</span>${at ? '<br>آخری نقل: ' + at : ''}
      <small>آپ کا ریکارڈ اس فون میں ٹھیک ہے۔ تب تک گوگل ڈرائیو پر بیک اپ رکھ لیں</small><button type="button" data-s="now">☁️ ابھی نقل بنائیں</button><button type="button" data-s="tell">💬 HELP کو بتائیں</button>`
      : `🛟 <b>PBT محفوظ نقل</b> — خود بنتی ہے<br>${at ? '✅ آخری: ' + at + (window.MA_SRVBK.late ? '<br><span style="color:#92400e">⏳ اس کے بعد کا کام ابھی نہیں پہنچا، انٹرنیٹ چالو رکھیں</span>' : '') : mine && S.net ? `📶 پچھلی کوشش پوری نہیں ہوئی، خود دوبارہ ہو گی` : '⏳ پہلی نقل انٹرنیٹ ملتے ہی خود بنے گی'}
      <small>کتابیں، حوالے، مضامین، پروگرام اور ڈائری ہمارے سرور پر۔ سکین صفحات اس میں نہیں، وہ نیچے والے خانے میں</small>
      <small>آپ کا ڈیٹا تالے میں محفوظ ہے، اور صرف آپ کے کہنے پر واپس لایا جاتا ہے</small><button type="button" data-s="now">☁️ ابھی نقل بنائیں</button><button type="button" data-s="ask">🛟 ریکارڈ گم ہو گیا؟ واپس منگوائیں</button>`;
    o.querySelectorAll('[data-s]').forEach(b => { b.onclick = b.dataset.s === 'ask' ? request : b.dataset.s === 'tell' ? () => help(`⚠️ محفوظ نقل نہیں بن رہی۔ وجہ: ${st().err || ''}۔`) : () => nowGo(b); });
  };
  const help = t => { const m = me() || {}, mob = (J('maAccV1') || {}).mobile || ''; try { window.PBTHelp.open({ app: 'MA', phone: mob, lang: 'ur', text: `${t} MA ID: ${m.id || ''}، موبائل: ${mob}` }); } catch (e) {} };
  async function nowGo(b) {
    b.disabled = true; b.textContent = '⏳ نقل بن رہی ہے…'; const say = t => { const x = $('maSrvLine').querySelector('[data-s="now"]'); if (x) { x.disabled = false; x.textContent = t; } };
    if (navigator.onLine === false) { say('📶 انٹرنیٹ چالو کر کے دوبارہ دبائیں'); return; }
    const y = await push(true); say(y ? '✅ تازہ نقل بن گئی' : st().err ? '☁️ دوبارہ کوشش کریں' : !count(await collect()) ? 'ابھی کوئی ریکارڈ نہیں' : Date.now() - (st().at || 0) < 9e4 ? '✅ نقل ابھی ابھی بنی ہے' : '⏳ ایک منٹ بعد دوبارہ دبائیں');
  }

  /* ---------- پہچان کارڈ + پیکج ختم (مدرسہ MD#289 / MD#290) ---------- */
  const lic = () => { try { return window.MA_LIC.status(); } catch (e) { return {}; } };
  const ended = () => { const s = lic(); return s.mode === 'expired' || (s.mode === 'locked' && !!s.trialUsed); };
  function card(bk) {
    const m = J('maIdV1') || {}, a = J('maAccV1') || {}, s = lic(), row = (k, v, l) => v ? `<div><span>${k}</span><b${l ? ' dir="ltr"' : ''}>${E(v)}</b></div>` : '';
    const d = String(s.exp || '').split('-').reverse().join('-'), dist = window.MA_ACC && window.MA_ACC.dist ? window.MA_ACC.dist() : a.district;
    const p = s.mode === 'paid' ? (s.exp >= '2099' ? row('📦 سبسکرپشن', '✅ لائف ٹائم') : row('📦 سبسکرپشن', `✅ ${s.left} دن باقی`) + row('📅 آخری تاریخ', d, 1)) : s.mode === 'trial' ? row('🎁 مفت ٹرائل', `${s.left} دن باقی`) + row('📅 آخری تاریخ', d, 1) : '';
    return `<div class="maSrvT">${row('🆔 آپ کی ID', m.id, 1)}${row('👤 نام', a.name)}${row('📍 ضلع', dist)}${row('📱 موبائل', a.mobile, 1)}${p}${bk ? row('📚 محفوظ ریکارڈ', `${nf(bk.n)} اندراجات`) + row('🕘 آخری نقل', when(bk.at), 1) : ''}</div>`;
  }
  /* پیکج ختم: ریکارڈ محفوظ ہے، پہلے پیکج؛ پیکج لگتے ہی ریکارڈ والا ڈبہ خود */
  function found(bk) {
    try { window.MA_LIC.need(); } catch (e) {}
    const o = box(`<h3>✅ آپ کی ID مل گئی</h3>${card(bk)}<div class="p">⛔ آپ کا پیکج ختم ہو چکا ہے</div><div>${bk ? 'آپ کا ریکارڈ ہمارے پاس محفوظ ہے۔ پہلے پیکج چالو کریں، پھر سارا ریکارڈ یہیں واپس آ جائے گا' : 'پہلے پیکج چالو کریں، پھر اپنا بیک اپ واپس لگا سکیں گے'}</div><button type="button" class="g">📦 پیکج چالو کریں</button><button type="button" class="x">🔁 پیکج لگ گیا؟ ابھی دیکھیں</button>`);
    const look = async () => { try { await window.MA_ACC.check(); } catch (e) {} if (ended()) return false; clearInterval(wt); wt = 0; shut(); const next = () => { if ($('maCele') || $('maThx')) setTimeout(next, 1500); else back(); }; next(); return true; };   // مبارکباد بند ہوتے ہی ریکارڈ
    o.querySelector('.g').onclick = () => { shut(); };
    o.querySelector('.x').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = '⏳ دیکھ رہا ہوں…'; if (!(await look())) { b.disabled = false; b.textContent = '⏳ ابھی نہیں لگا، تھوڑی دیر بعد دوبارہ دیکھیں'; } };
    clearInterval(wt); wt = setInterval(() => { if (!document.hidden) look(); }, 20000);
  }
  /* اکاؤنٹ اس فون پر واپس آتے ہی (account.js ← check) */
  async function back() {
    let s = null; try { s = await post({ op: 'st' }); } catch (e) {}
    const bk = s && s.ok && s.bk; if (ended()) { found(bk); return; }
    if (s && s.open && await offer()) return;
    const o = box(`<h3>✅ آپ کا اکاؤنٹ واپس آ گیا</h3>${card(bk)}<div>${bk ? 'آپ کا ریکارڈ ہمارے پاس محفوظ ہے، نیچے والا بٹن دبا کر واپس منگوائیں' : '📚 کتابیں واپس لانے کے لیے ایپ میں «بیک اپ» سے اپنی پرانی فائل یا گوگل ڈرائیو کا بیک اپ لگائیں'}</div><button type="button" class="g">${bk ? '🛟 میرا ریکارڈ واپس منگوائیں' : 'ٹھیک ہے'}</button>${bk ? '<button type="button" class="x">بعد میں</button>' : ''}`);
    o.querySelector('.g').onclick = bk ? request : shut; if (bk) o.querySelector('.x').onclick = shut;
  }

  /* ریکارڈ لگانا: پہلے فون کی اپنی کاپی (MA_COPY)؛ لگ کر دوبارہ پڑھتے ہیں، فرق ہو تو سب پہلے جیسا */
  async function apply(d) {
    const H = window.MA_DRIVE_HOST, A = window.MA_APP; await H.ready();
    const old = JSON.parse(JSON.stringify(H.snapshot())); delete old.lic; delete d.lic;
    const raw = {}; Object.keys(localStorage).forEach(k => { if (k === DATA || k === BRAND || k.indexOf('jsm_') === 0 || (d.extra && k in d.extra)) raw[k] = get(k); });
    if (count(old) && !(await window.MA_COPY.add('pre'))) throw new Error('فون میں موجودہ ریکارڈ کی کاپی نہیں بن سکی، اس لیے کچھ نہیں بدلا');
    for (const p of d.progs || []) if (p && /^idb:/.test(p.poster || '') && !(await window.MA_NOTES.imgHas(p.poster.slice(4)))) p.poster = '';   // اشتہار اس فون میں نہیں
    try {
      for (const a of d.articles || []) await A.artPut(a);   // لمبا متن پہلے اپنی جگہ — تھوڑی جگہ والے فون میں بھی لگ جائے
      H.replace(d);
      const now = J(DATA) || {}, mem = H.snapshot();
      if (['books', 'notes', 'progs', 'articles', 'topics'].some(k => len(now[k]) !== len(mem[k]) || (len(d[k]) && !len(mem[k]))) || Object.keys(d.diary || {}).some(k => get(k) !== d.diary[k])) throw new Error('full');
    } catch (e) {
      Object.keys(Object.assign({}, d.diary, d.extra, d.brand ? { [BRAND]: 1 } : {})).forEach(k => { if (!(k in raw)) try { localStorage.removeItem(k); } catch (x) {} });
      for (const a of old.articles || []) await A.artPut(a);
      H.replace(old); Object.keys(raw).forEach(k => { try { localStorage.setItem(k, raw[k]); } catch (x) {} });
      throw new Error('فون میں جگہ کم ہے، ریکارڈ نہیں لگ سکا۔ پہلے والا ریکارڈ ویسا ہی ہے');
    }
  }

  /* منظوری ہو چکی: نقلیں دکھائیں (سب سے بہتر پہلے سے چنی) → واپس لائیں */
  async function offer(none) {
    let L;
    try { const s = await post({ op: 'st' }); if (!s.ok || !s.open) throw 0; L = (await post({ op: 'list' })).list || []; if (!L.length) throw 0; } catch (e) { if (none) none(); return false; }
    let pick = (L.find(x => x.best) || L[0]).at;
    const draw = er => {
      const o = box('<h3>🛟 آپ کا ریکارڈ مل گیا</h3>' + card() + '<div>یہ آپ ہی کا اکاؤنٹ ہے تو نیچے والا سبز بٹن دبائیں<br><small style="color:#92400e">نقل پر لکھے وقت تک کا سارا کام واپس آئے گا</small></div>'
        + L.map(x => `<button type="button" class="r${x.at === pick ? ' on' : ''}" data-at="${x.at}"><i></i><span><span class="maSrvN">${when(x.at)}</span><br>📚 <span class="maSrvN">${nf(x.n)}</span> اندراجات${x.best ? ' · ✅ سب سے بہتر' : ''}</span></button>`).join('')
        + (er ? `<div class="e">⚠️ ${E(er)}</div>` : '') + '<button type="button" class="g">✅ میرا ریکارڈ واپس لائیں</button><button type="button" class="x">بعد میں</button>');
      o.querySelectorAll('.r').forEach(b => { b.onclick = () => { pick = +b.dataset.at; draw(); }; });
      o.querySelector('.x').onclick = shut; o.querySelector('.g').onclick = go;
    };
    async function go() {
      const x = L.find(y => y.at === pick), c = count(window.MA_DRIVE_HOST.snapshot());
      if (busy) { draw('ایک لمحہ رکیں، پھر دوبارہ دبائیں'); return; }
      if (c && !confirm(`اس موبائل میں ابھی ${c} اندراجات ہیں۔\n\nان کی جگہ ${x.n} اندراجات والا ریکارڈ لگا دیں؟\n(موجودہ ریکارڈ کی کاپی پہلے فون میں محفوظ ہو جائے گی)`)) return;
      this.disabled = true; this.textContent = '⏳ ریکارڈ آ رہا ہے…'; busy = true;
      try {
        const g = await post({ op: 'get', at: pick }); if (!g || !g.ok) throw new Error('سرور سے نقل نہیں آئی، دوبارہ دبائیں');
        let j = null; try { j = JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(g.data), ch => ch.charCodeAt(0)), new DecompressionStream('gzip')))); } catch (e) {}
        if (!j || j.app !== 'MA' || !j.data || !Array.isArray(j.data.books)) throw new Error('نقل پڑھی نہیں گئی، دوسری نقل چنیں');
        await apply(j.data);
        try { await post({ op: 'done', n: j.n }); } catch (e) {}
        let miss = 0; try { miss = await window.MA_DRIVE.missingImgs(); } catch (e) {}
        box(`<h3>✅ آپ کا ریکارڈ واپس آ گیا</h3><div>📚 <span class="maSrvN">${nf(len(j.data.books))}</span> کتابیں · 📝 <span class="maSrvN">${nf(len(j.data.notes))}</span> حوالے<br>✍️ <span class="maSrvN">${nf(len(j.data.articles))}</span> مضامین · 📔 <span class="maSrvN">${nf(diaryN(j.data.diary))}</span> ڈائری کے صفحے</div>${miss ? `<div class="e">📷 <span class="maSrvN">${nf(miss)}</span> سکین صفحات گوگل ڈرائیو سے واپس لائیں، بٹن اگلے صفحے پر نیچے آئے گا</div>` : ''}<button type="button" class="g">ٹھیک ہے</button>`).querySelector('.g').onclick = () => location.reload();
      } catch (e) { busy = false; draw(/fetch|network|offline/i.test((e && e.message) || '') ? 'انٹرنیٹ نہیں۔ آن لائن ہو کر دوبارہ دبائیں' : (e && e.message) || 'نہیں ہوا، دوبارہ دبائیں'); }
    }
    shut(); draw(); return true;
  }
  /* اسی فون پر ریکارڈ گم ہو: درخواست → 4 ہندسے → منظوری ہوتے ہی خود کھلے */
  async function request() {
    box('<h3>🛟 ریکارڈ واپس</h3><div>⏳ دیکھ رہا ہوں…</div>');
    let r; try { r = await post({ op: 'ask' }); } catch (e) { info('📶 انٹرنیٹ چالو کر کے دوبارہ دبائیں'); return; }
    if (r && r.open) { offer(shut); return; }
    if (!r || !r.ok) { info(r && r.reason === 'no_copy' ? 'اس ID کی پہلی نقل ابھی بننی ہے۔ «ری اسٹور» سے فون یا گوگل ڈرائیو کا بیک اپ دیکھیں' : 'سرور سے جواب نہیں ملا، تھوڑی دیر بعد دوبارہ دبائیں'); return; }
    ask = r.code; waitBox();
  }
  function waitBox() {
    const mob = (J('maAccV1') || {}).mobile || '';
    const o = box(`<h3>🛟 درخواست بھیج دی گئی</h3><div class="maSrvC">🔢 تصدیقی نمبر<b>${E(ask)}</b>آپ کے رجسٹرڈ نمبر <span class="maSrvN">${E(mob)}</span> پر کال آئے گی، یہ نمبر صرف اسی کال پر بتائیں</div><div>منظوری ہوتے ہی ریکارڈ یہیں خود آ جائے گا</div><button type="button" class="g">💬 HELP کو بتائیں</button><button type="button" class="x">✕ درخواست ختم کریں</button>`);
    o.querySelector('.g').onclick = () => help('🛟 میرا ریکارڈ واپس چاہیے۔');
    o.querySelector('.x').onclick = () => { ask = null; shut(); post({ op: 'unask' }).catch(() => {}); };
    clearTimeout(tm); (function poll() { tm = setTimeout(async () => { if (!ask || !$('maSrv')) return; let s = null; try { s = await post({ op: 'st' }); } catch (e) {} if (!ask) return; if (s && s.open) { ask = null; offer(shut); } else if (s && s.ok && !s.code) { ask = null; info('یہ درخواست منظور نہیں ہوئی۔ ضرورت ہو تو دوبارہ بھیجیں'); } else poll(); }, 8000); })();
  }
  /* ہیلپ ڈیسک نے اجازت دی ہو تو ایپ کھلتے ہی سامنے آئے؛ ادھوری درخواست بھی دوبارہ کھلے (پن کا تالا کھلنے کے بعد) */
  async function start() {
    if ($('maAccOv') || $('maWel') || $('maCele') || ($('licOv') && !ended()) || document.hidden) { setTimeout(start, 3000); return; }
    if (!me() || $('maSrv') || busy) return;
    let s; try { s = await post({ op: 'st' }); } catch (e) { return; } if (!s || !s.ok) return;
    if (s.bk && st().id !== me().id) { save({ id: me().id, at: 0, sat: s.bk.at, n: s.bk.n }); line(); }
    if ($('maSrv')) return; if (s.open) { if (ended()) found(s.bk); else offer(); } else if (s.code) { ask = s.code; waitBox(); }
  }
  setTimeout(start, 5000); line(); $('btnBackup').addEventListener('click', fresh);
  Object.assign(window.MA_SRVBK, { offer, request, start, back });
})();
