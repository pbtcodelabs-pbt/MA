/* میرا مکتبہ — اکاؤنٹ: سائن اپ (نام، موبائل، ضلع) + پن + فنگر پرنٹ + MA ID + «پیکج منگوائیں»
   سبزی منڈی (SM ID) والا ہی نظام: مالک کا فون سرور (AIO worker /aioid، app MA) سے ایک ID (مثلاً MA48213) لیتا ہے؛
   ہیلپ ڈیسک میں یہ ID نام / موبائل / ضلع کے ساتھ نظر آتی ہے؛ مالک پیسے وصول کر کے پیکج لگاتا ہے؛
   یہ فون خود سرور سے پوچھتا ہے (/entclaim kind a) → پیکج خود چالو + 🎉۔ کوئی کوڈ نہیں۔
   MA#190: پرانا ایکٹیویشن کوڈ ختم؛ پہلے سے چالو کوڈ والے اپنی تاریخ تک چلتے ہیں (license.js)۔
   کلیدیں: maAccV1 (پروفائل + پن)، maIdV1 (ID + فون کی چابی + درخواست) */
(function () {
  'use strict';
  const W = 'https://aio-pos-verify.pbtcodelabs.workers.dev';
  const PK = 'maAccV1', IK = 'maIdV1', SK = 'maAccOk', LK = 'maAccLang', OK = 'maAccSort';

  // ضلعوں کی فہرست: invite.js (دعوتی میسج کا فارم بھی وہی لیتا ہے)
  const INV = window.MA_INV, DIST = INV.DIST;
  const OTHER = ['Other', 'دیگر'];

  // ---------- چھوٹے اوزار ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (r, s) => r.querySelector(s);
  let memStore = {};
  const lget = k => { try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; } };
  const lset = (k, v) => { memStore[k] = v; try { localStorage.setItem(k, v); } catch (e) {} };
  const sget = k => { try { return sessionStorage.getItem(k); } catch (e) { return memStore['s' + k] || null; } };
  const sset = (k, v) => { memStore['s' + k] = v; try { sessionStorage.setItem(k, v); } catch (e) {} };
  const jget = k => { try { return JSON.parse(lget(k) || 'null'); } catch (e) { return null; } };
  const jset = (k, v) => lset(k, JSON.stringify(v));
  const digits = s => String(s || '').replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/\D/g, '');
  const mob10 = s => { const d = digits(s); return d.length >= 10 ? d.slice(-10) : ''; };
  const mobOk = s => /^3\d{9}$/.test(mob10(s)) && digits(s).length <= 13;
  const mobShow = m => { const d = mob10(m); return d ? '0' + d.slice(0, 3) + '-' + d.slice(3) : ''; };
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dmy = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? `⁦${m[3]}-${m[2]}-${m[1]}⁩` : ''; };
  const toast = m => { try { window.MA_APP && window.MA_APP.toast(m); } catch (e) {} };
  async function sha(s) {
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch (e) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return 'f' + h.toString(16); }
  }
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };

  const prof = () => { const p = jget(PK); return p && p.name && p.ph ? p : null; };
  const me = () => jget(IK) || {};
  const saveMe = m => jset(IK, m);

  // ---------- اسٹائل ----------
  const css = document.createElement('style');
  css.textContent = `
  #maAccOv{position:fixed;inset:0;z-index:2147483000;background:radial-gradient(circle at 50% 24%,#1b7458 0%,#0e4a39 46%,#082a20 100%);color:#fff;display:grid;place-items:start center;padding:14px;overflow:auto;direction:rtl;box-sizing:border-box}
  #maAccOv *{box-sizing:border-box}
  .maa-box{width:100%;max-width:430px;display:grid;gap:9px;text-align:center;margin:auto;padding:8px 0}
  .maa-logo{width:92px;height:auto;margin:6px auto 0;filter:drop-shadow(0 8px 12px rgba(0,0,0,.5))}
  .maa-k{margin:0;color:#e9c97a;font-family:var(--f-body,'JNN','Noto Nastaliq Urdu',serif);font-size:27px;line-height:2.05}
  .maa-p{margin:0;font-size:16px;line-height:2;color:#e7efe9}
  .maa-l{display:grid;gap:3px;text-align:start;font-size:15px;color:#f4de96;line-height:1.9}
  .maa-in{width:100%;border-radius:12px;border:1.5px solid #e9c97a;background:#fff;color:#14463a;padding:9px 11px;font:400 18px/1.6 inherit;font-family:inherit;min-height:46px}
  .maa-in.n{direction:ltr;text-align:center;font:700 20px/1.5 ui-monospace,Menlo,Consolas,monospace;letter-spacing:2px}
  .maa-in.need{border-color:#ff8a7a;box-shadow:0 0 0 3px rgba(255,120,100,.35)}
  .maa-dd{width:auto;min-width:0;max-width:250px;justify-self:center;direction:ltr;text-align:start;font-size:16px;padding:8px 8px}
  .maa-dd option{direction:ltr;text-align:start;font-size:15px}
  .maa-tg{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
  .maa-tg button{border:1.5px solid #e9c97a;background:rgba(255,255,255,.1);color:#fff1c1;border-radius:99px;padding:1px 12px;font:inherit;font-size:14px;line-height:2;cursor:pointer}
  .maa-tg button.on{background:linear-gradient(180deg,#fff6d5,#f1d27a 40%,#c8962f);color:#0b2e26;border-color:#8a5f16}
  .maa-b{background:#e9c97a;color:#14463a;border:0;border-radius:12px;padding:10px 16px;font-weight:700;font-size:18px;line-height:1.5;font-family:inherit;min-height:46px;display:flex;align-items:center;justify-content:center;cursor:pointer;width:100%}
  .maa-b.g{background:transparent;color:#e9c97a;border:1.5px solid #e9c97a}
  .maa-b.ok{background:linear-gradient(180deg,#3fe07a,#16a34a 55%,#0f7a36);color:#fff}
  .maa-b:disabled{opacity:.6}
  .maa-lk{border:0;background:none;color:#f4de96;text-decoration:underline;font:inherit;font-size:15px;cursor:pointer;padding:2px}
  .maa-m{min-height:1.8em;font-size:15px;line-height:1.8;color:#ffd9a0}.maa-m.ok{color:#9be3b0}
  .maa-row{display:flex;gap:8px}.maa-row>*{flex:1}
  .maa-info{background:rgba(0,0,0,.22);border:1px dashed rgba(233,201,122,.7);border-radius:14px;padding:8px 12px;text-align:start;font-size:15px;line-height:2;color:#f3e6c2}
  .maa-info b{color:#fff}
  .maa-ch{background:#fffaf0;color:#14463a;border:3px solid #e9c97a;border-radius:20px;padding:10px 14px 14px;line-height:1.9}
  .maa-ch b{display:block;font-weight:400;font-size:24px;line-height:2}.maa-ch p{margin:0 0 8px;font-size:17px;line-height:1.9;color:#3f5a52;text-wrap:balance}
  .maa-rs{display:flex;align-items:center;gap:10px;width:100%;border:0;border-radius:16px;padding:10px 14px;background:linear-gradient(180deg,#16a34a,#166534);color:#fff;box-shadow:0 4px 0 #14532d;font:inherit;font-size:24px;line-height:1.85;cursor:pointer}.maa-rs i{flex:none;font:normal 38px/1 Arial}.maa-rs span{flex:1;text-wrap:balance}
  .maa-or{display:flex;align-items:center;gap:10px;color:#e7efe9;font-size:17px;line-height:1.6}.maa-or:before,.maa-or:after{content:"";flex:1;height:1px;background:rgba(233,201,122,.5)}
  .maa-ch.n{border:1.5px solid #c9b98a;padding:4px 14px 12px}.maa-ch.n b{font-size:20px}
  .maa-nw{width:100%;border:2px solid #14463a;border-radius:14px;background:#fff;color:#14463a;font:inherit;font-size:20px;line-height:1.9;padding:3px;cursor:pointer}
  /* ID کی پٹی */
  .maIdCard{display:block;width:fit-content;max-width:100%;margin:6px auto;background:rgba(0,0,0,.25);border:1.5px solid #c9a84e;border-radius:10px;padding:3px 9px;text-align:center;color:#f4e8c0;direction:rtl}
  .maIdCard .r{display:flex;align-items:center;gap:6px;justify-content:center;flex-wrap:nowrap}
  .maIdCard .t{font-size:13px;font-weight:700;white-space:nowrap}
  .maIdCard b.i{font:900 18px/1.3 Arial,sans-serif;letter-spacing:1px;direction:ltr;color:#fff1c1}
  .maIdCard button{border:0;border-radius:8px;background:#e9c97a;color:#14463a;font:700 13px/1.4 inherit;font-family:inherit;padding:3px 9px;cursor:pointer;width:auto}
  .maIdCard button.o{background:transparent;color:#e9c97a;border:1.5px solid #e9c97a}
  .maIdCard .s{font-size:12px;color:#9be3b0;font-weight:700}
  .maPkg{border:2px solid #e9c97a;border-radius:14px;padding:8px 10px;background:rgba(0,0,0,.2);display:grid;gap:7px}
  .maPkg .h{font-size:19px;color:#f4de96;line-height:1.9}
  .maPkg .g4{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .maPkg .g4 b{display:block;font:900 17px/1.5 Arial,sans-serif;direction:ltr}
  .maPkg .g4 button{border:2px solid #e9c97a;background:rgba(255,255,255,.1);color:#fff1c1;border-radius:12px;padding:5px;font:inherit;font-size:17px;line-height:1.8;cursor:pointer}
  .maPkg .g4 button.on{background:linear-gradient(180deg,#fff6d5,#f1d27a 40%,#c8962f);color:#0b2e26;border-color:#8a5f16}
  .maPay .st{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
  .maPay .st span{border:1.5px dashed rgba(233,201,122,.6);border-radius:10px;font-size:13px;line-height:1.8;color:#d8c99a;padding:1px 3px}
  .maPay .st .on{background:#16a34a;border:1.5px solid #7be0a0;color:#fff}
  .maPay .acc{background:#fffdf5;color:#14463a;border:2px solid #e9c97a;border-radius:14px;padding:4px 10px 9px;display:grid;font-size:17px;line-height:2}
  .maPay .acc b{font:900 25px/1.5 Arial,sans-serif;letter-spacing:1px}
  .maPay .acc .ab{display:flex;gap:7px;justify-content:center;flex-wrap:wrap}
  .maPay .acc a{border-radius:10px;background:#16a34a;color:#fff;text-decoration:none;font-size:16px;line-height:1.9;padding:2px 14px}
  .maOv{position:fixed;inset:0;z-index:2147483050;background:rgba(3,37,30,.9);display:flex;overflow-y:auto;padding:16px 12px;direction:rtl}
  .maOv .maPkg{text-align:center;margin:auto;max-width:400px;width:100%;box-sizing:border-box;background:linear-gradient(180deg,#14463a,#08261f)}
  .maDueB{display:block;width:100%;box-sizing:border-box;margin:6px 0;border:2px solid #e9c97a;border-radius:14px;background:#fff7dc;color:#5b3b00;font:inherit;font-size:17px;line-height:2;padding:2px 8px;cursor:pointer}
  .maDueB.late{background:#b91c1c;border-color:#fecaca;color:#fff}
  .maPay .acc button{border:0;border-radius:10px;background:#14463a;color:#fff;font:inherit;font-size:16px;line-height:1.9;padding:2px 14px;cursor:pointer;justify-self:center}
  .maPkg .rd{justify-self:center;border-radius:99px;padding:0 16px 3px;font-size:18px;line-height:2.1;background:#fef3c7;color:#92400e}
  .maPkg .rd.r{background:#fee2e2;color:#b91c1c}
  .maPkg .rk{border:1.5px solid #10b981;border-radius:12px;background:#ecfdf5;color:#065f46;font-size:16px;line-height:2;padding:1px 10px 4px}
  .maPkg .n.big{font-size:16px;color:#fff1c1}
  .maPkg .n{font-size:14px;line-height:1.9;color:#f3e6c2}
  `;
  document.head.appendChild(css);

  let ov = null;
  function show(html) {
    if (!ov) { ov = document.createElement('div'); ov.id = 'maAccOv'; document.body.appendChild(ov); document.documentElement.style.overflow = 'hidden'; }
    ov.innerHTML = html; ov.scrollTop = 0;
  }
  function hide() { if (ov) { ov.remove(); ov = null; document.documentElement.style.overflow = ''; } }
  const head = (t, p) => `<img class="maa-logo" src="icons/app-badge.png" alt="میرا مکتبہ"><p class="maa-k">${t}</p>${p ? `<p class="maa-p">${p}</p>` : ''}`;

  // ---------- فنگر پرنٹ (فون کا اپنا — فنگر پرنٹ فون سے باہر نہیں جاتا) ----------
  async function bioSupported() { try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; } }
  async function bioEnable() {
    const p = prof(); if (!p) return false;
    try {
      const uid = crypto.getRandomValues(new Uint8Array(16));
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: 'Mera Maktaba' },
        user: { id: uid, name: 'maktaba-' + mob10(p.mobile), displayName: p.name },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
        timeout: 60000, attestation: 'none'
      } });
      if (!cred) return false;
      p.bio = { id: b64(cred.rawId), at: Date.now() }; jset(PK, p); return true;
    } catch (e) { return false; }
  }
  async function bioCheck() {
    const p = prof(); if (!p || !p.bio) return false;
    try {
      const a = await navigator.credentials.get({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: 'public-key', id: unb64(p.bio.id), transports: ['internal'] }],
        userVerification: 'required', timeout: 60000
      } });
      return !!a;
    } catch (e) { return false; }
  }

  // ---------- ضلع کی فہرست (زبان + A→Z / Z→A) ----------
  function districtBlock(root, selEn) {
    let ord = lget(OK) === 'za' ? 'za' : 'az';
    const sel = $(root, '#maD');
    const fill = () => {
      const cur = sel.value || selEn || '';
      const L = DIST.map(d => ({ en: d[0], ur: d[1] })).sort((a, b) => a.en.localeCompare(b.en, 'en'));
      if (ord === 'za') L.reverse();
      sel.innerHTML = '<option value="">— Select / ضلع چنیں —</option>' +
        L.map(d => `<option value="${esc(d.en)}">${esc(d.en)} — ${esc(d.ur)}</option>`).join('') +
        `<option value="${OTHER[0]}">${OTHER[0]} — ${OTHER[1]}</option>`;
      sel.value = cur; if (sel.value !== cur) sel.value = '';
      root.querySelectorAll('[data-od]').forEach(b => b.classList.toggle('on', b.dataset.od === ord));
    };
    root.querySelectorAll('[data-od]').forEach(b => b.onclick = () => { ord = b.dataset.od; lset(OK, ord); fill(); });
    fill();
  }
  const districtHtml = `<div class="maa-l"><span>ضلع</span>
      <div class="maa-tg"><button type="button" data-od="az">A → Z</button><button type="button" data-od="za">Z → A</button></div>
      <select class="maa-in maa-dd" id="maD"></select></div>`;
  function districtLabel(en) {
    if (!en) return '';
    if (en === OTHER[0]) return OTHER[1] + ' (Other)';
    const d = DIST.find(x => x[0] === en); return d ? d[1] + ' (' + d[0] + ')' : en;
  }
  function districtWire(en) { if (!en) return ''; if (en === OTHER[0]) return 'Other · دیگر'; const d = DIST.find(x => x[0] === en); return d ? d[0] + ' · ' + d[1] : en; }

  // ---------- سائن اپ ----------
  /* MA#191 (مالک کا حکم — «مدرسہ جیسا دعوت کا نظام»): P = دعوتی میسج سے آئی معلومات (خانے بھرے، دعوت والی ID بند)؛ ورنہ کوڈ کا اختیاری خانہ */
  /* MA#200 (نمونہ مدرسہ MD#289، مالک کا حکم): پہلا صفحہ — سب سے اوپر بحالی کا بڑا بٹن، پھر «پہلی دفعہ؟ نیا سائن اپ» */
  function showFirst() {
    if (me().mv) return mvWait();
    show(`<div class="maa-box">${head('میرا مکتبہ')}
      <div class="maa-ch"><b>میرا اکاؤنٹ پہلے سے بنا ہوا ہے</b><p>موبائل تبدیل کیا ہے، یا ایپ ڈیلیٹ کر کے دوبارہ لگائی ہے، تو یہ بٹن دبائیں</p>
        <button type="button" class="maa-rs" id="maMv"><i>🛟</i><span>میرا پرانا اکاؤنٹ اور مکمل ریکارڈ بحال کریں</span></button></div>
      <div class="maa-or"><span>یا</span></div>
      <div class="maa-ch n"><b>پہلی دفعہ ایپ لگا رہے ہیں؟</b><button type="button" class="maa-nw" id="maNew">✨ نیا سائن اپ کریں</button></div>
      <button type="button" class="maa-lk" id="maInv">📨 دعوتی میسج آیا ہے؟</button></div>`);
    $(ov, '#maMv').onclick = () => mvForm(); $(ov, '#maNew').onclick = () => showSignup(); $(ov, '#maInv').onclick = showPaste;
  }
  function showSignup(P) {
    if (me().mv) return mvWait();
    P = P && P.ref ? P : null;
    show(`<div class="maa-box">${head('نیا اکاؤنٹ', P ? 'اپنی معلومات دیکھ لیں، ضرورت ہو تو درست کریں' : 'پہلی بار اپنی معلومات لکھیں — صرف ایک بار')}
      ${P ? `<div class="maa-info">🤝 دعوت دینے والے: <b>${esc(P.by || '')}</b><br>🆔 دعوتی ID: <b dir="ltr">MA${esc(P.ref)}</b> 🔒</div>` : ''}
      <label class="maa-l"><span>نام</span><input class="maa-in" id="maN" autocomplete="off" placeholder="اپنا نام لکھیں"></label>
      <label class="maa-l"><span>موبائل نمبر</span><input class="maa-in n" id="maM" inputmode="tel" autocomplete="off" placeholder="03XX-XXXXXXX" maxlength="15"></label>
      ${districtHtml}
      <label class="maa-l"><span>پن کوڈ (4 سے 6 ہندسے)</span><input class="maa-in n" id="maP" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" placeholder="••••"></label>
      <label class="maa-l"><span>پن دوبارہ لکھیں</span><input class="maa-in n" id="maP2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" placeholder="••••"></label>
      ${P ? '' : `<label class="maa-l"><span>🤝 دعوت کا کوڈ (اگر کسی نے دیا ہو)</span><input class="maa-in n" id="maR" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="12345" value="${esc(INV.pending())}"></label>`}
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maGo">✅ سائن اپ کریں</button>
      <button type="button" class="maa-lk" id="maBk1">واپس</button>
    </div>`);
    if (P) { $(ov, '#maN').value = P.name || ''; $(ov, '#maM').value = P.mob || ''; }
    $(ov, '#maBk1').onclick = showFirst;
    districtBlock(ov, (P && P.dist) || '');
    const msg = $(ov, '#maMsg'), bad = (id, t) => { const e = $(ov, id); if (e) { e.classList.add('need'); e.focus(); } msg.className = 'maa-m'; msg.textContent = t; return false; };
    ov.querySelectorAll('.maa-in').forEach(i => i.addEventListener('input', () => i.classList.remove('need')));
    $(ov, '#maGo').onclick = async () => {
      const name = $(ov, '#maN').value.trim().replace(/\s+/g, ' '), mob = $(ov, '#maM').value, dis = $(ov, '#maD').value, p1 = digits($(ov, '#maP').value), p2 = digits($(ov, '#maP2').value);
      if (name.length < 2) return bad('#maN', 'اپنا نام لکھیں');
      if (!mobOk(mob)) return bad('#maM', 'موبائل نمبر درست لکھیں — مثلاً 0300-1234567');
      if (!dis) return bad('#maD', 'اپنا ضلع چنیں');
      if (p1.length < 4 || p1.length > 6) return bad('#maP', 'پن 4 سے 6 ہندسوں کا ہو');
      if (p1 !== p2) return bad('#maP2', 'دونوں پن ایک جیسے نہیں');
      const rc = P ? P.ref : digits($(ov, '#maR').value);
      if (rc && rc.length !== 5) return bad('#maR', 'دعوت کا کوڈ 5 ہندسوں کا ہوتا ہے — درست کریں یا خالی چھوڑ دیں');
      if (rc) { const m1 = me(); m1.refc = rc; saveMe(m1); }
      const b = $(ov, '#maGo'); b.disabled = true;
      /* MA#195: ایک موبائل نمبر = ایک MA ID — پہلے سے ہو تو نیا اکاؤنٹ نہیں، پرانا واپس */
      try { const h = await post('/aioid', { op: 'mvhas', app: 'MA', mobile: mob10(mob), dev: 'mvhas-check' }); if (h && h.used) { mvForm(mob); return; } } catch (e) {}
      const salt = Math.random().toString(36).slice(2, 12);
      jset(PK, { name: name.slice(0, 60), mobile: '0' + mob10(mob), district: dis, salt, ph: await sha(salt + ':' + p1), at: Date.now() });
      sset(SK, '1');
      reg();
      showBioOffer();
    };
  }
  /* ———— 🔄 MA#195 (مالک کا حکم، 25 دسمبر 2026 — «موبائل بدلے، کھو جائے یا ٹوٹ جائے تو باقی دن سارے واپس») ———— نمونہ مدرسہ MD#227 / MD#275:
     پرانا موبائل نمبر + MA ID (یاد نہ ہو تو خالی) → سرور `mvreq` → نئے فون پر 4 ہندسوں کا تصدیقی نمبر → مالک ہیلپ ڈیسک «📲 نیا موبائل» میں منظور → `mvst` → وہی ID، نام، باقی دن۔
     وہی فون (ایپ دوبارہ لگائی) ہو تو سرور `same` کہتا ہے، منظوری نہیں۔ صرف ID + نمبر پر خود نہ کھولیں — دعوتی میسج میں ID لکھی ہوتی ہے، کوئی بھی دوست پیکج لے جاتا */
  let mvT = 0;
  function mvForm(mob) {
    const own = prof(), has = !!mob; mob = mob || (own && own.mobile) || '';
    show(`<div class="maa-box">${has ? head('☝️ اس نمبر پر اکاؤنٹ پہلے سے ہے', 'ایک موبائل نمبر پر ایک ہی اکاؤنٹ بنتا ہے۔ اپنا پرانا اکاؤنٹ یہیں لے آئیں، باقی دن بھی ساتھ آئیں گے') : head('🛟 پرانا اکاؤنٹ اور ڈیٹا بحال کریں', 'صرف پہلے والا موبائل نمبر کافی ہے۔ ID، باقی دن اور ریکارڈ خود آ جائیں گے')}
      <label class="maa-l"><span>سائن اپ والا موبائل نمبر</span><input class="maa-in n" id="maM" inputmode="tel" autocomplete="off" placeholder="03XX-XXXXXXX" maxlength="15" value="${esc(mob)}"></label>
      <label class="maa-l"><span>MA ID (یاد نہ ہو تو خالی چھوڑ دیں)</span><input class="maa-in n" id="maI" inputmode="numeric" autocomplete="off" placeholder="12345" maxlength="7" value="${esc((/\d{5}/.exec(me().id || '') || [''])[0])}"></label>
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maGo">🛟 میرا اکاؤنٹ اور ڈیٹا بحال کریں</button>
      <button type="button" class="maa-lk" id="maBack">${own ? (me().dup ? '✏️ نمبر غلط ہے؟ درست کریں' : 'بند کریں') : 'واپس'}</button></div>`);
    const msg = $(ov, '#maMsg'), go = $(ov, '#maGo');
    $(ov, '#maBack').onclick = () => { if (own) hide(); else showFirst(); };
    if (own && me().dup) $(ov, '#maBack').onclick = () => { const m = me(); delete m.dup; saveMe(m); try { localStorage.removeItem(PK); } catch (e) {} showSignup(); };   // نمبر غلط لکھا تھا: دوبارہ سائن اپ
    go.onclick = async () => {
      const mb = $(ov, '#maM').value, i = digits($(ov, '#maI').value);
      if (!mobOk(mb)) { msg.textContent = 'موبائل نمبر درست لکھیں — مثلاً 0300-1234567'; return; }
      if (i && i.length !== 5) { msg.textContent = 'MA ID کے 5 ہندسے لکھیں، یا خالی چھوڑ دیں'; return; }
      if (navigator.onLine === false) { msg.textContent = '📶 انٹرنیٹ چالو کر کے دوبارہ دبائیں'; return; }
      go.disabled = true; msg.textContent = '⏳';
      let r = null; try { r = await post('/aioid', { op: 'mvreq', app: 'MA', mobile: mob10(mb), aio: i ? 'MA' + i : '', dev: devKey(mob10(mb)), fp: fpv(), name: 'نیا موبائل' }); } catch (e) {}
      go.disabled = false;
      if (r && r.ok) { const m = me(); m.mv = { mob: '0' + mob10(mb), c: r.code || '' }; saveMe(m); if (r.same) { mvPoll(); return; } mvWait(); return; }
      const w = r && r.reason;
      msg.textContent = w === 'no_match' ? 'اس نمبر پر کوئی اکاؤنٹ نہیں ملا — وہی نمبر لکھیں جس سے سائن اپ کیا تھا۔ نمبر ٹھیک ہو تو کنارے والے HELP پر بتائیں' : w === 'bad_id' ? 'یہ ID اس نمبر کی نہیں — ID درست کریں یا خالی چھوڑ دیں' : w === 'wait' ? 'بہت بار کوشش ہو گئی — ایک گھنٹے بعد دوبارہ' : '⚠️ جواب نہیں ملا — دوبارہ دبائیں';
    };
  }
  function mvWait() {
    const v = me().mv || {};
    show(`<div class="maa-box">${head('✅ درخواست پہنچ گئی', 'منظوری ملتے ہی یہ صفحہ خود کھل جائے گا')}
      <div class="maa-info" style="text-align:center">📱 <b dir="ltr">${esc(mobShow(v.mob))}</b>${v.c ? `<br>آپ کا تصدیقی نمبر<br><b dir="ltr" style="font:900 38px/1.4 Arial,sans-serif;letter-spacing:8px">${esc(v.c)}</b><br>آپ کے اسی رجسٹرڈ نمبر پر کال آئے گی، یہ نمبر صرف اسی کال پر بتائیں` : ''}</div>
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maGo">🔄 ابھی دیکھیں</button>
      <button type="button" class="maa-lk" id="maHd">💬 جلدی ہے؟ HELP کو لکھیں</button>
      <button type="button" class="maa-lk" id="maBack">درخواست چھوڑیں</button></div>`);
    $(ov, '#maGo').onclick = () => mvPoll(true);
    $(ov, '#maHd').onclick = () => { const t = '🔄 نیا موبائل — پرانا اکاؤنٹ واپس چاہیے۔ نمبر: ' + (v.mob || '') + (v.c ? ' · تصدیقی نمبر: ' + v.c : ''); try { window.PBTHelp.open({ app: 'MA', phone: v.mob || '', lang: 'ur', text: t }); } catch (e) { $(ov, '#maMsg').textContent = 'HELP کے لیے انٹرنیٹ چالو کریں'; } };
    $(ov, '#maBack').onclick = () => { clearTimeout(mvT); const m = me(); delete m.mv; saveMe(m); if (prof()) hide(); else showFirst(); };
    mvPoll();
  }
  async function mvPoll(tap) {
    clearTimeout(mvT); const m = me(); if (!m.mv) return;
    let r = null; try { r = await post('/aioid', { op: 'mvst', app: 'MA', dev: m.dev }); } catch (e) {}
    if (!me().mv) return;
    if (r && r.ok && r.id) { mvDone(r); return; }
    const g = $(ov, '#maMsg');
    if (g) g.textContent = r && r.reason === 'none' ? 'یہ درخواست منظور نہیں ہوئی — «درخواست چھوڑیں» دبا کر دوبارہ بھیجیں' : tap ? (r ? 'ابھی منظوری نہیں ملی — یہ صفحہ کھلا رکھیں' : '📶 انٹرنیٹ چالو رکھیں') : '';
    mvT = setTimeout(mvPoll, 8000);
  }
  /* ID، نام، ضلع، باقی دن اس فون پر؛ پن نیا (پرانا پن کہیں محفوظ نہیں ہوتا) */
  function mvDone(r) {
    const m = me(), old = prof(); m.id = r.id; m.at = r.at || Date.now(); m.mvNew = 1; ['mv', 'dup', 'out', 'celeExp', 'refc'].forEach(k => delete m[k]); saveMe(m);
    try { if (r.at && !localStorage.getItem('maktaba-aziz-trial')) localStorage.setItem('maktaba-aziz-trial', iso(new Date(r.at))); } catch (e) {}   // نیا فون = نیا ٹرائل نہیں
    const P = { name: r.name || (old && old.name) || 'MA', mobile: '0' + mob10(r.mobile), district: String(r.district || '').split(' · ')[0] };
    if (old) { Object.assign(old, P); jset(PK, old); hide(); paintAll(); check(true); return; }
    show(`<div class="maa-box">${head('✅ ' + esc(P.name), 'آپ کا اکاؤنٹ مل گیا۔ اب اس موبائل کے لیے نیا پن بنائیں')}
      <div class="maa-info" style="text-align:center">🆔 MA ID: <b dir="ltr">${esc(r.id)}</b></div>
      <input class="maa-in n" id="maP" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" placeholder="نیا پن">
      <input class="maa-in n" id="maP2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" placeholder="نیا پن دوبارہ">
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maGo">✅ ایپ کھولیں</button></div>`);
    $(ov, '#maGo').onclick = async () => {
      const a = digits($(ov, '#maP').value), b = digits($(ov, '#maP2').value), g = $(ov, '#maMsg');
      if (a.length < 4 || a.length > 6) { g.textContent = 'پن 4 سے 6 ہندسوں کا ہو'; return; }
      if (a !== b) { g.textContent = 'دونوں پن ایک جیسے نہیں'; return; }
      const salt = Math.random().toString(36).slice(2, 12);
      jset(PK, Object.assign(P, { salt, ph: await sha(salt + ':' + a), at: Date.now() })); sset(SK, '1');
      hide(); paintAll(); await check(true);
    };
  }
  /* دعوتی میسج پیسٹ → سائن اپ کے خانے خود بھر جائیں */
  function showPaste() {
    show(`<div class="maa-box">${head('📨 دعوتی میسج سے سائن اپ', 'واٹس ایپ پر آیا ہوا پورا میسج کاپی کر کے یہاں پیسٹ کریں')}
      <button type="button" class="maa-b" id="maPb">📋 میسج پیسٹ کریں</button>
      <textarea class="maa-in" id="maT" rows="6" placeholder="یا یہاں انگلی دبا کر رکھیں، پھر Paste"></textarea>
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maGo">آگے</button>
      <button type="button" class="maa-lk" id="maBack">واپس</button></div>`);
    const msg = $(ov, '#maMsg'), t = $(ov, '#maT');
    const go = quiet => {
      const x = INV.parse(t.value);
      if (x && x.code) { INV.setPending(x.code); showSignup(); return; }   // عام شیئر والا میسج: صرف کوڈ
      if (x && x.bad) { msg.textContent = '⚠️ اس میسج میں کچھ بدل گیا ہے — بھیجنے والے سے کہیں وہی میسج دوبارہ بھیج دیں'; return; }
      if (x) { showSignup(x); return; }
      if (!quiet) msg.textContent = t.value.trim() ? 'یہ دعوتی میسج نہیں یا ادھورا ہے — پورا میسج کاپی کر کے پیسٹ کریں' : 'پہلے میسج پیسٹ کریں';
    };
    t.addEventListener('input', () => go(true));
    $(ov, '#maGo').onclick = () => go();
    $(ov, '#maBack').onclick = showFirst;
    $(ov, '#maPb').onclick = () => {
      const no = () => { msg.textContent = 'اوپر والے ڈبے میں انگلی دبا کر رکھیں، پھر Paste دبائیں'; t.focus(); };
      try { navigator.clipboard.readText().then(v => { t.value = v || ''; go(); }, no); } catch (e) { no(); }
    };
  }
  async function showBioOffer() {
    const can = await bioSupported();
    if (!can) { hide(); paintAll(); welcome(); return; }
    show(`<div class="maa-box">${head('👆 فنگر پرنٹ', 'اگلی بار پن کی جگہ فون کے فنگر پرنٹ سے ایپ کھولیں۔ فنگر پرنٹ فون سے باہر کہیں نہیں جاتا؛ پن ساتھ چلتا رہے گا۔')}
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maBio">👆 فنگر پرنٹ آن کریں</button>
      <button type="button" class="maa-b g" id="maSkip">بعد میں</button></div>`);
    $(ov, '#maSkip').onclick = () => { hide(); paintAll(); welcome(); };
    $(ov, '#maBio').onclick = async () => {
      const m = $(ov, '#maMsg'); m.className = 'maa-m'; m.textContent = 'فون کا فنگر پرنٹ / سکرین لاک استعمال کریں…';
      if (await bioEnable()) { m.className = 'maa-m ok'; m.textContent = '✅ فنگر پرنٹ آن ہو گیا'; setTimeout(() => { hide(); paintAll(); welcome(); }, 900); }
      else m.textContent = 'آن نہیں ہو سکا — فون میں فنگر پرنٹ / سکرین لاک لگا ہو، یا «بعد میں» دبائیں';
    };
  }

  // ---------- پن کا تالا (ہر بار ایپ کھلنے پر) ----------
  let fails = 0, waitUntil = 0, bioTried = false;
  async function pinOk(pin) { const p = prof(); return !!p && (await sha(p.salt + ':' + pin)) === p.ph; }
  function showLock() {
    const p = prof();
    show(`<div class="maa-box">${head(esc(p.name), 'پن کوڈ لکھ کر ایپ کھولیں')}
      <input class="maa-in n" id="maP" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="••••">
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maOpen">🔓 کھولیں</button>
      ${p.bio ? '<button type="button" class="maa-b g" id="maFp">👆 فنگر پرنٹ سے کھولیں</button>' : ''}
      <button type="button" class="maa-lk" id="maForgot">پن بھول گئے؟</button></div>`);
    const msg = $(ov, '#maMsg'), inp = $(ov, '#maP');
    const open = () => { sset(SK, '1'); hide(); paintAll(); try { window.MA_LIC && window.MA_LIC.refresh && window.MA_LIC.refresh(true); } catch (e) {} };
    const go = async () => {
      const now = Date.now(); if (now < waitUntil) { msg.className = 'maa-m'; msg.textContent = `بہت بار غلط پن — ${Math.ceil((waitUntil - now) / 1000)} سیکنڈ بعد کوشش کریں`; return; }
      const v = digits(inp.value); if (v.length < 4) { msg.className = 'maa-m'; msg.textContent = 'پن لکھیں'; inp.focus(); return; }
      if (await pinOk(v)) { fails = 0; open(); return; }
      fails++; inp.value = ''; inp.focus(); msg.className = 'maa-m';
      if (fails >= 5) { fails = 0; waitUntil = Date.now() + 30000; msg.textContent = 'پن غلط ہے — 30 سیکنڈ رکیں'; } else msg.textContent = 'پن غلط ہے — دوبارہ لکھیں';
    };
    $(ov, '#maOpen').onclick = go;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    /* MA0512SA172 (#548): پن لکھتے ہی (4 سے 6 ہندسے) صحیح ہو تو ایپ خود کھل جائے — «کھولیں» دبانا نہ پڑے؛ غلط پن پر ہر ہندسے کے بعد غلطی نہیں، پورے 6 ہندسوں پر ہی */
    let autoSeq = 0;
    inp.addEventListener('input', async () => {
      const v = digits(inp.value), my = ++autoSeq; if (v.length < 4 || Date.now() < waitUntil) return;
      if (await pinOk(v)) { if (my === autoSeq) { fails = 0; open(); } return; }
      if (my === autoSeq && v.length >= 6) go();
    });
    $(ov, '#maForgot').onclick = showForgot;
    const fp = $(ov, '#maFp');
    const bio = async () => { if (await bioCheck()) open(); else { msg.className = 'maa-m'; msg.textContent = 'فنگر پرنٹ نہیں ملا — پن سے کھولیں'; } };
    if (fp) { fp.onclick = bio; if (!bioTried) { bioTried = true; setTimeout(bio, 350); } }
  }
  function showForgot() {
    show(`<div class="maa-box">${head('پن بدلیں', 'سائن اپ والا موبائل نمبر لکھیں، پھر نیا پن بنائیں')}
      <input class="maa-in n" id="maM" inputmode="tel" autocomplete="off" placeholder="03XX-XXXXXXX" maxlength="15">
      <input class="maa-in n" id="maP" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" placeholder="نیا پن">
      <input class="maa-in n" id="maP2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" placeholder="نیا پن دوبارہ">
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maGo">✅ نیا پن لگائیں</button>
      <button type="button" class="maa-b g" id="maBack">واپس</button></div>`);
    const msg = $(ov, '#maMsg'), p = prof();
    $(ov, '#maBack').onclick = showLock;
    $(ov, '#maGo').onclick = async () => {
      msg.className = 'maa-m';
      if (mob10($(ov, '#maM').value) !== mob10(p.mobile)) { msg.textContent = 'یہ وہ موبائل نمبر نہیں جس سے سائن اپ کیا تھا'; return; }
      const a = digits($(ov, '#maP').value), b = digits($(ov, '#maP2').value);
      if (a.length < 4 || a.length > 6) { msg.textContent = 'پن 4 سے 6 ہندسوں کا ہو'; return; }
      if (a !== b) { msg.textContent = 'دونوں پن ایک جیسے نہیں'; return; }
      p.salt = Math.random().toString(36).slice(2, 12); p.ph = await sha(p.salt + ':' + a); jset(PK, p); fails = 0;
      msg.className = 'maa-m ok'; msg.textContent = '✅ نیا پن لگ گیا'; setTimeout(showLock, 800);
    };
  }

  // ---------- اپنی معلومات / پن / فنگر پرنٹ (ہوم کی پٹی سے) ----------
  function showSettings() {
    const p = prof(); if (!p) return;
    const m0 = me();
    show(`<div class="maa-box">${head('🔐 میرا اکاؤنٹ')}
      <div class="maa-info">👤 نام: <b>${esc(p.name)}</b><br>📱 موبائل: <b dir="ltr">${esc(mobShow(p.mobile))}</b><br>📍 ضلع: <b>${esc(districtLabel(p.district))}</b><br>🆔 MA ID: <b dir="ltr">${esc(m0.id || 'ابھی نہیں بنی')}</b><br>👆 فنگر پرنٹ: <b>${p.bio ? 'آن ہے' : 'بند ہے'}</b></div>
      <button type="button" class="maa-b" id="maRefL">🤝 میری دعوت سے آنے والے</button>
      <button type="button" class="maa-b" id="maBioT"></button>
      <input class="maa-in n" id="maO" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="پرانا پن">
      <input class="maa-in n" id="maP" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" placeholder="نیا پن">
      <input class="maa-in n" id="maP2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" placeholder="نیا پن دوبارہ">
      <div class="maa-m" id="maMsg"></div>
      <button type="button" class="maa-b ok" id="maChg">🔑 پن بدلیں</button>
      <button type="button" class="maa-b g" id="maClose">بند کریں</button></div>`);
    const msg = $(ov, '#maMsg'), bt = $(ov, '#maBioT');
    bt.textContent = p.bio ? '👆 فنگر پرنٹ بند کریں' : '👆 فنگر پرنٹ آن کریں';
    bt.onclick = async () => {
      msg.className = 'maa-m';
      if (p.bio) { delete p.bio; jset(PK, p); showSettings(); return; }
      if (!(await bioSupported())) { msg.textContent = 'اس فون میں فنگر پرنٹ / سکرین لاک نہیں ملا'; return; }
      if (await bioEnable()) showSettings(); else msg.textContent = 'آن نہیں ہو سکا — دوبارہ کوشش کریں';
    };
    $(ov, '#maClose').onclick = () => { hide(); };
    $(ov, '#maRefL').onclick = () => INV.list();
    $(ov, '#maChg').onclick = async () => {
      msg.className = 'maa-m';
      if (!(await pinOk(digits($(ov, '#maO').value)))) { msg.textContent = 'پرانا پن غلط ہے'; return; }
      const a = digits($(ov, '#maP').value), b = digits($(ov, '#maP2').value);
      if (a.length < 4 || a.length > 6) { msg.textContent = 'نیا پن 4 سے 6 ہندسوں کا ہو'; return; }
      if (a !== b) { msg.textContent = 'دونوں نئے پن ایک جیسے نہیں'; return; }
      const q = prof(); q.salt = Math.random().toString(36).slice(2, 12); q.ph = await sha(q.salt + ':' + a); jset(PK, q);
      msg.className = 'maa-m ok'; msg.textContent = '✅ پن بدل گیا';
    };
  }

  // ---------- سرور: ID بنانا ----------
  function fpv() {
    try {
      const f = [String(navigator.userAgent || '').replace(/\d+/g, ''), Math.min(screen.width, screen.height), Math.max(screen.width, screen.height), navigator.hardwareConcurrency || 2, new Date().getTimezoneOffset(), navigator.language || '', navigator.platform || ''].join('|');
      let h1 = 5381, h2 = 52711; for (let i = 0; i < f.length; i++) { const c = f.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 31 + c) | 0; }
      return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
    } catch (e) { return ''; }
  }
  function devKey(mob) {
    const m = me(); if (m.dev) return m.dev;
    const f = fpv() || Math.random().toString(36).slice(2, 12); let h = 0; const k = f + '|' + String(mob).slice(-10);
    for (let i = 0; i < k.length; i++) h = ((h << 5) - h + k.charCodeAt(i)) | 0;
    m.dev = 'M' + f + (h >>> 0).toString(36); saveMe(m); return m.dev;
  }
  async function post(path, body) { const r = await fetch(W + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.json(); }
  let regBusy = false;
  async function reg() {
    const p = prof(), m = me(); if (!p || m.id || m.mv || m.dup || regBusy || navigator.onLine === false) return;
    regBusy = true;
    try {
      const r = await post('/aioid', { op: 'reg', app: 'MA', dev: devKey(p.mobile), fp: fpv(), name: p.name.length < 2 ? p.name + ' MA' : p.name, mobile: p.mobile, gmail: '', district: districtWire(p.district) });
      if (r && r.ok && r.id) { const m2 = me(); m2.id = r.id; m2.at = Date.now(); saveMe(m2); paintAll(); check(true); INV.tick(true); }
      else if (r && r.reason === 'mobile_used') { const m2 = me(); m2.dup = 1; saveMe(m2); const s = window.MA_LIC && window.MA_LIC.status(); if (!s || s.mode !== 'paid') { const w = document.getElementById('maWel'); if (w) w.remove(); mvForm(p.mobile); } paintAll(); }   // سائن اپ آف لائن ہوا تھا
    } catch (e) {}
    regBusy = false;
  }

  // ---------- سرور: پیکج چالو ہوا؟ ----------
  let last = 0, busy = false;
  /* MA#186 (مالک کا حکم — «چاروں ایپس میں خوش آمدید والا میسج»): سائن اپ مکمل ہوتے ہی ایک بار؛ ID انٹرنیٹ سے ذرا دیر میں بنے تو کارڈ میں خود آ جاتی ہے */
  function welcome() {
    try {
      const p = prof(); if (!p || document.getElementById('maWel')) return;
      const o = document.createElement('div'); o.id = 'maWel';
      o.style.cssText = 'position:fixed;inset:0;z-index:2147483050;background:rgba(3,37,30,.86);display:flex;align-items:center;justify-content:center;padding:18px;direction:rtl;overflow:auto';
      o.innerHTML = `<div style="background:#fff;color:#14463a;border:3px solid #e9c97a;border-radius:22px;max-width:380px;width:100%;margin:auto;padding:18px;text-align:center;box-shadow:0 14px 44px rgba(0,0,0,.5);font-family:inherit">
        <div style="font-size:50px;line-height:1.2">🎉</div><div style="font-size:27px;line-height:2;color:#0e6b4f">خوش آمدید!</div>
        <div style="font-size:20px;line-height:2;color:#8a5f16">${esc(p.name)}</div>
        <div style="font-size:17px;line-height:2.1;color:#334155">«میرا مکتبہ» میں آپ کا اکاؤنٹ بن گیا۔<br>اب اپنی کتابیں، حوالے اور پروگرام ایک ہی جگہ سنبھالیں۔</div>
        <div style="margin:8px 0;background:#ecfdf5;border-radius:12px;padding:4px 8px;font-size:16px;line-height:2">🆔 MA ID: <b dir="ltr" data-id style="font:900 20px Arial,sans-serif"></b></div>
        <button type="button" style="margin-top:8px;width:100%;padding:8px;border:0;border-radius:999px;background:#14463a;color:#fff;font:inherit;font-size:19px;line-height:1.8;cursor:pointer">✅ شروع کریں</button></div>`;
      const t = o.querySelector('[data-id]'), put = () => { t.textContent = me().id || (navigator.onLine === false ? '📶 —' : '⏳'); };
      put(); const iv = setInterval(() => { put(); if (me().id || !o.isConnected) clearInterval(iv); }, 700);
      o.querySelector('button').onclick = () => o.remove();
      document.body.appendChild(o);
    } catch (e) {}
  }
  function celebrate(exp, life, days, amt) {
    /* MA#192: مالک نے «پیسے مل گئے» دبایا تو رقم کی تصدیق — گاہک کو پوچھنا نہ پڑے */
    const got = parseInt(amt, 10) || 0, note = got > 0 ? '💰 آپ کی رقم مل گئی: <bdi>' + rs(got) + '</bdi> — شکریہ' : '';
    try {
      const o0 = document.getElementById('maCele'); if (o0) o0.remove();
      const o = document.createElement('div'); o.id = 'maCele';
      o.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:rgba(3,37,30,.86);display:flex;align-items:center;justify-content:center;padding:18px;direction:rtl';
      o.innerHTML = `<div style="background:#fff;color:#14463a;border-radius:22px;max-width:380px;width:100%;padding:22px 18px 18px;text-align:center;box-shadow:0 14px 44px rgba(0,0,0,.5);font-family:inherit">
        <div style="font-size:54px;line-height:1.2">🎉</div><div style="font-size:24px;line-height:2;color:#0e6b4f;margin:4px 0 8px">مبارک ہو! آپ کا پیکج چالو ہو گیا</div>
        ${note ? `<div data-note style="background:#ecfdf5;border:1.5px solid #10b981;border-radius:12px;padding:3px 10px;margin-bottom:6px;font-size:18px;line-height:2.1;color:#065f46">${note}</div>` : ''}
        <div style="font-size:17px;line-height:2.1;color:#334155">${life ? '♾️ لائف ٹائم' : `⏳ <b>${days}</b> دن — <b>${esc(dmy(exp))}</b> تک`}<br>🆔 MA ID: <b dir="ltr">${esc(me().id)}</b></div>
        <button type="button" id="maCeleX" style="margin-top:14px;padding:9px 34px;border:0;border-radius:999px;background:#14463a;color:#fff;font:inherit;font-size:18px;cursor:pointer">جزاک اللہ ✅</button></div>`;
      document.body.appendChild(o); o.querySelector('#maCeleX').onclick = () => o.remove();
    } catch (e) {}
  }
  async function check(force) {
    const m = me(); if (!prof() || !m.id || !m.dev || busy || navigator.onLine === false) return;
    if (!force && Date.now() - last < (m.want || m.due ? 60e3 : 10 * 60e3)) return;
    busy = true; last = Date.now();
    try {
      const r = await post('/entclaim', { app: 'MA', kind: 'a', aio: m.id, adev: m.dev, dev: m.dev });
      const L = window.MA_LIC;
      if (r && r.reason === 'moved') { const m2 = me(); if (!m2.out) { m2.out = 1; saveMe(m2); } if (L && L.srvRevoke) L.srvRevoke(true); }   // ID نئے موبائل پر چلی گئی — یہ فون بند
      else if (r && (r.ok || r.reason === 'revoked') && me().out) { const m2 = me(); delete m2.out; saveMe(m2); }
      if (r && me().mvNew && r.reason !== 'moved') {   // بحال ہوا پرانا پیکج / پرانا شکریہ: مبارکباد دوبارہ نہیں (MA#200)
        const m2 = me(); delete m2.mvNew; if (r.ok && r.active) m2.celeExp = r.life ? '2099-12-31' : iso(new Date(r.exp)); if (r.thx) m2.thxAt = r.thx.at; saveMe(m2);
        setTimeout(() => window.MA_SRVBK.back(), 60);   // پیکج / ٹرائل لگ جانے کے بعد پہچان کارڈ اور ریکارڈ
      }
      if (r && r.ok && r.active) {
        const exp = r.life ? '2099-12-31' : iso(new Date(r.exp));
        const m2 = me();
        if (L && L.srvGrant) L.srvGrant(exp);
        if (m2.celeExp !== exp) {
          const days = Math.max(0, Math.round((new Date(exp + 'T00:00:00') - new Date(iso(new Date()) + 'T00:00:00')) / 864e5) + 1);
          m2.celeExp = exp; if (!r.refAt) delete m2.want; saveMe(m2);   // دعوت کے انعام سے اپنی درخواست ختم نہ ہو
          { const o = document.getElementById('maRem'); if (o && !r.refAt) o.remove(); }
          if (!r.refAt) celebrate(exp, !!r.life, days, String(r.paidAmt || ''));   // آخری تبدیلی دعوت کا انعام ہو تو invite.js کا اپنا کارڈ
        }
      } else if (r && r.ok === false && r.reason === 'revoked') {
        if (L && L.srvRevoke) L.srvRevoke();
        const m2 = me(); if (m2.celeExp) { delete m2.celeExp; saveMe(m2); }
      }
      if (r && r.ok) takeDue(r);
      if (r && r.rem && r.rem.at !== me().remAt) { const m2 = me(); if (r.paidAt > r.rem.at) m2.remAt = r.rem.at; else m2.rem = r.rem.at; saveMe(m2); }   // ہیلپ ڈیسک نے یاد دہانی بھیجی (بعد میں پیکج لگ چکا ہو تو نہیں)
      if (me().want) await syncWant();
    } catch (e) {}
    busy = false; paintAll();
  }

  // ---------- ID کی پٹی اور «پیکج منگوائیں» ----------
  function idCardHtml(withMore) {
    const m = me(), p = prof(); if (!p) return '';
    let st = '';
    try { const s = window.MA_LIC && window.MA_LIC.status(); if (s && s.mode === 'paid') st = `<div class="s">✅ پیکج چالو — ${s.left} دن باقی</div>`; } catch (e) {}
    if (!m.id && m.dup) return '<div class="maIdCard"><div class="r"><span class="t">اس نمبر پر MA ID پہلے سے ہے</span><button type="button" data-ma="mv">🔄 یہاں لائیں</button></div></div>';
    if (!m.id) return `<div class="maIdCard" title="آئی ڈی انٹرنیٹ سے بنتی ہے"><div class="r"><span class="t">🆔 MA ID</span><span class="t">⏳ بن رہی ہے — انٹرنیٹ چالو رکھیں</span><button type="button" data-ma="refresh">🔄</button></div></div>`;
    return `<div class="maIdCard" dir="rtl"><div class="r"><span class="t">🆔 MA ID</span><b class="i">${esc(m.id)}</b><button type="button" data-ma="copy">📋</button><button type="button" class="o" data-ma="refresh">🔄</button>${withMore ? '<button type="button" class="o" data-ma="acct">🔐</button>' : ''}</div>${st}</div>`;
  }
  /* MA#191 (مالک کا حکم، 24 دسمبر 2026): صرف یہی تین پیکج؛ ریٹ بدلیں تو سرور (entPkgList) اور promo.js بھی */
  const PKGS = [['3m', '3 مہینے', 1500], ['6m', '6 مہینے', 2800], ['1y', '1 سال', 5000]];
  const rs = n => 'Rs ' + n.toLocaleString('en-US');
  let selPkg = '1y', choose = false, payForm = false;   // choose: درخواست کے بعد دوسرا پیکج چننا؛ payForm: «پیسے بھیج دیے» کا خانہ کھلا
  const wantPkg = () => { const w = me().want; return w && w.pkg ? PKGS.find(x => 'ma-' + x[0] === w.pkg) || null : null; };
  function pkgBoxHtml(msg, rem) {   // rem: یاد دہانی کے پوسٹر میں — صرف پیکج، دعوت کا کارڈ نہیں
    const inv = rem ? '' : INV.card();
    if (me().out) return `<div class="maPkg"><div class="h">📲 آپ کا اکاؤنٹ نئے موبائل پر چل رہا ہے</div><div class="n">ایک پیکج ایک ہی موبائل پر چلتا ہے۔ اس موبائل کا ریکارڈ محفوظ ہے۔</div><button type="button" class="maa-b ok" data-ma="mv">🔄 اسی موبائل پر واپس لائیں</button></div>`;
    const w = wantPkg();
    if (w && !choose) return payBoxHtml(w, msg) + inv;
    return `<div class="maPkg"><div class="h">📩 پیکج منگوائیں</div>
      <div class="g4">${PKGS.map(x => `<button type="button" data-pk="${x[0]}" class="${selPkg === x[0] ? 'on' : ''}">${x[1]}<b>${rs(x[2])}</b></button>`).join('')}</div>
      <button type="button" class="maa-b ok" data-ma="want">✅ یہ پیکج منگوائیں</button>
      <div class="n">${msg || 'درخواست بھیجتے ہی رقم بھیجنے کا اکاؤنٹ نمبر یہیں آ جائے گا۔ منظوری ہوتے ہی یہ فون خود چالو ہو جائے گا، کوئی کوڈ نہیں۔'}</div></div>${inv}`;
  }
  /* 💰 MA#192 (مالک کا حکم، 24 دسمبر 2026): درخواست کے بعد حالت + اکاؤنٹ نمبر (سرور سے، `McsStats.PAY`) + اختیاری «پیسے بھیج دیے»۔ سلپ لازمی نہیں — دوبارہ نہ مانگیں */
  const PAYF = `<label class="maa-l"><span>جس نام سے رقم بھیجی (اختیاری)</span><input class="maa-in" id="mpN" maxlength="40" autocomplete="off"></label>
        <label class="maa-l"><span>ٹرانزیکشن نمبر کے آخری 4 ہندسے (اختیاری)</span><input class="maa-in" style="direction:ltr;text-align:center" id="mpT" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="1234"></label>
        <button type="button" class="maa-b ok" data-ma="paysend">✅ اطلاع بھیج دیں</button>`;
  // اکاؤنٹ کا ڈبہ — درخواست اور ادھار دونوں میں یہی ایک۔ «ایزی پیسہ کھولیں» = Play صفحہ (وہاں «Open»)؛ intent: لنک نہیں — ویب ویو APK میں ایپ کی جگہ ایرر کھلتا ہے
  const accHtml = p => p ? `<div class="acc"><span>${esc(p.co)}</span><b dir="ltr" data-ma="paycopy" data-no="${esc(p.no)}">${esc(mobShow(p.no) || p.no)}</b><span>نام: <bdi>${esc(p.nm)}</bdi></span><div class="ab"><button type="button" data-ma="paycopy" data-no="${esc(p.no)}">📋 نمبر کاپی کریں</button>${/Android/i.test(navigator.userAgent) ? '<a href="https://play.google.com/store/apps/details?id=pk.com.telenor.phoenix" target="_blank" rel="noopener">📱 ایزی پیسہ کھولیں</a>' : ''}</div></div>` : '<div class="n">📶 اکاؤنٹ نمبر آ رہا ہے — انٹرنیٹ چالو رکھیں</div>';
  /* ⏳ MA#193 (مالک کا حکم، 24 دسمبر 2026): ادھار پیکج — ہوم پر پٹی ہر وقت؛ بڑی یاد دہانی وعدے کے دن سے، دن میں صرف ایک بار؛ «پیسے بھیج دیے» کے بعد مالک کی تصدیق تک بند۔ رقم باقی ہونے سے ایپ کبھی بند نہیں ہوتی */
  const late = d => !!d.by && d.by <= iso(new Date());
  const dueLine = () => { const d = me().due; return !d ? '' : `<button type="button" class="maDueB${late(d) && !d.paid ? ' late' : ''}" data-ma="due">${d.paid ? '✅ رقم کی اطلاع پہنچ گئی' : '⏳ باقی رقم'} <bdi>${rs(d.amt)}</bdi>${d.by && !d.paid ? ' — وعدہ ' + dmy(d.by) : ''}</button>`; };
  function over(id, html) {
    const o0 = document.getElementById(id); if (o0) o0.remove();
    const o = document.createElement('div'); o.id = id; o.className = 'maOv'; o.innerHTML = html; document.body.appendChild(o); wire(o); return o;
  }
  function showDue(form, msg) {
    const d = me().due; if (!d) { const o = document.getElementById('maDue'); if (o) o.remove(); return; }
    over('maDue', `<div class="maPkg maPay"><div class="h">⏳ باقی رقم — <bdi>${rs(d.amt)}</bdi></div>
      ${d.paid ? '<div class="n big">✅ آپ کی اطلاع پہنچ گئی۔ رقم دیکھتے ہی آپ کو یہیں شکریہ کا پیغام آ جائے گا۔</div>'
      : `<div class="n big">آپ کا پیکج چالو ہے۔${!d.by ? '' : late(d) ? `<br>آپ نے <b>${dmy(d.by)}</b> کو رقم بھیجنے کا کہا تھا، براہِ کرم آج بھیج دیں۔` : `<br>رقم بھیجنے کی تاریخ: <b>${dmy(d.by)}</b>`}</div>${accHtml(d.pay)}${form ? PAYF.replace('paysend', 'duesend') : '<button type="button" class="maa-b ok" data-ma="dueopen">✅ میں نے پیسے بھیج دیے</button>'}`}
      ${msg ? `<div class="n big">${msg}</div>` : ''}<button type="button" class="maa-lk" data-ma="dueclose">${d.paid ? 'بند کریں' : 'بعد میں'}</button></div>`);
  }
  async function sendDue() {
    const o = document.getElementById('maDue'), m = me(), nm = o.querySelector('#mpN').value.trim(), t4 = digits(o.querySelector('#mpT').value);
    o.querySelector('[data-ma=duesend]').disabled = true;
    try {
      const r = await post('/aioid', { op: 'paid', due: 1, id: m.id, dev: m.dev, nm, t4 });
      if (r && (r.ok || r.reason === 'no_due')) { const m2 = me(); if (r.due) m2.due = r.due; else delete m2.due; saveMe(m2); showDue(); paintAll(); if (!r.ok) check(true); return; }
      showDue(false, '⚠️ نہیں جا سکا — دوبارہ کوشش کریں');
    } catch (e) { showDue(false, '📶 انٹرنیٹ نہیں — انٹرنیٹ چالو کر کے دوبارہ دبائیں'); }
  }
  // سرور کا جواب: باقی رقم تازہ، رقم مل گئی تو شکریہ (ایک ہی بار)
  function takeDue(r) {
    const m = me(); if (r.due) m.due = r.due; else delete m.due;
    const t = r.thx && r.thx.at !== m.thxAt ? r.thx : null; if (t) m.thxAt = t.at; saveMe(m);
    if (!r.due || r.due.paid || t) { const o = document.getElementById('maDue'); if (o && !(r.due && r.due.paid)) o.remove(); }
    if (t) over('maThx', `<div class="maPkg maPay"><div class="h">🌹 شکریہ!</div><div class="n big">آپ کی رقم <b><bdi>${rs(t.amt)}</bdi></b> ہمارے ایزی پیسہ اکاؤنٹ میں مل گئی ہے۔${t.left > 0 ? `<br>باقی رقم: <b><bdi>${rs(t.left)}</bdi></b>` : '<br>آپ کا حساب صاف ہے، مہربانی۔'}</div><button type="button" class="maa-b ok" data-ma="thxclose">جزاک اللہ ✅</button></div>`);
  }
  function dueTick() {
    const m = me(), d = m.due, day = iso(new Date());
    if (!d || d.paid || !late(d) || m.dueDay === day || sget(SK) !== '1' || document.visibilityState !== 'visible') return;
    if (['maDue', 'maThx', 'maCele', 'maWel', 'licOv'].some(i => document.getElementById(i))) return;
    m.dueDay = day; saveMe(m); showDue();
  }
  /* 🔔 MA#208 (عبدالحفیظ صاحب کا حکم، 2 جنوری 2027 — نمونہ سبزی منڈی SM#427 / SM#428، سب ایپس میں ایک جیسی): «نئے پیکج کی یاد دہانی» کا ایک ہی پوسٹر۔
     خود: 7 دن رہ جائیں تو اس پیکج میں ایک بار، 3 دن یا کم پر روز ایک بار؛ ہیلپ ڈیسک سے بھیجیں (سرور `rem`) تو کسی بھی دن۔ اندر پیکج کی وہی فہرست (pkgBoxHtml)، درخواست اسی راستے سے۔ آخری دن کی لال پٹی: lastday.js */
  function showRem() {
    const s = window.MA_LIC.status(), n = s.mode === 'paid' || s.mode === 'trial' ? s.left : 0, what = s.mode === 'trial' ? 'مفت ٹرائل' : 'پیکج', nm = prof().name, br = (window.MA_BRAND && window.MA_BRAND.get().name) || '';
    choose = payForm = false;
    over('maRem', `<div class="maPkg maPay"><img src="icons/app-badge.png" alt="" width="62" height="62" style="display:block;margin:2px auto 0;border-radius:14px">
      <div class="h" style="font-size:22px">🔔 نئے پیکج کی یاد دہانی</div>
      <div><div style="font-size:21px;line-height:2;color:#fff">محترم ${esc(nm)}${/صاحب|جناب/.test(nm) ? '' : ' صاحب'}</div>${br ? `<div class="n big">${esc(br)}</div>` : ''}</div>
      <div class="rd${n <= 3 ? ' r' : ''}" id="maRemDays">آپ کا ${what} ${n < 1 ? 'ختم ہو چکا ہے' : n === 1 ? 'آج ختم ہو رہا ہے' : n === 2 ? 'کل ختم ہو رہا ہے' : `ختم ہونے میں <bdi>${n}</bdi> دن باقی`}</div>
      ${s.exp ? `<div class="n big">آخری تاریخ: <b dir="ltr">${dmy(s.exp)}</b></div>` : ''}
      <div class="n big">آپ کا کام نہ رکے، اس لیے نیچے سے اپنا پیکج چنیں اور درخواست بھیج دیں۔</div>
      ${n > 1 && s.mode === 'paid' ? '<div class="rk">🎁 بے فکر رہیں: آپ کے باقی دن ضائع نہیں ہوں گے، نئے پیکج میں جمع ہو جائیں گے۔</div>' : ''}
      <div id="maPkgSlot"></div><button type="button" class="maa-lk" data-ma="remclose">بعد میں</button></div>`);
    drawPkg(document.getElementById('maRem')); syncWant().catch(() => {});
  }
  function remTick() {
    const m = me(), L = window.MA_LIC, on = i => !!document.getElementById(i);
    if (!m.id || m.out || !prof() || !L || sget(SK) !== '1' || document.visibilityState !== 'visible' || ['maRem', 'maDue', 'maThx', 'maCele', 'maWel', 'maAccOv', 'maDriveGate'].some(on)) return;
    const s = L.status(), day = iso(new Date());
    if (m.rem) {   // ہیلپ ڈیسک سے آئی: «پیکج ختم» والے صفحے پر بھی
      if (on('licOv') && s.mode !== 'expired' && !s.trialUsed) return;
      const at = m.rem; m.remAt = at; delete m.rem; saveMe(m); if (!m.want || !m.want.paid) showRem();
      post('/aioid', { op: 'remseen', id: m.id, dev: m.dev, at }).catch(() => {}); return;
    }
    if (on('licOv') || s.mode !== 'paid' || s.left > 7 || (m.want && m.want.paid)) return;
    if (s.left > 3) { if (m.rem7 === s.exp) return; m.rem7 = s.exp; } else { if (m.remDay === day) return; m.remDay = day; }
    saveMe(m); showRem();
  }
  function payBoxHtml(x, msg) {
    const w = me().want, p = w.pay, paid = w.paid;
    return `<div class="maPkg maPay"><div class="h">📦 ${x[1]} — <bdi>${rs(x[2])}</bdi></div>
      <div class="st"><span class="on">✅ درخواست پہنچ گئی</span><span class="${paid ? 'on' : ''}">${paid ? '✅' : '2.'} رقم بھیجنے کی اطلاع</span><span>${paid ? '⏳' : '3.'} پیکج چالو</span></div>
      ${paid ? '<div class="n big">✅ آپ کی اطلاع پہنچ گئی۔ رقم دیکھتے ہی پیکج خود چالو ہو جائے گا اور آپ کو یہیں پیغام آ جائے گا — دوبارہ پوچھنے کی ضرورت نہیں۔</div>'
      : accHtml(p)
        + (payForm ? PAYF : '<button type="button" class="maa-b ok" data-ma="payopen">✅ میں نے پیسے بھیج دیے</button>')}
      ${msg ? `<div class="n big">${msg}</div>` : ''}
      <button type="button" class="maa-lk" data-ma="other">دوسرا پیکج چنیں</button></div>`;
  }
  const drawPkg = (root, t) => { const box = root && root.querySelector('#maPkgSlot'); if (box) { box.innerHTML = pkgBoxHtml(t, root.id === 'maRem'); wire(root); } };
  async function sendWant(root) {
    const m = me(), draw = t => drawPkg(root, t);
    if (!m.id || !m.dev) { draw('📶 ابھی آپ کی MA ID نہیں بنی — انٹرنیٹ چالو کر کے ID کی پٹی پر «🔄» دبائیں، پھر دوبارہ'); return; }
    if (INV.ask(() => sendWant(root))) return;   // پہلے پیکج سے پہلے ایک بار: کسی نے دعوت دی تھی؟
    const pkg = 'ma-' + selPkg, sel = PKGS.find(x => x[0] === selPkg);
    try {
      const r = await post('/aioid', { op: 'want', id: m.id, dev: m.dev, pkg, amt: sel[2] });
      if (r && r.ok) { const m2 = me(), old = m2.want || {}; m2.want = { pkg, at: Date.now(), pay: r.pay || old.pay || null }; if (old.paid) m2.want.paid = old.paid; saveMe(m2); choose = false; payForm = false; draw(); check(true); }
      else draw('⚠️ نہیں جا سکا — دوبارہ کوشش کریں');
    } catch (e) { draw('📶 انٹرنیٹ نہیں — انٹرنیٹ چالو کر کے دوبارہ دبائیں'); }
  }
  async function sendPaid(root) {
    const m = me(), nm = root.querySelector('#mpN').value.trim(), t4 = digits(root.querySelector('#mpT').value), b = root.querySelector('[data-ma=paysend]');
    b.disabled = true;
    try {
      const r = await post('/aioid', { op: 'paid', id: m.id, dev: m.dev, nm, t4 });
      if (r && r.ok) { setWant(r); payForm = false; drawPkg(root); return; }
      if (r && r.reason === 'no_want') { await syncWant(); return; }
      drawPkg(root, '⚠️ نہیں جا سکا — دوبارہ کوشش کریں');
    } catch (e) { drawPkg(root, '📶 انٹرنیٹ نہیں — انٹرنیٹ چالو کر کے دوبارہ دبائیں'); }
  }
  // درخواست کی حالت سرور سے (مالک نے ہٹا دی ہو تو یہاں سے بھی ہٹے؛ پرانی درخواست کو اکاؤنٹ نمبر ملے)
  function setWant(r) { const m = me(); if (r.want) m.want = { pkg: r.want.pkg, at: r.want.at, paid: r.want.paid || null, pay: r.pay || null }; else delete m.want; saveMe(m); }
  async function syncWant() {
    const m = me(); if (!m.want || !m.id) return;
    const r = await post('/aioid', { op: 'wantst', id: m.id, dev: m.dev }); if (!r || !r.ok) return;
    const was = JSON.stringify(m.want); setWant(r);
    const g = document.getElementById('maRem') || document.getElementById('licOv'); if (g && !choose && !payForm && JSON.stringify(me().want) !== was) drawPkg(g);
  }
  function wire(root) {
    root.querySelectorAll('[data-ma]').forEach(b => {
      if (b.__w) return; b.__w = 1;
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        const a = b.dataset.ma;
        if (a === 'copy') { const id = me().id || ''; const done = () => { const t = b.textContent; b.textContent = '✅'; setTimeout(() => { b.textContent = t; }, 1500); }; try { navigator.clipboard.writeText(id).then(done, () => prompt('Copy', id)); } catch (e) { prompt('Copy', id); } }
        else if (a === 'refresh') { b.disabled = true; b.textContent = '⏳'; last = 0; (me().id ? check(true) : reg()).then(() => { paintAll(); try { window.MA_LIC && window.MA_LIC.refresh && window.MA_LIC.refresh(true); } catch (e) {} }); setTimeout(() => { b.disabled = false; b.textContent = '🔄'; }, 4000); }
        else if (a === 'acct') showSettings();
        else if (a === 'mv') { if (me().mv) mvWait(); else mvForm(); }
        else if (a === 'want') sendWant(root);
        else if (a === 'other') { choose = true; selPkg = (wantPkg() || ['1y'])[0]; drawPkg(root); }
        else if (a === 'payopen') { payForm = true; drawPkg(root); }
        else if (a === 'paysend') sendPaid(root);
        else if (a === 'due') showDue();
        else if (a === 'dueopen') showDue(true);
        else if (a === 'duesend') sendDue();
        else if (a === 'dueclose' || a === 'thxclose' || a === 'remclose') b.closest('.maOv').remove();
        else if (a === 'paycopy') { const n = b.dataset.no || '', c = b.closest('.acc').querySelector('button'), ok = () => { c.textContent = '✅ کاپی ہو گیا'; setTimeout(() => { c.textContent = '📋 نمبر کاپی کریں'; }, 1800); }; try { navigator.clipboard.writeText(n).then(ok, () => prompt('Copy', n)); } catch (e) { prompt('Copy', n); } }
      });
    });
    root.querySelectorAll('[data-pk]').forEach(b => { if (b.__w) return; b.__w = 1; b.addEventListener('click', ev => { ev.stopPropagation(); selPkg = b.dataset.pk; drawPkg(root); }); });
  }
  // license.js کی اسکرینوں میں (سبسکرپشن گیٹ) خالی جگہیں بھرنا
  function mount(root) {
    if (!root || !prof()) return;
    const a = root.querySelector('#maIdSlot'); if (a) { a.innerHTML = idCardHtml(false); wire(a); }
    drawPkg(root);
  }
  // ہوم پر ID کی پٹی (licSlot میں)
  function paintHome() {
    try {
      const slot = document.getElementById('licSlot'); if (!slot) return;
      let c = document.getElementById('maIdHome');
      if (!prof()) { if (c) c.remove(); return; }
      if (!c) { c = document.createElement('div'); c.id = 'maIdHome'; slot.appendChild(c); }
      const h = dueLine() + idCardHtml(true); if (c.__h !== h) { c.__h = h; c.innerHTML = h; wire(c); }
    } catch (e) {}
  }
  function paintAll() {
    paintHome();
    const g = document.getElementById('licOv'); if (g) { const a = g.querySelector('#maIdSlot'); if (a) { const h = idCardHtml(false); if (a.__h !== h) { a.__h = h; a.innerHTML = h; wire(a); } } }
  }

  window.MA_ACC = { mount, settings: showSettings, profile: prof, id: () => me().id || '', out: () => !!me().out, check: () => check(true), dist: () => districtLabel((prof() || {}).district) };

  // ---------- شروع ----------
  function start() {
    if (!prof()) { showFirst(); }
    else if (sget(SK) !== '1') { showLock(); }
    else if (me().mv) mvWait();
    paintAll();
    setTimeout(() => { reg(); check(true); paintAll(); }, 2500);
    setInterval(() => { reg(); check(false); paintAll(); }, 30e3); setInterval(() => { dueTick(); remTick(); }, 4e3);   // گیٹ / مبارکباد بند ہوتے ہی یاد دہانی
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { reg(); check(false); paintAll(); } });
    window.addEventListener('online', () => { reg(); check(true); });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
