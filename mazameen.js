/* میرا مکتبہ — میرے مضامین (MA#188، مالک کا حکم 24 دسمبر 2026)
   اپنے لکھے ہوئے مضامین: یہیں لکھیں یا کہیں سے کاپی کر کے پیسٹ کریں، ساتھ لنک، ہر مضمون ایک موضوع میں؛
   سب یا چنے ہوئے مضامین ایک کتاب (سرورق + فہرست + صفحہ نمبر) کی شکل میں PDF یا Word میں۔
   ڈیٹا: db.articles [{id, title, body, tp, links, ts, upd}] اور db.artTopics [{id, name}]؛ لمبا متن IndexedDB میں (app.js — artPut)۔ */
(() => {
  'use strict';
  const H = () => window.MA_APP;
  const K = () => window.MA_SHARE_UI && window.MA_SHARE_UI.kit;
  const $ = (r, s) => r.querySelector(s);
  const esc = s => H().esc(s);
  const num = n => H().num(n);
  const toast = m => H().toast(m);
  const arts = () => { const d = H().db(); d.articles = d.articles || []; return d.articles; };
  const tops = () => { const d = H().db(); d.artTopics = d.artTopics || []; return d.artTopics; };
  const topOf = a => tops().find(t => t.id === a.tp);
  const lost = a => /^idb:art_/.test(a.body || '');   // متن اس فون میں نہیں ملا
  const bodyOf = a => lost(a) ? '' : (a.body || '');
  const inTp = (a, tp) => !tp || (tp === '-' ? !topOf(a) : a.tp === tp);
  const words = s => (String(s || '').match(/\S+/g) || []).length;
  const day = ts => { const d = new Date(ts || Date.now()), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const newest = (x, y) => (y.ts || 0) - (x.ts || 0);
  const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lsSet = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const DKEY = 'maktaba-aziz-mz-draft-', AKEY = 'maktaba-aziz-mz-author';
  let curTp = '', q = '';

  const css = document.createElement('style');
  css.textContent = `
  .mz-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
  .mz-chips button{border:1.5px solid #8a5f16;background:#fff8e6;color:#6b4a1a;border-radius:99px;padding:0 12px;font:inherit;font-size:16px;line-height:2.1;cursor:pointer}
  .mz-chips button.on{background:#14463a;border-color:#14463a;color:#f1d27a}
  .mz-chips button.new{border-style:dashed;background:none}
  .mz-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}
  .mz-acts .btn{justify-content:center;font-size:17px;padding:0 8px;text-decoration:none}
  .mz-acts .wide{grid-column:1 / -1;font-size:20px;min-height:52px}
  .mz-list{display:grid;gap:8px}
  .mz-a{display:grid;grid-template-columns:36px minmax(0,1fr);gap:10px;align-items:center;text-decoration:none;color:var(--fg);background:#fffdf6;border:1.5px solid var(--gilt);border-radius:14px;padding:8px 12px;box-shadow:0 3px 0 #e4d6b0}
  .mz-a i{font-style:normal;font-size:26px;line-height:1}
  .mz-a b{font-weight:400;font-size:19px;line-height:1.8;color:#14463a;display:block;overflow-wrap:anywhere}
  .mz-a small{color:var(--muted);font-size:13.5px;line-height:1.8;display:block}
  .mz-f{display:grid;gap:12px}
  .mz-f label,.mz-lb{display:grid;gap:4px;font-size:16px;color:var(--muted)}
  .mz-f input,.mz-f textarea{width:100%;box-sizing:border-box;font:inherit;font-size:18px;line-height:2;color:var(--fg);background:#fff;border:1.5px solid var(--gilt);border-radius:12px;padding:6px 12px}
  .mz-f textarea{min-height:46vh;resize:vertical;line-height:2.2}
  .mz-f input.u{direction:ltr;text-align:left;font-family:Arial,sans-serif;font-size:15px}
  .mz-lk{display:grid;grid-template-columns:minmax(0,1fr) 36px;gap:6px;align-items:center;border:1px dashed var(--gilt);border-radius:12px;padding:6px}
  .mz-lk div{display:grid;gap:6px}
  .mz-lk button{border:0;background:none;color:var(--danger);font-size:20px;cursor:pointer;height:44px}
  .mz-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
  .mz-hint{font-size:14px;color:var(--muted);text-align:center;margin:0;line-height:1.9}
  .mz-t{font-family:var(--f-title);font-weight:400;font-size:28px;line-height:2;color:var(--accent);text-align:center;margin:0;overflow-wrap:anywhere}
  .mz-body{white-space:pre-wrap;overflow-wrap:anywhere;font-size:20px;line-height:2.3;background:#fffdf6;border:1.5px solid var(--gilt);border-radius:14px;padding:12px 14px;margin:8px 0 10px;user-select:text;-webkit-user-select:text}
  .mz-ln{display:grid;gap:6px;margin:0 0 10px}
  .mz-ln a,.mz-ln span{display:block;background:#e9f4ee;border:1px solid #1f6a54;border-radius:12px;padding:6px 12px;color:#14463a;font-size:16px;overflow-wrap:anywhere}
  .mz-ln small{display:block;direction:ltr;text-align:left;font-family:Arial,sans-serif;font-size:12.5px;color:var(--muted)}
  .mz-err{color:var(--danger);text-align:center;margin:0;font-size:16px}
  .mz-err:empty{display:none}
  .mz-pick{display:grid;gap:6px;max-height:38vh;overflow:auto}
  .mz-pick label{display:grid;grid-template-columns:26px minmax(0,1fr);gap:8px;align-items:center;border:1px solid #eadfc4;border-radius:10px;padding:4px 8px;background:#fff;font-size:16px;line-height:1.9;color:var(--fg)}
  .mz-pick label.g{background:#f3ead2;border-color:#c8962f;color:#14463a}
  .mz-pick input{width:20px;height:20px;accent-color:#14463a}
  `;
  document.head.appendChild(css);

  // ---------- موضوع ----------
  function newTopic(old) {
    const name = (prompt(old ? 'موضوع کا نیا نام' : 'نئے موضوع کا نام لکھیں\nمثلاً: سیرت، ختمِ نبوت، اصلاحِ معاشرہ', old ? old.name : '') || '').trim().replace(/\s+/g, ' ');
    if (!name) return null;
    const dup = tops().find(t => t.name === name && t !== old);
    if (dup) { if (old) toast('اس نام کا موضوع پہلے سے موجود ہے'); return dup; }
    if (old) old.name = name; else { old = { id: H().newId(), name, ts: Date.now() }; tops().push(old); }
    H().save(); return old;
  }

  // ---------- راستے: #/mazameen | /new | /e/<id> | /v/<id> ----------
  function route() {
    const p = location.hash.split('/'), a = p[3] && arts().find(x => x.id === decodeURIComponent(p[3]));
    if (p[2] === 'new') form(null); else if (p[2] === 'e' && a) form(a); else if (p[2] === 'v' && a) read(a); else list();
  }
  const go = h => { if (location.hash === h) route(); else location.hash = h; };

  // ---------- فہرست ----------
  function list() {
    const view = H().view;
    if (curTp && curTp !== '-' && !tops().some(t => t.id === curTp)) curTp = '';
    const all = arts(), t = tops().find(x => x.id === curTp), none = all.filter(a => !topOf(a)).length;
    view.innerHTML = `
      <section class="panel">
        <div class="panel-h"><a class="back" href="#/">→ مکتبہ</a><h2>✍️ میرے مضامین</h2></div>
        <div class="panel-b" id="mz">
          <div class="mz-acts">
            <button class="btn wide" type="button" data-a="new">＋ نیا مضمون لکھیں / پیسٹ کریں</button>
            <button class="btn ghost" style="grid-column:1 / -1" type="button" data-a="book" ${all.length ? '' : 'disabled'}>📕 مضامین کی کتاب بنائیں (PDF / Word)</button>
          </div>
          <span class="mz-lb">📁 موضوع</span>
          <div class="mz-chips">
            <button type="button" data-tp="" class="${curTp ? '' : 'on'}">سب (${num(all.length)})</button>
            ${tops().map(x => `<button type="button" data-tp="${x.id}" class="${curTp === x.id ? 'on' : ''}">${esc(x.name)} (${num(all.filter(a => a.tp === x.id).length)})</button>`).join('')}
            ${none && tops().length ? `<button type="button" data-tp="-" class="${curTp === '-' ? 'on' : ''}">بغیر موضوع (${num(none)})</button>` : ''}
            <button type="button" class="new" data-a="tnew">＋ نیا موضوع</button>
          </div>
          ${t ? `<div class="mz-acts"><button class="btn ghost small" type="button" data-a="tren">✏️ موضوع کا نام بدلیں</button><button class="btn ghost small" type="button" data-a="tdel">🗑️ موضوع حذف</button></div>` : ''}
          ${all.length ? `<input class="search" id="mzQ" type="search" placeholder="مضمون میں تلاش کریں…" autocomplete="off" value="${esc(q)}">` : ''}
          <div class="mz-list" id="mzL"></div>
        </div>
      </section>`;
    const rows = () => {
      const w = H().norm(q).split(' ').filter(Boolean);
      const L = all.filter(a => inTp(a, curTp)).filter(a => { if (!w.length) return true; const h = H().norm(a.title + ' ' + bodyOf(a)); return w.every(x => h.includes(x)); }).sort(newest);
      $(view, '#mzL').innerHTML = L.map(rowHtml).join('') || `<div class="nt-empty"><b>${q ? 'کوئی مضمون نہیں ملا' : 'یہاں ابھی کوئی مضمون نہیں'}</b>${q ? 'کوئی اور لفظ لکھ کر دیکھیں۔' : '«نیا مضمون» دبائیں — خود لکھیں یا کہیں سے کاپی کر کے پیسٹ کریں۔'}</div>`;
    };
    rows();
    $(view, '#mzQ')?.addEventListener('input', e => { q = e.target.value; rows(); });
    $(view, '#mz').addEventListener('click', e => {
      const c = e.target.closest('[data-tp]'), a = e.target.closest('[data-a]')?.dataset.a;
      if (c) { curTp = c.dataset.tp; list(); }
      else if (a === 'new') location.hash = '#/mazameen/new';
      else if (a === 'book') bookSheet();
      else if (a === 'tnew') { const x = newTopic(); if (x) { curTp = x.id; list(); } }
      else if (a === 'tren' && t) { newTopic(t); list(); }
      else if (a === 'tdel' && t) {
        if (!confirm(`«${t.name}» موضوع حذف کریں؟\nاس کے مضامین محفوظ رہیں گے، صرف موضوع ہٹے گا۔`)) return;
        H().db().artTopics = tops().filter(x => x !== t); arts().forEach(x => { if (x.tp === t.id) x.tp = ''; });
        H().save(); curTp = ''; list(); toast('موضوع حذف ہو گیا');
      }
    });
  }
  const rowHtml = a => `<a class="mz-a" href="#/mazameen/v/${a.id}"><i>📝</i><span><b>${esc(a.title)}</b><small>${[topOf(a) ? '📁 ' + esc(topOf(a).name) : '', day(a.ts), `${num(words(bodyOf(a)))} الفاظ`, (a.links || []).length ? `🔗 ${num(a.links.length)}` : ''].filter(Boolean).join(' · ')}</small></span></a>`;

  // ---------- لکھنا / ترمیم ----------
  function form(a) {
    const view = H().view, dk = DKEY + (a ? a.id : 'new'), back = a ? '#/mazameen/v/' + a.id : '#/mazameen';
    if (a && lost(a)) { read(a); return; }
    let d = null; try { d = JSON.parse(lsGet(dk) || 'null'); } catch (e) {}
    const restored = !!(d && typeof d === 'object');
    const s = restored ? d : { title: a ? a.title : '', body: a ? bodyOf(a) : '', tp: a ? a.tp || '' : (curTp === '-' ? '' : curTp), links: a ? (a.links || []) : [] };
    let tp = tops().some(t => t.id === s.tp) ? s.tp : '', links = (Array.isArray(s.links) ? s.links : []).map(l => ({ t: l.t || '', u: l.u || '' }));
    let busy = false;
    view.innerHTML = `
      <section class="panel">
        <div class="panel-h"><a class="back" href="${back}">→ واپس</a><h2>${a ? '✏️ مضمون میں ترمیم' : '✍️ نیا مضمون'}</h2></div>
        <div class="panel-b"><form class="mz-f" id="mzF" novalidate>
          ${restored ? '<div class="mz-bar"><p class="mz-hint">📝 آپ کی ادھوری تحریر واپس آ گئی</p><button type="button" class="btn ghost small" data-a="drop">ادھوری تحریر ہٹائیں</button></div>' : ''}
          <div><span class="mz-lb">📁 موضوع چنیں</span><div class="mz-chips" id="mzT" style="margin:4px 0 0"></div></div>
          <label>مضمون کا عنوان<input id="mzTi" autocomplete="off" value="${esc(s.title)}"></label>
          <div class="mz-lb"><div class="mz-bar"><label for="mzB">مضمون</label><button type="button" class="btn ghost small" data-a="paste">📋 پیسٹ کریں</button></div>
            <textarea id="mzB" placeholder="یہاں لکھیں، یا کہیں سے کاپی کر کے پیسٹ کریں">${esc(s.body)}</textarea><small id="mzC"></small></div>
          <div class="mz-lb"><span>🔗 لنک <small>(اختیاری)</small></span><div id="mzK" style="display:grid;gap:6px"></div>
            <button type="button" class="btn ghost small" data-a="link" style="justify-self:start">＋ لنک لگائیں</button></div>
          <p class="mz-err" id="mzE" role="alert"></p>
          <button class="btn save" type="submit" id="mzS">💾 محفوظ کریں</button>
        </form></div>
      </section>`;
    const F = $(view, '#mzF'), ti = $(F, '#mzTi'), bo = $(F, '#mzB'), err = $(F, '#mzE');
    const drawT = () => { $(F, '#mzT').innerHTML = tops().map(t => `<button type="button" data-tp="${t.id}" class="${tp === t.id ? 'on' : ''}">${tp === t.id ? '✓ ' : ''}${esc(t.name)}</button>`).join('') + '<button type="button" class="new" data-tp="+">＋ نیا موضوع</button>'; };
    const drawK = () => { $(F, '#mzK').innerHTML = links.map((l, i) => `<div class="mz-lk"><div><input data-lt="${i}" autocomplete="off" placeholder="کس چیز کا لنک ہے؟ (اختیاری)" aria-label="لنک کا نام" value="${esc(l.t)}"><input class="u" data-lu="${i}" inputmode="url" autocomplete="off" placeholder="https://" aria-label="لنک" value="${esc(l.u)}"></div><button type="button" data-lx="${i}" aria-label="لنک ہٹائیں">✕</button></div>`).join(''); };
    const count = () => { $(F, '#mzC').textContent = `${num(words(bo.value))} الفاظ`; };
    let tm = 0, done = false;
    const draftNow = () => { clearTimeout(tm); if (done) return; lsSet(dk, (ti.value.trim() || bo.value.trim() || links.some(l => l.u.trim())) ? JSON.stringify({ title: ti.value, body: bo.value, tp, links }) : ''); };
    const touch = () => { clearTimeout(tm); tm = setTimeout(draftNow, 500); };
    drawT(); drawK(); count();
    // ادھوری تحریر: صفحہ چھوڑیں یا ایپ بند ہو تو بھی ضائع نہ ہو
    const leave = () => { if (tm) draftNow(); if (!document.body.contains(F)) off(); };
    const off = () => { document.removeEventListener('visibilitychange', leave); window.removeEventListener('hashchange', leave); window.removeEventListener('pagehide', leave); };
    document.addEventListener('visibilitychange', leave); window.addEventListener('hashchange', leave); window.addEventListener('pagehide', leave);
    F.addEventListener('input', e => {
      const x = e.target.dataset;
      if (x.lt !== undefined) links[+x.lt].t = e.target.value;
      if (x.lu !== undefined) links[+x.lu].u = e.target.value;
      if (e.target === bo) count();
      touch();
    });
    F.addEventListener('click', async e => {
      const t = e.target.closest('[data-tp]'), x = e.target.closest('[data-lx]'), k = e.target.closest('[data-a]')?.dataset.a;
      if (t) { if (t.dataset.tp === '+') { const n = newTopic(); if (n) tp = n.id; } else tp = tp === t.dataset.tp ? '' : t.dataset.tp; drawT(); touch(); }
      else if (x) { links.splice(+x.dataset.lx, 1); drawK(); touch(); }
      else if (k === 'link') { links.push({ t: '', u: '' }); drawK(); $(F, `[data-lu="${links.length - 1}"]`).focus(); }
      else if (k === 'drop') { if (!confirm('ادھوری تحریر ہٹا دیں؟')) return; done = true; clearTimeout(tm); off(); lsSet(dk, ''); route(); }
      else if (k === 'paste') {
        let s2 = ''; try { s2 = await navigator.clipboard.readText(); } catch (_) {}
        if (!s2) { bo.focus(); toast('خانے کو دبا کر رکھیں، پھر Paste دبائیں'); return; }
        const p = bo.selectionStart ?? bo.value.length, p2 = bo.selectionEnd ?? p;
        bo.setRangeText(s2.replace(/\r\n?/g, '\n'), p, p2, 'end'); count(); touch();
      }
    });
    F.addEventListener('submit', async e => {
      e.preventDefault(); if (busy) return;
      const body = bo.value.replace(/\r\n?/g, '\n').trim();
      if (!body) { err.textContent = 'مضمون لکھیں یا پیسٹ کریں'; bo.focus(); return; }
      let title = ti.value.trim();
      if (!title) { title = body.split('\n')[0].trim(); if (title.length > 60) title = title.slice(0, 60).replace(/\s+\S*$/, '') + '…'; }   // عنوان خالی: پہلی سطر
      const L = links.map(l => ({ t: l.t.trim(), u: fixUrl(l.u) })).filter(l => l.u);
      busy = true; $(F, '#mzS').disabled = true;
      const now = Date.now(), o = a || { id: H().newId(), ts: now };
      Object.assign(o, { title, body, tp, links: L, upd: now });
      if (!a) arts().push(o);
      await H().artPut(o);
      const ok = H().save();
      if (ok === false) { if (!a) { a = o; } busy = false; $(F, '#mzS').disabled = false; err.textContent = 'محفوظ نہیں ہو سکا — فون میں جگہ دیکھیں، تحریر یہیں موجود ہے'; return; }
      done = true; clearTimeout(tm); off(); lsSet(dk, '');
      toast(topOf(o) ? `«${topOf(o).name}» میں محفوظ ہو گیا` : 'مضمون محفوظ ہو گیا');
      location.replace('#/mazameen/v/' + o.id);
    });
  }
  const fixUrl = u => { u = String(u || '').trim(); return !u || /^https?:\/\//i.test(u) ? u : /^[\w-]+(\.[\w-]+)+([/?#:]\S*)?$/.test(u) ? 'https://' + u : u; };
  const isUrl = u => /^https?:\/\/\S+$/i.test(u);

  // ---------- پڑھنا ----------
  function read(a) {
    const view = H().view, t = topOf(a), miss = lost(a);
    const body = esc(bodyOf(a)).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer" dir="ltr">${u}</a>`);
    view.innerHTML = `
      <section class="panel">
        <div class="panel-h"><a class="back" href="#/mazameen">→ میرے مضامین</a><span class="crumb">${t ? '📁 ' + esc(t.name) : 'بغیر موضوع'}</span></div>
        <div class="panel-b" id="mzV">
          <h2 class="mz-t">${esc(a.title)}</h2>
          <p class="mz-hint">${day(a.ts)} · ${num(words(bodyOf(a)))} الفاظ</p>
          ${miss ? '<p class="mz-err">اس مضمون کا متن اس فون میں نہیں ملا — بیک اپ یا گوگل ڈرائیو سے واپس لائیں</p>' : `<div class="mz-body">${body}</div>`}
          ${(a.links || []).length ? `<div class="mz-ln">${a.links.map(l => isUrl(l.u) ? `<a href="${esc(l.u)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(l.t || 'لنک کھولیں')}<small>${esc(l.u)}</small></a>` : `<span>🔗 ${esc([l.t, l.u].filter(Boolean).join(' — '))}</span>`).join('')}</div>` : ''}
          <div class="mz-acts">
            ${miss ? '' : `<button class="btn" type="button" data-a="wa">📤 واٹس ایپ / شیئر</button>
            <button class="btn" type="button" data-a="pdf">📄 PDF</button>
            <button class="btn ghost" type="button" data-a="copy">📋 کاپی</button>
            <button class="btn ghost" type="button" data-a="edit">✏️ ترمیم</button>`}
            <button class="btn ghost" style="grid-column:1 / -1;color:var(--danger)" type="button" data-a="del">🗑️ مضمون حذف کریں</button>
          </div>
        </div>
      </section>`;
    $(view, '#mzV').addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a;
      if (k === 'edit') location.hash = '#/mazameen/e/' + a.id;
      else if (k === 'copy') toast(await K().copyText(plain(a)) ? 'کاپی ہو گیا' : 'کاپی نہیں ہو سکا');
      else if (k === 'wa') {
        const x = plain(a);
        if (navigator.share) { try { await navigator.share({ text: x }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
        if (x.length <= 3500) location.href = 'https://wa.me/?text=' + encodeURIComponent(x);
        else toast(await K().copyText(x) ? 'کاپی ہو گیا — واٹس ایپ میں پیسٹ کریں' : 'شیئر نہیں ہو سکا');
      }
      else if (k === 'pdf') make(b, () => pdf([a], null), a.title, 'pdf');
      else if (k === 'del') {
        if (!confirm(`«${a.title}» حذف کریں؟\nیہ مضمون واپس نہیں آئے گا۔`)) return;
        H().db().articles = arts().filter(x => x !== a); H().save(); H().artDel(a.id); lsSet(DKEY + a.id, '');
        toast('مضمون حذف ہو گیا'); location.replace('#/mazameen');
      }
    });
  }
  const linkTxt = l => [l.t, l.u].filter(Boolean).join(': ');
  const plain = a => `*${a.title}*\n\n${bodyOf(a)}${(a.links || []).length ? '\n\n' + a.links.map(l => '🔗 ' + linkTxt(l)).join('\n') : ''}`;

  // ---------- کتاب ----------
  const groups = L => { const G = tops().map(t => ({ t, L: L.filter(a => a.tp === t.id) })); G.push({ t: null, L: L.filter(a => !topOf(a)) }); return G.filter(g => g.L.length).map(g => ({ t: g.t, L: g.L.sort((x, y) => (x.ts || 0) - (y.ts || 0)) })); };
  function bookSheet() {
    const G = groups(arts().filter(a => !lost(a)));
    const sel = new Set(G.flatMap(g => g.L).filter(a => inTp(a, curTp)).map(a => a.id));
    const t = tops().find(x => x.id === curTp);
    const { wrap } = H().openSheet('📕 مضامین کی کتاب', `
      <div class="sheet-b mz-f">
        <label>کتاب کا نام<input id="mbN" autocomplete="off" value="${esc(t ? t.name : 'میرے مضامین')}"></label>
        <label>لکھنے والے کا نام <small>(اختیاری)</small><input id="mbA" autocomplete="off" value="${esc(lsGet(AKEY))}"></label>
        <div class="mz-lb"><span>کون سے مضامین؟ <b id="mbC"></b></span><div class="mz-pick" id="mbP"></div></div>
        <p class="mz-err" id="mbE" role="alert"></p>
        <div class="mz-acts" style="margin:0"><button class="btn" type="button" data-o="pdf">📄 PDF کتاب</button><button class="btn ghost" type="button" data-o="doc">📝 Word فائل</button></div>
      </div>`);
    const draw = () => {
      $(wrap, '#mbP').innerHTML = G.map((g, i) => `<label class="g"><input type="checkbox" data-g="${i}" ${g.L.every(a => sel.has(a.id)) ? 'checked' : ''}><span>📁 ${g.t ? esc(g.t.name) : 'بغیر موضوع'} (${num(g.L.length)})</span></label>` + g.L.map(a => `<label><input type="checkbox" value="${a.id}" ${sel.has(a.id) ? 'checked' : ''}><span>${esc(a.title)}</span></label>`).join('')).join('');
      $(wrap, '#mbC').textContent = `(${num(sel.size)})`;
      wrap.querySelectorAll('[data-o]').forEach(b => { b.disabled = !sel.size; });
    };
    draw();
    $(wrap, '#mbP').addEventListener('change', e => {
      const c = e.target, g = c.dataset.g !== undefined ? G[+c.dataset.g].L.map(a => a.id) : [c.value];
      g.forEach(id => c.checked ? sel.add(id) : sel.delete(id)); const y = $(wrap, '#mbP').scrollTop; draw(); $(wrap, '#mbP').scrollTop = y;
    });
    wrap.addEventListener('click', e => {
      const b = e.target.closest('[data-o]'); if (!b) return;
      const L = G.flatMap(g => g.L).filter(a => sel.has(a.id)), name = $(wrap, '#mbN').value.trim() || 'میرے مضامین', author = $(wrap, '#mbA').value.trim();
      lsSet(AKEY, author);
      make(b, () => b.dataset.o === 'pdf' ? pdf(L, { name, author }, s => { b.textContent = s; }) : word(L, { name, author }), name, b.dataset.o);
    });
  }
  async function make(btn, fn, title, ext) {
    const old = btn.innerHTML; btn.disabled = true; btn.textContent = 'بن رہا ہے…';
    try { await K().deliver(await fn(), `${title.replace(/[^\w\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'mazameen'}.${ext}`, title); }
    catch (e) { console.warn(e); toast('فائل نہیں بن سکی، دوبارہ کوشش کریں'); }
    finally { btn.disabled = false; btn.innerHTML = old; }
  }

  // ---------- PDF: ایک مضمون (bk خالی) یا پوری کتاب (سرورق، فہرست، مضامین) ----------
  async function pdf(L, bk, say) {
    const k = K(); await k.ready();
    const { W, H: PH, M, TOP, BOT } = k.PAGE, FONT = k.FONT, TF = k.TFONT, X = W - M - 10, TW = W - 2 * M - 20;
    try { await document.fonts.load(`48px ${TF}`, L.map(a => a.title).join(' ').slice(0, 400) + (bk ? bk.name : '')); } catch (e) {}
    const G = '#14463a', GOLD = '#c8962f', FG = '#2b2620', MUT = '#7d7262';
    const cv = document.createElement('canvas'); cv.width = W; cv.height = PH; const ctx = cv.getContext('2d'); ctx.direction = 'rtl';
    const line = (s, font, col, h, al) => ({ h, draw(c, y) { c.font = font; c.fillStyle = col; c.textAlign = al || 'right'; c.direction = 'rtl'; c.fillText(s, al === 'center' ? W / 2 : X, y + h * .68); } });
    const gap = h => ({ h, draw() {} });
    const brk = (s, font) => { ctx.font = font; return k.wrap(ctx, s, TW); };
    const heads = new Map(), blocks = [];
    if (!bk) blocks.push({ h: k.letterH(), draw: (c, y) => k.letterDraw(c, y) }, gap(20));
    L.forEach(a => {
      const tf = `46px ${TF}`, bf = `30px ${FONT}`, sf = `24px ${FONT}`, t = topOf(a);
      const hd = Object.assign(gap(10), { page: !!bk }); heads.set(hd, a); blocks.push(hd);
      if (t) blocks.push(line(`موضوع: ${t.name}`, sf, '#8a5f16', 50, 'center'));
      brk(a.title, tf).forEach(s => blocks.push(line(s, tf, G, 96, 'center')));
      blocks.push({ h: 40, keep: 130, draw(c, y) { c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 200, y + 12); c.lineTo(W / 2 + 200, y + 12); c.stroke(); } });
      bodyOf(a).split('\n').forEach(p => { if (!p.trim()) { blocks.push(gap(22)); return; } brk(p, bf).forEach(s => blocks.push(line(s, bf, FG, 66))); blocks.push(gap(8)); });
      if ((a.links || []).length) { blocks.push(gap(14)); a.links.forEach(l => brk('لنک: ' + linkTxt(l), sf).forEach(s => blocks.push(line(s, sf, '#1f6a54', 50)))); }
    });
    const body = k.paginate(blocks), pages = [];
    if (bk) {
      const at = new Map(); body.forEach((pg, i) => pg.forEach(b => { if (heads.has(b)) at.set(heads.get(b).id, i); }));
      let front = 1;
      const rows = [line('فہرستِ مضامین', `44px ${TF}`, G, 110, 'center')];
      let lastT;
      L.forEach((a, i) => {
        const t = topOf(a), tn = t ? t.name : 'دیگر مضامین';
        if (tops().length && tn !== lastT) { lastT = tn; rows.push({ h: 72, keep: 66, draw(c, y) { c.fillStyle = '#efe2bf'; k.roundRect(c, M, y + 8, W - 2 * M, 56, 10); c.fill(); c.font = `28px ${FONT}`; c.fillStyle = G; c.textAlign = 'right'; c.fillText(k.fit(c, tn, TW - 40), X - 10, y + 46); } }); }
        rows.push({ h: 66, draw(c, y) {
          c.font = `28px ${FONT}`; c.fillStyle = FG; c.textAlign = 'right'; c.fillText(k.fit(c, `${i + 1}۔ ${a.title}`, TW - 140), X, y + 42);
          c.fillStyle = G; c.textAlign = 'left'; c.fillText(String(at.get(a.id) + front + 1), M + 14, y + 42);
          c.strokeStyle = '#e4d6b0'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(M, y + 64); c.lineTo(W - M, y + 64); c.stroke();
        } });
      });
      const toc = k.paginate(rows); front += toc.length;
      ctx.font = `92px ${TF}`; const nm = k.wrap(ctx, bk.name, TW - 60);
      const cover = [{ h: k.letterH(), draw: (c, y) => k.letterDraw(c, y) }, gap(Math.max(60, 330 - nm.length * 60))].concat(nm.map(s => line(s, `92px ${TF}`, G, 190, 'center')),
        [{ h: 60, draw(c, y) { c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2 - 260, y + 20); c.lineTo(W / 2 + 260, y + 20); c.stroke(); } }],
        bk.author ? [line('تحریر', `30px ${FONT}`, MUT, 76, 'center'), line(k.fit(ctx, bk.author, TW * 1.6), `52px ${TF}`, '#8a5f16', 120, 'center')] : [], [line(`کل مضامین: ${L.length}`, `28px ${FONT}`, MUT, 90, 'center')]);
      pages.push(cover, ...toc);
    }
    pages.push(...body);
    const foot = bk ? bk.name : L[0].title, jpgs = [];
    for (let i = 0; i < pages.length; i++) {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, PH); ctx.direction = 'rtl'; k.framePage(ctx); ctx.direction = 'rtl';
      let y = TOP; pages[i].forEach(b => { b.draw(ctx, y); y += b.h; });
      ctx.font = `20px ${FONT}`; k.footDraw(ctx, k.fit(ctx, foot, 600), i, pages.length);
      jpgs.push(cv.toDataURL('image/jpeg', 0.82));
      if (i % 4 === 3) { if (say) say(`صفحہ ${i + 1} / ${pages.length}`); await new Promise(r => setTimeout(r, 0)); }
    }
    return k.makePdf(jpgs, W, PH);
  }

  // ---------- Word ----------
  function word(L, bk) {
    const P = s => esc(s).split('\n').map(x => `<p dir="rtl">${x.trim() || '&nbsp;'}</p>`).join('');
    const br = '<br clear="all" style="page-break-before:always">';
    const h = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="ur" dir="rtl"><head><meta charset="utf-8"><title>${esc(bk.name)}</title><style>body,p,h1,h2,li{direction:rtl;text-align:right;font-family:"Jameel Noori Nastaleeq","Noto Nastaliq Urdu","Urdu Typesetting",serif}p,li{font-size:16pt;line-height:200%;margin:0 0 6pt}h1{font-size:30pt;text-align:center;color:#14463a}h2{font-size:22pt;text-align:center;color:#14463a}.c{text-align:center}</style></head><body dir="rtl">
<p class="c">&nbsp;</p><h1>${esc(bk.name)}</h1>${bk.author ? `<p class="c">تحریر: ${esc(bk.author)}</p>` : ''}<p class="c">کل مضامین: ${L.length}</p>${br}<h1>فہرستِ مضامین</h1>${L.map((a, i) => `<p dir="rtl">${i + 1}۔ <a href="#m${i + 1}">${esc(a.title)}</a>${topOf(a) ? ` — ${esc(topOf(a).name)}` : ''}</p>`).join('')}
${L.map((a, i) => `${br}<h2><a name="m${i + 1}"></a>${esc(a.title)}</h2>${topOf(a) ? `<p class="c">موضوع: ${esc(topOf(a).name)}</p>` : ''}${P(bodyOf(a))}${(a.links || []).map(l => `<p dir="rtl">لنک: ${l.t ? esc(l.t) + ': ' : ''}${isUrl(l.u) ? `<a href="${esc(l.u)}">${esc(l.u)}</a>` : esc(l.u)}</p>`).join('')}`).join('')}</body></html>`;
    return new Blob(['\ufeff', h], { type: 'application/msword' });
  }

  // اوپر والی بڑی تلاش میں مضامین بھی
  function searchHtml(w) {
    const L = arts().filter(a => { const h = H().norm(a.title + ' ' + bodyOf(a)); return w.every(x => h.includes(x)); }).sort(newest).slice(0, 40);
    return L.length ? `<section class="panel"><div class="panel-h"><h2>✍️ میرے مضامین میں</h2><span class="crumb">${num(L.length)} ملے</span></div><div class="panel-b"><div class="mz-list">${L.map(rowHtml).join('')}</div></div></section>` : '';
  }

  window.MA_MAZ = { route, searchHtml };
  if (window.MA_APP && /^#\/mazameen/.test(location.hash)) window.MA_APP.route();
})();
