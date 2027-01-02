/* میرا مکتبہ — Google Drive بیک اپ
   - ایک «تازہ ترین» فائل ہر تبدیلی پر اپڈیٹ ہوتی ہے (maktaba-aziz-latest.json)
   - ہر دن کی الگ نقل بھی رکھی جاتی ہے (maktaba-aziz-YYYY-MM-DD.json) — فون یا ایپ کا ڈیٹا ختم ہو جائے تب بھی ریکارڈ محفوظ
   - اجازت صرف drive.file: ایپ صرف اپنی بنائی فائلیں دیکھ سکتی ہے، باقی Drive نہیں
   app.js سے window.MA_DRIVE_HOST کے ذریعے ڈیٹا ملتا ہے۔ */
(() => {
  'use strict';

  // ---- اپنا Google OAuth Client ID یہاں لکھیں (یا ایپ کے بیک اپ خانے میں پیسٹ کریں) ----
  const DEFAULT_CLIENT_ID = '954131537356-2be2rne30mje71l9qibosblvj3j0eqoj.apps.googleusercontent.com';

  const SCOPE = 'https://www.googleapis.com/auth/drive.file openid email';
  const FOLDER_NAME = 'Mera Maktaba Backup', OLD_FOLDER = 'Maktaba Al-Aziz Backup';  // پرانا فولڈر ہو تو وہی استعمال
  const LATEST_NAME = 'maktaba-aziz-latest.json';
  const META_KEY = 'maktaba-aziz-drive';
  const KEEP_DAILY = 60;          // اتنے دنوں کی روزانہ نقلیں رکھیں، پرانی خود صاف
  const AUTO_DELAY = 4000;        // تبدیلی کے بعد اتنی دیر میں خودکار بیک اپ

  const $ = id => document.getElementById(id);
  const host = () => window.MA_DRIVE_HOST;
  const toast = m => host()?.toast(m);

  let meta = {};
  try { meta = JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch (e) { meta = {}; }
  const saveMeta = () => { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} };
  if (meta.auto === undefined) meta.auto = true;

  let token = null, tokenExp = 0, tokenClient = null, busy = false, autoTimer = null, progress = '';

  const clientId = () => (meta.clientId || DEFAULT_CLIENT_ID || '').trim();
  const pad = n => String(n).padStart(2, '0');
  const dayStamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const when = iso => { if (!iso) return '—'; const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

  // ---------- Google کی اسکرپٹ ----------
  let gisPromise = null;
  function loadGis() {
    if (window.google?.accounts?.oauth2) return Promise.resolve();
    if (gisPromise) return gisPromise;
    gisPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(); s.onerror = () => { gisPromise = null; rej(new Error('gis')); };
      document.head.appendChild(s);
    });
    return gisPromise;
  }

  // ---------- اجازت (ٹوکن) ----------
  /* ☁️ MA#209 (ہیلپ: «ڈرائیو کا لال بٹن بار بار دبایا، جی میل کی طرف جاتی ہی نہیں»): گوگل کے اجازت صفحے پر «Google Drive» کا ✓ رہ جائے تو ٹوکن ڈرائیو کے
     بغیر آتا ہے؛ ایپ اسی کو ایک گھنٹہ آزماتی اور «انٹرنیٹ چیک کریں» دکھاتی تھی۔ اب ایسا ٹوکن رکھا ہی نہیں جاتا، وجہ صاف لکھی آتی ہے اور جی میل دوبارہ کھلتا ہے۔
     APK میں سیدھا اسی کا گوگل راستہ (PBTApp.googleToken)، گوگل کی اسکرپٹ پر انحصار نہیں۔ نمونہ: مدرسہ MD#229 تا MD#232 */
  const APK = !!window.PBTAppNative;
  const live = () => !!token && Date.now() < tokenExp - 60000;
  const dropToken = () => { token = null; tokenExp = 0; meta.reAuth = true; saveMeta(); };
  function takeToken(t) {
    if (!t || !t.access_token) throw new Error((t && t.error) || 'access_denied');
    if (t.scope && !/drive\.file/.test(t.scope)) { dropToken(); throw new Error('noscope'); }
    if (meta.reAuth) { meta.reAuth = false; meta.email = null; saveMeta(); }   // شاید دوسرا جی میل چنا ہو — نام دوبارہ پوچھیں
    token = t.access_token; tokenExp = Date.now() + (Number(t.expires_in) || 3600) * 1000;
    return token;
  }
  const askOpts = () => { const again = !meta.email || meta.reAuth; return { prompt: again ? 'select_account consent' : '', hint: again ? '' : meta.email }; };
  let auth = null;   // گوگل کی کھلی ہوئی کھڑکی: ایک وقت میں ایک
  function getToken(interactive) {
    if (live()) return Promise.resolve(token);
    if (!interactive) return Promise.reject(new Error('need-consent'));
    if (!clientId()) return Promise.reject(new Error('no-client'));
    if (!navigator.onLine) return Promise.reject(new Error('offline'));
    if (auth) return auth.p;
    const a = auth = { at: Date.now() };
    a.p = new Promise((res, rej) => { a.stop = m => rej(new Error(m)); (APK ? apkToken : webToken)().then(res, rej); });
    const end = () => { if (auth === a) auth = null; };
    a.p.then(end, end);
    return a.p;
  }
  function webToken() {
    return loadGis().then(() => new Promise((res, rej) => {
      if (!tokenClient || tokenClient._cid !== clientId()) {
        tokenClient = google.accounts.oauth2.initTokenClient({ client_id: clientId(), scope: SCOPE, callback: () => {} });
        tokenClient._cid = clientId();
      }
      tokenClient.callback = t => { try { res(takeToken(t)); } catch (e) { rej(e); } };
      tokenClient.error_callback = e => rej(new Error(e?.type || 'popup'));
      tokenClient.requestAccessToken(askOpts());
    }));
  }
  /* کروم سے اجازت کے بغیر لوٹ آئیں تو 6 سیکنڈ میں، کروم کھلے ہی نہیں تو 15 سیکنڈ میں صاف پیغام — کبھی اٹکا نہیں رہتا */
  function apkToken() {
    if (!window.PBTApp?.googleToken) return Promise.reject(new Error('oldapk'));
    return new Promise((res, rej) => {
      let hid = false, tmr = setTimeout(() => { if (!hid) end(rej, new Error('noopen')); }, 15000);
      const vis = () => { if (document.hidden) { hid = true; clearTimeout(tmr); return; } if (hid) { clearTimeout(tmr); tmr = setTimeout(() => end(rej, new Error('back')), 6000); } };
      const end = (f, v) => { clearTimeout(tmr); document.removeEventListener('visibilitychange', vis); f(v); };
      document.addEventListener('visibilitychange', vis);
      window.PBTApp.googleToken({ scope: SCOPE, ...askOpts() })
        .then(t => end(res, takeToken(t))).catch(e => end(rej, e instanceof Error ? e : new Error('access_denied')));
    });
  }

  async function api(url, opt = {}, ms = 180000) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    let r; try { r = await fetch(url, { ...opt, signal: c.signal, headers: { Authorization: 'Bearer ' + token, ...(opt.headers || {}) } }); }
    catch (e) { throw new Error(e?.name === 'AbortError' ? 'timeout' : 'net'); } finally { clearTimeout(t); }
    if (r.status === 401) { token = null; tokenExp = 0; throw new Error('expired'); }
    if (!r.ok) {
      let why = ''; try { const e = (await r.json()).error || {}; why = e.errors?.[0]?.reason || e.status || ''; } catch (e) {}
      if (r.status === 403 && (!why || /insufficient|PERMISSION_DENIED/i.test(why))) { dropToken(); throw new Error('noscope'); }
      throw new Error(`http ${r.status} ${why}`.trim());
    }
    return r;
  }
  const DRIVE = 'https://www.googleapis.com/drive/v3/files';
  const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

  async function whoAmI() {
    try {
      const r = await api('https://www.googleapis.com/oauth2/v3/userinfo');
      const j = await r.json(); if (j.email) { meta.email = j.email; saveMeta(); }
    } catch (e) {}
  }

  async function ensureFolder() {
    if (meta.folderId) {
      try {
        const j = await (await api(`${DRIVE}/${meta.folderId}?fields=id,trashed`)).json();
        if (!j.trashed) return meta.folderId;
      } catch (e) { if (!/^http 40[34]/.test(e.message)) throw e; }
      meta.folderId = null; meta.latestId = null;
    }
    const q = encodeURIComponent(`(name='${FOLDER_NAME}' or name='${OLD_FOLDER}') and mimeType='application/vnd.google-apps.folder' and trashed=false`);
    const found = await (await api(`${DRIVE}?q=${q}&fields=files(id)&spaces=drive`)).json();
    if (found.files?.length) { meta.folderId = found.files[0].id; saveMeta(); return meta.folderId; }
    const made = await (await api(DRIVE + '?fields=id', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' })
    })).json();
    meta.folderId = made.id; saveMeta(); return made.id;
  }

  async function listFiles() {
    const folder = await ensureFolder();
    const q = encodeURIComponent(`'${folder}' in parents and trashed=false`);
    const j = await (await api(`${DRIVE}?q=${q}&orderBy=modifiedTime desc&pageSize=200&fields=files(id,name,modifiedTime,size,appProperties)`)).json();
    return j.files || [];
  }

  function multipart(metaObj, content) {
    const b = 'maktaba' + Date.now();
    return {
      headers: { 'Content-Type': `multipart/related; boundary=${b}` },
      body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metaObj)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${b}--`
    };
  }

  async function upload(name, content, books, existingId, slot = 'manual') {
    const props = { appProperties: { books: String(books), app: 'maktaba-aziz', slot } };
    /* MA#209: گوگل 5MB سے بڑی فائل multipart میں نہیں لیتا — بڑا ریکارڈ resumable راستے سے (مدرسہ MD#230) */
    const blob = new Blob([content], { type: 'application/json' });
    if (blob.size > 4 * 1024 * 1024) {
      const mo = existingId ? props : { name, mimeType: 'application/json', parents: [meta.folderId], ...props };
      const s = await api(`${UPLOAD}${existingId ? '/' + existingId : ''}?uploadType=resumable&fields=id`, { method: existingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/json', 'X-Upload-Content-Length': String(blob.size) }, body: JSON.stringify(mo) });
      return (await api(s.headers.get('Location'), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: blob }, 600000)).json();
    }
    if (existingId) {
      const m = multipart(props, content);
      return (await api(`${UPLOAD}/${existingId}?uploadType=multipart&fields=id`, { method: 'PATCH', ...m })).json();
    }
    const m = multipart({ name, mimeType: 'application/json', parents: [meta.folderId], ...props }, content);
    return (await api(`${UPLOAD}?uploadType=multipart&fields=id`, { method: 'POST', ...m })).json();
  }

  // ---------- یادداشتوں کی تصاویر: بیک اپ فولڈر کے اندر «images» فولڈر میں، ہر تصویر ایک بار ----------
  async function imgFolder() {
    const parent = await ensureFolder();
    if (meta.imgFolder && meta.imgParent === parent) return meta.imgFolder;
    const q = encodeURIComponent(`name='images' and '${parent}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`);
    const f = await (await api(`${DRIVE}?q=${q}&fields=files(id)`)).json();
    let id = f.files?.[0]?.id;
    if (!id) id = (await (await api(DRIVE + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'images', mimeType: 'application/vnd.google-apps.folder', parents: [parent] }) })).json()).id;
    /* MA#204: نیا اکاؤنٹ / نیا فولڈر — «محفوظ» صرف وہی گنیں جو اس فولڈر میں واقعی ہیں (پہلے اکاؤنٹ بدلنے پر پرانے سکین نئی ڈرائیو میں نہیں جاتے تھے) */
    const up = {}; let pt = '';
    do {
      const j = await (await api(`${DRIVE}?q=${encodeURIComponent(`'${id}' in parents and trashed=false`)}&pageSize=1000&fields=nextPageToken,files(id,name)${pt ? '&pageToken=' + encodeURIComponent(pt) : ''}`)).json();
      (j.files || []).forEach(f => { const m = /^img-(.+)\.jpg$/.exec(f.name); if (m) up[m[1]] = f.id; }); pt = j.nextPageToken || '';
    } while (pt);
    meta.imgUp = up; meta.imgFolder = id; meta.imgParent = parent; saveMeta(); return id;
  }
  async function syncImgs(onp) {
    const N = window.MA_NOTES; if (!N) return;
    const all = N.imgIds(); if (!all.length) return;
    const fid = await imgFolder(); meta.imgUp = meta.imgUp || {}; let k = 0;
    const todo = all.filter(id => !meta.imgUp[id]); if (!todo.length) return;
    for (const id of todo) { k++; try { onp && onp(k, todo.length); } catch (e) {}
      const blob = await N.imgGet(id); if (!blob) continue;
      const bd = 'mkimg' + Date.now();
      const body = new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: `img-${id}.jpg`, parents: [fid], appProperties: { app: 'maktaba-aziz-img', id } })}\r\n--${bd}\r\nContent-Type: image/jpeg\r\n\r\n`, blob, `\r\n--${bd}--`]);
      const r = await (await api(`${UPLOAD}?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${bd}` }, body })).json();
      meta.imgUp[id] = r.id; saveMeta();
    }
  }
  async function fetchImgs() {
    const N = window.MA_NOTES; if (!N) return 0;
    const miss = []; for (const id of N.imgIds()) if (!(await N.imgHas(id))) miss.push(id);
    if (!miss.length) return 0;
    const fid = await imgFolder(); let n = 0;
    meta.imgUp = meta.imgUp || {};
    for (const id of miss) {
      try {
        const q = encodeURIComponent(`name='img-${id}.jpg' and '${fid}' in parents and trashed=false`);
        const f = (await (await api(`${DRIVE}?q=${q}&fields=files(id)`)).json()).files?.[0]; if (!f) continue;
        const blob = await (await api(`${DRIVE}/${f.id}?alt=media`)).blob();
        await N.imgPut(id, new Blob([blob], { type: 'image/jpeg' })); meta.imgUp[id] = f.id; n++;
      } catch (e) { if (/^(expired|noscope|net|timeout)$/.test(e.message)) throw e; }
    }
    saveMeta(); return n;
  }

  /* 📊 MA#183 (مالک کا حکم): ہاتھ سے بیک اپ (گول نشان / کارڈ / شام کی یاد دہانی) پر سامنے صاف پراگرس پٹی 0 → 100٪،
     پھر خلاصہ: کتنی کتابیں، حوالے / یادداشتیں، سکین صفحات، موضوعات، پروگرام — کس فولڈر میں کس فائل کے نام سے۔ */
  let pv = null;
  let pvAgain = null;
  function pvShow() {
    if (pv) pv.remove();
    pv = document.createElement('div'); pv.id = 'maBkProg'; pv.setAttribute('role', 'dialog');
    pv.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(10,40,20,.72);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl';
    pv.innerHTML = `<div style="background:#fffaf0;border-radius:20px;max-width:420px;width:100%;padding:18px 16px;text-align:center;border-top:7px solid #15803d;line-height:1.9;color:#14532d;box-shadow:0 10px 30px rgba(0,0,0,.35)">
      <div style="font-size:40px;line-height:1.2">☁️</div><b style="display:block;font-size:19px">گوگل ڈرائیو بیک اپ</b>
      <div data-p="t" style="font-size:15px;color:#1f2937;min-height:28px">شروع ہو رہا ہے…</div>
      <div style="height:16px;background:#e5e7eb;border-radius:999px;overflow:hidden;margin:8px 0;direction:ltr"><i data-p="b" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#16a34a,#22c55e);transition:width .4s"></i></div>
      <b data-p="n" style="font:800 20px Arial,sans-serif;direction:ltr;display:block">0%</b><div data-p="s"></div></div>`;
    pv.addEventListener('click', e => { const b = e.target.closest('[data-p="x"],[data-p="r"]'); if (!b) return; const go = b.dataset.p === 'r' && pvAgain; pv.remove(); pv = null; if (go) go(); });
    document.body.appendChild(pv); return pv;
  }
  function pvSet(pct, t) { if (!pv || !document.body.contains(pv)) return; pct = Math.max(0, Math.min(100, Math.round(pct)));
    pv.querySelector('[data-p="b"]').style.width = pct + '%'; pv.querySelector('[data-p="n"]').textContent = pct + '%'; if (t) pv.querySelector('[data-p="t"]').textContent = t; }
  function pvDone(html, ok) { if (!pv || !document.body.contains(pv)) return; if (ok) pvSet(100, '✅ بیک اپ مکمل');
    pv.querySelector('[data-p="s"]').innerHTML = html + '<button type="button" class="btn" data-p="x" style="width:100%;justify-content:center;margin-top:10px">ٹھیک ہے</button>'; }
  /* MA#209: ناکامی کا ایک ہی کارڈ — اصل وجہ + سیدھا حل والا بٹن (جی میل چننے کی کھڑکی یا دوبارہ کوشش) */
  function pvFail(e, title, again) {
    const w = why(e.message || '');
    pvShow(); pvSet(0, '⚠️ ' + title); pvAgain = () => { if (w.acct) switchAcct(); again(); };
    pvDone(`<div style="color:#b91c1c;font-size:15px">${w.t}</div>` + (w.no ? '' : `<button type="button" class="btn" data-p="r" style="width:100%;justify-content:center;margin-top:10px;background:#15803d;border-color:#15803d;color:#fff">${w.acct ? '☁️ جی میل چن کر ڈرائیو جوڑیں' : '🔁 دوبارہ کوشش کریں'}</button>`), false);
  }
  function why(m) {
    if (m === 'offline' || m === 'net' || m === 'timeout' || m === 'gis') return { t: 'انٹرنیٹ سست ہے یا ٹوٹ گیا۔ اچھے انٹرنیٹ پر دوبارہ کوشش کریں۔' };
    if (m === 'oldapk') return { no: 1, t: 'یہ ایپ پرانی ہے، اس میں گوگل ڈرائیو نہیں چلتی۔ HELP سے نئی ایپ منگوا کر اسی کے اوپر لگائیں، ریکارڈ ویسا ہی رہے گا۔' };
    if (m === 'noopen' || /popup_failed/.test(m)) return { t: 'گوگل کا صفحہ نہیں کھلا۔ فون میں Google Chrome لگا ہو اور تازہ ہو، پھر دوبارہ کوشش کریں۔' };
    if (m === 'noscope') return { acct: 1, t: 'جی میل چن لیا گیا مگر ڈرائیو کی اجازت نہیں ملی۔ نیچے کا بٹن دبائیں، اور اجازت والے صفحے پر «Google Drive» کے سامنے ✓ لگا کر Continue دبائیں۔' };
    if (/storageQuota|quotaExceeded/i.test(m)) return { acct: 1, t: 'آپ کی گوگل ڈرائیو کی جگہ بھر گئی ہے۔ ڈرائیو میں جگہ خالی کریں، یا دوسرا جی میل چنیں۔' };
    if (/rateLimit/i.test(m) || /^http 5/.test(m)) return { t: 'گوگل ابھی مصروف ہے۔ دو منٹ بعد دوبارہ کوشش کریں۔' };
    if (m === 'back' || m === 'popup_closed' || /denied|popup/.test(m)) return { acct: 1, t: 'گوگل کی اجازت پوری نہیں ہوئی۔ جی میل چنیں، Continue دبائیں' + (APK ? '، پھر سبز «📲 ایپ میں واپس جائیں» دبائیں۔' : '۔') };
    if (m === 'expired') return { acct: 1, t: 'گوگل کی اجازت ختم ہو گئی۔ جی میل دوبارہ چنیں۔' };
    return { acct: 1, t: `گوگل ڈرائیو نہیں جڑی۔ جی میل دوبارہ چنیں۔ <small dir="ltr">(${String(m).replace(/[<>&]/g, '').slice(0, 60)})</small>` };
  }
  function switchAcct() {
    meta.email = null; meta.folderId = null; meta.latestId = null; meta.dailyId = null; meta.imgFolder = null; dropToken(); render();
  }
  const nf = n => Number(n || 0).toLocaleString('en-US');
  function summary(data, dailyName) {
    const N = window.MA_NOTES, scans = N ? N.imgIds().length : 0, notes = (data.notes || []).length, topics = (data.topics || []).length, progs = (data.progs || []).length;
    let pf = ''; try { if (localStorage.getItem(PF_KEY) === dayStamp()) pf = '<div>📱 فون کے <b>Downloads</b> میں بھی آج کی فائل «MERA MAKTABA …json» محفوظ ہے۔</div>'; } catch (e) {}
    return `<div style="text-align:right;font-size:15px;background:#ecfdf5;border-radius:12px;padding:8px 12px;margin-top:8px;line-height:2">
      <div>📚 کتابیں: <b>${nf((data.books || []).length)}</b></div><div>📝 حوالے / یادداشتیں: <b>${nf(notes)}</b></div>
      <div>📷 سکین شدہ صفحات: <b>${nf(scans)}</b></div><div>📁 موضوعات: <b>${nf(topics)}</b> · 📅 پروگرام: <b>${nf(progs)}</b></div>
      ${(data.articles || []).length ? `<div>✍️ مضامین: <b>${nf(data.articles.length)}</b></div>` : ''}
      ${meta.big && meta.big.day === dayStamp() ? `<div style="color:#b45309">📌 Drive میں ${nf(meta.big.n)} کتابوں کا پرانا بیک اپ بھی ہے — وہ الگ محفوظ رکھ لیا۔ واپس لانا ہو تو «📱 فون میں بیک اپ» ← «ری اسٹور» دبائیں۔</div>` : ''}
      <hr style="border:0;border-top:1px dashed #86efac;margin:6px 0">
      <div>☁️ گوگل ڈرائیو (${meta.email ? `<span dir="ltr">${meta.email}</span>` : ''}) ← فولڈر <b dir="ltr">«${FOLDER_NAME}»</b></div>
      <div style="direction:ltr;text-align:left;font:600 13px Arial,sans-serif">📄 ${LATEST_NAME}<br>📄 ${dailyName}<br>🖼️ images/ (${nf(scans)} pages)</div>${pf}</div>`;
  }

  /* 🛡️ MA#196: Drive کے «تازہ ترین» میں اس فون سے کہیں زیادہ کتابیں ہوں (نیا فون / ریکارڈ مٹ گیا) تو اس کے اوپر نہیں لکھتے —
     اس کا نام بدل کر الگ رکھ لیتے ہیں اور نئی «تازہ ترین» فائل بنتی ہے؛ یوں پرانا بھرا ریکارڈ کبھی نہیں مٹتا */
  async function keepBig(id, n) {
    if (!id) return id;
    let f; try { f = await (await api(`${DRIVE}/${id}?fields=id,name,modifiedTime,appProperties,trashed`)).json(); } catch (e) { if (/^http 404/.test(e.message)) return null; throw e; }
    if (f.trashed || f.name !== LATEST_NAME) return null;   // کسی دوسرے فون نے اسے الگ رکھ لیا — اپنی نئی «تازہ ترین» بنے
    const old = Number(f.appProperties?.books) || 0;
    if (old < 4 || n >= old * 0.7) return id;
    await api(`${DRIVE}/${id}?fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: `maktaba-aziz-${dayStamp(new Date(f.modifiedTime))}-bhara.json` }) });
    meta.latestId = null; meta.big = { n: old, day: dayStamp() }; saveMeta();
    return null;
  }

  // ---------- بیک اپ ----------
  // slot: 'manual' (دستی/خودکار تبدیلی پر) یا '08' / '14' / '20' (مقررہ اوقات)
  async function backup(interactive, slot = 'manual', slotKey = null, again = false) {
    if (busy && interactive && auth && Date.now() - auth.at > 3000) { auth.stop('back'); await new Promise(r => setTimeout(r, 0)); }   // گوگل کی کھڑکی چھوڑ کر آئے — نئے سرے سے
    if (busy) { if (interactive && slot === 'manual') { pvShow(); pvSet(50, '⏳ ایک بیک اپ پہلے سے چل رہا ہے — مکمل ہونے دیں…'); const w = setInterval(() => { if (!busy) { clearInterval(w); pvDone(meta.lastDrive && dayStamp(new Date(meta.lastDrive)) === dayStamp() ? summary(host().snapshot(), `maktaba-aziz-${dayStamp()}.json`) : '', true); } }, 1000); } return false; }
    busy = true; let retry = false;
    const show = interactive && slot === 'manual'; if (show) { pvShow(); pvSet(3, 'تیاری…'); }
    try { if (host().ready) await host().ready(); } catch (e) {}   // پروگراموں کی تصویریں IndexedDB سے آ جائیں
    window.dispatchEvent(new Event('pbt-bk-snap'));
    const data = host().snapshot();
    const n = data.books.length;
    if (!n && (meta.lastBooks || 0) > 0 && !(interactive && confirm(`⚠️ فون میں ابھی کوئی کتاب نہیں — Drive کا پچھلا بیک اپ (${meta.lastBooks} کتب) خالی سے بدل جائے گا۔\n\nریکارڈ غائب ہے تو «Drive سے واپس لائیں» کریں۔ پھر بھی خالی بیک اپ بنانا ہے؟`))) { busy = false; return false; }
    progress = `Drive پر ${n} کتب محفوظ ہو رہی ہیں…`; render();
    try {
      if (show) pvSet(8, live() ? 'گوگل اکاؤنٹ…' : 'جی میل چنیں اور «Google Drive» کے سامنے ✓ لگائیں…');
      await getToken(interactive);
      if (!meta.email) await whoAmI();
      if (show) pvSet(18, `ڈرائیو میں فولڈر «${FOLDER_NAME}»…`);
      await ensureFolder();
      if (show) pvSet(28, `${nf(n)} کتابیں، حوالے اور یادداشتیں جمع ہو رہی ہیں…`);
      const content = JSON.stringify({ app: 'maktaba-aziz', version: host().version, savedAt: new Date().toISOString(), slot, ...data });
      // تازہ ترین فائل
      let latestId = meta.latestId;
      if (!latestId) {
        const q = encodeURIComponent(`name='${LATEST_NAME}' and '${meta.folderId}' in parents and trashed=false`);
        const f = await (await api(`${DRIVE}?q=${q}&fields=files(id)`)).json();
        latestId = f.files?.[0]?.id || null;
      }
      latestId = await keepBig(latestId, n);
      if (show) pvSet(40, 'تازہ ترین فائل بھیجی جا رہی ہے…');
      try { const r = await upload(LATEST_NAME, content, n, latestId, slot); meta.latestId = r.id; }
      catch (e) { if (latestId && /404/.test(e.message)) { const r = await upload(LATEST_NAME, content, n, null, slot); meta.latestId = r.id; } else throw e; }
      const today = dayStamp();
      if (show) pvSet(55, 'آج کی نقل بھیجی جا رہی ہے…');
      if (slot === 'manual') {
        // دن کی دستی نقل (دن میں ایک فائل، ہر بار تازہ)
        const dailyName = `maktaba-aziz-${today}.json`;
        if (meta.dailyDay === today && meta.dailyId) {
          try { await upload(dailyName, content, n, meta.dailyId, slot); } catch (e) { meta.dailyId = (await upload(dailyName, content, n, null, slot)).id; }
        } else {
          meta.dailyId = (await upload(dailyName, content, n, null, slot)).id; meta.dailyDay = today;
          cleanupOld().catch(() => {});
        }
      } else {
        // مقررہ وقت کی الگ نقل: دن 12، رات 9
        const key = slotKey || `${today}-${slot}`;
        await upload(`maktaba-aziz-${key}00.json`, content, n, null, slot);
        meta.lastSlot = key;
        cleanupOld().catch(() => {});
      }
      meta.lastDrive = new Date().toISOString(); meta.lastBooks = n; meta.pending = false;
      if (window.MA_DIARY) meta.diarySig = window.MA_DIARY.sig();
      saveMeta();
      if (window.MA_SRVBK) window.MA_SRVBK.push(true);   // MA#200: سرور کی محفوظ نقل بھی اسی وقت
      if (show) pvSet(70, '📷 سکین صفحات…');
      let imgErr = false;
      try { await syncImgs(show ? (k, t) => pvSet(70 + 28 * k / t, `📷 سکین صفحات بھیجے جا رہے ہیں: ${nf(k)} / ${nf(t)}`) : null); } catch (e) { imgErr = true; console.warn('img sync', e); }
      if (show) pvDone(summary(data, `maktaba-aziz-${today}.json`) + (imgErr ? '<div style="color:#b45309;font-size:14px;margin-top:6px">⚠️ کچھ سکین صفحات ابھی نہیں گئے (انٹرنیٹ) — اگلے بیک اپ میں خود چلے جائیں گے۔</div>' : ''), true);
      return n;
    } catch (e) {
      /* پرانا فولڈر / فائل اس اجازت سے باہر ہو تو اسے چھوڑ کر ایک بار خود نئی بنائیں */
      if (!again && /appNotAuthorized|^http 404/.test(e.message)) { meta.folderId = null; meta.latestId = null; meta.dailyId = null; saveMeta(); retry = true; return false; }
      if (show) pvFail(e, 'بیک اپ نہیں ہوا', () => both());
      handleErr(e, interactive);
      return false;
    } finally { busy = false; progress = ''; render(); if (retry) return backup(interactive, slot, slotKey, true); }
  }

  async function cleanupOld() {
    const cutoff = dayStamp(new Date(Date.now() - KEEP_DAILY * 864e5));
    const every = (await listFiles()).filter(f => /\.json$/.test(f.name)), bk = f => Number(f.appProperties?.books) || 0;
    const best = every.reduce((m, f) => !m || bk(f) > bk(m) || (bk(f) === bk(m) && Number(f.size || 0) > Number(m.size || 0)) ? f : m, null);   // 🛡️ MA#196: سب سے بھرا بیک اپ کبھی نہیں مٹتا
    const files = every.filter(f => f !== best && /^maktaba-aziz-\d{4}-\d\d-\d\d/.test(f.name) && f.name.slice(13, 23) < cutoff);
    for (const f of files) await api(`${DRIVE}/${f.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
  }

  // ---------- مقررہ اوقات: دن 12، رات 9 ----------
  const SLOTS = [12, 21];   /* MA#198 (مالک کا حکم، 26 دسمبر 2026): سب ایپس کا ایک ہی وقت — پہلے صبح 8، دوپہر 2، رات 9 */
  function dueSlot() {
    const now = new Date();
    // آج کا سب سے آخری گزرا ہوا وقت؛ نہ ہو تو کل رات 9
    let d = new Date(now), h = [...SLOTS].reverse().find(x => now.getHours() >= x);
    if (h === undefined) { d = new Date(now.getTime() - 864e5); h = 21; }
    const key = `${dayStamp(d)}-${pad(h)}`;
    return key === meta.lastSlot ? null : { key, slot: pad(h) };
  }
  let slotWaiting = null;
  async function checkSchedule() {
    if (!meta.auto || !clientId() || !navigator.onLine || busy || !meta.email || meta.reAuth) return;
    const due = dueSlot(); if (!due) return;
    if (!host().snapshot().books.length) return;
    if (live()) { await backup(false, due.slot, due.key); return; }
    // ٹوکن نہیں — اگلے ٹچ پر خاموشی سے اجازت لے کر بیک اپ (پاپ اپ بغیر ٹچ کے بلاک ہوتا ہے)
    slotWaiting = due; render();
  }
  document.addEventListener('pointerdown', () => {
    if (!slotWaiting || busy) return;
    const slot = slotWaiting; slotWaiting = null;
    getToken(true).then(() => backup(false, slot.slot, slot.key)).catch(() => { slotWaiting = slot; });
  }, true);

  function slotLabel(f) {
    if (f.name === LATEST_NAME) return 'تازہ ترین بیک اپ';
    const g = f.name.match(/^maktaba-aziz-(\d{4})-(\d\d)-(\d\d)-bhara\.json$/);
    if (g) return `📌 <bdi dir="ltr">${g[3]}/${g[2]}/${g[1]}</bdi> · بھرا ہوا پرانا بیک اپ`;
    const m = f.name.match(/^maktaba-aziz-(\d{4})-(\d\d)-(\d\d)(?:-(\d\d)00)?\.json$/);
    if (!m) return f.name;
    const d = `${m[3]}/${m[2]}/${m[1]}`;
    const t = { '08': 'صبح 8 بجے', '12': 'دن 12 بجے', '14': 'دوپہر 2 بجے', '20': 'رات 8 بجے', '21': 'رات 9 بجے' }[m[4]];
    return t ? `<bdi dir="ltr">${d}</bdi> · ${t}` : `<bdi dir="ltr">${d}</bdi> · دستی`;
  }

  let lastErr = '';
  function handleErr(e, interactive) {
    console.warn('drive', e);
    lastErr = '';
    const m = e.message || '';
    if (m === 'need-consent') return;                 // خاموش کوشش — بعد میں
    if (!interactive && m === 'expired') return;
    const msg = m === 'no-client' ? 'پہلے Google Client ID درج کریں' : why(m).t.replace(/<[^>]*>/g, '');
    lastErr = msg;
    if (!capActive && !pv) toast(msg);   // کارڈ سامنے ہو تو وہی کافی
  }

  // ---------- بحال کرنا ----------
  async function openRestore() {
    const box = $('driveRestore');
    box.hidden = false;
    /* 🛡️ MA#196: فون کے اندر کی کاپیاں پہلے (نیٹ نہ ہو تب بھی)، پھر Drive والی */
    const copies = window.MA_COPY ? (await window.MA_COPY.list()).filter((c, i) => i < 5 || c.best) : [];
    const mine = copies.map(c => `<button type="button" class="dr-file" data-id="p:${c.id}" data-n="${c.n}"><span class="dr-n" dir="ltr">${c.n}<small>کتب</small></span><span class="dr-t"><b>📱 فون کی کاپی · <bdi dir="ltr">${when(new Date(c.at).toISOString())}</bdi>${c.kind === 'pre' ? ' · بحالی سے پہلے' : c.best ? ' · 📌 سب سے بھری' : ''}</b></span></button>`).join('');
    box.innerHTML = mine + `<p class="dr-wait"><span class="spin"></span>Drive سے فائلیں آ رہی ہیں…</p>`;
    try {
      await getToken(true);
      if (!meta.email) await whoAmI();
      const files = (await listFiles()).filter(f => /\.json$/.test(f.name));
      if (!files.length) { box.innerHTML = mine + `<p class="dr-wait">Drive پر کوئی بیک اپ نہیں ملا</p>`; return; }
      files.sort((a, b) => (b.name === LATEST_NAME) - (a.name === LATEST_NAME) || b.modifiedTime.localeCompare(a.modifiedTime));
      box.innerHTML = mine + files.slice(0, 120).map(f => {
        const n = f.appProperties?.books ?? '?';
        const lbl = f.name === LATEST_NAME ? `تازہ ترین · <bdi dir="ltr">${when(f.modifiedTime)}</bdi>` : slotLabel(f);
        return `<button type="button" class="dr-file" data-id="${f.id}" data-n="${n}">
          <span class="dr-n" dir="ltr">${n}<small>کتب</small></span><span class="dr-t"><b>${lbl}</b></span></button>`;
      }).join('');
    } catch (e) { if (mine) box.innerHTML = mine + `<p class="dr-wait">Drive کی فائلیں ابھی نہیں آ سکیں</p>`; else box.hidden = true; pvFail(e, 'ڈرائیو نہیں جڑی', openRestore); }
  }

  function askRestore(btn) {
    const { id, n, l } = btn.dataset;
    const box = $('driveRestore');
    box.querySelectorAll('.dr-ask').forEach(x => x.remove());
    btn.insertAdjacentHTML('afterend', `<div class="dr-ask"><span>${n} کتب واپس لائیں؟ فون کا موجودہ ریکارڈ بدل جائے گا</span>
      <button type="button" class="btn danger small" data-yes="${id}">ہاں</button><button type="button" class="btn ghost small" data-no="1">نہیں</button></div>`);
  }
  async function restoreFile(id) {
    closeBox(); capActive = true;
    if (id.startsWith('p:')) {   // 📱 فون کی کاپی
      capStart('فون کی کاپی سے ری اسٹور ہو رہا ہے…');
      try {
        const c = await window.MA_COPY.get(id.slice(2)); if (!c || !c.data) throw new Error('bad');
        await window.MA_COPY.add('pre');
        host().replace(c.data);
        capEnd(true, `ری اسٹور مکمل — ${c.n} کتب واپس آ گئیں`);
        setTimeout(() => location.reload(), 1800);
      } catch (e) { capEnd(false, 'ری اسٹور نہیں ہو سکا'); }
      finally { capActive = false; }
      return;
    }
    capStart('Drive سے ری اسٹور ہو رہا ہے…');
    try {
      await getToken(true);
      const j = await (await api(`${DRIVE}/${id}?alt=media`)).json();
      if (!j || !Array.isArray(j.books)) throw new Error('bad');
      if (window.MA_COPY) await window.MA_COPY.add('pre');   // 🛡️ MA#196
      host().replace(j);
      meta.lastDrive = new Date().toISOString(); meta.pending = false; meta.lastBooks = j.books.length; saveMeta(); render();
      let ni = 0; try { capStart('یادداشتوں کی تصاویر واپس آ رہی ہیں…'); ni = await fetchImgs(); } catch (e) { console.warn(e); }
      capEnd(true, `ری اسٹور مکمل — ${j.books.length} کتب واپس آ گئیں` + (ni ? ` · ${ni} تصاویر` : ''));
    } catch (e) {
      handleErr(e, true);
      capEnd(false, e.message === 'bad' ? 'یہ فائل درست بیک اپ نہیں' : (lastErr || 'ری اسٹور نہیں ہو سکا'));
    } finally { capActive = false; }
  }

  // ---------- خودکار بیک اپ ----------
  function onChanged() {
    meta.pending = true; meta.lastChange = new Date().toISOString(); saveMeta(); render();
    if (!meta.auto || !clientId() || !navigator.onLine) return;
    const hasToken = live();
    // پہلے اجازت دی جا چکی ہو تو (اسی ٹچ کے دوران) خاموشی سے نیا ٹوکن لے لیں — ہر تبدیلی Drive تک پہنچے
    if (!hasToken && meta.email && !meta.reAuth) getToken(true).catch(() => {});
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      // ہیلپ ڈیسک #149: ریکارڈ اچانک صفر ہو (مٹ گیا ہو) تو خالی بیک اپ اچھے «تازہ ترین» کے اوپر نہ لکھیں
      if (!host().snapshot().books.length && (meta.lastBooks || 0) > 0) return;
      if (live() && navigator.onLine) backup(false);
    }, AUTO_DELAY);
  }

  // ---------- صفحے پر کیپسول پروگریس (0% → 100% → ✓) ----------
  let capTimer = null, capPct = 0, capActive = false;
  function capsule() {
    let c = $('maCap');
    if (!c) {
      c = document.createElement('div'); c.id = 'maCap'; c.className = 'ma-cap'; c.setAttribute('role', 'status');
      c.innerHTML = `<span class="mc-ico"></span><span class="mc-body"><span class="mc-lbl"></span><span class="mc-bar"><i></i></span></span><b class="mc-pct" dir="ltr">0%</b>`;
      document.body.appendChild(c);
    }
    return c;
  }
  function capStart(label) {
    const c = capsule(); clearInterval(capTimer); clearTimeout(c._hide);
    c.className = 'ma-cap show'; capPct = 0;
    c.querySelector('.mc-lbl').textContent = label;
    c.querySelector('.mc-ico').innerHTML = DRIVE_ICO;
    const set = () => { c.querySelector('i').style.width = capPct + '%'; c.querySelector('.mc-pct').textContent = Math.round(capPct) + '%'; };
    set();
    capTimer = setInterval(() => { capPct = Math.min(92, capPct + Math.max(0.6, (92 - capPct) / 14)); set(); }, 120);
  }
  function capEnd(ok, label) {
    const c = capsule(); clearInterval(capTimer);
    if (ok) { capPct = 100; c.querySelector('i').style.width = '100%'; c.querySelector('.mc-pct').textContent = '100%'; }
    setTimeout(() => {
      c.className = 'ma-cap show ' + (ok ? 'done' : 'fail');
      c.querySelector('.mc-lbl').textContent = label;
      c.querySelector('.mc-ico').innerHTML = ok ? '✓' : '✕';
      c.querySelector('.mc-pct').textContent = ok ? '' : '';
      c._hide = setTimeout(() => { c.className = 'ma-cap'; }, ok ? 2600 : 4000);
    }, ok ? 250 : 0);
  }
  const DRIVE_ICO = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0f9d58" d="M8 3h8l7 12h-8z"/><path fill="#4285f4" d="M1 15l4 7h14l-4-7z"/><path fill="#f4b400" d="M8 3L1 15l4 7 7-12z"/></svg>';
  function closeBox() {
    const box = $('backupBox'); if (box) box.hidden = true;
    $('btnBackup')?.setAttribute('aria-expanded', 'false');
    const r = $('driveRestore'); if (r) r.hidden = true;
  }

  // ---------- UI ----------
  /* 📷 MA#204 (مالک کا حکم، 29 دسمبر 2026): سکین صفحات سرور پر نہیں، گاہک کی اپنی گوگل ڈرائیو میں — الگ خانہ جس میں صاف لکھا ہو کہ کتنے محفوظ ہیں، کتنے رہتے ہیں */
  function scanBox() {
    const o = $('maScanLine'), N = window.MA_NOTES; if (!o || !N) return;
    let ids = []; try { ids = N.imgIds(); } catch (e) { return; }
    const up = meta.imgUp || {}, ok = ids.filter(i => up[i]).length, left = ids.length - ok, on = !!(meta.email && meta.lastDrive), bl = gateBlocked(), n = v => `<span class="maSrvN">${nf(v)}</span>`;
    o.className = !ids.length || !left ? '' : 'wait';
    o.innerHTML = `📷 <b>سکین صفحات</b> — آپ کی گوگل ڈرائیو میں<br>${!ids.length ? 'ابھی کوئی سکین صفحہ نہیں' : !left ? `✅ سب محفوظ: ${n(ok)} صفحات` : on ? `✅ محفوظ: ${n(ok)} · ⏳ باقی: ${n(left)}` : `⏳ ${n(left)} صفحات ابھی صرف اس فون میں ہیں`}
      ${on ? `<small>📁 ڈرائیو کا فولڈر: <span class="maSrvN">${FOLDER_NAME} / images</span><br>📧 <span class="maSrvN">${String(meta.email).replace(/[<>&]/g, '')}</span></small>` : ''}
      <small>یہ صفحات ہمارے سرور پر نہیں جاتے، صرف آپ کی اپنی گوگل ڈرائیو میں محفوظ ہوتے ہیں</small>${!left ? '' : bl ? '<small>گوگل ڈرائیو کا بیک اپ «میرا مکتبہ» کی موبائل ایپ میں چلتا ہے</small>' : `<button type="button">☁️ ${on ? 'باقی صفحات ابھی محفوظ کریں' : 'گوگل ڈرائیو جوڑ کر محفوظ کریں'}</button>`}`;
    const b = o.querySelector('button'); if (b) { b.disabled = busy; b.onclick = () => both(); }
  }
  function render() {
    scanBox();
    const chip = $('btnBackup');
    if (chip) {
      chip.classList.toggle('warn', !!meta.pending || !meta.lastDrive);
      chip.classList.toggle('safe', !meta.pending && !!meta.lastDrive);
    }
    const st = $('driveStatus'); if (!st) return;
    if (!clientId()) {
      st.innerHTML = `<span class="ds warn">Client ID درج کریں</span>`;
    } else if (busy) {
      st.innerHTML = `<span class="ds busy">${progress || 'رابطہ ہو رہا ہے…'}</span>`;
    } else if (!meta.lastDrive) {
      st.innerHTML = `<span class="ds warn">ابھی کوئی بیک اپ نہیں ہوا</span>`;
    } else {
      st.innerHTML = `<span class="ds ${meta.pending ? 'warn' : 'ok'}">${meta.pending ? 'نئی تبدیلیاں باقی' : 'محفوظ'} · <bdi dir="ltr">${when(meta.lastDrive)}</bdi> · ${meta.lastBooks ?? 0} کتب</span>`;
    }
    const b = $('btnDriveBackup'); if (b) b.disabled = busy;
    const a = $('driveAuto'); if (a) a.checked = !!meta.auto;
    const cf = $('driveClientRow'); if (cf) cf.hidden = !!clientId() && !$('driveClientRow').dataset.show;
    const cin = $('driveClientId'); if (cin && document.activeElement !== cin) cin.value = clientId();
    const dl = document.querySelector('.drive-links'); if (dl) dl.hidden = !!clientId();
  }

  function wire() {
    $('btnDriveBackup')?.addEventListener('click', async () => {
      closeBox(); capActive = true;
      capStart(`Drive پر بیک اپ — ${host().snapshot().books.length} کتب`);
      const n = await backup(true);
      capActive = false;
      if (n !== false) capEnd(true, `بیک اپ مکمل — ${n} کتب Drive پر محفوظ`);
      else capEnd(false, lastErr || 'بیک اپ نہیں ہو سکا');
    });
    $('btnDriveRestore')?.addEventListener('click', openRestore);
    $('driveRestore')?.addEventListener('click', e => {
      const y = e.target.closest('[data-yes]'); if (y) { restoreFile(y.dataset.yes); return; }
      if (e.target.closest('[data-no]')) { e.target.closest('.dr-ask').remove(); return; }
      const f = e.target.closest('.dr-file'); if (f) askRestore(f);
    });
    $('driveAuto')?.addEventListener('change', e => { meta.auto = e.target.checked; saveMeta(); });
    $('driveClientSave')?.addEventListener('click', () => {
      const v = $('driveClientId').value.trim();
      if (v && !/\.apps\.googleusercontent\.com$/.test(v)) { toast('Client ID «…apps.googleusercontent.com» پر ختم ہوتا ہے'); return; }
      meta.clientId = v; meta.email = null; meta.folderId = null; meta.latestId = null; token = null; tokenClient = null;
      delete $('driveClientRow').dataset.show; saveMeta(); render();
      toast(v ? 'Client ID محفوظ ہو گیا' : 'Client ID ہٹا دیا');
    });
    $('driveClientEdit')?.addEventListener('click', () => { const r = $('driveClientRow'); r.dataset.show = '1'; r.hidden = false; });
    $('driveSwitch')?.addEventListener('click', () => {
      switchAcct(); toast('اگلے بیک اپ پر اکاؤنٹ دوبارہ چنیں');
    });
    window.addEventListener('ma-data-changed', onChanged);
    // ڈائری میں کچھ بدلا ہو (ڈائری الگ صفحے پر ہے) تو مکتبہ کھلتے ہی بیک اپ
    setTimeout(() => { try { if (window.MA_DIARY && meta.diarySig !== window.MA_DIARY.sig()) onChanged(); } catch (e) {} }, 2500);
    if (!APK && clientId() && navigator.onLine) loadGis().catch(() => {});
    setTimeout(checkSchedule, 3000);
    setInterval(checkSchedule, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkSchedule(); });
    window.addEventListener('online', () => setTimeout(checkSchedule, 2000));
    render();
  }

  /* 📷 MA#179 (ہیلپ ڈیسک #698): حوالوں کی سکین تصویریں فون میں نہ ہوں (نیا گھر / نئی ایپ / فون بدلا) مگر ریکارڈ میں ان کا ذکر ہو —
     ایک پٹی «N سکین صفحات اس فون میں نہیں» + «☁️ Drive سے واپس لائیں» (وہی پرانا fetchImgs؛ صرف کمی والی تصاویر، کوئی کتاب / حوالہ نہیں بدلتا) */
  async function missingImgs() {
    const N = window.MA_NOTES; if (!N || !N.imgIds) return 0; let m = 0;
    for (const id of N.imgIds()) { try { if (!(await N.imgHas(id))) m++; } catch (e) {} }
    return m;
  }
  async function pullImgs() {
    if (busy || capActive) return; capActive = true;
    capStart('سکین صفحات Drive سے واپس آ رہے ہیں…');
    try {
      await getToken(true);
      const n = await fetchImgs(), left = await missingImgs();
      capEnd(true, n ? `✅ ${n} سکین صفحات واپس آ گئے` + (left ? ` · ${left} ابھی Drive میں نہیں ملے` : '') : (left ? 'Drive کے بیک اپ میں یہ صفحات نہیں ملے' : '✅ سب صفحات موجود ہیں'));
      try { window.dispatchEvent(new Event('hashchange')); } catch (e) {}
      setTimeout(imgBar, 1500);
    } catch (e) { handleErr(e, true); capEnd(false, 'صفحات واپس نہیں آ سکے'); pvFail(e, 'صفحات واپس نہیں آ سکے', pullImgs); }
    finally { capActive = false; }
  }
  async function imgBar() {
    let b = document.getElementById('maImgBar');
    const m = await missingImgs();
    if (!m) { if (b) b.remove(); return; }
    try { if (sessionStorage.getItem('maImgBarX') === String(m)) return; } catch (e) {}
    if (!b) {
      b = document.createElement('div'); b.id = 'maImgBar'; b.setAttribute('role', 'status');
      b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:12px;z-index:9998;background:#fff7ed;border:2px solid #fb923c;border-radius:16px;padding:10px 12px;box-shadow:0 6px 18px rgba(0,0,0,.18);direction:rtl;text-align:right;font-size:15px;line-height:1.9;color:#7c2d12';
      b.addEventListener('click', e => { const t = e.target.closest('[data-ib]'); if (!t) return;
        if (t.dataset.ib === 'go') pullImgs(); else { try { sessionStorage.setItem('maImgBarX', b.dataset.m || ''); } catch (x) {} b.remove(); } });
      document.body.appendChild(b);
    }
    b.dataset.m = String(m);
    b.innerHTML = `<b>📷 ${m} سکین صفحات اس فون میں نہیں</b><div style="font-size:13px">آپ کا ریکارڈ محفوظ ہے — صفحات Drive کے بیک اپ سے واپس آ جائیں گے۔</div>`
      + `<div style="display:flex;gap:8px;margin-top:6px"><button type="button" class="btn small" data-ib="go" style="flex:1">☁️ Drive سے واپس لائیں</button><button type="button" class="btn ghost small" data-ib="x">بعد میں</button></div>`;
  }
  setTimeout(imgBar, 4000);
  window.addEventListener('ma-data-changed', () => setTimeout(imgBar, 1500));

  /* 📱 MA#182 (مالک کا حکم — «دو جگہ: موبائل کے Downloads میں فائل + گوگل ڈرائیو؛ اپنے سرور پر کسی کا ڈیٹا نہیں»):
     بیک اپ کا ہر بٹن (کارڈ، شام کی یاد دہانی، اوپر کا گول نشان) ایک ٹچ میں دونوں — Drive (گوگل کی کھڑکی اسی ٹچ میں کھلے، اس لیے پہلے)
     اور دن میں ایک بار Downloads میں بیک اپ فائل (`MA_PHONEFILE`، app.js)۔ */
  const PF_KEY = 'maktaba-aziz-phonefile';
  async function phoneFile(force) {
    try { if (!force && localStorage.getItem(PF_KEY) === dayStamp()) return null; } catch (e) {}
    if (typeof window.MA_PHONEFILE !== 'function') return null;
    try { const r = await window.MA_PHONEFILE(); try { localStorage.setItem(PF_KEY, dayStamp()); } catch (e) {}
      setTimeout(() => toast(r && !r.full ? '📱 بیک اپ فائل فون کے Downloads میں محفوظ (سکین صفحات گوگل ڈرائیو میں)' : '📱 بیک اپ فائل فون کے Downloads میں بھی محفوظ ہو گئی'), 2500); return r; } catch (e) { return null; }
  }
  async function both(force) { const d = backup(true, 'manual'); phoneFile(force); try { return await d; } catch (e) { return false; } }
  /* MA#183 (مالک کا حکم): سبز ✓ (آج بیک اپ ہو چکا) پر دبانے سے بھی کچھ ہو — «آج کا بیک اپ مکمل ہے، دوبارہ لیں؟» → ٹھیک = دوبارہ (ڈرائیو + فون کی فائل) */
  window.pbtAskAgain = window.pbtAskAgain || function(msg, ok, en, yes){   /* «آج کا بیک اپ مکمل ہے — دوبارہ لیں؟» ایپ کا اپنا ڈبہ (فون کا confirm نہیں — «ہاں» کا ٹچ گوگل کی کھڑکی کھلنے دیتا ہے) */
    var o = document.createElement('div'); o.setAttribute('role', 'dialog');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(10,40,20,.6);display:flex;align-items:center;justify-content:center;padding:16px;direction:' + (en ? 'ltr' : 'rtl');
    o.innerHTML = '<div style="background:#fff;border-radius:18px;max-width:380px;width:100%;padding:16px;text-align:center;border-top:6px solid #15803d;line-height:1.9;color:#14532d;font-size:16px;box-shadow:0 10px 30px rgba(0,0,0,.35)"><div style="font-size:36px;line-height:1.2">' + (yes ? '☁️' : '✅') + '</div><div data-m style="white-space:pre-line"></div>'
      + '<div style="display:flex;gap:8px;margin-top:10px"><button type="button" data-a="y" style="flex:1;border:0;border-radius:12px;padding:10px;background:#15803d;color:#fff;font:inherit;font-weight:800;cursor:pointer">' + (en ? '☁️ Yes, back up again' : (yes || '☁️ ہاں، دوبارہ بیک اپ لیں')) + '</button>'
      + '<button type="button" data-a="n" style="border:1px solid #cbd5e1;border-radius:12px;padding:10px 14px;background:#f1f5f9;color:#334155;font:inherit;font-weight:700;cursor:pointer">' + (en ? 'No' : 'نہیں') + '</button></div></div>';
    o.querySelector('[data-m]').textContent = msg;
    o.addEventListener('click', function(e){ var b = e.target.closest('[data-a]'); if(!b && e.target !== o) return; o.remove(); if(b && b.dataset.a === 'y') ok(); });
    document.body.appendChild(o);
  };
  
  function dotTap() {
    const L = meta.lastDrive ? new Date(meta.lastDrive) : null;
    if (L && dayStamp(L) === dayStamp() && !busy && !(window.PBTBk && /due|work/.test(PBTBk.state()))) {
      window.pbtAskAgain(`آج کا گوگل ڈرائیو بیک اپ مکمل ہے (${L.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} بجے)۔\n\nکیا آپ دوبارہ بیک اپ لینا چاہتے ہیں؟ (گوگل ڈرائیو + فون کے Downloads میں فائل)`, () => both(true)); return;
    }
    return both();
  }
  const gateBlocked = () => location.hostname === 'pbt-maktaba.pages.dev' && !/; wv\)/.test(navigator.userAgent);
  const bookCount = () => { try { return (host().snapshot().books || []).length; } catch (e) { return 0; } };
  /* ☁️ MA#197 (مالک کا حکم): یاد دہانیاں سب ایپس کی ایک ہی فائل help/bk.js میں — یہاں صرف ایپ کی معلومات؛ اپنا الگ کارڈ / پٹی دوبارہ نہ لگائیں */
  window.PBT_BK = {
    k: 'maktaba-aziz-bkr', what: 'کتابیں', count: bookCount, last: () => meta.lastDrive || '',
    data: () => ['maktaba-aziz-data-v1', 'jsm_diary_data', 'maktaba-aziz-brand'].map(k => localStorage.getItem(k)),
    on: () => !!clientId() && !gateBlocked(),
    ready: () => { const v = i => { const e = $(i); return !!(e && e.getClientRects().length); }; return !busy && !capActive && !v('maAccOv') && !v('licOv') && !v('maBkProg') && !v('sheet'); },
    go: () => both(), restore: () => { const b = $('backupBox'), m = document.querySelector('.bx-more'); if (b) b.hidden = false; if (m) m.open = true; openRestore(); $('driveRestore').scrollIntoView({ block: 'center' }); }
  };
  /* ہوم سے «بیک اپ» دبا کر آئے: گوگل کی کھڑکی اسی صفحے کے ٹچ پر کھلتی ہے، اس لیے کارڈ فوراً */
  (() => { const m = location.search.match(/[?&]bk=(1|restore)/); if (!m) return; history.replaceState(null, '', location.pathname + location.hash);
    if (m[1] === 'restore') { setTimeout(() => window.PBT_BK.restore(), 900); return; }
    setTimeout(() => window.pbtAskAgain('گوگل ڈرائیو پر آپ کا سارا ریکارڈ محفوظ ہوگا۔', () => both(), false, '☁️ بیک اپ شروع کریں'), 700); })();
  $('btnBackup')?.addEventListener('click', scanBox);
  window.MA_DRIVE = { backup, both, dotTap, phoneFile, render, pullImgs, missingImgs, meta: () => meta, _dueSlot: () => dueSlot(), _check: () => checkSchedule() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
