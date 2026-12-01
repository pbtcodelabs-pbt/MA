/* 📘 PDF کتابچہ (MA0112TU169، مالک کا حکم — مفتی رضوان صاحب): پورا مکتبہ / ایک فن / ایک کتاب — A4 کتابچہ:
   ہر صفحے پر گول کونوں والا سنہری فریم، اوپر مکتبے کا نام، فن کا عنوان، نیچے صفحہ نمبر؛ ہر کتاب ایک قطار
   (نمبر، کتاب، مصنف، ناشر، جلدیں، قیمت، حالت)؛ پورے مکتبے میں پہلا صفحہ خلاصہ (فن وار کتب / جلدیں / قیمت)۔
   ڈیٹا صرف پڑھتا ہے (MA_SHARE.data) — کچھ نہیں بدلتا۔ */
(function () {
  'use strict';
  const W = 1240, H = 1754, M = 54;          // A4 @150dpi
  // فونٹ: لکھائی نوری نستعلیق، عنوان نوری نستعلیق کشیدہ (پورے فونٹ، اپنے نام سے — صفحے کے CSS پر بھروسا نہیں)
  const FN = '"Digits","MACatN","JNN",serif', FK = '"Digits","MACatK","JNNK","MACatN",serif';
  let FONT = FN, TFONT = FK, FW = '';
  let fontP = null;
  function loadFonts() {
    if (fontP) return fontP;
    const base = new URL('fonts/', document.baseURI).href;
    const mk = (fam, src) => { try { const f = new FontFace(fam, src); document.fonts.add(f); return f.load().catch(() => null); } catch (e) { return Promise.resolve(null); } };
    fontP = Promise.all([
      mk('MACatN', `local("Jameel Noori Nastaleeq"),local("Jameel Noori Nastaleeq Regular"),url("${base}jnn-regular.woff") format("woff")`),
      mk('MACatK', `local("Jameel Noori Nastaleeq Kasheeda"),url("${base}jnn-kasheeda-full.woff2") format("woff2")`),
      document.fonts.load('30px "Digits"', '0123456789').catch(() => null)
    ]);
    return fontP;
  }
  // 🎨 ڈیزائن (مالک کا حکم): رنگ کے 4 شیڈ + کالا سفید، پس منظر، لکھائی کا رنگ، فونٹ / موٹی لکھائی، کنارہ — الگ الگ
  const THEMES = {
    green: { n: 'سبز', g: '#14463a', g2: '#1f6a54', gold: '#c8962f', gold2: '#e8c467', line: '#e4d6b0', alt: '#f7f1e1', sep: '#efe5c8', ht: '#ffe9a8', ht2: '#f3e6c2' },
    blue: { n: 'نیلا', g: '#16325c', g2: '#24508e', gold: '#3f78c4', gold2: '#9cc0ec', line: '#d3ddec', alt: '#eef3fa', sep: '#dfe7f3', ht: '#ffffff', ht2: '#dce8f8' },
    maroon: { n: 'عنابی', g: '#5c1a24', g2: '#8a2a3a', gold: '#b8862a', gold2: '#e3bf72', line: '#ead2c8', alt: '#faf0ec', sep: '#f1e0d8', ht: '#ffe2a8', ht2: '#f6dcd0' },
    brown: { n: 'سنہری بھورا', g: '#4e3412', g2: '#7a5420', gold: '#b98a2c', gold2: '#e6c16a', line: '#e6d6b2', alt: '#f8f1e2', sep: '#efe3c6', ht: '#ffe9a8', ht2: '#f2e3c2' },
    bw: { n: 'کالا سفید', g: '#1a1a1a', g2: '#3a3a3a', gold: '#555555', gold2: '#9a9a9a', line: '#bdbdbd', alt: '#f0f0f0', sep: '#d6d6d6', ht: '#ffffff', ht2: '#e6e6e6' }
  };
  const BGS = { cream: ['کریمی', '#fffdf6'], white: ['سفید', '#ffffff'], green: ['ہلکا سبز', '#f1f8f3'], blue: ['ہلکا نیلا', '#f2f6fc'], pink: ['ہلکا گلابی', '#fdf3f3'], yellow: ['ہلکا پیلا', '#fffbe8'] };
  const TXS = { auto: ['رنگ کے مطابق', ''], black: ['کالا', '#1d1a16'], green: ['گہرا سبز', '#14463a'], blue: ['گہرا نیلا', '#16325c'], maroon: ['عنابی', '#5c1a24'], brown: ['بھورا', '#4a3418'] };
  const FONTS = { nastaliq: 'نوری نستعلیق', kasheeda: 'نستعلیق کشیدہ' };
  const BORDERS = { round: 'گول کونے', square: 'چورس', dotted: 'نقطے دار' };
  const STKEY = 'maktaba-aziz-catstyle', ST0 = { theme: 'green', bg: 'cream', tx: 'auto', font: 'nastaliq', bold: false, border: 'round' };
  const loadSt = () => { try { const v = JSON.parse(localStorage.getItem(STKEY) || 'null'); if (v && typeof v === 'object') return Object.assign({}, ST0, v); } catch (e) {} return Object.assign({}, ST0); };
  const saveSt = v => { try { localStorage.setItem(STKEY, JSON.stringify(v)); } catch (e) {} };
  let C = {}, RF = 1, BORDER = 'round';
  function setStyle(st) {
    st = Object.assign({}, ST0, st || {}); const t = THEMES[st.theme] || THEMES.green, bw = st.theme === 'bw';
    const tx = bw ? '#000000' : (TXS[st.tx] || TXS.auto)[1];
    C = Object.assign({}, t, { cream: bw ? '#ffffff' : (BGS[st.bg] || BGS.cream)[1], fg: tx || '#2b2620', main: tx || t.g, mu: bw ? '#444444' : '#7d7262', red: bw ? '#000000' : '#9b2c2c' });
    FONT = st.font === 'kasheeda' ? FK : FN; FW = st.bold ? 'bold ' : ''; BORDER = st.border; RF = st.border === 'square' ? 0 : 1;
    return st;
  }
  setStyle(loadSt());
  const BR = () => window.MA_BRAND;
  const BN = () => { try { return BR() ? BR().name() : 'میرا مکتبہ'; } catch (e) { return 'میرا مکتبہ'; } };
  const BP = () => { try { return BR() ? BR().place() : ''; } catch (e) { return ''; } };
  // MA0212WE170 (#520): PDF کے ہر صفحے کا سر — دائیں: مدیر کا نام (پکا) + عہدہ؛ بائیں: مدرسے کا مونوگرام؛ سبزی منڈی والا پتہ نہیں
  const HEAD_NAME = 'مفتی محمد رضوان عزیز', HEAD_ROLE = 'مدیر دارالعلوم ختم نبوت عارف والا', HEAD_LOGO = 'icons/khatam-logo.png';
  let logoImg = null, logoFor = '';
  function loadLogo() {
    let src = ''; try { src = (BR() && BR().logoSrc && BR().logoSrc()) || ''; } catch (e) {}
    src = src || HEAD_LOGO;
    if (logoImg && logoFor === src) return Promise.resolve();
    return new Promise(res => {
      const im = new Image();
      im.onload = () => { logoImg = im; logoFor = src; res(); };
      im.onerror = () => { if (src !== HEAD_LOGO) { const d = new Image(); d.onload = () => { logoImg = d; logoFor = src; res(); }; d.onerror = () => { logoImg = null; res(); }; d.src = new URL(HEAD_LOGO, document.baseURI).href; } else { logoImg = null; res(); } };
      im.src = /^(data:|blob:|https?:)/.test(src) ? src : new URL(src, document.baseURI).href;
    });
  }
  const fmt = n => Number(n || 0).toLocaleString('en-US');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = t => { try { window.MA_SHARE.toast(t); } catch (e) { alert(t); } };
  const data = () => { const d = window.MA_SHARE.data(), seen = new Set(); return { books: (d.books || []).filter(b => b && !b.deleted), cats: (d.cats || []).filter(c => c && !seen.has(c.id) && seen.add(c.id)) }; };
  const today = () => { const d = new Date(); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); };

  // ---------- ترتیب: فن وار حصے ----------
  function sections(scope) {
    const { books, cats } = data(), byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ur');
    if (scope.kind === 'book') { const b = books.find(x => x.id === scope.id); if (!b) return []; const c = cats.find(x => x.id === b.cat); return [{ cat: c ? c.name : '', list: [b] }]; }
    const cl = scope.kind === 'cat' ? cats.filter(c => c.id === scope.id) : cats;
    return cl.map(c => ({ cat: c.name, list: books.filter(b => b.cat === c.id).sort(byName) })).filter(s => s.list.length);
  }
  function title(scope) {
    const { books, cats } = data();
    if (scope.kind === 'book') { const b = books.find(x => x.id === scope.id); return 'کتاب کی تفصیل' + (b ? ' — ' + b.name : ''); }
    if (scope.kind === 'cat') { const c = cats.find(x => x.id === scope.id); return 'فہرستِ کتب — فن: ' + (c ? c.name : ''); }
    return 'مکمل فہرستِ کتب';
  }

  // ---------- کینوس کے اوزار ----------
  function rr(x, cx, cy, w, h, r) { r = r * RF; x.beginPath(); x.moveTo(cx + r, cy); x.arcTo(cx + w, cy, cx + w, cy + h, r); x.arcTo(cx + w, cy + h, cx, cy + h, r); x.arcTo(cx, cy + h, cx, cy, r); x.arcTo(cx, cy, cx + w, cy, r); x.closePath(); }
  function fit(x, t, w) { t = String(t == null ? '' : t); if (x.measureText(t).width <= w) return t; while (t.length > 1 && x.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  function wrap2(x, t, w) {   // زیادہ سے زیادہ دو لائنیں
    t = String(t || ''); if (x.measureText(t).width <= w) return [t];
    const ws = t.split(' '); let a = '';
    for (let i = 0; i < ws.length; i++) { const n = a ? a + ' ' + ws[i] : ws[i]; if (x.measureText(n).width > w && a) return [a, fit(x, ws.slice(i).join(' '), w)]; a = n; }
    return [fit(x, t, w)];
  }
  // سب خانے (مالک کا حکم: جو ✓ ہو وہی چھپے) — دائیں سے بائیں ترتیب؛ w = نسبتی چوڑائی
  const catName = id => { const c = data().cats.find(x => x.id === id); return c ? c.name : ''; };
  const FIELDS = [
    { k: 'no', t: 'نمبر', w: 70, c: 1, on: 1, v: (b, i) => String(i) },
    { k: 'name', t: 'کتاب کا نام', w: 330, on: 1, main: 1, v: b => b.name },
    { k: 'cat', t: 'فن', w: 150, on: 0, v: b => catName(b.cat) },
    { k: 'author', t: 'مصنف', w: 220, on: 1, v: b => b.author || '—' },
    { k: 'publisher', t: 'ناشر / مکتبہ', w: 210, on: 1, v: b => b.publisher || '—' },
    { k: 'parts', t: 'جلدیں', w: 90, c: 1, on: 1, v: b => fmt(+b.parts || 1) },
    { k: 'pages', t: 'صفحات', w: 100, c: 1, on: 1, v: b => (+b.pages ? fmt(+b.pages) : '') },
    { k: 'price', t: 'قیمت', w: 110, c: 1, on: 1, v: b => (+b.price ? fmt(+b.price) : '—') },
    { k: 'status', t: 'حالت', w: 120, c: 1, on: 1, red: 1, v: b => (b.loan ? 'پڑھنے گئی' : 'مکتبہ میں') },
    { k: 'reader', t: 'کس کے پاس', w: 180, on: 0, red: 1, v: b => (b.loan && b.loan.name) || '—' },
    { k: 'link', t: 'لنک', w: 230, on: 0, ltr: 1, v: b => b.link || '—' }
  ];
  const TW = 1132, X0 = W - M - (W - 2 * M - TW) / 2;   // جدول کی چوڑائی اور دائیں کنارہ
  const COLKEY = 'maktaba-aziz-catcols';
  const savedKeys = () => { try { const v = JSON.parse(localStorage.getItem(COLKEY) || 'null'); if (Array.isArray(v) && v.length) return v; } catch (e) {} return FIELDS.filter(f => f.on).map(f => f.k); };
  const saveKeys = ks => { try { localStorage.setItem(COLKEY, JSON.stringify(ks)); } catch (e) {} };
  function makeCols(keys) {
    const l = FIELDS.filter(f => keys.includes(f.k));
    // نمبر کا خانہ چوڑا نہ ہو — باقی جگہ دوسرے خانوں میں
    const fixed = l.filter(f => f.k === 'no'), rest = l.filter(f => f.k !== 'no'), restSum = rest.reduce((a, f) => a + f.w, 0) || 1, free = TW - fixed.length * 70;
    return l.map(f => Object.assign({}, f, { cw: f.k === 'no' ? (rest.length ? 70 : TW) : Math.round(f.w / restSum * free) }));
  }

  function frame(x, pageNo, total, head) {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    // گول کونوں والا دوہرا سنہری فریم
    rr(x, 24, 24, W - 48, H - 48, 34); x.fillStyle = C.cream; x.fill();
    if (BORDER === 'dotted') { x.save(); x.setLineDash([1, 16]); x.lineCap = 'round'; x.lineWidth = 9; x.strokeStyle = C.gold; x.stroke(); x.restore(); rr(x, 40, 40, W - 80, H - 80, 26); x.save(); x.setLineDash([12, 8]); x.lineWidth = 2; x.strokeStyle = C.gold2; x.stroke(); x.restore(); }
    else { x.lineWidth = 6; x.strokeStyle = C.gold; x.stroke(); rr(x, 36, 36, W - 72, H - 72, 26); x.lineWidth = 2; x.strokeStyle = C.gold2; x.stroke(); }
    // سر
    rr(x, M, M, W - 2 * M, 150, 22); const gr = x.createLinearGradient(0, M, 0, M + 150); gr.addColorStop(0, C.g2); gr.addColorStop(1, C.g); x.fillStyle = gr; x.fill();
    // دائیں: مدیر کا نام (بڑا) + نیچے عہدہ؛ بیچ میں فہرست کا عنوان؛ بائیں: مدرسے کا مونوگرام — ہر صفحے پر
    const RX = W - M - 44;
    x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = C.ht;
    let fs = 64; x.font = `${fs}px ${TFONT}`; while (fs > 36 && x.measureText(HEAD_NAME).width > 560) { fs -= 4; x.font = `${fs}px ${TFONT}`; }
    x.fillText(HEAD_NAME, RX, M + 78);
    x.font = `32px ${FONT}`; x.fillStyle = C.ht2; x.fillText(fit(x, HEAD_ROLE, 560), RX, M + 128);
    x.textAlign = 'center'; x.font = `30px ${FONT}`; x.fillStyle = C.ht2; x.fillText(fit(x, head, 340), 395, M + 92);
    if (logoImg) {
      const D = 118, lx = M + 34, ly = M + 16;
      x.save(); x.beginPath(); x.arc(lx + D / 2, ly + D / 2, D / 2, 0, Math.PI * 2); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = 4; x.strokeStyle = C.gold2; x.stroke(); x.clip();
      const r = Math.min(D / logoImg.width, D / logoImg.height) * .92, iw = logoImg.width * r, ih = logoImg.height * r;
      x.drawImage(logoImg, lx + (D - iw) / 2, ly + (D - ih) / 2, iw, ih); x.restore();
    }
    // پاؤں: صفحہ نمبر
    x.strokeStyle = C.line; x.lineWidth = 2; x.beginPath(); x.moveTo(M + 20, H - M - 62); x.lineTo(W - M - 20, H - M - 62); x.stroke();
    x.textAlign = 'center'; x.fillStyle = C.g; x.font = `28px ${FONT}`; x.fillText(`صفحہ ${pageNo} / ${total}`, W / 2, H - M - 22);
    x.textAlign = 'right'; x.fillStyle = C.mu; x.font = `22px ${FONT}`; x.fillText(today(), W - M - 20, H - M - 22);
    x.textAlign = 'left'; x.fillText(BN(), M + 20, H - M - 22);
  }
  const BODY_TOP = M + 172, BODY_BOT = H - M - 80, HEAD_H = 56, CAT_H = 64, ROW1 = 62, ROW2 = 104, LH = 42;

  function catBar(x, y, name, count, vols, cols) {
    rr(x, X0 - TW, y, TW, CAT_H - 10, 14); x.fillStyle = C.g; x.fill();
    x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = '#ffffff'; x.font = `34px ${TFONT}`; x.fillText(fit(x, 'فن: ' + name, TW - 320), X0 - 20, y + 38);
    x.textAlign = 'left'; x.font = `25px ${FONT}`; x.fillStyle = C.ht;
    x.fillText(`${fmt(count)} کتب` + (cols.some(c => c.k === 'parts') ? ` · ${fmt(vols)} جلدیں` : ''), X0 - TW + 18, y + 36);
  }
  function headRow(x, y, cols) {
    rr(x, X0 - TW, y, TW, HEAD_H - 6, 10); x.fillStyle = C.gold; x.fill();
    let cx = X0; x.fillStyle = '#fff'; x.direction = 'rtl';
    cols.forEach(c => { let fs = 28; x.font = `${fs}px ${TFONT}`; while (fs > 15 && x.measureText(c.t).width > c.cw - 10) { fs--; x.font = `${fs}px ${TFONT}`; } x.textAlign = 'center'; x.fillText(c.t, cx - c.cw / 2, y + 34); cx -= c.cw; });
  }
  const cellFont = c => `${FW}${c.main ? 29 : 27}px ${c.ltr ? '"Digits",Arial,sans-serif' : FONT}`;
  const cellLines = (x, c, v) => {
    x.font = cellFont(c); if (!c.c) return wrap2(x, v, c.cw - 18);
    let fs = c.main ? 29 : 27; while (fs > 17 && x.measureText(String(v)).width > c.cw - 12) { fs--; x.font = cellFont(c).replace(/\d+px/, fs + 'px'); }
    return [fit(x, v, c.cw - 12)];
  };
  function rowH(x, b, cols) { return cols.some(c => cellLines(x, c, c.v(b, 1)).length > 1) ? ROW2 : ROW1; }
  function row(x, y, h, b, i, alt, cols) {
    if (alt) { x.fillStyle = C.alt; x.fillRect(X0 - TW, y, TW, h); }
    x.strokeStyle = C.line; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X0 - TW, y + h); x.lineTo(X0, y + h); x.stroke();
    let cx = X0;
    cols.forEach((c, k) => {
      const ls = cellLines(x, c, c.v(b, i));
      x.fillStyle = c.red && b.loan ? C.red : (c.main ? C.main : C.fg);
      x.direction = c.ltr ? 'ltr' : 'rtl';
      x.textAlign = c.c ? 'center' : (c.ltr ? 'left' : 'right');
      const tx = c.c ? cx - c.cw / 2 : (c.ltr ? cx - c.cw + 9 : cx - 9);
      const y0 = y + h / 2 - (ls.length - 1) * LH / 2 + 10;
      ls.forEach((l, n) => x.fillText(l, tx, y0 + n * LH));
      if (k < cols.length - 1) { x.strokeStyle = C.sep; x.beginPath(); x.moveTo(cx - c.cw, y + 6); x.lineTo(cx - c.cw, y + h - 6); x.stroke(); }
      cx -= c.cw;
    });
    x.direction = 'rtl';
  }

  // ---------- صفحات کی منصوبہ بندی ----------
  function plan(scope, cols, opt) {
    cols = cols || makeCols(savedKeys()); opt = opt || {};
    const cv = document.createElement('canvas'), x = cv.getContext('2d');
    const secs = sections(scope), pages = [];
    let cur = null, y = 0;
    const newPage = () => { cur = []; pages.push(cur); y = BODY_TOP; };
    newPage();
    if (scope.kind === 'all' && secs.length > 1 && opt.summary !== false) cur.push({ t: 'summary', secs }), pages.push(cur = []), y = BODY_TOP;
    secs.forEach(s => {
      const vols = s.list.reduce((a, b) => a + (+b.parts || 1), 0);
      if (y + CAT_H + HEAD_H + ROW1 > BODY_BOT) newPage();
      x.direction = 'rtl';
      cur.push({ t: 'cat', y, name: s.cat, n: s.list.length, vols }); y += CAT_H;
      cur.push({ t: 'head', y }); y += HEAD_H;
      s.list.forEach((b, i) => {
        const h = rowH(x, b, cols);
        if (y + h > BODY_BOT) { newPage(); cur.push({ t: 'cat', y, name: s.cat + ' (جاری)', n: s.list.length, vols }); y += CAT_H; cur.push({ t: 'head', y }); y += HEAD_H; }
        cur.push({ t: 'row', y, h, b, i: i + 1 }); y += h;
      });
      y += 18;
    });
    const out = pages.filter(p => p.length); out.cols = cols; return out;
  }
  function summary(x, secs, tcols) {
    const hasV = tcols.some(c => c.k === 'parts'), hasP = tcols.some(c => c.k === 'price'), hasG = tcols.some(c => c.k === 'pages');
    let y = BODY_TOP + 10; x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = C.g; x.font = `52px ${TFONT}`; x.fillText('خلاصہ — فن وار', W / 2, y + 56); y += 100;
    const SW = 900, R = W / 2 + SW / 2, all = [['فن', 420, 1], ['کتب', 160, 1], ['جلدیں', 160, hasV], ['صفحات', 160, hasG], ['قیمت', 160, hasP]], keep = all.map(c => !!c[2]);
    const sw = all.filter(c => c[2]).reduce((a, c) => a + c[1], 0), cols = all.filter(c => c[2]).map(c => [c[0], c[1] * SW / sw]);
    const pick = arr => arr.filter((_, i) => keep[i]);
    rr(x, R - SW, y, SW, 56, 10); x.fillStyle = C.gold; x.fill(); let cx = R; x.fillStyle = '#fff'; x.font = `28px ${TFONT}`;
    cols.forEach(c => { x.fillText(c[0], cx - c[1] / 2, y + 38); cx -= c[1]; }); y += 62;
    let tb = 0, tv = 0, tp = 0, tg = 0;
    secs.forEach((s, k) => {
      const v = s.list.reduce((a, b) => a + (+b.parts || 1), 0), p = s.list.reduce((a, b) => a + (+b.price || 0), 0), g = s.list.reduce((a, b) => a + (+b.pages || 0), 0); tb += s.list.length; tv += v; tp += p; tg += g;
      if (y > BODY_BOT - 140) return;
      if (k % 2) { x.fillStyle = C.alt; x.fillRect(R - SW, y, SW, 54); }
      cx = R; x.fillStyle = C.fg; x.font = `${FW}30px ${FONT}`;
      pick([s.cat, fmt(s.list.length), fmt(v), g ? fmt(g) : '—', p ? fmt(p) : '—']).forEach((t, i) => { x.fillText(fit(x, t, cols[i][1] - 16), cx - cols[i][1] / 2, y + 37); cx -= cols[i][1]; });
      y += 54;
    });
    y += 8; rr(x, R - SW, y, SW, 60, 12); x.fillStyle = C.g; x.fill(); cx = R; x.fillStyle = C.ht; x.font = `29px ${TFONT}`;
    pick(['کل', fmt(tb), fmt(tv), tg ? fmt(tg) : '—', tp ? fmt(tp) : '—']).forEach((t, i) => { x.fillText(t, cx - cols[i][1] / 2, y + 40); cx -= cols[i][1]; });
  }
  function paint(pg, n, total, head, cols) {
    cols = cols || makeCols(savedKeys());
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    frame(x, n, total, head); let alt = 0;
    pg.forEach(it => {
      if (it.t === 'summary') summary(x, it.secs, cols);
      else if (it.t === 'cat') { catBar(x, it.y, it.name, it.n, it.vols, cols); alt = 0; }
      else if (it.t === 'head') headRow(x, it.y, cols);
      else row(x, it.y, it.h, it.b, it.i, alt++ % 2, cols);
    });
    return cv;
  }

  // ---------- PDF (ہر صفحہ ایک JPEG) ----------
  function makePdf(jpgs) {
    const enc = new TextEncoder(), chunks = []; let len = 0; const offs = [];
    const push = d => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); len += b.length; };
    const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
    const PW = 595.28, PH = 841.89, n = jpgs.length;
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    const kids = []; for (let i = 0; i < n; i++) kids.push(`${3 + i * 3} 0 R`);
    obj(2, () => push(`<< /Type /Pages /Count ${n} /Kids [${kids.join(' ')}] >>`));
    jpgs.forEach((bytes, i) => {
      const p = 3 + i * 3, c = p + 1, im = p + 2;
      obj(p, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im${i} ${im} 0 R >> >> /Contents ${c} 0 R >>`));
      const cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im${i} Do Q`;
      obj(c, () => { push(`<< /Length ${cs.length} >>\nstream\n`); push(cs); push('\nendstream'); });
      obj(im, () => { push(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`); push(bytes); push('\nendstream'); });
    });
    const total = 3 + n * 3, xref = len;
    let xr = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let i = 1; i < total; i++) xr += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    push(xr); push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }
  const jpeg = cv => new Promise(res => cv.toBlob(b => b.arrayBuffer().then(a => res(new Uint8Array(a))), 'image/jpeg', 0.8));
  async function deliver(blob, name) {
    const file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: BN() + ' — فہرستِ کتب' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('PDF ڈاؤن لوڈ ہو گئی — اب واٹس ایپ میں بھیج دیں');
  }

  // ---------- پاپ اپ ----------
  let built = null;   // { blob, name, pages }
  function open(pre) {
    const { books, cats } = data();
    if (!books.length) { toast('ابھی کوئی کتاب درج نہیں'); return; }
    built = null; loadFonts();
    const wrap = document.createElement('div'); wrap.id = 'maCat169'; wrap.dir = 'rtl';
    const catOpts = cats.filter(c => books.some(b => b.cat === c.id)).map(c => `<option value="${c.id}">${esc(c.name)} (${books.filter(b => b.cat === c.id).length})</option>`).join('');
    wrap.innerHTML = `<div class="mc-box">
      <button type="button" class="mc-x" aria-label="بند کریں">✕</button>
      <h2>📄 PDF کتابچہ</h2><p class="mc-sub">A4 کتابچہ — جو خانے، رنگ، فونٹ اور کنارہ چنیں، نیچے پیش نظارے میں فوراً نظر آئے گا</p>
      <div class="mc-opts">
        <label class="mc-o"><input type="radio" name="mcK" value="all" checked><span>📚 پورا مکتبہ <small>${books.length} کتب · ${cats.filter(c => books.some(b => b.cat === c.id)).length} فنون</small></span></label>
        <label class="mc-o"><input type="radio" name="mcK" value="cat"><span>🗂️ ایک فن</span></label>
        <select id="mcCat" class="mc-sel" disabled>${catOpts}</select>
        <label class="mc-o"><input type="radio" name="mcK" value="book"><span>📖 ایک کتاب</span></label>
        <input id="mcBookQ" class="mc-sel" placeholder="🔍 کتاب کا نام لکھیں…" disabled>
        <select id="mcBook" class="mc-sel" size="1" disabled></select>
      </div>
      <div class="mc-fl">
        <div class="mc-flh"><b>✓ کتابچے میں کیا کیا چھپے؟</b><span><button type="button" data-mcall="1">سب چنیں</button><button type="button" data-mcall="0">سب ہٹائیں</button></span></div>
        <p class="mc-hint">جس خانے پر ✓ ہو گا وہی کالم چھپے گا، جس سے ✓ ہٹا دیں وہ نہیں چھپے گا۔ کالم دائیں سے بائیں اسی ترتیب سے آئیں گے۔</p>
        <div class="mc-cks">${FIELDS.map(f => `<label class="mc-ck"><input type="checkbox" value="${f.k}"${savedKeys().includes(f.k) ? ' checked' : ''}><span>${esc(f.t)}</span></label>`).join('')}</div>
        <label class="mc-ck mc-sum"><input type="checkbox" id="mcSum" checked><span>📊 پورے مکتبے میں پہلا صفحہ «خلاصہ — فن وار»</span></label>
      </div>
      <div class="mc-pv"><div class="mc-pvh"><b>👁️ پیش نظارہ — ایسا نظر آئے گا</b><button type="button" id="mcPvT">پورا صفحہ</button></div><canvas id="mcPv" width="1240" height="760"></canvas></div>
      <div class="mc-fl mc-ds">
        <div class="mc-flh"><b>🎨 کتابچے کا ڈیزائن</b><span><button type="button" id="mcRst">پہلے جیسا</button></span></div>
        <div class="mc-g"><b>رنگ</b><div class="mc-sw">${Object.keys(THEMES).map(k => `<button type="button" data-st="theme" data-v="${k}"><i style="background:linear-gradient(${THEMES[k].g2},${THEMES[k].g});border-color:${THEMES[k].gold}"></i>${THEMES[k].n}</button>`).join('')}</div></div>
        <div class="mc-g mc-col"><b>پس منظر</b><div class="mc-sw">${Object.keys(BGS).map(k => `<button type="button" data-st="bg" data-v="${k}"><i style="background:${BGS[k][1]}"></i>${BGS[k][0]}</button>`).join('')}</div></div>
        <div class="mc-g mc-col"><b>لکھائی کا رنگ</b><div class="mc-sw">${Object.keys(TXS).map(k => `<button type="button" data-st="tx" data-v="${k}"><i style="background:${TXS[k][1] || 'conic-gradient(#14463a,#16325c,#5c1a24,#14463a)'}"></i>${TXS[k][0]}</button>`).join('')}</div></div>
        <div class="mc-g"><b>فونٹ</b><div class="mc-sw">${Object.keys(FONTS).map(k => `<button type="button" data-st="font" data-v="${k}" class="mc-f-${k}">${FONTS[k]}</button>`).join('')}<button type="button" data-st="bold" data-v="1" class="mc-bold">موٹی لکھائی</button></div></div>
        <div class="mc-g"><b>کنارہ</b><div class="mc-sw">${Object.keys(BORDERS).map(k => `<button type="button" data-st="border" data-v="${k}"><i class="mc-bd-${k}"></i>${BORDERS[k]}</button>`).join('')}</div></div>
      </div>
      <button type="button" class="mc-go" id="mcGo">📄 کتابچہ بنائیں</button>
      <div id="mcOut"></div>
    </div>`;
    document.body.appendChild(wrap); document.body.classList.add('noscroll');
    const close = () => { wrap.remove(); document.body.classList.remove('noscroll'); };
    wrap.querySelector('.mc-x').onclick = close; wrap.onclick = e => { if (e.target === wrap) close(); };
    const fillBooks = q => {
      q = String(q || '').trim(); const s = wrap.querySelector('#mcBook');
      const l = books.filter(b => !q || String(b.name).includes(q) || String(b.author || '').includes(q)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ur')).slice(0, 400);
      s.innerHTML = l.map(b => `<option value="${b.id}">${esc(b.name)}${b.author ? ' — ' + esc(b.author) : ''}</option>`).join('') || '<option value="">کوئی کتاب نہیں ملی</option>';
    };
    fillBooks('');
    const kind = () => wrap.querySelector('input[name=mcK]:checked').value;
    const sync = () => { const k = kind(); wrap.querySelector('#mcCat').disabled = k !== 'cat'; wrap.querySelector('#mcBook').disabled = wrap.querySelector('#mcBookQ').disabled = k !== 'book'; wrap.querySelector('#mcOut').innerHTML = ''; built = null; };
    wrap.querySelectorAll('input[name=mcK]').forEach(r => r.onchange = sync);
    const keys = () => [...wrap.querySelectorAll('.mc-cks input:checked')].map(i => i.value);
    const ckSync = () => { const ks = keys(); if (ks.length) saveKeys(ks); wrap.querySelectorAll('.mc-ck').forEach(l => l.classList.toggle('on', l.querySelector('input').checked)); wrap.querySelector('#mcOut').innerHTML = ''; built = null; };
    wrap.querySelectorAll('.mc-cks input,#mcSum').forEach(i => i.onchange = ckSync);
    wrap.querySelectorAll('[data-mcall]').forEach(bt => bt.onclick = () => { const on = bt.dataset.mcall === '1'; wrap.querySelectorAll('.mc-cks input').forEach(i => { i.checked = on; }); ckSync(); });
    ckSync();
    wrap.querySelector('#mcBookQ').oninput = e => { fillBooks(e.target.value); pv(); };
    // ---- ڈیزائن + پیش نظارہ ----
    let st = setStyle(loadSt()), full = false, pvT = 0;
    const curScope = () => { const k = kind(), id = k === 'cat' ? wrap.querySelector('#mcCat').value : k === 'book' ? wrap.querySelector('#mcBook').value : ''; return k !== 'all' && !id ? { kind: 'all' } : { kind: k, id }; };
    const drawPv = () => {
      setStyle(st); const ks = keys(), cols = makeCols(ks.length ? ks : ['name']), sc = curScope();
      const pages = plan(sc, cols, { summary: false }), pg = pages[0] || [];
      const page = paint(pg, 1, Math.max(1, pages.length), title(sc), cols), cv = wrap.querySelector('#mcPv');
      const hh = full ? H : 760; cv.height = hh; cv.getContext('2d').drawImage(page, 0, 0, W, hh, 0, 0, W, hh);
    };
    const pv = () => { clearTimeout(pvT); pvT = setTimeout(() => { try { drawPv(); } catch (e) { console.warn(e); } }, 120); };
    const stUi = () => {
      wrap.querySelectorAll('[data-st]').forEach(b => { const k = b.dataset.st; b.classList.toggle('on', k === 'bold' ? !!st.bold : st[k] === b.dataset.v); });
      wrap.querySelectorAll('.mc-col').forEach(g => g.classList.toggle('dim', st.theme === 'bw'));
    };
    wrap.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
      const k = b.dataset.st; if (k === 'bold') st.bold = !st.bold; else { if (st.theme === 'bw' && (k === 'bg' || k === 'tx')) { toast('کالا سفید میں پس منظر سفید اور لکھائی کالی رہتی ہے'); return; } st[k] = b.dataset.v; }
      saveSt(st); stUi(); pv(); wrap.querySelector('#mcOut').innerHTML = ''; built = null;
    });
    wrap.querySelector('#mcRst').onclick = () => { st = Object.assign({}, ST0); saveSt(st); stUi(); pv(); };
    wrap.querySelector('#mcPvT').onclick = e => { full = !full; e.target.textContent = full ? 'صرف اوپر کا حصہ' : 'پورا صفحہ'; pv(); };
    wrap.querySelector('#mcPv').onclick = () => wrap.querySelector('#mcPvT').click();
    ['#mcCat', '#mcBook', '#mcSum'].forEach(q => wrap.querySelector(q).addEventListener('change', pv));
    wrap.querySelectorAll('input[name=mcK],.mc-cks input').forEach(i => i.addEventListener('change', pv));
    wrap.querySelectorAll('[data-mcall]').forEach(b => b.addEventListener('click', pv));
    stUi(); pv(); loadFonts().then(pv); loadLogo().then(pv);
    if (pre && pre.cat) { wrap.querySelector('input[value=cat]').checked = true; wrap.querySelector('#mcCat').value = pre.cat; sync(); }
    wrap.querySelector('#mcGo').onclick = async () => {
      const k = kind(), scope = { kind: k, id: k === 'cat' ? wrap.querySelector('#mcCat').value : k === 'book' ? wrap.querySelector('#mcBook').value : '' };
      if (k !== 'all' && !scope.id) { toast(k === 'cat' ? 'فن چنیں' : 'کتاب چنیں'); return; }
      if (!keys().length) { toast('کم از کم ایک خانہ ✓ کریں'); return; }
      const cols = makeCols(keys()); setStyle(st);
      const out = wrap.querySelector('#mcOut'), go = wrap.querySelector('#mcGo'); go.disabled = true;
      try {
        out.innerHTML = '<p class="mc-pt">⏳ نوری نستعلیق فونٹ تیار ہو رہا ہے…</p>';
        await Promise.race([loadFonts(), new Promise(r => setTimeout(r, 25000))]);
        await Promise.race([loadLogo(), new Promise(r => setTimeout(r, 4000))]);
        const head = title(scope), pages = plan(scope, cols, { summary: wrap.querySelector('#mcSum').checked }), jpgs = [], thumbs = [];
        for (let i = 0; i < pages.length; i++) {
          out.innerHTML = `<div class="mc-prog"><i style="width:${Math.round(i / pages.length * 100)}%"></i></div><p class="mc-pt">⏳ صفحہ ${i + 1} / ${pages.length} بن رہا ہے…</p>`;
          const cv = paint(pages[i], i + 1, pages.length, head, cols);
          if (i < 3) thumbs.push(cv.toDataURL('image/jpeg', 0.6));
          jpgs.push(await jpeg(cv));
          if (i % 4 === 3) await new Promise(r => setTimeout(r, 0));
        }
        const blob = makePdf(jpgs), nm = (BN() + ' ' + (k === 'all' ? 'فہرست کتب' : head) + (st.theme === 'bw' ? ' کالا سفید' : '')).replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80) + '.pdf';
        built = { blob, name: nm };
        out.innerHTML = `<p class="mc-pt">✅ ${pages.length} صفحات تیار (${(blob.size / 1048576).toFixed(1)} MB)</p>
          <div class="mc-thumbs">${thumbs.map((u, i) => `<img src="${u}" alt="صفحہ ${i + 1}">`).join('')}</div>
          <button type="button" class="mc-go" id="mcSend">📤 PDF بھیجیں / محفوظ کریں</button>`;
        out.querySelector('#mcSend').onclick = () => deliver(built.blob, built.name);
      } catch (e) { console.warn(e); out.innerHTML = '<p class="mc-pt">⚠️ کتابچہ نہیں بن سکا — دوبارہ کوشش کریں</p>'; }
      go.disabled = false;
    };
  }
  window.MA_CATALOG = { open, _plan: plan, _paint: paint, _title: title, _cols: makeCols, _fonts: loadFonts, _style: setStyle, FIELDS };
  try { setTimeout(() => { if (document.querySelector('.ma-cat-btn')) loadFonts(); }, 6000); } catch (e) {}

  // ---------- انداز ----------
  const st = document.createElement('style'); st.id = 'maCat169css';
  st.textContent = `#maCat169{position:fixed;inset:0;z-index:9000;background:rgba(10,30,24,.55);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:14px}
#maCat169 .mc-box{position:relative;background:#fffdf6;border:3px solid #c8962f;border-radius:22px;width:100%;max-width:520px;padding:18px 16px 16px;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:"Digits","MACatN","JNN",serif}
#maCat169 h2{margin:0;color:#14463a;font-size:30px;text-align:center;font-family:"Digits","MACatK","MACatN","JNN",serif}
#maCat169 .mc-sub{margin:2px 0 12px;text-align:center;color:#7d7262;font-size:16px;line-height:1.9}
#maCat169 .mc-x{position:absolute;top:10px;left:12px;width:38px;height:38px;border-radius:50%;border:0;background:#f1e6c8;font-size:18px;cursor:pointer}
#maCat169 .mc-opts{display:flex;flex-direction:column;gap:8px}
#maCat169 .mc-o{display:flex;align-items:center;gap:10px;background:#fff;border:1.5px solid #e4d6b0;border-radius:14px;padding:6px 12px;font-size:20px;color:#14463a;cursor:pointer}
#maCat169 .mc-o small{color:#7d7262;font-size:14px;margin-right:6px}
#maCat169 .mc-o input{width:20px;height:20px;accent-color:#1f6a54}
#maCat169 .mc-sel{width:100%;box-sizing:border-box;border:1.5px solid #e4d6b0;border-radius:12px;padding:8px 10px;font:inherit;font-size:17px;background:#fff;margin-right:0}
#maCat169 .mc-sel:disabled{opacity:.45}
#maCat169 .mc-go{display:block;width:100%;margin-top:12px;border:0;border-radius:14px;padding:12px;background:linear-gradient(#1f6a54,#14463a);color:#ffe9a8;font:inherit;font-size:22px;cursor:pointer}
#maCat169 .mc-go:disabled{opacity:.6}
#maCat169 .mc-prog{height:10px;border-radius:6px;background:#efe5c8;margin-top:14px;overflow:hidden}#maCat169 .mc-prog i{display:block;height:100%;background:#1f6a54}
#maCat169 .mc-pt{text-align:center;color:#14463a;font-size:18px;margin:8px 0 4px}
#maCat169 .mc-thumbs{display:flex;gap:8px;overflow-x:auto;padding:6px 0}#maCat169 .mc-thumbs img{height:220px;border-radius:8px;box-shadow:0 3px 10px rgba(0,0,0,.2)}
#maCat169 .mc-fl{margin-top:12px;background:#fff;border:1.5px solid #c8962f;border-radius:16px;padding:10px 10px 8px}
#maCat169 .mc-flh{display:flex;align-items:center;justify-content:space-between;gap:6px;color:#14463a;font-size:19px}
#maCat169 .mc-flh button{border:1px solid #c8962f;background:#fff8e6;color:#14463a;border-radius:10px;padding:2px 9px;font:inherit;font-size:14px;margin-right:4px;cursor:pointer}
#maCat169 .mc-hint{margin:4px 0 8px;color:#7d7262;font-size:14px;line-height:1.9}
#maCat169 .mc-cks{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}
#maCat169 .mc-ck{display:flex;align-items:center;gap:6px;border:1.5px solid #e4d6b0;border-radius:12px;padding:4px 8px;font-size:17px;color:#7d7262;cursor:pointer;background:#fffdf6}
#maCat169 .mc-ck.on{border-color:#1f6a54;background:#e9f5ef;color:#14463a}
#maCat169 .mc-ck input{width:18px;height:18px;accent-color:#1f6a54;flex:none}
#maCat169 .mc-sum{margin-top:8px;font-size:15px}
#maCat169 .mc-pv{position:sticky;top:-14px;z-index:2;margin-top:12px;background:#fffdf6;border:1.5px solid #c8962f;border-radius:14px;padding:6px;box-shadow:0 6px 14px rgba(0,0,0,.12)}
#maCat169 .mc-pvh{display:flex;align-items:center;justify-content:space-between;color:#14463a;font-size:16px;padding:0 4px 4px}
#maCat169 .mc-pvh button{border:1px solid #c8962f;background:#fff8e6;color:#14463a;border-radius:10px;padding:1px 9px;font:inherit;font-size:13px;cursor:pointer}
#maCat169 #mcPv{display:block;width:100%;height:auto;max-height:62vh;object-fit:contain;border-radius:8px;cursor:zoom-in;background:#fff}
#maCat169 .mc-g{margin-top:8px}#maCat169 .mc-g>b{display:block;color:#14463a;font-size:16px;margin-bottom:3px}
#maCat169 .mc-g.dim{opacity:.4}
#maCat169 .mc-sw{display:flex;flex-wrap:wrap;gap:6px}
#maCat169 .mc-sw button{display:flex;align-items:center;gap:6px;border:1.5px solid #e4d6b0;background:#fff;color:#2b2620;border-radius:12px;padding:3px 9px;font:inherit;font-size:15px;cursor:pointer}
#maCat169 .mc-sw button.on{border-color:#1f6a54;background:#e9f5ef;box-shadow:0 0 0 2px #1f6a54 inset;color:#14463a}
#maCat169 .mc-sw i{width:20px;height:20px;border-radius:50%;border:2px solid #c9bfa6;flex:none}
#maCat169 .mc-sw i.mc-bd-round{border-radius:6px;border:3px solid #c8962f;background:#fff}
#maCat169 .mc-sw i.mc-bd-square{border-radius:0;border:3px solid #c8962f;background:#fff}
#maCat169 .mc-sw i.mc-bd-dotted{border-radius:6px;border:3px dotted #c8962f;background:#fff}
#maCat169 .mc-f-kasheeda{font-family:"MACatK","JNNK",serif !important}
#maCat169 .mc-bold{font-weight:700}
.ma-cat-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:calc(100% - 24px);max-width:520px;margin:10px auto;border:2px solid #c8962f;border-radius:16px;padding:10px 14px;background:linear-gradient(#1f6a54,#14463a);color:#ffe9a8;font-family:"JNN","Jameel Noori Nastaleeq",serif;font-size:22px;cursor:pointer;box-shadow:0 4px 14px rgba(20,70,58,.25)}`;
  document.head.appendChild(st);
})();
