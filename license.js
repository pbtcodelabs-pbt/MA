/* میرا مکتبہ — سبسکرپشن: 7 دن کا مفت ٹرائل، پھر پیکج (MA ID پر، account.js + سرور) — کوئی کوڈ نہیں۔
   MA#190 (مالک کا حکم، 24 دسمبر 2026): ایکٹیویشن کوڈ منگوانا / ڈالنا / بنانا اور کوڈ کا راز جڑ سے ختم — دوبارہ نہ لگائیں۔
   پہلے سے چالو کوڈ والے گاہک اپنی محفوظ تاریخ (s.exp) تک ویسے ہی چلتے ہیں؛ ڈیولپر پینل میں ان کا ریکارڈ اور معطل / بحال باقی ہے۔ */
(() => {
  'use strict';

  // ===== یہاں صرف یہی چند چیزیں بدلی جا سکتی ہیں =====
  const CFG = {
    DEV_PHONE: '923206793793',   // ڈیولپر کا واٹس ایپ نمبر (بغیر + اور بغیر 0)
    TRIAL_DAYS: 7,               // نئے فون پر ایک بار فری ٹرائل — index.html، diary/index.html اور ہیلپ ڈیسک کا TD بھی یہی رکھیں
    WARN_DAYS: 30,               // اتنے دن رہ جائیں تو وارننگ
    NET_DAYS: 15,                // اتنے دن انٹرنیٹ سے جانچ نہ ہو تو ایپ ایک بار انٹرنیٹ مانگے
    REPO: 'pbtcodelabs-pbt/MA',  // معطل فہرست (block.json) یہاں رکھی ہے
    PASS_HASH: '1c1c5aed8da780051eb69c626df2657e0c6fa013f4c59b759e8e99b1f8b7077e' // ڈیولپر پاسورڈ کا نشان (SHA-256)
  };

  const KEY = 'maktaba-aziz-lic', PWKEY = 'maktaba-aziz-lic-pw', LKEY = 'maktaba-aziz-lic-ledger', GHKEY = 'maktaba-aziz-gh';
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => iso(new Date());
  const EPOCH = Date.UTC(2026, 0, 1);
  const idxOf = s => Math.round((Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) - EPOCH) / 864e5);
  const isoOf = d => { const x = new Date(EPOCH + d * 864e5); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`; };
  const addDays = (s, n) => isoOf(idxOf(s) + n);
  const dayDiff = (a, b) => idxOf(a) - idxOf(b);
  const dmy = s => s ? `${s.slice(8, 10)}-${s.slice(5, 7)}-${s.slice(0, 4)}` : '';
  const dmyI = s => '\u2066' + dmy(s) + '\u2069';
  const num = n => (window.MA_APP && window.MA_APP.num) ? window.MA_APP.num(n) : String(n);
  const $ = (r, s) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- فون کی شناخت (UID) ----------
  function computeUid() {
    let gpu = '';
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (gl) { const e = gl.getExtension('WEBGL_debug_renderer_info'); if (e) gpu = gl.getParameter(e.UNMASKED_RENDERER_WEBGL) + '|' + gl.getParameter(e.UNMASKED_VENDOR_WEBGL); }
    } catch (e) {}
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    const fp = ['MAKTABA', Math.min(screen.width, screen.height), Math.max(screen.width, screen.height),
      Math.round((window.devicePixelRatio || 1) * 100), screen.colorDepth || 24, navigator.hardwareConcurrency || 2,
      navigator.deviceMemory || 4, navigator.maxTouchPoints || 0, navigator.platform || '', tz, gpu].join('|');
    let h1 = 0x811c9dc5, h2 = 5381;
    for (let i = 0; i < fp.length; i++) {
      const ch = fp.charCodeAt(i);
      h1 ^= ch; h1 = Math.imul(h1, 16777619) >>> 0;
      h2 = (Math.imul(h2, 33) ^ ch) >>> 0;
    }
    let n = (BigInt(h1) << 32n) | BigInt(h2), out = '';
    for (let i = 0; i < 8; i++) { out = A[Number(n & 31n)] + out; n >>= 5n; }
    return out.slice(0, 4) + '-' + out.slice(4);
  }

  // ---------- محفوظ حالت: uid، exp (ختم)، iss (کوڈ بننے کی تاریخ)، code، name ----------
  let mem = null;
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.uid) return s; } catch (e) {} return mem; };
  const save = s => { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  function ensure() {
    let s = load();
    if (!s) { s = { uid: computeUid(), exp: '', iss: '', code: '', name: '' }; save(s); }
    if (!s.chk) { s.chk = today(); save(s); }   // پہلی بار: جانچ کی مہلت آج سے
    return s;
  }

  // ---------- فری ٹرائل (ہر فون پر ایک بار) ----------
  const TKEY = 'maktaba-aziz-trial';
  const trialStart = () => { const s = load(); let v = (s && s.trial) || ''; try { v = v || localStorage.getItem(TKEY) || ''; } catch (e) {} return v; };
  function startTrial() { const s = ensure(); if (trialStart()) return; s.trial = today(); save(s); try { localStorage.setItem(TKEY, s.trial); } catch (e) {} }

  // ---------- حالت: فعال / ختم / بند ----------
  function status() {
    const s = ensure(), t = today();
    if (s.blk) return { mode: 'blocked', uid: s.uid, exp: s.exp };
    if (s.exp && s.exp >= t && s.chk && dayDiff(t, s.chk) > CFG.NET_DAYS) return { mode: 'net', uid: s.uid, exp: s.exp, left: dayDiff(s.exp, t) + 1 };
    if (s.exp && s.exp >= t) return { mode: 'paid', left: dayDiff(s.exp, t) + 1, exp: s.exp, iss: s.iss || '', uid: s.uid, code: s.code };
    const tr = trialStart();
    if (tr && !s.exp) { const end = addDays(tr, CFG.TRIAL_DAYS - 1); if (end >= t) return { mode: 'trial', left: dayDiff(end, t) + 1, exp: end, uid: s.uid }; }
    return { mode: s.exp ? 'expired' : 'locked', exp: s.exp, uid: s.uid, trialUsed: !!tr };
  }

  // ---------- پرانا کوڈ: بیک اپ سے واپسی ----------
  // نیا کوڈ اب نہیں بنتا؛ پرانے گاہک کا اپنا بیک اپ اسی فون (وہی UID) پر واپس آئے تو اس کی پرانی مدت واپس
  const CODE_END = '2026-12-24';
  const un3 = c => { let v = 0; for (const ch of c) { const i = A.indexOf(ch); if (i < 0) return -1; v = (v << 5) | i; } return v; };
  function restoreOld(l) {
    const s = ensure(), c = String(l.code || '');
    if (l.uid !== s.uid || !/^[A-HJ-NP-Z2-9]{16}$/.test(c)) return false;
    const exp = isoOf(un3(c.slice(0, 3))), iss = isoOf(un3(c.slice(3, 6)));
    if (iss > CODE_END || exp < today() || (s.exp && s.exp >= exp)) return false;
    s.exp = exp; s.iss = iss; s.code = c; save(s); return true;
  }

  // ---------- MA2611TH167: سرور (MA ID) سے ملا پیکج — account.js بلاتی ہے ----------
  // پرانے کوڈ کی مدت زیادہ ہو تو وہی رہے؛ سرور کی مدت زیادہ ہو (یا پچھلا پیکج بھی سرور کا تھا) تو سرور والی۔ code='SRV' = سرور سے
  function srvGrant(exp) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(exp || ''))) return false;
    const s = ensure(); let ch = false;
    if (s.code === 'SRV' || !s.exp || exp > s.exp) {
      if (s.exp !== exp || s.code !== 'SRV') { const wasSrv = s.code === 'SRV'; s.exp = exp; s.iss = (wasSrv && s.iss) ? s.iss : today(); s.code = 'SRV'; ch = true; }
    }
    s.chk = today(); save(s);
    if (ch) refresh(true);
    return ch;
  }
  // ہیلپ ڈیسک سے معطل: صرف وہ پیکج بند جو سرور سے آیا تھا
  // all: ID نئے موبائل پر چلی گئی (MA#195) — پرانے کوڈ اور ٹرائل سمیت یہ فون بند؛ ریکارڈ ویسا ہی
  function srvRevoke(all) {
    const s = ensure();
    if (all) { if (s.exp && s.exp < today()) return false; s.exp = addDays(today(), -1); s.code = 'SRV'; save(s); refresh(true); return true; }
    if (s.code === 'SRV' && s.exp && s.exp >= today()) { s.exp = addDays(today(), -1); save(s); refresh(true); return true; }
    return false;
  }

  // ---------- ڈیولپر کا پرانا ریکارڈ (کس کو کون سا کوڈ دیا تھا) ----------
  const getL = () => { try { const l = JSON.parse(localStorage.getItem(LKEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  // کوڈ کا ریکارڈ بدلے تو Drive بیک اپ بھی خود ہو جائے
  const putL = l => { try { localStorage.setItem(LKEY, JSON.stringify(l.slice(0, 500))); } catch (e) {} try { window.dispatchEvent(new Event('ma-data-changed')); } catch (e) {} };

  // ---------- معطل فہرست (block.json) — ڈیولپر کے فون سے GitHub پر لکھی جاتی ہے ----------
  const BKKEY = 'maktaba-aziz-lic-blk';
  let BLK = (() => { try { return JSON.parse(localStorage.getItem(BKKEY)) || {}; } catch (e) { return {}; } })();
  const saveBlk = () => { try { localStorage.setItem(BKKEY, JSON.stringify(BLK)); } catch (e) {} };
  const ghKey = () => { try { return localStorage.getItem(GHKEY) || ''; } catch (e) { return ''; } };
  const b64e = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g, '')), c => c.charCodeAt(0)));
  const GH = () => `https://api.github.com/repos/${CFG.REPO}/contents/block.json`;
  async function ghGet() {
    const k = ghKey();
    if (!k) return { ok: false, key: true, msg: 'پہلے «معطل کرنے کی چابی» ڈالیں' };
    if (navigator.onLine === false) return { ok: false, msg: 'انٹرنیٹ نہیں ہے' };
    try {
      const r = await fetch(GH() + '?ref=main&t=' + Date.now(), { headers: { Authorization: 'Bearer ' + k, Accept: 'application/vnd.github+json' }, cache: 'no-store' });
      if (r.status === 401 || r.status === 403) return { ok: false, key: true, msg: 'چابی درست نہیں یا اس کی اجازت نہیں — نئی چابی ڈالیں' };
      if (r.status === 404) return { ok: true, sha: '', data: { blocked: {} } };
      if (!r.ok) return { ok: false, msg: 'رابطہ نہیں ہو سکا، دوبارہ کوشش کریں' };
      const j = await r.json();
      let data = { blocked: {} }; try { data = JSON.parse(b64d(j.content)) || data; } catch (e) {}
      if (!data.blocked || typeof data.blocked !== 'object') data.blocked = {};
      return { ok: true, sha: j.sha, data };
    } catch (e) { return { ok: false, msg: 'انٹرنیٹ نہیں یا رابطہ نہیں ہو سکا' }; }
  }
  async function setBlock(uid, on, name) {
    for (let tries = 0; tries < 2; tries++) {
      const g = await ghGet(); if (!g.ok) return g;
      const d = g.data;
      if (on) d.blocked[uid] = { n: name || '', d: today() }; else delete d.blocked[uid];
      d.updated = today();
      try {
        const r = await fetch(GH(), { method: 'PUT', headers: { Authorization: 'Bearer ' + ghKey(), Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ message: `${on ? 'معطل' : 'بحال'}: ${uid}${name ? ' — ' + name : ''}`, content: b64e(JSON.stringify(d, null, 1) + '\n'), branch: 'main' }, g.sha ? { sha: g.sha } : {})) });
        if (r.status === 409 || r.status === 422) continue;   // اسی وقت کوئی اور تبدیلی — دوبارہ
        if (r.status === 401 || r.status === 403) return { ok: false, key: true, msg: 'چابی کو لکھنے کی اجازت نہیں — نئی چابی ڈالیں' };
        if (!r.ok) return { ok: false, msg: 'محفوظ نہیں ہو سکا، دوبارہ کوشش کریں' };
        BLK = d.blocked; saveBlk();
        return { ok: true };
      } catch (e) { return { ok: false, msg: 'انٹرنیٹ نہیں یا رابطہ نہیں ہو سکا' }; }
    }
    return { ok: false, msg: 'محفوظ نہیں ہو سکا، دوبارہ کوشش کریں' };
  }

  // ---------- کاپی / پیسٹ ----------
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    try { const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
  }
  async function readClip() { try { return await navigator.clipboard.readText(); } catch (e) { return ''; } }
  async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

  // ---------- اسٹائل ----------
  const css = document.createElement('style');
  css.textContent = `
  #licOv{position:fixed;inset:0;z-index:200;background:radial-gradient(circle at 50% 28%,#1b7458 0%,#0e4a39 46%,#082a20 100%);color:#fff;display:grid;place-items:center;padding:14px;overflow:auto;direction:rtl;transition:opacity .5s}
  #licOv.out{opacity:0}
  .lic-box{width:100%;max-width:420px;display:grid;gap:10px;text-align:center;margin:auto}
  .lic-k{margin:0;color:#e9c97a;font-family:var(--f-body,'JNN','Noto Nastaliq Urdu',serif);font-weight:400;font-size:28px;line-height:2.1;padding:6px 0}
  .lic-p{margin:0;font-size:17px;line-height:2.2}
  .lic-s{margin:0;font-size:15px;line-height:2.1;color:#d8e6df}
  .lic-big{display:block;width:100%;text-align:center;font-size:19px !important;padding:8px 12px !important;box-sizing:border-box}
  .lic-small{margin:-4px 0 2px;font-size:14px;line-height:1.8;color:#e6d6aa;text-align:center}
  .lic-small b{font:700 14px ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;color:#fff1c1}
  .lic-link{border:0;background:none;color:#f4de96;text-decoration:underline;font:inherit;cursor:pointer;padding:0}
  .lic-share{background:linear-gradient(180deg,#3fe07a,#16a34a 55%,#0f7a36) !important;color:#fff !important;border-color:#0b5e2a !important}
  .lic-rs{display:block;margin:6px auto 0;font-size:16px}
  .lic-rbox{background:rgba(0,0,0,.22);border:1px dashed rgba(233,201,122,.7);border-radius:14px;padding:8px 12px;display:grid;gap:6px}
  .lic-rbox p{margin:0;font-size:15px;line-height:1.85;color:#f3e6c2}
  .lic-trial{font-size:24px !important;padding:16px 14px !important;border-radius:20px !important;box-shadow:0 0 0 3px #fff3c4,0 8px 0 #8a5f16,0 16px 26px rgba(0,0,0,.45) !important;animation:licPulse 2.2s ease-in-out infinite}
  @keyframes licPulse{50%{filter:brightness(1.12)}}
  .lic-tcard .ln{justify-content:center}
  .lic-em.sm .lic-logo{width:100%}
  .lic-logo{position:absolute;left:50%;top:50%;width:80%;height:auto;transform:translate(-50%,-50%);filter:drop-shadow(0 10px 16px rgba(0,0,0,.5));z-index:3}
  .lic-in{width:100%;box-sizing:border-box;border-radius:12px;border:1.5px solid #e9c97a;background:#fff;color:#14463a;padding:10px;font-family:inherit}
  .lic-in{direction:ltr;text-align:center;font:700 20px/1.4 ui-monospace,Menlo,Consolas,monospace;letter-spacing:2px;text-transform:uppercase}
  .lic-in.t{font:400 17px/1.7 inherit;font-family:inherit;direction:rtl;letter-spacing:0;text-transform:none}
  .lic-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
  .lic-b{background:#e9c97a;color:#14463a;border:0;border-radius:12px;padding:10px 16px;font-weight:700;font-size:16px;line-height:1.4;font-family:inherit;min-height:44px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
  .lic-b.g{background:transparent;color:#e9c97a;border:1.5px solid #e9c97a}
  .lic-b.sm{min-height:36px;padding:5px 12px;font-size:14px;border-radius:10px}
  .lic-b.red{background:#b3392f;color:#fff}
  .lic-ver{justify-self:center;margin:8px auto 0;padding:9px 22px;font:700 14px/1.4 ui-monospace,Menlo,Consolas,monospace;color:#e9c97a;background:rgba(255,255,255,.08);border:1px solid #e9c97a;border-radius:99px;letter-spacing:1px;direction:ltr;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;cursor:pointer}
  .lic-m{min-height:1.8em;font-size:15px;color:#ffd9a0}.lic-m.ok{color:#9be3b0}
  .lic-log{display:grid;gap:8px;text-align:start}
  .lic-lr{background:rgba(255,255,255,.09);border-radius:12px;padding:8px 10px;display:grid;gap:5px}
  .lic-lr .n{font-size:16px;line-height:1.7;display:flex;justify-content:space-between;gap:8px;align-items:baseline}
  .lic-lr .u,.lic-lr .c,.lic-lr .d{direction:ltr;font:600 13px/1.5 ui-monospace,Menlo,Consolas,monospace;text-align:left}
  .lic-lr .d{color:#d8e6df}
  .lic-lr .st{font-size:13px;border-radius:99px;padding:0 10px;background:rgba(255,255,255,.14)}
  .lic-lr .st.on{background:#2e7d4f;color:#fff}
  .lic-tags{display:flex;flex-wrap:wrap;gap:6px}
  .lic-tags .tg{font-size:13px;line-height:1.8;border-radius:99px;padding:0 10px;background:rgba(255,255,255,.14)}
  .lic-tags .tg.ok{background:#2e7d4f;color:#fff}
  .lic-tags .tg.bad{background:#a8432f;color:#fff}
  .lic-tags .tg.blk{background:#5a0f0a;color:#ffd0ca;box-shadow:0 0 0 1.5px #ff6b5e}
  .lic-b.red{color:#ffb3a8;border-color:#ff8a7a}
  #dvCnt b{color:#ffe08a;font-weight:400}
  .lic-em{--s:min(40vw,150px);--t:14px;position:relative;width:var(--s);height:var(--s);margin:40px auto 34px;perspective:760px;flex:none}
  .lic-em.sm{--s:min(30vw,112px);--t:11px;margin:30px auto 24px}
  .lic-rays,.lic-rays2{position:absolute;inset:-85%;border-radius:50%;pointer-events:none}
  .lic-rays{background:repeating-conic-gradient(from 0deg,rgba(255,226,140,.62) 0 1.6deg,transparent 1.6deg 7.5deg);-webkit-mask:radial-gradient(circle,transparent 24%,#000 31%,rgba(0,0,0,.35) 52%,transparent 68%);mask:radial-gradient(circle,transparent 24%,#000 31%,rgba(0,0,0,.35) 52%,transparent 68%);animation:licRot 26s linear infinite,licIn 1.4s ease both}
  .lic-rays2{inset:-110%;background:repeating-conic-gradient(from 3deg,rgba(255,244,200,.5) 0 .8deg,transparent .8deg 15deg);-webkit-mask:radial-gradient(circle,transparent 20%,#000 28%,rgba(0,0,0,.25) 48%,transparent 62%);mask:radial-gradient(circle,transparent 20%,#000 28%,rgba(0,0,0,.25) 48%,transparent 62%);animation:licRotR 40s linear infinite,licIn 1.8s ease both}
  .lic-glow{position:absolute;inset:-34%;border-radius:50%;background:radial-gradient(circle,rgba(255,226,140,.7) 0%,rgba(255,206,100,.28) 42%,transparent 70%);animation:licPulse 2.8s ease-in-out infinite;pointer-events:none}
  .lic-sp{position:absolute;left:50%;top:50%;width:var(--z,10px);height:var(--z,10px);margin:calc(var(--z,10px) / -2);background:radial-gradient(circle,#fff 0,#fff3b8 35%,#ffd86a 70%);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);opacity:0;animation:licSp 2.8s ease-out infinite;animation-delay:var(--d);pointer-events:none}
  .lic-coin{position:absolute;inset:0;transform-style:preserve-3d;-webkit-transform-style:preserve-3d;animation:licSpin 2.6s cubic-bezier(.2,.75,.25,1) both,licTurn 10s linear 2.6s infinite}
  .lic-ed{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 20deg,#6b4308,#f7d364,#fff0a6,#b8821c,#5e3a05,#e8b23c,#fff0a6,#a87414,#6b4308)}
  .lic-face{position:absolute;inset:0;border-radius:50%;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;
    background:radial-gradient(circle at 32% 26%,#fff7c8 0,#f6d56c 18%,#d9a42b 46%,#a8741a 74%,#7a4e0a 100%);
    box-shadow:inset 0 0 0 calc(var(--s) * .035) #f2c94e,inset 0 0 0 calc(var(--s) * .05) #7a4e0a,inset 0 0 0 calc(var(--s) * .065) #ffe58a,inset 0 0 calc(var(--s) * .12) rgba(60,30,0,.55)}
  .lic-face.f{transform:translateZ(calc(var(--t) / 2))}
  .lic-face.b{transform:rotateY(180deg) translateZ(calc(var(--t) / 2))}
  .lic-art{width:80%;height:80%;background:linear-gradient(150deg,#3a2102 0%,#7b4e08 45%,#2e1a01 100%);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;filter:drop-shadow(0 1.2px 0 rgba(255,244,190,.95)) drop-shadow(0 -1px 0 rgba(40,20,0,.55))}
  .lic-shine{position:absolute;inset:0;border-radius:50%;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.85) 48%,rgba(255,255,255,.15) 54%,transparent 66%);background-size:260% 100%;background-position:130% 0;mix-blend-mode:soft-light;animation:licShine 3.2s ease-in-out 1.2s infinite;pointer-events:none}
  .lic-fade{display:grid;gap:10px;animation:licFade .9s ease 1.7s both}
  .lic-w{margin:0;font-family:var(--f-body,'JNN','Noto Nastaliq Urdu',serif);font-size:42px;line-height:2;color:#f4de96;text-shadow:0 2px 14px rgba(0,0,0,.45);animation:licFade .9s ease 1.7s both}
  @keyframes licSpin{0%{transform:rotateY(-1080deg) scale(.25);opacity:0}15%{opacity:1}100%{transform:rotateY(0) scale(1);opacity:1}}
  @keyframes licRot{to{transform:rotate(360deg)}}
  @keyframes licRotR{to{transform:rotate(-360deg)}}
  @keyframes licTurn{to{transform:rotateY(360deg)}}
  @keyframes licShine{0%{background-position:130% 0}60%,100%{background-position:-40% 0}}
  @keyframes licIn{from{opacity:0}to{opacity:1}}
  @keyframes licPulse{0%,100%{transform:scale(.92);opacity:.75}50%{transform:scale(1.08);opacity:1}}
  @keyframes licFade{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  @keyframes licSp{0%{transform:rotate(var(--a)) translateX(calc(var(--s) * .5)) scale(.3);opacity:0}18%{opacity:1}100%{transform:rotate(var(--a)) translateX(calc(var(--s) * 1.25)) scale(.5) rotate(90deg);opacity:0}}
  /* ہوم پیج کا سبسکرپشن کارڈ */
  .lic-card{margin:4px 0 0;border:1px solid #c9a84e;border-radius:10px;padding:3px 8px;background:rgba(0,0,0,.25);color:#f4e8c0;direction:rtl;text-align:center}
  .lic-card.warn{border-color:#f0a53a;background:rgba(107,74,20,.55)}
  .lic-card.bad{border-color:#ff6b5e;background:rgba(125,33,27,.6)}
  .lic-card .ln{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:12.5px;line-height:1.9;white-space:nowrap}
  .lic-card .ln b{font:700 12px/1.6 ui-monospace,Menlo,Consolas,monospace;direction:ltr;unicode-bidi:isolate;color:#fff;margin-inline-start:3px}
  .lic-card .ln b.big{font-family:inherit;font-size:14px;color:#ffe9a8;direction:rtl}
  .lic-card .wn{font-size:12.5px;line-height:1.8;color:#ffe2b0}
  .lic-card.bad .wn{color:#ffd0ca}
  .lic-card button{border:0;border-radius:99px;background:#e9c97a;color:#14463a;font:700 12.5px/1.4 inherit;font-family:inherit;padding:1px 10px;cursor:pointer}
  .status2{display:flex;gap:8px;justify-content:center;margin-top:6px}
  `;
  document.head.appendChild(css);

  let ov = null, blocking = false, devOpen = false;
  function show(html, block) {
    if (!ov) { ov = document.createElement('div'); ov.id = 'licOv'; document.body.appendChild(ov); }
    ov.classList.remove('out');
    blocking = !!block; ov.innerHTML = html; delete ov.dataset.m; document.documentElement.style.overflow = 'hidden';
  }
  function hide() { if (ov) { ov.remove(); ov = null; } blocking = false; devOpen = false; document.documentElement.style.overflow = ''; }
  function toast(m) { try { window.MA_APP && window.MA_APP.toast(m); } catch (e) {} }
  function tapCounter(el, fn) { /* 🔐 مالک کا حکم (16 نومبر): 7 بار دبانے سے ڈویلپر پینل ختم تھا — MCS/سب ایپس 17 نومبر: مالک کے حکم سے واپس — صرف ہیلپ ڈیسک «🔐 ڈویلپر پینل» سے (?devpanel=1) */ let n = 0, t; el.addEventListener('click', () => { n++; clearTimeout(t); t = setTimeout(() => { n = 0; }, 2500); if (n >= 7) { n = 0; fn(); } }); }

  // ----- گھومتا ہوا نشان + روشنیاں -----
  const LOGO_MASK = 'url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48cGF0aCBkPSJNNjAgMGw0IDguNiA5LjIuOS02LjkgNi4yIDIgOS4yTDYwIDIwLjFsLTguMyA0LjggMi05LjItNi45LTYuMiA5LjItLjl6Ii8+PHBhdGggZD0iTTYwIDQyQzQ1IDMyIDIyIDMwIDYgMzR2NjJjMTYtNCAzOS0yIDU0IDggMTUtMTAgMzgtMTIgNTQtOFYzNGMtMTYtNC0zOS0yLTU0IDh6IE01NyA0NnY1M2MtMTMtNy0zMS04LTQ1LTZWMzljMTQtMiAzMi0xIDQ1IDd6IE02MyA0NmMxMy04IDMxLTkgNDUtN3Y1NGMtMTQtMi0zMi0xLTQ1IDZ6IiBmaWxsLXJ1bGU9ImV2ZW5vZGQiLz48L3N2Zz4=)';
  try { document.documentElement.style.setProperty('--m', LOGO_MASK); const he = document.querySelector('.emblem'); if (he) he.classList.add('gold'); } catch (e) {}
  function emblem(small) {
    const sp = Array.from({ length: 22 }, (_, i) => `<i class="lic-sp" style="--a:${Math.round(i * 360 / 22 + (i % 2) * 6)}deg;--d:${((i * 0.41) % 2.8).toFixed(2)}s;--z:${6 + (i * 5) % 9}px"></i>`).join('');
    const ed = Array.from({ length: 13 }, (_, i) => `<i class="lic-ed" style="transform:translateZ(calc(var(--t) * ${((i - 6) / 12).toFixed(3)}))"></i>`).join('');
    const face = c => `<div class="lic-face ${c}"><div class="lic-art"></div><div class="lic-shine"></div></div>`;
    return `<div class="lic-em${small ? ' sm' : ''}"><div class="lic-rays"></div><div class="lic-rays2"></div><div class="lic-glow"></div>${sp}<img class="lic-logo" src="icons/app-badge.png" alt="میرا مکتبہ"></div>`;
  }

  function showWelcome() {
    show(`<div class="lic-box">${emblem(false)}<p class="lic-w">خوش آمدید</p></div>`, false);
    const my = ov, t0 = Date.now();
    const close = () => { if (ov !== my) return; my.classList.add('out'); setTimeout(() => { if (ov === my) hide(); }, 520); };
    my.addEventListener('click', () => { if (Date.now() - t0 > 900) close(); });
    setTimeout(close, 3900);
  }

  // ----- گاہک کی اسکرین -----
  // ڈائری سے آئے ہوں تو کھلنے کے بعد واپس ڈائری میں
  const goNext = () => { if (/[?&]next=diary\b/.test(location.search)) { location.replace('diary/'); return true; } return false; };
  function showTrialGate() {
    const bn = (window.MA_BRAND && window.MA_BRAND.get().name) || 'میرا مکتبہ';
    show(`<div class="lic-box">${emblem(true)}
      <div class="lic-fade" style="display:grid;gap:14px">
      <p class="lic-k" id="licTitle">${esc(bn)}</p>
      <div id="maIdSlot"></div>
      <button type="button" class="lic-b lic-trial" id="licTrial">🎁 ${num(CFG.TRIAL_DAYS)} دن کے لیے فری استعمال کریں</button>
      <button type="button" class="lic-link lic-rs" id="licPkg">سبسکرپشن کے لیے یہ بٹن دبائیں</button>
      <button type="button" class="lic-b lic-share" data-appshare>📲 یہ ایپ دوسروں کو بھیجیں</button>
      <button type="button" class="lic-b g" data-maintro>🎬 تعارفی ویڈیو — میرا مکتبہ کیا کر سکتا ہے؟</button>
      <div class="lic-ver" id="licVer">${(document.getElementById('verChip') || {}).textContent || ''}</div>
      </div></div>`, true);
    tapCounter($(ov, '#licTitle'), devAuth);
    tapCounter($(ov, '#licVer'), devAuth);
    try { window.MA_ACC && window.MA_ACC.mount(ov); } catch (e) {}
    $(ov, '#licTrial').onclick = () => { startTrial(); if (goNext()) return; hide(); showWelcome(); refresh(); };
    $(ov, '#licPkg').onclick = () => showGate(true, true);
  }
  function showGate(block, full) {
    const st = status();
    if (block && !full && st.mode === 'locked' && !st.trialUsed) return showTrialGate();
    let line;
    if (st.mode === 'paid') line = `سبسکرپشن فعال ہے — ${num(st.left)} دن باقی (${dmyI(st.exp)} تک)۔`;
    else if (st.mode === 'expired') line = 'آپ کی سبسکرپشن ختم ہو گئی ہے۔ آپ کا سارا ریکارڈ محفوظ ہے — نیچے سے پیکج منگوائیں۔';
    else if (st.mode === 'trial') line = `فری ٹرائل کے ${num(st.left)} دن باقی ہیں۔ ابھی پیکج لے لیں تو ٹرائل کے بعد بھی ایپ بغیر رکے چلتی رہے گی۔`;
    else if (st.trialUsed) line = `آپ کا ${num(CFG.TRIAL_DAYS)} دن کا فری ٹرائل ختم ہو گیا۔ آپ کا سارا ریکارڈ محفوظ ہے — پیکج چالو ہوتے ہی سب واپس مل جائے گا۔`;
    else line = 'ایپ چلانے کے لیے نیچے سے پیکج منگوائیں۔';
    let out = false; try { out = window.MA_ACC.out(); } catch (e) {} if (out) line = 'نیچے والا بٹن دبا کر اکاؤنٹ اس موبائل پر واپس لا سکتے ہیں۔';
    show(`<div class="lic-box">${block ? emblem(true) : ''}
      <div class="${block ? 'lic-fade' : ''}" style="display:grid;gap:10px">
      <p class="lic-k" id="licTitle">${out ? 'یہ موبائل بند ہے' : block ? 'سبسکرپشن درکار ہے' : 'سبسکرپشن'}</p>
      <p class="lic-p">${line}</p>
      <div id="maIdSlot"></div>
      <div id="maPkgSlot"></div>
      ${block ? '' : '<button type="button" class="lic-b g" id="licClose">بند کریں</button>'}
      ${block ? '<button type="button" class="lic-b g lic-big" id="licExit">⏻ ایپ بند کریں</button>' : ''}
      <div class="lic-ver" id="licVer">${(document.getElementById('verChip') || {}).textContent || ''}</div>
      </div>
    </div>`, block);
    try { window.MA_ACC && window.MA_ACC.mount(ov); } catch (e) {}
    tapCounter($(ov, '#licTitle'), devAuth);
    tapCounter($(ov, '#licVer'), devAuth);
    const cl = $(ov, '#licClose'); if (cl) cl.onclick = hide;
    const ex = $(ov, '#licExit'); if (ex) ex.onclick = closeApp;
  }

  // ----- معطل / انٹرنیٹ درکار -----
  function showHold(st) {
    const blk = st.mode === 'blocked';
    const s = ensure();
    const txt = blk
      ? `نام: ${s.name || ''}\nUID: ${st.uid}\nمیری ایپ پر «سبسکرپشن معطل» لکھا آ رہا ہے، براہ کرم بحال کر دیں۔`
      : '';
    show(`<div class="lic-box">${emblem(true)}
      <div class="lic-fade" style="display:grid;gap:12px">
      <p class="lic-k" id="licTitle">${blk ? '⛔ سبسکرپشن معطل ہے' : '📶 انٹرنیٹ آن کریں'}</p>
      <p class="lic-p">${blk
        ? 'آپ کی سبسکرپشن عارضی طور پر معطل کر دی گئی ہے۔ آپ کا سارا ریکارڈ محفوظ ہے — بحال ہوتے ہی سب کچھ ویسے ہی مل جائے گا۔'
        : 'سبسکرپشن کی تصدیق کے لیے ایک بار انٹرنیٹ (موبائل ڈیٹا یا وائی فائی) آن کریں، پھر نیچے بٹن دبائیں۔ آپ کا سارا ریکارڈ محفوظ ہے۔'}</p>
      ${blk ? `<a class="lic-b lic-big" id="licWa" target="_blank" rel="noopener" href="https://wa.me/${CFG.DEV_PHONE}?text=${encodeURIComponent(txt)}">📲 واٹس ایپ پر رابطہ کریں</a>` : ''}
      <button type="button" class="lic-b lic-big ${blk ? 'g' : ''}" id="licRe">🔄 دوبارہ جانچ کریں</button>
      <div class="lic-m" id="licMsg"></div>
      <button type="button" class="lic-b g lic-big" id="licExit">⏻ ایپ بند کریں</button>
      <p class="lic-small">آپ کی UID: <b dir="ltr">${st.uid}</b></p>
      <div class="lic-ver" id="licVer">${(document.getElementById('verChip') || {}).textContent || ''}</div>
      </div></div>`, true);
    ov.dataset.m = st.mode;
    tapCounter($(ov, '#licTitle'), devAuth);
    tapCounter($(ov, '#licVer'), devAuth);
    $(ov, '#licExit').onclick = closeApp;
    $(ov, '#licRe').onclick = async () => {
      const m = $(ov, '#licMsg'); m.className = 'lic-m'; m.textContent = 'جانچ ہو رہی ہے…';
      const r = window.MA_GUARD ? await window.MA_GUARD.check() : null;
      if (r === null) { m.textContent = 'انٹرنیٹ نہیں ملا — ڈیٹا یا وائی فائی آن کر کے دوبارہ دبائیں'; return; }
      if (r) { m.textContent = 'سبسکرپشن ابھی بھی معطل ہے — رابطہ کریں'; return; }
      m.className = 'lic-m ok'; m.textContent = '✅ ٹھیک ہے، ایپ کھل رہی ہے';
      setTimeout(() => { hide(); if (goNext()) return; showWelcome(); refresh(true); }, 700);
    };
  }

  // ----- ڈیولپر -----
  function devAuth() {
    devOpen = true;
    show(`<div class="lic-box"><p class="lic-k">ڈیولپر</p>
      <input class="lic-in" id="dvPw" type="password" placeholder="پاسورڈ" autocomplete="off" style="text-transform:none">
      <div class="lic-m" id="dvM"></div>
      <div class="lic-row"><button type="button" class="lic-b" id="dvOk">کھولیں</button><button type="button" class="lic-b g" id="dvNo">بند کریں</button></div></div>`, false);
    const go = async () => {
      let h = ''; try { h = await sha('MAKTABA|' + $(ov, '#dvPw').value); } catch (e) {}
      let cur = CFG.PASS_HASH; try { cur = localStorage.getItem(PWKEY) || cur; } catch (e) {}
      if (h === cur || (window.pbtHubPwOk && await window.pbtHubPwOk($(ov, '#dvPw').value))) devPanel(); else $(ov, '#dvM').textContent = 'پاسورڈ غلط ہے';
    };
    $(ov, '#dvOk').onclick = go;
    $(ov, '#dvPw').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    $(ov, '#dvNo').onclick = () => { hide(); refresh(true); };
  }
  function devPanel() {
    devOpen = true;
    show(`<div class="lic-box"><p class="lic-k">ڈیولپر — پرانے کوڈ والے گاہک</p>
      <p class="lic-s">نیا پیکج ہیلپ ڈیسک ← «Activate package» ← مکتبہ سے، گاہک کی MA ID پر۔ یہاں صرف پرانے گاہکوں کا ریکارڈ ہے۔</p>
      <div class="lic-m" id="dvM"></div>
      <p class="lic-s" id="dvCnt"></p>
      <input class="lic-in t" id="dvFind" placeholder="تلاش: نام / UID" autocomplete="off">
      <div class="lic-log" id="dvLog"></div>
      <div class="lic-row"><button type="button" class="lic-b g sm" id="dvExp"><svg class="shr" viewBox="0 0 24 24" width="1.1em" height="1.1em" style="vertical-align:-0.2em" aria-hidden="true"><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" stroke="currentColor" stroke-width="2.2" fill="none"/><circle cx="18" cy="5" r="3.2" fill="currentColor"/><circle cx="6" cy="12" r="3.2" fill="currentColor"/><circle cx="18" cy="19" r="3.2" fill="currentColor"/></svg> فہرست کاپی</button><button type="button" class="lic-b g sm" id="dvImp">📥 فہرست بحال</button></div>
      <button type="button" class="lic-link" id="dvGhT">🔑 معطل کرنے کی چابی</button>
      <div class="lic-rbox" id="dvGhBox" hidden>
        <p>گاہک کو معطل / بحال کرنے کے لیے یہ چابی ایک بار یہاں ڈالیں۔ چابی صرف اسی فون میں رہتی ہے۔</p>
        <input class="lic-in" id="dvGh" type="password" placeholder="github_pat_…" autocomplete="off" style="text-transform:none;font-size:14px;letter-spacing:0">
        <div class="lic-row"><button type="button" class="lic-b g sm" id="dvGhSave">💾 محفوظ کریں</button><button type="button" class="lic-b g sm" id="dvGhTest">🧪 جانچیں</button></div>
        <div class="lic-m" id="dvGhM"></div>
      </div>
      <p class="lic-s" style="margin-top:6px">پاسورڈ بدلیں</p>
      <input class="lic-in" id="dvNew" type="password" placeholder="نیا پاسورڈ" autocomplete="off" style="text-transform:none">
      <input class="lic-in" id="dvNew2" type="password" placeholder="نیا پاسورڈ دوبارہ" autocomplete="off" style="text-transform:none">
      <div class="lic-row"><button type="button" class="lic-b g" id="dvPwSave">🔒 پاسورڈ محفوظ کریں</button></div>
      <div class="lic-m" id="dvPwM"></div>
      <div class="lic-row"><button type="button" class="lic-b" id="dvPoster">🖼️ پوسٹر شیئر کریں</button></div>
      <button type="button" class="lic-b g" id="dvClose">بند کریں</button></div>`, false);
    // اشتہاری پوسٹر (صرف ڈیولپر کے لیے)
    $(ov, '#dvPoster').onclick = async () => {
      const pm = $(ov, '#dvM'); pm.className = 'lic-m'; pm.textContent = 'پوسٹر کھل رہا ہے…';
      try {
        const res = await fetch('promo/mera-maktaba.jpg', { cache: 'no-cache' }); if (!res.ok) throw new Error('net');
        const blob = await res.blob(), file = new File([blob], 'mera-maktaba.jpg', { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: 'میرا مکتبہ — ڈیجیٹل لائبریری، ڈائری اور شیڈیول' }); pm.textContent = ''; return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mera-maktaba.jpg'; document.body.appendChild(a); a.click(); a.remove();
        pm.className = 'lic-m ok'; pm.textContent = 'پوسٹر ڈاؤن لوڈ ہو گیا — گیلری سے واٹس ایپ پر بھیجیں';
      } catch (e) { if (e && e.name === 'AbortError') { pm.textContent = ''; return; } pm.textContent = 'پوسٹر کے لیے انٹرنیٹ چاہیے'; }
    };
    const m = $(ov, '#dvM'), logEl = $(ov, '#dvLog'), findIn = $(ov, '#dvFind');

    const status2 = r => (r.used ? '<span class="st on">✅ استعمال ہو گیا</span>' : '<span class="st">⏳ استعمال کی تصدیق نہیں</span>');
    function renderLog() {
      const L = getL(), q = findIn.value.trim().toUpperCase();
      const t0 = today(), latest = {};
      L.forEach(r => { if (!latest[r.uid] || r.exp > latest[r.uid].exp) latest[r.uid] = r; });
      const U = Object.values(latest), act = U.filter(r => r.exp >= t0 && !BLK[r.uid]).length, blkN = U.filter(r => BLK[r.uid]).length, unpaid = L.filter(r => r.paid === false).length;
      $(ov, '#dvCnt').innerHTML = `کل گاہک: <b>${num(U.length)}</b> · فعال: <b>${num(act)}</b> · معطل: <b>${num(blkN)}</b> · پیسے باقی: <b>${num(unpaid)}</b>`;
      const rows = L.filter(r => !q || (r.name || '').toUpperCase().includes(q) || r.uid.includes(q));
      logEl.innerHTML = rows.map(r => `<div class="lic-lr" data-c="${r.code}">
        <div class="n"><b>${esc(r.name) || 'بغیر نام'}</b>${status2(r)}</div>
        <div class="u">UID ${r.uid}</div>
        <div class="d">${dmy(r.iss)} → ${dmy(r.exp)}</div>
        <div class="lic-tags">${r.exp >= today() ? `<span class="tg ok">باقی ${num(dayDiff(r.exp, today()) + 1)} دن</span>` : '<span class="tg bad">ختم ہو گیا</span>'}${r.paid === false ? '<span class="tg bad">⏳ پیسے باقی</span>' : '<span class="tg ok">💰 پیسے مل گئے</span>'}${BLK[r.uid] ? '<span class="tg blk">⛔ معطل</span>' : ''}</div>
        <div class="lic-row"><button type="button" class="lic-b sm ${r.paid === false ? '' : 'g'}" data-a="paid">${r.paid === false ? '💰 پیسے مل گئے' : '↩️ پیسے باقی'}</button><button type="button" class="lic-b sm ${BLK[r.uid] ? '' : 'g'} ${BLK[r.uid] ? '' : 'red'}" data-a="blk">${BLK[r.uid] ? '✅ بحال کریں' : '⛔ معطل کریں'}</button></div>
        <div class="lic-row"><button type="button" class="lic-b g sm" data-a="used">${r.used ? '↩️ غیر استعمال' : '✅ استعمال ہو گیا'}</button><button type="button" class="lic-b g sm" data-a="name">✏️ نام</button><button type="button" class="lic-b g sm" data-a="del">🗑️</button></div></div>`).join('') || '<p class="lic-s">کوئی ریکارڈ نہیں</p>';
    }
    findIn.addEventListener('input', renderLog);
    logEl.onclick = async e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const code = b.closest('.lic-lr').dataset.c, L = getL(), r = L.find(x => x.code === code); if (!r) return;
      const a = b.dataset.a;
      if (a === 'used') { r.used = !r.used; putL(L); renderLog(); }
      else if (a === 'paid') { r.paid = r.paid === false; putL(L); renderLog(); }
      else if (a === 'blk') {
        const on = !BLK[r.uid];
        if (on && !confirm(`${r.name || r.uid} کی سبسکرپشن معطل کریں؟\nانٹرنیٹ لگتے ہی اس کی ایپ بند ہو جائے گی۔`)) return;
        if (!on && !confirm(`${r.name || r.uid} کی سبسکرپشن بحال کریں؟`)) return;
        b.disabled = true; m.className = 'lic-m'; m.textContent = on ? 'معطل ہو رہا ہے…' : 'بحال ہو رہا ہے…';
        const res = await setBlock(r.uid, on, r.name);
        b.disabled = false;
        if (!res.ok) { m.className = 'lic-m'; m.textContent = res.msg; if (res.key) $(ov, '#dvGhBox').hidden = false; return; }
        m.className = 'lic-m ok'; m.textContent = on ? '✅ معطل ہو گیا — 2، 3 منٹ میں اس کی ایپ پر لاگو ہو جائے گا (جب اس کا انٹرنیٹ چلے)' : '✅ بحال ہو گیا — 2، 3 منٹ میں اس کی ایپ کھل جائے گی';
        renderLog();
      }
      else if (a === 'name') { const n = prompt('گاہک کا نام', r.name || ''); if (n !== null) { const nn = n.trim(); L.forEach(x => { if (x.uid === r.uid) x.name = nn; }); putL(L); renderLog(); } }
      else if (a === 'del') { if (confirm('یہ ریکارڈ حذف کریں؟')) { putL(L.filter(x => x.code !== code)); renderLog(); } }
    };
    $(ov, '#dvExp').onclick = async () => { m.className = 'lic-m ok'; m.textContent = (await copy(JSON.stringify(getL()))) ? '✅ فہرست کاپی ہو گئی — کہیں محفوظ کر لیں' : 'کاپی نہیں ہو سکی'; };
    $(ov, '#dvImp').onclick = async () => {
      const t = await readClip(); let n = 0;
      try { const inc = JSON.parse(t); const L = getL(); inc.forEach(r => { if (r && r.code && r.uid && !L.some(x => x.code === r.code)) { L.push(r); n++; } }); L.sort((a, b) => (b.ts || 0) - (a.ts || 0)); putL(L); } catch (e) { m.className = 'lic-m'; m.textContent = 'کلپ بورڈ میں فہرست نہیں ملی'; return; }
      m.className = 'lic-m ok'; m.textContent = `✅ ${num(n)} نئے ریکارڈ شامل ہوئے`; renderLog();
    };
    $(ov, '#dvPwSave').onclick = async () => {
      const a = $(ov, '#dvNew').value, b = $(ov, '#dvNew2').value, pm = $(ov, '#dvPwM');
      pm.className = 'lic-m';
      if (a.length < 6) { pm.textContent = 'پاسورڈ کم از کم 6 حروف کا ہو'; return; }
      if (a !== b) { pm.textContent = 'دونوں پاسورڈ ایک جیسے نہیں ہیں'; return; }
      try { localStorage.setItem(PWKEY, await sha('MAKTABA|' + a)); } catch (e) { pm.textContent = 'محفوظ نہیں ہو سکا'; return; }
      $(ov, '#dvNew').value = ''; $(ov, '#dvNew2').value = '';
      pm.className = 'lic-m ok'; pm.textContent = '✅ نیا پاسورڈ محفوظ ہو گیا';
    };
    const ghIn = $(ov, '#dvGh'), ghM = $(ov, '#dvGhM');
    ghIn.value = ghKey();
    $(ov, '#dvGhT').onclick = () => { const bx = $(ov, '#dvGhBox'); bx.hidden = !bx.hidden; };
    $(ov, '#dvGhSave').onclick = () => { try { localStorage.setItem(GHKEY, ghIn.value.trim()); } catch (e) {} ghM.className = 'lic-m ok'; ghM.textContent = '✅ چابی محفوظ ہو گئی'; };
    $(ov, '#dvGhTest').onclick = async () => {
      try { localStorage.setItem(GHKEY, ghIn.value.trim()); } catch (e) {}
      ghM.className = 'lic-m'; ghM.textContent = 'جانچ ہو رہی ہے…';
      const r = await ghGet();
      if (r.ok) { ghM.className = 'lic-m ok'; ghM.textContent = '✅ چابی ٹھیک ہے — اب معطل / بحال کے بٹن کام کریں گے'; }
      else ghM.textContent = r.msg;
    };
    $(ov, '#dvClose').onclick = () => { hide(); refresh(true); };
    renderLog();
    // تازہ معطل فہرست لا کر نشان لگائیں
    fetch('block.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.blocked) { BLK = j.blocked; saveBlk(); if (ov && devOpen) renderLog(); } }).catch(() => {});
  }

  // ----- ہوم پیج پر سبسکرپشن کارڈ -----
  function card() {
    const st = status();
    let c = document.getElementById('licCard');
    if (st.mode === 'trial') {
      const h = document.getElementById('licSlot'); if (!h) return;
      if (c) c.remove();
      c = document.createElement('div'); c.id = 'licCard'; c.className = 'lic-card lic-tcard'; h.appendChild(c);
      c.innerHTML = `<div class="ln"><span>🎁 فری ٹرائل: <b class="big">${num(st.left)} دن</b> باقی</span><button type="button">🛒 ابھی خریدیں</button></div>`;
      c.querySelector('button').onclick = () => showGate(false, true);
      return;
    }
    if (c && c.classList.contains('lic-tcard')) { c.remove(); c = null; }
    if (st.mode !== 'paid') { if (c) c.remove(); return; }
    if (!c) {
      const h = document.getElementById('licSlot'); if (!h) return;
      c = document.createElement('div'); c.id = 'licCard'; h.appendChild(c);
      c.addEventListener('click', e => { if (e.target.closest('button')) showGate(false); });
    }
    const left = st.left, months = Math.floor(left / 30), warn = left <= CFG.WARN_DAYS;
    c.className = 'lic-card' + (left <= 7 ? ' bad' : warn ? ' warn' : '');
    c.innerHTML = `<div class="ln">${st.iss ? `<span>شروع <b>${dmy(st.iss)}</b></span>` : ''}<span>ختم <b>${dmy(st.exp)}</b></span><span>باقی <b class="big">${num(left)} دن</b></span><button type="button" title="${warn ? 'ابھی تجدید کریں' : 'تجدید / سبسکرپشن'}">🔄 ${warn ? 'تجدید' : ''}</button></div>
      ${warn ? `<div class="wn">آپ کی سبسکرپشن ${num(left)} دن میں ختم ہو رہی ہے — ابھی تجدید کریں۔</div>` : ''}`;
  }

  // ----- لاگ آؤٹ (سبسکرپشن برقرار رہتی ہے) اور ایپ بند -----
  let loggedOut = false;
  function showLoggedOut() {
    const st = status();
    show(`<div class="lic-box">${emblem(true)}
      <div class="lic-fade" style="display:grid;gap:10px">
      <p class="lic-k">لاگ آؤٹ ہو گئے</p>
      <p class="lic-s">${st.mode === 'trial' ? `فری ٹرائل — ${num(st.left)} دن باقی` : `سبسکرپشن فعال ہے — ${num(st.left)} دن باقی`}</p>
      <div class="lic-row"><button type="button" class="lic-b" id="loIn">🔓 داخل ہوں</button><button type="button" class="lic-b g" id="loClose">⏻ ایپ بند</button></div>
      <button type="button" class="lic-b g" data-maintro>🎬 تعارفی ویڈیو — میرا مکتبہ کیا کر سکتا ہے؟</button>
      <div class="lic-ver" id="licVer">${(document.getElementById('verChip') || {}).textContent || ''}</div>
      </div></div>`, true);
    $(ov, '#loIn').onclick = () => { loggedOut = false; hide(); showWelcome(); card(); };
    $(ov, '#loClose').onclick = closeApp;
    tapCounter($(ov, '#licVer'), devAuth);
  }
  const canIn = () => { const m = status().mode; return m === 'paid' || m === 'trial'; };
  function logout() { if (!canIn()) { refresh(true); return; } loggedOut = true; showLoggedOut(); }
  function closeApp() {
    // مکتبے کے صفحے سے: مین صفحے پر جا کر وہیں سے بند کریں (وہی ایپ کا پہلا صفحہ ہے)
    if (!/\/(index\.html)?$/.test(location.pathname)) { location.replace('./?exit=1'); return; }
    // 1) سیدھی کوشش: اینڈرائیڈ ریپر یا window.close
    try { if (navigator.app && navigator.app.exitApp) { navigator.app.exitApp(); return; } } catch (e) {}
    try { window.close(); } catch (e) {}
    // 2) کروم صرف تب بند کرنے دیتا ہے جب ہسٹری میں ایک ہی صفحہ ہو۔
    //    اس لیے پہلے شروع والے صفحے تک واپس جاتے ہیں اور دوبارہ کوشش کرتے ہیں۔
    setTimeout(() => {
      if (document.hidden) return;
      try {
        const nv = window.navigation;
        if (nv && nv.entries && nv.currentEntry && nv.currentEntry.index > 0) {
          nv.traverseTo(nv.entries()[0].key);
        } else if (history.length > 1) {
          history.go(-(history.length - 1));
        }
      } catch (e) {}
      setTimeout(() => {
        try { window.close(); } catch (e) {}
        // 3) پھر بھی بند نہ ہو تو صاف پردہ دکھائیں
        setTimeout(() => { if (!document.hidden) showClosedCover(); }, 300);
      }, 350);
    }, 300);
  }
  function showClosedCover() {
    if (document.getElementById('maClosed')) return;
    const d = document.createElement('div'); d.id = 'maClosed';
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#14463a;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:24px;font-size:20px;line-height:1.9';
    d.innerHTML = '<div>ایپ بند ہو گئی</div><div style="font-size:16px;opacity:.85">اب فون کا ہوم بٹن یا پیچھے کا بٹن دبا کر باہر نکل جائیں</div><button type="button" id="maReopen" style="margin-top:8px;background:#e9c97a;color:#2a1d05;border:0;border-radius:99px;padding:10px 26px;font-size:17px">دوبارہ کھولیں</button>';
    document.body.appendChild(d);
    d.querySelector('#maReopen').onclick = () => d.remove();
  }

  // ----- جانچ -----
  function refresh() {
    if (devOpen) return;
    if (loggedOut && canIn()) { if (!ov || !blocking) showLoggedOut(); return; }
    loggedOut = false;
    const st = status(), locked = st.mode === 'locked' || st.mode === 'expired';
    if (st.mode === 'blocked' || st.mode === 'net') { if (!ov || !blocking || ov.dataset.m !== st.mode) showHold(st); card(); return; }
    if (ov && ov.dataset.m) hide();
    if (locked && (!ov || !blocking)) showGate(true);
    else if (!locked && ov && blocking) hide();
    card();
  }

  window.MA_LIC = {
    status,
    refresh: () => refresh(true),   // MA2611TH167: account.js کے لیے
    gate: () => showGate(false, true),
    need: () => showGate(true, true),   // MA#200: بحال ہوا اکاؤنٹ، پیکج ختم — «7 دن فری» والی اسکرین کی جگہ سیدھا پیکج
    srvGrant, srvRevoke,
    dev: () => devAuth(),   // PBT-DEVHUB: ہیلپ ڈیسک سے سیدھا
    export: () => { const l = getL(), c = (load() || {}).code || ''; return Object.assign({ code: c === 'SRV' ? '' : c, uid: ensure().uid }, l.length ? { ledger: l } : {}); },
    import: l => {
      if (!l) return;
      if (Array.isArray(l.ledger)) { const L = getL(); l.ledger.forEach(r => { if (r && r.code && r.uid && !L.some(x => x.code === r.code)) L.push(r); }); L.sort((a, b) => (b.ts || 0) - (a.ts || 0)); putL(L); }
      if (l.code && restoreOld(l)) refresh(true);
    }
  };

  ensure();
  const fromDev = /[?&]dev=1/.test(location.search);
  if (status().mode === 'paid') { if (!fromDev) showWelcome(); card(); } else if (!fromDev) refresh(true);
  // مین صفحے کی پٹی سے آئے ہوں تو خریدنے والی اسکرین کھولیں
  if (/[?&]buy=1/.test(location.search) && status().mode !== 'locked' && status().mode !== 'expired') setTimeout(() => showGate(false, true), 400);
  setInterval(refresh, 30000);
  window.addEventListener('ma-lic-checked', () => refresh(true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(true); });
  const vc = document.getElementById('verChip'); if (vc) tapCounter(vc, devAuth);
  if (/[?&]dev=1/.test(location.search)) { try { history.replaceState(null, '', location.pathname); } catch (e) {} setTimeout(devAuth, 500); }
  const bl = document.getElementById('btnLogout'); if (bl) bl.addEventListener('click', logout);
  const bc = document.getElementById('btnClose'); if (bc) bc.addEventListener('click', closeApp);
})();

/* 👁️ (ہر PIN/پاس ورڈ خانہ) MA2710TU145: پاس ورڈ کے خانوں میں آنکھ کا بٹن — ایک بار دبائیں تو پاس ورڈ صاف نظر آئے، دوبارہ دبائیں تو چھپ جائے؛
   جب تک خود نہ دبائیں، ویسا ہی رہتا ہے (دبائے رکھنے کی ضرورت نہیں) */
(function(){
  var SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var EYE = SVG + '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = SVG + '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  function attach(inp){
    if(!inp || inp.getAttribute('data-pw-eye')) return;
    inp.setAttribute('data-pw-eye', '1');
    var cs = getComputedStyle(inp);
    var wrap = document.createElement('span');
    wrap.style.cssText = 'position:relative; display:block; margin:' + cs.marginTop + ' ' + cs.marginRight + ' ' + cs.marginBottom + ' ' + cs.marginLeft + ';';
    var pd = inp.parentElement ? getComputedStyle(inp.parentElement).display : '';
    if(/flex|grid/.test(pd)){ wrap.style.flex = cs.flexGrow + ' ' + cs.flexShrink + ' ' + cs.flexBasis; wrap.style.minWidth = '0'; wrap.style.alignSelf = cs.alignSelf; }
    else if(/inline/.test(cs.display) && (/px/.test(inp.style.width || '') || (inp.offsetWidth > 0 && inp.parentElement && inp.offsetWidth < inp.parentElement.clientWidth * 0.9))){ wrap.style.display = 'inline-block'; wrap.style.verticalAlign = 'middle'; }
    inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
    inp.style.margin = '0'; inp.style.boxSizing = 'border-box';
    var rtl = cs.direction === 'rtl';
    inp.style[rtl ? 'paddingLeft' : 'paddingRight'] = '48px';
    if(cs.textAlign === 'center') inp.style[rtl ? 'paddingRight' : 'paddingLeft'] = '48px';
    var b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'position:absolute; top:50%; transform:translateY(-50%); ' + (rtl ? 'left' : 'right') + ':6px; width:38px; height:38px; border:none; border-radius:50%; background:transparent; cursor:pointer; display:flex; align-items:center; justify-content:center; padding:0; margin:0; -webkit-tap-highlight-color:transparent;';
    function paint(){
      var shown = inp.type === 'text';
      b.innerHTML = shown ? EYE_OFF : EYE;
      b.title = shown ? 'Hide password — پاس ورڈ چھپائیں' : 'Show password — پاس ورڈ دکھائیں';
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', shown ? 'true' : 'false');
      b.style.color = shown ? '#0f766e' : '#64748b';
      b.style.background = shown ? 'rgba(15,118,110,.12)' : 'transparent';
    }
    b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); inp.type = inp.type === 'password' ? 'text' : 'password'; paint(); try{ inp.focus(); }catch(_){} });
    paint();
    wrap.appendChild(b);
  }
  var queued = false;
  // ---------- ہر PIN / پاس ورڈ خانہ خود — جس کے ساتھ پہلے سے آنکھ ہو یا ایک ایک ہندسے والے چھوٹے خانے ہوں، انہیں نہ چھیڑیں ----------
  function hasOwnEye(inp){
    var p = inp.parentElement; if(!p) return false;
    for(var i = 0; i < p.children.length; i++){
      var k = p.children[i]; if(k === inp) continue;
      var t = (k.textContent || '').trim(), idc = ((k.id || '') + ' ' + (typeof k.className === 'string' ? k.className : '') + ' ' + (k.getAttribute('onclick') || '')).toLowerCase();
      if((t.length <= 4 && /👁|🙈/.test(t)) || /eye|visib|showpass|togglepass/.test(idc)) return true;
    }
    return false;
  }
  function scan(){
    queued = false;
    var list = document.querySelectorAll('input[type="password"]:not([data-pw-eye])');
    for(var i = 0; i < list.length; i++){
      var inp = list[i];
      if(inp.maxLength === 1 || (inp.offsetWidth > 0 && inp.offsetWidth < 70) || hasOwnEye(inp)){ inp.setAttribute('data-pw-eye', 'skip'); continue; }
      attach(inp);
    }
  }
  scan();
  try{ new MutationObserver(function(){ if(!queued){ queued = true; requestAnimationFrame(scan); } }).observe(document.documentElement, {childList:true, subtree:true}); }catch(e){}
})();

