/* میرا مکتبہ — 🛟 فون کے اندر حفاظتی کاپی (ہیلپ ڈیسک #149، مالک کا حکم: «ریکارڈ سارا غائب»)
   ریکارڈ localStorage میں ہے — یہ جگہ اسی ویب سائٹ کی سب ایپس میں بٹی ہے؛ براؤزر کی صفائی / جگہ کی کمی / کسی اور وجہ سے مٹ جائے تو
   سب کچھ صفر نظر آتا تھا۔ اب ہر تبدیلی کی نقل IndexedDB «maktaba-aziz-safe» میں (کتب، ڈائری، پہچان، لائسنس)؛
   ایپ کھلتے وقت اگر localStorage میں ریکارڈ نہ ملے (یا کتب صفر ہوں) اور حفاظتی کاپی میں ہوں تو پوچھ کر خود واپس۔
   صرف اپنی چابیاں: maktaba-aziz-* اور jsm_* — دوسری ایپس کی کوئی چیز نہیں چھیڑی جاتی۔ */
(function () {
  const DBN = 'maktaba-aziz-safe', ST = 'kv', DATA = 'maktaba-aziz-data-v1';
  const SKIP = new Set(['maktaba-aziz-seen-version']);
  const mine = k => !!k && !SKIP.has(k) && (k.indexOf('maktaba-aziz-') === 0 || k.indexOf('jsm_') === 0);
  const books = s => { try { const d = JSON.parse(s || 'null'); return d && Array.isArray(d.books) ? d.books.length : 0; } catch (e) { return 0; } };
  function grab() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (mine(k)) o[k] = localStorage.getItem(k); } } catch (e) {} return o; }
  let idb = null;
  const open = () => idb || (idb = new Promise((res, rej) => {
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST);
    r.onsuccess = () => res(r.result); r.onerror = () => { idb = null; rej(r.error); };
  }));
  const tx = (mode, fn) => open().then(d => new Promise((res, rej) => { const t = d.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }));
  let ready = false, lastSig = '';
  const sigOf = o => { let s = 0, h = 0; for (const k of Object.keys(o).sort()) { const v = o[k] || ''; s += v.length; for (let i = 0; i < v.length; i += 97) h = (h * 31 + v.charCodeAt(i)) | 0; h = (h * 31 + k.length) | 0; } return s + ':' + h; };
  async function write(force) {
    if (!ready) return;
    const o = grab(); const sig = sigOf(o);
    if (!force && sig === lastSig) return;
    try {
      const prev = await tx('readonly', s => s.get('snap'));
      // ریکارڈ اچانک صفر ہو جائے (مٹ گیا ہو) تو اچھی نقل کے اوپر خالی نہ لکھیں — پرانی محفوظ رہے
      const nb = books(o[DATA]), pb = prev && prev.keys ? books(prev.keys[DATA]) : 0;
      if (pb >= 3 && nb === 0 && !(prev && prev.zeroOk)) return;
      await tx('readwrite', s => s.put({ at: Date.now(), books: nb, keys: o }, 'snap'));
      lastSig = sig;
    } catch (e) {}
  }
  async function check() {
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      const snap = await tx('readonly', s => s.get('snap'));
      const cur = grab();
      if (snap && snap.keys) {
        const sb = books(snap.keys[DATA]), cb = books(cur[DATA]);
        const lost = Object.keys(snap.keys).filter(k => cur[k] == null);
        const dataLost = sb > 0 && (cur[DATA] == null || (cb === 0 && sb >= 3));
        if (dataLost || lost.length) {
          const ask = dataLost
            ? `🛟 فون میں آپ کے مکتبے کا ریکارڈ نہیں ملا (صفر نظر آ رہا ہے)۔\n\nمگر حفاظتی کاپی میں ${sb} کتب کا ریکارڈ محفوظ ہے (${new Date(snap.at).toLocaleString()})۔\n\nواپس لائیں؟`
            : '';
          let ok = !dataLost || confirm(ask);
          if (ok) {
            let n = 0;
            Object.keys(snap.keys).forEach(k => { if (cur[k] == null || (k === DATA && dataLost)) { try { localStorage.setItem(k, snap.keys[k]); n++; } catch (e) {} } });
            if (dataLost && n) {
              try { sessionStorage.setItem('maSafeRestored', String(sb)); } catch (e) {}
              location.reload(); return;
            }
          } else {
            // مالک نے خود «نہیں» کہا — آگے سے یہ خالی حالت مانی جائے
            await tx('readwrite', s => s.put(Object.assign({}, snap, { zeroOk: true }), 'snap')).catch(() => {});
          }
        }
      }
    } catch (e) {}
    ready = true;
    write(true);
    try {
      const r = sessionStorage.getItem('maSafeRestored');
      if (r) { sessionStorage.removeItem('maSafeRestored'); setTimeout(() => { const t = document.createElement('div'); t.textContent = `✅ ریکارڈ واپس آ گیا — ${r} کتب`; t.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:999999;background:#065f46;color:#fff;padding:12px 18px;border-radius:14px;font:700 17px "JNN","Jameel Noori Nastaleeq","Noto Nastaliq Urdu",serif;box-shadow:0 8px 24px rgba(0,0,0,.3)'; document.body.appendChild(t); setTimeout(() => t.remove(), 6000); }, 800); }
    } catch (e) {}
  }
  if (!window.indexedDB) return;
  check();
  setInterval(() => write(false), 4000);
  window.addEventListener('ma-data-changed', () => setTimeout(() => write(false), 300));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') write(false); });
  window.addEventListener('pagehide', () => write(false));
  window.MA_SAFE = { write: () => write(true) };
})();

/* 🛡️ MA#196 (مالک کا حکم — «کلاؤڈ بیک اپ مضبوط کرو»؛ SM#389 والا انداز):
   MA_EXTRA — سیٹنگیں جو پہلے بیک اپ فائل میں نہیں تھیں؛ بحالی میں صرف کمی پوری ہوتی ہے (فون والی چیز نہیں بدلتی)۔
     لائسنس، اکاؤنٹ، ڈرائیو کی اجازت اور گیٹ ہب والی چابیاں جان بوجھ کر نہیں۔
   MA_COPY — فون کے اندر پورے ریکارڈ کی روزانہ کاپی (7 دن + سب سے بھری کبھی نہیں مٹتی) اور ہر بحالی سے پہلے کی کاپی (3)؛
     خالی ریکارڈ کی کاپی نہیں بنتی؛ آج کی کاپی اچانک 70٪ سے چھوٹی ہو تو پہلے والی «b» میں رہتی ہے۔ بیک اپ ← «ری اسٹور» کی فہرست میں سب سے اوپر نظر آتی ہیں۔ */
(function () {
  const P = 'maktaba-aziz-', XK = ['look', 'catstyle', 'catcols', 'head-fonts', 'share-style', 'pdf-cols', 'remind', 'mz-author', 'ticker-days', 'pposter-style', 'pposter-size', 'prog-cols', 'tpg'].map(k => P + k), XP = P + 'mz-draft-';
  const okX = k => XK.indexOf(k) > -1 || k.indexOf(XP) === 0;
  window.MA_EXTRA = {
    pack() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && okX(k)) o[k] = localStorage.getItem(k); } } catch (e) {} return o; },
    fill(o) { if (!o || typeof o !== 'object') return 0; let n = 0; Object.keys(o).forEach(k => { try { if (okX(k) && typeof o[k] === 'string' && localStorage.getItem(k) === null) { localStorage.setItem(k, o[k]); n++; } } catch (e) {} }); return n; }
  };
  if (!window.indexedDB) return;
  const DB = 'maktaba-aziz-copies', ST = 'c', KEEP = 7, KEEP_PRE = 3;
  let dbp = null, chain = Promise.resolve();
  const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); }; }));
  const tx = (mode, fn) => open().then(d => new Promise((res, rej) => { const t = d.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }));
  const all = () => tx('readonly', s => s.getAll()).then(a => a || []);
  const len = a => Array.isArray(a) ? a.length : 0;
  const recOf = d => len(d.books) + len(d.notes) + len(d.progs) + len(d.articles) + len(d.topics);
  const hasDiary = d => { try { return JSON.parse((d.diary || {}).jsm_diary_data || '{}').entries.length > 0; } catch (e) { return false; } };
  const day = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  async function grab() {
    const h = window.MA_DRIVE_HOST; if (!h) return null;
    try { if (h.ready) await h.ready(); } catch (e) {}
    const d = Object.assign({}, h.snapshot()); delete d.lic;
    // اشتہار کی تصویریں فون میں پہلے سے الگ محفوظ ہیں — کاپی میں صرف ان کا حوالہ
    d.progs = (d.progs || []).map(p => p && typeof p.poster === 'string' && p.poster.startsWith('data:') ? Object.assign({}, p, { poster: 'idb:pp_' + p.id }) : p);
    return JSON.parse(JSON.stringify(d));
  }
  async function add(kind) {
    const d = await grab(); if (!d) return false;
    const rec = recOf(d); if (!rec && !(kind === 'pre' && hasDiary(d))) return false;   // MA#200: صرف ڈائری ہو تب بھی بحالی سے پہلے کاپی
    const js = JSON.stringify(d), sig = js.length + ':' + rec, at = Date.now(), id = kind === 'pre' ? 'x' + at : 'd' + day();
    if (kind !== 'pre') {
      const old = await tx('readonly', s => s.get(id));
      if (old && old.sig === sig) return true;
      if (old && old.rec >= 4 && rec < old.rec * 0.7) { const b = await tx('readonly', s => s.get(id + 'b')); if (!b || b.rec < old.rec) await tx('readwrite', s => s.put(Object.assign({}, old, { id: id + 'b' }))); }
    }
    await tx('readwrite', s => s.put({ id, at, kind, sig, rec, n: len(d.books), data: d }));
    const a = (await all()).sort((x, y) => y.at - x.at), best = a.reduce((m, x) => !m || x.rec > m.rec ? x : m, null);
    const drop = a.filter(x => x.kind !== 'pre').slice(KEEP).concat(a.filter(x => x.kind === 'pre').slice(KEEP_PRE)).filter(x => x !== best);
    if (drop.length) await tx('readwrite', s => { drop.forEach(x => s.delete(x.id)); });
    return true;
  }
  // ایک وقت میں ایک ہی کاپی
  const queue = kind => (chain = chain.catch(() => {}).then(() => add(kind)));
  window.MA_COPY = { add: k => queue(k).catch(() => false), list: () => all().then(a => { const best = a.reduce((m, x) => !m || x.rec > m.rec ? x : m, null); return a.sort((x, y) => y.at - x.at).map(x => ({ id: x.id, at: x.at, kind: x.kind, n: x.n, rec: x.rec, best: x === best })); }).catch(() => []), get: id => tx('readonly', s => s.get(id)) };
  const daily = () => window.MA_COPY.add('daily');
  setTimeout(daily, 8000); setInterval(daily, 10 * 60e3);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') daily(); });
})();
