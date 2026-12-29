/* میرا مکتبہ — 🤝 دعوت کا نظام (MA#191، مالک کا حکم، 24 دسمبر 2026: «ایک مہینہ فری والا نظام جو مدرسہ میں ہے وہ یہاں بھی»)
   اپنا کوڈ = MA ID کے 5 ہندسے۔ نئے بندے کا پہلا پیکج لگتے ہی سرور (AIO worker mdRef*) بلانے والے کو خود 30 دن دیتا ہے؛ نئے کو کچھ نہیں، کوئی حد نہیں۔
   «ایپ شیئر» (پوسٹر + لنک + کوڈ) سب کے لیے؛ «دعوتی میسج» اور 30 دن صرف ممبر کو — جس نے کم از کم ایک پیکج لیا ہو، چل رہا ہو یا ختم (MA#194، مالک کا پکا حکم: صرف سائن اپ پر کبھی نہیں؛ سرور REF_SUB)۔ ہوم اور maktaba.html دونوں میں چلتی ہے۔
   کلیدیں: maIdV1 (account.js — refc / refst / refn)، maRefV1 (لنک سے آیا کوڈ)، maRefMeV1 (سرور کی آخری گنتی) */
(function () {
  'use strict';
  const W = 'https://aio-pos-verify.pbtcodelabs.workers.dev', IK = 'maIdV1', PK = 'maAccV1', LK = 'maRefV1', KM = 'maRefMeV1';
  const LINK = 'https://github.com/pbtcodelabs-pbt/pbtcodelabs-pbt.github.io/releases/download/apk-maktaba/Maktaba.apk', DAYS = 30, TRIAL = 7;   // DAYS = سرور کا MD_REF، TRIAL = license.js کا TRIAL_DAYS

  // ---------- ضلعوں کی فہرست: [English, اردو] ----------
  const DIST = [
    // پنجاب
    ['Attock', 'اٹک'], ['Bahawalnagar', 'بہاولنگر'], ['Bahawalpur', 'بہاولپور'], ['Bhakkar', 'بھکر'], ['Chakwal', 'چکوال'], ['Chiniot', 'چنیوٹ'],
    ['Dera Ghazi Khan', 'ڈیرہ غازی خان'], ['Faisalabad', 'فیصل آباد'], ['Gujranwala', 'گوجرانوالہ'], ['Gujrat', 'گجرات'], ['Hafizabad', 'حافظ آباد'],
    ['Jhang', 'جھنگ'], ['Jhelum', 'جہلم'], ['Kasur', 'قصور'], ['Khanewal', 'خانیوال'], ['Khushab', 'خوشاب'], ['Kot Addu', 'کوٹ ادو'], ['Lahore', 'لاہور'],
    ['Layyah', 'لیہ'], ['Lodhran', 'لودھراں'], ['Mandi Bahauddin', 'منڈی بہاؤالدین'], ['Mianwali', 'میانوالی'], ['Multan', 'ملتان'], ['Murree', 'مری'],
    ['Muzaffargarh', 'مظفرگڑھ'], ['Nankana Sahib', 'ننکانہ صاحب'], ['Narowal', 'نارووال'], ['Okara', 'اوکاڑہ'], ['Pakpattan', 'پاکپتن'],
    ['Rahim Yar Khan', 'رحیم یار خان'], ['Rajanpur', 'راجن پور'], ['Rawalpindi', 'راولپنڈی'], ['Sahiwal', 'ساہیوال'], ['Sargodha', 'سرگودھا'],
    ['Sheikhupura', 'شیخوپورہ'], ['Sialkot', 'سیالکوٹ'], ['Talagang', 'تلہ گنگ'], ['Taunsa', 'تونسہ'], ['Toba Tek Singh', 'ٹوبہ ٹیک سنگھ'],
    ['Vehari', 'وہاڑی'], ['Wazirabad', 'وزیرآباد'],
    // سندھ
    ['Badin', 'بدین'], ['Dadu', 'دادو'], ['Ghotki', 'گھوٹکی'], ['Hyderabad', 'حیدرآباد'], ['Jacobabad', 'جیکب آباد'], ['Jamshoro', 'جامشورو'],
    ['Kashmore', 'کشمور'], ['Keamari', 'کیماڑی'], ['Khairpur', 'خیرپور'], ['Korangi', 'کورنگی'], ['Karachi Central', 'کراچی سینٹرل'], ['Karachi East', 'کراچی ایسٹ'],
    ['Karachi South', 'کراچی ساؤتھ'], ['Karachi West', 'کراچی ویسٹ'], ['Larkana', 'لاڑکانہ'], ['Malir', 'ملیر'], ['Matiari', 'مٹیاری'], ['Mirpur Khas', 'میرپور خاص'],
    ['Naushahro Feroze', 'نوشہرو فیروز'], ['Qambar Shahdadkot', 'قمبر شہداد کوٹ'], ['Sanghar', 'سانگھڑ'], ['Shaheed Benazirabad', 'شہید بینظیر آباد'],
    ['Shikarpur', 'شکارپور'], ['Sujawal', 'سجاول'], ['Sukkur', 'سکھر'], ['Tando Allahyar', 'ٹنڈو اللہ یار'], ['Tando Muhammad Khan', 'ٹنڈو محمد خان'],
    ['Tharparkar', 'تھرپارکر'], ['Thatta', 'ٹھٹھہ'], ['Umerkot', 'عمرکوٹ'],
    // خیبر پختونخوا
    ['Abbottabad', 'ایبٹ آباد'], ['Bajaur', 'باجوڑ'], ['Bannu', 'بنوں'], ['Battagram', 'بٹگرام'], ['Buner', 'بونیر'], ['Charsadda', 'چارسدہ'], ['Chitral', 'چترال'],
    ['Dera Ismail Khan', 'ڈیرہ اسماعیل خان'], ['Hangu', 'ہنگو'], ['Haripur', 'ہری پور'], ['Karak', 'کرک'], ['Khyber', 'خیبر'], ['Kohat', 'کوہاٹ'],
    ['Kolai Palas', 'کولئی پالس'], ['Kurram', 'کرم'], ['Lakki Marwat', 'لکی مروت'], ['Lower Dir', 'لوئر دیر'], ['Lower Kohistan', 'لوئر کوہستان'],
    ['Malakand', 'ملاکنڈ'], ['Mansehra', 'مانسہرہ'], ['Mardan', 'مردان'], ['Mohmand', 'مہمند'], ['North Waziristan', 'شمالی وزیرستان'], ['Nowshera', 'نوشہرہ'],
    ['Orakzai', 'اورکزئی'], ['Peshawar', 'پشاور'], ['Shangla', 'شانگلہ'], ['South Waziristan', 'جنوبی وزیرستان'], ['Swabi', 'صوابی'], ['Swat', 'سوات'],
    ['Tank', 'ٹانک'], ['Torghar', 'تورغر'], ['Upper Dir', 'اپر دیر'], ['Upper Kohistan', 'اپر کوہستان'],
    // بلوچستان
    ['Awaran', 'آواران'], ['Barkhan', 'بارکھان'], ['Chagai', 'چاغی'], ['Chaman', 'چمن'], ['Dera Bugti', 'ڈیرہ بگٹی'], ['Duki', 'ڈوکی'], ['Gwadar', 'گوادر'],
    ['Harnai', 'ہرنائی'], ['Jafarabad', 'جعفرآباد'], ['Jhal Magsi', 'جھل مگسی'], ['Kachhi', 'کچھی (بولان)'], ['Kalat', 'قلات'], ['Kech', 'کیچ (تربت)'],
    ['Kharan', 'خاران'], ['Khuzdar', 'خضدار'], ['Killa Abdullah', 'قلعہ عبداللہ'], ['Killa Saifullah', 'قلعہ سیف اللہ'], ['Kohlu', 'کوہلو'], ['Lasbela', 'لسبیلہ'],
    ['Lehri', 'لہڑی'], ['Loralai', 'لورالائی'], ['Mastung', 'مستونگ'], ['Musakhel', 'موسیٰ خیل'], ['Nasirabad', 'نصیرآباد'], ['Nushki', 'نوشکی'],
    ['Panjgur', 'پنجگور'], ['Pishin', 'پشین'], ['Quetta', 'کوئٹہ'], ['Sherani', 'شیرانی'], ['Sibi', 'سبی'], ['Sohbatpur', 'صحبت پور'], ['Surab', 'سوراب'],
    ['Usta Muhammad', 'اوستہ محمد'], ['Washuk', 'واشک'], ['Zhob', 'ژوب'], ['Ziarat', 'زیارت'],
    // اسلام آباد
    ['Islamabad', 'اسلام آباد'],
    // آزاد کشمیر
    ['Bagh', 'باغ'], ['Bhimber', 'بھمبر'], ['Haveli', 'حویلی'], ['Hattian Bala', 'ہٹیاں بالا'], ['Kotli', 'کوٹلی'], ['Mirpur', 'میرپور'],
    ['Muzaffarabad', 'مظفرآباد'], ['Neelum', 'نیلم'], ['Poonch (Rawalakot)', 'پونچھ (راولاکوٹ)'], ['Sudhnoti', 'سدھنوتی'],
    // گلگت بلتستان
    ['Astore', 'استور'], ['Diamer', 'دیامر'], ['Ghanche', 'غانچے'], ['Ghizer', 'غذر'], ['Gilgit', 'گلگت'], ['Hunza', 'ہنزہ'], ['Kharmang', 'کھرمنگ'],
    ['Nagar', 'نگر'], ['Shigar', 'شگر'], ['Skardu', 'سکردو']
  ];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const jget = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const en = v => String(v || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const one = (t, n) => String(t || '').replace(/[\r\n*]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const me = () => jget(IK) || {}, prof = () => jget(PK) || {};
  const num = id => String(id || '').replace(/^MA/, '');
  const dmy = t => { const d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); };
  const mobN = v => { let d = en(v).replace(/\D/g, ''); if (/^0092/.test(d)) d = d.slice(4); else if (/^92\d{10}$/.test(d)) d = d.slice(2); if (/^3\d{9}$/.test(d)) d = '0' + d; return d; };
  const distUr = e => (DIST.find(x => x[0] === e) || [0, e === 'Other' ? 'دیگر' : e || ''])[1];
  const distEn = t => { t = one(t, 40); const d = DIST.find(x => x[1] === t || x[0].toLowerCase() === t.toLowerCase()); return d ? d[0] : t ? 'Other' : ''; };
  const lic = () => jget('maktaba-aziz-lic') || {};
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  // پرانے کوڈ والے گاہک کی آخری تاریخ — سرور انعام کے دن اسی سے آگے جوڑے
  const exp0 = () => { const s = lic(); return s.exp && s.code !== 'SRV' ? new Date(s.exp + 'T23:59:00').getTime() || 0 : 0; };
  const subOk = () => { const s = lic(), r = jget(KM) || {}; return !s.blk && (!!r.sub || !!(s.exp && s.exp >= today())); };   // r.sub = سرور کا فیصلہ (پیکج ختم ہو تب بھی ممبر)
  const ended = () => { const s = lic(); return !!s.exp && s.exp < today(); };
  async function post(b) { const r = await fetch(W + '/aioid', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return r.json(); }

  /* ---------- لنک (?ref=) سے آیا کوڈ ---------- */
  const setPending = c => jset(LK, { c, at: Date.now() });
  try { const q = /[?&]ref=(?:MA)?(\d{5})(?!\d)/i.exec(location.search); if (q) setPending(q[1]); } catch (e) {}
  const pending = () => { const m = me(), l = jget(LK); return m.refc || (l && l.c && Date.now() - (l.at || 0) < 60 * 864e5 ? l.c : ''); };

  /* ---------- اسٹائل ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .miv{position:fixed;inset:0;z-index:2147483200;background:rgba(3,37,30,.88);display:flex;justify-content:center;overflow:auto;padding:14px;direction:rtl;font-family:"JNN","Jameel Noori Nastaleeq","Noto Nastaliq Urdu",serif;box-sizing:border-box}
  .miv *{box-sizing:border-box}
  .miv .bx{position:relative;width:100%;max-width:420px;margin:auto;background:#fffdf5;color:#14463a;border:3px solid #e9c97a;border-radius:22px;padding:14px 14px 16px;text-align:center;box-shadow:0 14px 44px rgba(0,0,0,.5)}
  .miv h3{margin:0 34px 4px;font-weight:400;font-size:25px;line-height:2;color:#0e6b4f}
  .miv .x{position:absolute;top:10px;left:10px;width:36px;height:36px;border:0;border-radius:50%;background:#f1e6c6;color:#5a3c08;font:700 17px Arial;cursor:pointer}
  .miv .tx{font-size:17px;line-height:2.1;color:#334155}
  .miv label{display:block;text-align:start;font-size:16px;line-height:1.9;margin-top:6px}
  .miv input,.miv select{width:100%;min-height:46px;border:1.5px solid #c9a84e;border-radius:12px;padding:6px 11px;background:#fff;color:#14463a;font:inherit;font-size:18px;line-height:1.7}
  .miv input.n{direction:ltr;text-align:center;font:700 19px/1.5 Arial,sans-serif}
  .miv .er{min-height:1.9em;font-size:15px;line-height:1.9;color:#b3261e}
  .miv .b{display:block;width:100%;border:0;border-radius:14px;padding:7px 12px;margin-top:8px;font:inherit;font-size:19px;line-height:1.9;color:#fff;background:linear-gradient(180deg,#1f8f69,#0e5a43);cursor:pointer}
  .miv .b.w{background:linear-gradient(180deg,#3fe07a,#16a34a 55%,#0f7a36)}
  .miv .b.o{background:#fff;color:#14463a;border:1.5px solid #c9a84e}
  .miv .b:disabled{opacity:.6}
  .miv .pv{margin-top:6px;max-height:44vh;overflow:auto;text-align:start;white-space:pre-wrap;overflow-wrap:anywhere;background:#eefbf3;border:1px solid #a7e0bf;border-radius:14px;padding:8px 12px;font-size:15.5px;line-height:2;user-select:none;-webkit-user-select:none}
  .miv .rw{display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:start;border:1px solid #e6d6aa;border-radius:12px;background:#fff;padding:4px 10px;margin-top:6px;font-size:17px;line-height:1.9}
  .miv .rw>span{min-width:0;overflow-wrap:anywhere}.miv .rw small{display:block;font-size:13.5px;color:#64748b}
  .miv .rw .d{flex:none;background:#0e6b4f;color:#fff;border-radius:99px;padding:0 12px}
  .miv .rw .d.w{background:#f1e6c6;color:#8a5f16}
  .miv .dy{display:inline-block;margin:4px 0;background:linear-gradient(180deg,#fde68a,#d4af37);border:2px solid #b8892b;border-radius:16px;padding:0 18px;font-size:24px;line-height:2;color:#064e3b}
  .maInvC{display:block;width:100%;margin-top:10px;border:2px solid #f1d27a;border-radius:18px;background:linear-gradient(180deg,#c33d31,#8a1c13);color:#fff;font:inherit;font-size:14.5px;line-height:2;padding:4px 12px 8px;cursor:pointer;text-align:center}
  .maInvC b{display:block;font-weight:400;font-size:18px;color:#ffe9a8}
  .miv-t{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147483300;width:max-content;max-width:calc(100vw - 28px);background:#14463a;color:#fff1c1;border:1.5px solid #e9c97a;border-radius:14px;padding:5px 16px;font:17px/2 "JNN","Noto Nastaliq Urdu",serif;direction:rtl;text-align:center}`;
  document.head.appendChild(css);

  function toast(t) { const o = document.createElement('div'); o.className = 'miv-t'; o.textContent = t; document.body.appendChild(o); setTimeout(() => o.remove(), 4200); }
  function sheet(html, id) {
    const old = document.getElementById(id || 'maInvS'); if (old) old.remove();
    const o = document.createElement('div'); o.className = 'miv'; o.id = id || 'maInvS'; o.innerHTML = '<div class="bx">' + html + '</div>'; document.body.appendChild(o);
    const x = o.querySelector('.x'); if (x) x.onclick = () => o.remove();
    return o;
  }
  const X = '<button type="button" class="x" aria-label="بند">✕</button>';

  /* ---------- شیئر کے ہر متن میں اپنا کوڈ (APK کے لنک میں ?ref= نہیں چلتا؛ کوڈ متن سے) ---------- */
  function tag(t) {
    const c = num(me().id); if (!/^\d{5}$/.test(c)) return t;
    return t + '\n\n🤝 میرا دعوتی کوڈ: ' + c + '\nسائن اپ میں یہ کوڈ ضرور لکھ دیں۔';
  }

  /* ---------- 📨 دعوتی میسج ---------- */
  /* تصدیقی نمبر — بھیجتے وقت ایک حرف بھی بدلے تو پیسٹ پر پہچانا جائے (خالی جگہیں نہیں گنی جاتیں) */
  function sum(x) { const t = en([x.name, x.mob, x.dist, x.by, x.ref].join('|')).replace(/[\s*\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, ''); let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 999983; return String(100000 + h % 900000); }
  /* لیبل (نام: / موبائل: …) parse انہی سے پڑھتا ہے — بدلیں تو دونوں جگہ */
  function build(x) {
    const by = one(prof().name, 60), ref = num(me().id), d = distUr(x.dist);
    return '📨 *دعوتی میسج — میرا مکتبہ*\n\n🆔 *میری دعوتی ID: ' + ref + '*\n🤝 ' + by + '\n\nالسلام علیکم ' + x.name + ' صاحب!\nڈیجیٹل لائبریری، ڈیجیٹل ڈائری اور مصروفیات، تینوں ایک ہی ایپ میں۔ ' + TRIAL + ' دن مفت چلا کر دیکھیں۔ پیکج لینے کے بعد آپ بھی اپنے دوستوں کو دعوت دیں اور ان کے پہلے پیکج پر ' + DAYS + ' دن مفت پائیں۔\n\n'
      + '*سائن اپ کا آسان طریقہ:*\n1. ایپ لگائیں:\n' + LINK + '\n2. یہ پورا میسج کاپی کریں\n3. ایپ میں «دعوتی میسج آیا ہے؟» دبا کر پیسٹ کریں\n\n'
      + '————————————\nنام: ' + x.name + '\nموبائل: ' + x.mob + '\nضلع: ' + d + '\nدعوت دینے والے: ' + by + '\nدعوتی ID: ' + ref + '\nتصدیقی نمبر: ' + sum({ name: x.name, mob: x.mob, dist: d, by, ref }) + '\n————————————\n🔒 اس میسج میں کچھ نہ بدلیں';
  }
  /* لوٹاتا ہے: {name, mob, dist, by, ref} | {bad:1} | {code} (عام شیئر والا میسج) | null */
  function parse(t) {
    t = en(t).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069*]/g, '');
    const g = l => { const r = new RegExp('(?:^|\\n)[ \\t]*' + l + '[ \\t]*[:：][ \\t]*([^\\r\\n]+)').exec(t); return r ? r[1].trim() : ''; };
    const id = /(\d{5})(?!\d)/.exec(g('دعوتی ID')), ck = g('تصدیقی نمبر').replace(/\D/g, '');
    const x = { name: one(g('نام'), 40), mob: mobN(g('موبائل')), dist: one(g('ضلع'), 40), by: one(g('دعوت دینے والے'), 60), ref: id ? id[1] : '' };
    if (x.ref && ck) { if (ck !== sum(x)) return { bad: 1 }; x.dist = distEn(x.dist); return x; }
    const c = /دعوتی کوڈ[ \t]*[:：][ \t]*(\d{5})(?!\d)/.exec(t); return c ? { code: c[1] } : null;
  }
  let F = {};
  function form() {
    if (!me().id) { toast(prof().name ? '📶 پہلے آپ کی MA ID بننی ضروری ہے — انٹرنیٹ چالو کر کے «مکتبہ» کھولیں' : 'پہلے «مکتبہ» کھول کر سائن اپ کریں'); return; }
    if (!subOk()) {
      const o = sheet(X + '<h3>🔒 ابھی بند ہے</h3><div class="tx">«دعوتی میسج بنائیں» آپ کا پہلا پیکج لگتے ہی ہمیشہ کے لیے کھل جائے گا۔ پھر ہر دوست کے پہلے پیکج پر آپ کو ' + DAYS + ' دن مفت۔<br>تب تک «ایپ شیئر کریں» سے لنک بھیجیں — آپ کا دعوتی کوڈ اس میں بھی ہوتا ہے۔</div><button type="button" class="b" data-r="pk">📦 پیکج دیکھیں</button><button type="button" class="b w" data-r="sh">📲 ایپ شیئر کریں</button>');
      o.querySelector('[data-r=pk]').onclick = () => { o.remove(); if (window.MA_LIC && window.MA_LIC.gate) window.MA_LIC.gate(); else location.href = 'maktaba.html?buy=1'; };
      o.querySelector('[data-r=sh]').onclick = () => { o.remove(); window.MA_APPSHARE && window.MA_APPSHARE(); };
      return;
    }
    const L = DIST.slice().sort((a, b) => a[0].localeCompare(b[0], 'en'));
    const o = sheet(X + '<h3>📨 دعوتی میسج بنائیں</h3><div class="tx">جن کو دعوت دینی ہے <span style="color:#b3261e">ان کی</span> معلومات لکھیں، میسج خود بن جائے گا</div>'
      + '<label>👤 ان کا نام<input id="mivN" maxlength="40" autocomplete="off" value="' + esc(F.name) + '"></label>'
      + '<label>📱 ان کا موبائل نمبر<input id="mivM" class="n" inputmode="tel" maxlength="16" autocomplete="off" placeholder="03001234567" value="' + esc(F.mob) + '"></label>'
      + '<label>📍 ضلع<select id="mivD"><option value="">— ضلع چنیں —</option>' + L.map(d => '<option value="' + esc(d[0]) + '"' + (F.dist === d[0] ? ' selected' : '') + '>' + esc(d[0]) + ' — ' + esc(d[1]) + '</option>').join('') + '<option value="Other"' + (F.dist === 'Other' ? ' selected' : '') + '>Other — دیگر</option></select></label>'
      + '<div class="er"></div><button type="button" class="b w" data-r="mk">✅ دعوتی میسج تیار کریں</button>');
    o.querySelector('[data-r=mk]').onclick = () => {
      const q = i => o.querySelector(i).value, er = o.querySelector('.er');
      F = { name: one(q('#mivN'), 40), mob: mobN(q('#mivM')), dist: q('#mivD') };
      if (F.name.length < 2) { er.textContent = 'ان کا نام لکھیں'; return; }
      if (!/^03\d{9}$/.test(F.mob)) { er.textContent = 'موبائل نمبر درست لکھیں (03001234567)'; return; }
      if (F.mob === mobN(prof().mobile)) { er.textContent = 'یہ آپ کا اپنا نمبر ہے — ان کا نمبر لکھیں'; return; }
      if (!F.dist) { er.textContent = 'ضلع چنیں'; return; }
      ready();
    };
  }
  function ready() {
    const t = build(F), ph = '92' + F.mob.slice(1);
    const o = sheet(X + '<h3>✅ دعوتی میسج تیار ہے</h3><div class="tx">🔒 اس میں کچھ بدلنا نہیں، بس بھیج دیں</div><div class="pv"></div>'
      + '<button type="button" class="b w" data-r="wa">💬 ' + esc(F.name) + ' کو واٹس ایپ کریں</button><button type="button" class="b" data-r="cp">📋 میسج کاپی کریں</button><button type="button" class="b o" data-r="n2">➕ کسی اور کے لیے بنائیں</button>');
    o.querySelector('.pv').textContent = t.replace(/\*/g, '');
    o.querySelector('[data-r=wa]').onclick = () => window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(t), '_blank');
    o.querySelector('[data-r=cp]').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(t); b.textContent = '✅ کاپی ہو گیا'; } catch (er) { prompt('Copy', t); } };
    o.querySelector('[data-r=n2]').onclick = () => { F = {}; form(); };
  }

  /* ---------- سرور: کوڈ لگانا، گنتی، مبارکباد ---------- */
  const WHY = { bad_code: 'کوڈ 5 ہندسوں کا ہوتا ہے — دوبارہ دیکھ کر لکھیں', no_code: 'یہ دعوتی کوڈ نہیں ملا — بھیجنے والے سے دوبارہ پوچھ لیں', self: 'اپنا یا اپنے ہی موبائل کا کوڈ نہیں لکھ سکتے', late: 'پہلا پیکج لگ چکا — اب دعوت کا کوڈ نہیں لگ سکتا', none: 'پہلے آپ کی MA ID بننی ضروری ہے' };
  let busy = false;
  async function setRef(c) {
    const m = me(), r = await post({ op: 'refset', id: m.id, dev: m.dev, ref: c, exp0: exp0() });
    if (r && (r.ok || WHY[r.reason])) { const m2 = me(); if (r.ok) { m2.refc = c; m2.refst = 'ok'; m2.refn = r.refName || ''; } else { delete m2.refc; m2.refst = r.reason === 'late' ? 'late' : ''; } jset(IK, m2); try { localStorage.removeItem(LK); } catch (e) {} }
    return r;
  }
  async function tick(force) {
    const m = me(); if (!m.id || !m.dev || busy || navigator.onLine === false) return;
    busy = true;
    try {
      if (m.refc && !m.refst) {
        const r = await setRef(m.refc);
        if (r && r.ok) toast('🤝 «' + (r.refName || '') + '» کی دعوت کا کوڈ لگ گیا'); else if (r && WHY[r.reason]) toast('🤝 دعوت کا کوڈ: ' + WHY[r.reason]);
      }
      const k = jget(KM);
      if (force || !k || Date.now() - (k.t || 0) > 30 * 60e3) {
        const r = await post({ op: 'refme', id: m.id, dev: m.dev, exp0: exp0() });
        if (r && r.ok) { r.t = Date.now(); jset(KM, r); paint(); if (document.getElementById('maInvL')) list(true); if (r.pend && r.pend.length) { try { window.MA_ACC && window.MA_ACC.check(); } catch (e) {} setTimeout(() => congrats(r.pend), 900); } }
      }
    } catch (e) {}
    busy = false;
  }
  function congrats(P) {
    if (document.getElementById('maInvG')) return;
    if (['maAccOv', 'maWel', 'maCele', 'maInvS', 'maInvL'].some(i => document.getElementById(i))) { setTimeout(() => congrats(P), 3000); return; }   // پن کا تالا / دوسرا کارڈ کھلا ہو تو انتظار
    const x = P[0], more = P.length - 1;
    const o = sheet('<div style="font-size:52px;line-height:1.3">🤝</div><h3>مبارک ہو!</h3><div class="tx"><span style="font-size:20px;color:#8a5f16">«' + esc(x.name || 'آپ کے دوست') + '»</span><br>نے آپ کی دعوت پر «میرا مکتبہ» کا پہلا پیکج لیا۔<br><span class="dy">+<bdi>' + (x.days || 0) + '</bdi> دن مفت</span><br>آپ کی سبسکرپشن میں جوڑ دیے گئے۔'
      + (x.life ? '<br>♾️ آپ کا پیکج لائف ٹائم ہے' : x.exp ? '<br>📅 نئی آخری تاریخ: <bdi>' + dmy(x.exp) + '</bdi>' : '') + (more > 0 ? '<br>اور ' + more + ' مزید دوست بھی آئے ✓' : '') + '</div><button type="button" class="b">✅ جزاک اللہ — شکریہ</button>', 'maInvG');
    o.querySelector('.b').onclick = () => { o.remove(); const m = me(), k = jget(KM); if (k) { k.pend = []; jset(KM, k); } post({ op: 'refseen', id: m.id, dev: m.dev, ids: P.map(y => y.id) }).catch(() => {}); };
  }
  /* 🤝 میری دعوت سے آنے والے */
  function list(noTick) {
    const r = jget(KM) || {}, L = r.list || [], m = me(), by = (r.mine && r.mine.refName) || m.refn || '';
    sheet(X + '<h3>🤝 میری دعوت سے آنے والے</h3><div class="tx">🆔 میرا دعوتی کوڈ: <bdi style="font:900 19px Arial">' + esc(num(m.id) || '⏳') + '</bdi>' + (r.joined ? '<br>کل <bdi>' + (r.days || 0) + '</bdi> دن مفت ملے' : '') + (by ? '<br>آپ «' + esc(by) + '» کی دعوت پر تشریف لائے' : '') + '</div>'
      + (L.length ? L.map(x => '<div class="rw"><span>' + esc(x.name || 'دوست') + '<small>' + (x.st === 'ok' ? 'پہلا پیکج: <bdi>' + dmy(x.at) + '</bdi>' : 'سائن اپ کر لیا — ابھی پیکج نہیں لیا') + '</small></span><span class="d' + (x.st === 'ok' ? '' : ' w') + '">' + (x.st === 'ok' ? '+<bdi>' + (x.days || 0) + '</bdi> دن' : '⏳') + '</span></div>').join('')
        : '<div class="tx">' + (r.list || !navigator.onLine ? 'ابھی کوئی نہیں — آپ کی دعوت سے کوئی دوست سائن اپ کرے تو یہاں نظر آئے گا' : '⏳ فہرست آ رہی ہے…') + '</div>') + '<button type="button" class="b" data-r="iv">📨 دعوتی میسج بنائیں</button>', 'maInvL').querySelector('[data-r=iv]').onclick = () => { document.getElementById('maInvL').remove(); form(); };
    if (noTick !== true) tick(true);
  }
  /* پہلا پیکج منگواتے وقت ایک بار: کسی نے دعوت دی تھی؟ (بلانے والے کی محنت ضائع نہ ہو) — true = پوچھ رہے ہیں، جواب پر next() */
  let ASKED = false;
  function ask(next) {
    const m = me(), r = jget(KM) || {}, s = lic();
    if (ASKED || !m.id || m.refst || r.sub || r.mine || (s.exp && s.code !== 'SRV')) return false;
    const o = sheet('<h3>🤝 کسی دوست نے دعوت دی تھی؟</h3><div class="tx">ان کا دعوتی کوڈ لکھ دیں، تاکہ ان کی دعوت گنی جائے</div><input class="n" inputmode="numeric" maxlength="7" placeholder="12345" value="' + esc(pending()) + '"><div class="er"></div><button type="button" class="b w" data-r="y">✅ کوڈ لگائیں</button><button type="button" class="b o" data-r="n">نہیں، کسی نے دعوت نہیں دی</button>');
    const done = () => { ASKED = true; o.remove(); next(); }, er = o.querySelector('.er'), b = o.querySelector('[data-r=y]');
    o.querySelector('[data-r=n]').onclick = done;
    b.onclick = async () => {
      const v = en(o.querySelector('input').value).replace(/\D/g, ''); if (v.length !== 5) { er.textContent = WHY.bad_code; return; }
      b.disabled = true; er.textContent = '';
      try { const q = await setRef(v); if (q && q.ok) { toast('🤝 «' + (q.refName || '') + '» کی دعوت لگ گئی'); done(); return; } er.textContent = (q && WHY[q.reason]) || '⚠️ نہیں لگا — دوبارہ کوشش کریں'; } catch (e) { er.textContent = '📶 انٹرنیٹ نہیں'; }
      b.disabled = false;
    };
    return true;
  }
  const card = () => !subOk() ? '<button type="button" class="maInvC" data-appshare><b>🤝 دوستوں کو ایپ کا لنک بھیجیں</b>' + DAYS + ' دن مفت والا انعام پیکج لینے والے ممبر کو ملتا ہے۔ پہلے اپنا پہلا پیکج لیں، پھر ہر دوست کے پہلے پیکج پر آپ کو ' + DAYS + ' دن مفت</button>'
    : ended() ? '<button type="button" class="maInvC" data-mainvite><b>🎁 ابھی پیسے نہیں؟ کوئی بات نہیں</b>ایک دوست کو دعوت دیں۔ وہ پہلا پیکج لے تو آپ کی ایپ ' + DAYS + ' دن کے لیے مفت کھل جائے گی<b>📨 دعوتی میسج بنائیں</b></button>'
    : '<button type="button" class="maInvC" data-appshare><b>🎁 دوستوں کو دعوت دیں، ' + DAYS + ' دن مفت پائیں!</b>ان کا پہلا پیکج لگتے ہی آپ کی سبسکرپشن میں ' + DAYS + ' دن خود بخود جڑ جائیں گے</button>';
  function paint() {   // ہوم کی ایک چھوٹی سطر — صرف کوئی آیا ہو تب
    const sm = document.querySelector('.share-me.inv small'); if (sm) sm.textContent = subOk() ? 'دوست کے پہلے پیکج پر ' + DAYS + ' دن مفت' : 'پیکج لینے والے ممبر کے لیے';
    document.querySelectorAll('.maInvC').forEach(c => { const h = card(); if (c.__h !== h) { const d = document.createElement('div'); d.innerHTML = h; d.firstChild.__h = h; c.replaceWith(d.firstChild); } });   // سرور کا جواب آتے ہی کارڈ تازہ
    const el = document.getElementById('maRefLine'), r = jget(KM); if (!el) return;
    const n = r && r.list ? r.list.length : 0; el.hidden = !n; if (n) el.textContent = '🤝 آپ کی دعوت سے ' + n + ' دوست آئے' + (r.days ? ' — ' + r.days + ' دن مفت ملے' : '');
    el.onclick = () => list();
  }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-mainvite]')) { e.preventDefault(); form(); } });
  window.MA_INV = { DIST, pending, setPending, tag, parse, build, form, list, ask, card, tick };
  const start = () => { paint(); setTimeout(tick, 3500); setInterval(tick, 60e3); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
