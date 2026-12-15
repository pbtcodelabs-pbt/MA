/* 🏠 الگ گھر کا پل (PBT-PLAN کام 7، 15 دسمبر 2026) — SM (#smHome330) / AIO (#aioHome285) / MCS والا آزمودہ طریقہ، ہر ایپ کے لیے ایک جیسا:
   پرانا پتہ (pbtcodelabs-pbt.github.io/<فولڈر>/) صرف اسی ایپ کی اپنی localStorage کلیدیں (C.own) + اپنی IndexedDB الماریاں (C.dbs) →
   gzip + AES-GCM (چابی صرف لنک کے # میں — سرور نہیں پڑھ سکتا) → AIO worker /xfer (24 گھنٹے میں خود مٹ) → نیا پتہ ایپ چلنے سے پہلے (window.stop)
   لگا کر گنتی ملاتا ہے → ok۔ پرانا ڈیٹا کبھی نہیں مٹتا۔ MA#175 سے خودکار: کروم میں پرانا پتہ کھلتے ہی خود منتقلی؛ نیا پتہ پہلی بار کھلے تو خود پرانے سے لے آتا ہے؛ ہاتھ سے بھی ?movehome=1۔
   ایپ (APK ویب ویو / TWA / انسٹال شدہ) کے اندر پرانا پتہ کبھی خود نئے پر نہیں جاتا۔ ⚠️ ہر صفحے کے <head> میں سب سے پہلے، اس سے پہلے: window.PBT_HOME_CFG = {...} */
(function(){
  'use strict';
  var C = window.PBT_HOME_CFG; if(!C || window.__pbtHomeRan) return; window.__pbtHomeRan = 1;
  var LS; try{ LS = window.localStorage; if(!LS) return; }catch(e){ return; }
  var NEW = 'https://' + C.host + '/', OLD = C.old, API = 'https://aio-pos-verify.pbtcodelabs.workers.dev/xfer', CHUNK = 1200000, T = C.tag;
  var K = { move: T + 'Move', done: T + 'Done', from: T + 'From', bounce: T + 'Bounce', tryk: T + 'Try', top: T + 'Top' };
  var isNew = location.hostname === C.host, isOld = location.hostname === 'pbtcodelabs-pbt.github.io' && C.path.test(location.pathname);
  function mine(k){ return !!k && k.indexOf(T) !== 0 && C.own(k); }
  function ov(t, p){
    var o = document.getElementById('pbtHomeOv');
    if(!o){ o = document.createElement('div'); o.id = 'pbtHomeOv';
      o.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(15,23,42,.85);display:flex;align-items:center;justify-content:center;padding:18px;direction:rtl;font-family:Tahoma,Arial,sans-serif';
      o.innerHTML = '<div style="background:#fff;border-radius:18px;max-width:380px;width:100%;padding:20px;text-align:center;color:#0f172a;border-top:6px solid #0f766e"><div style="font-size:42px">🏠</div><b id="pbtHomeT" style="display:block;font-size:17px;line-height:1.8;margin:6px 0"></b><div style="height:9px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin:10px 0"><i id="pbtHomeP" style="display:block;height:100%;width:0;background:#0f766e;transition:width .3s"></i></div><div style="font-size:13px;color:#475569"></div></div>';
      o.lastChild.lastChild.textContent = C.name + ' — نیا گھر';
      (document.body || document.documentElement).appendChild(o); }
    document.getElementById('pbtHomeT').textContent = t; if(p != null) document.getElementById('pbtHomeP').style.width = Math.round(p) + '%';
    return o;
  }
  function post(b){ return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(b) }).then(function(r){ return r.json(); }); }
  function idbOpen(name){ return new Promise(function(res){ try{ var r = indexedDB.open(name); r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ res(null); }; r.onupgradeneeded = function(){ try{ r.transaction.abort(); }catch(x){} }; }catch(e){ res(null); } }); }   /* نہ ہو تو خالی الماری نہیں بناتے */
  function b64(u8){ var s = '', i; for(i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); }
  function unb64(s){ var b = atob(s), u = new Uint8Array(b.length); for(var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function blobToUrl(bl){ return new Promise(function(res){ var fr = new FileReader(); fr.onload = function(){ res(fr.result); }; fr.onerror = function(){ res(''); }; fr.readAsDataURL(bl); }); }
  async function enc(v){ if(v instanceof Blob) return { __b: await blobToUrl(v) }; return v; }
  function dec(v){ if(v && typeof v === 'object' && typeof v.__b === 'string'){ try{ var p = v.__b.split(','), m = /data:([^;]*)/.exec(p[0]); return new Blob([unb64(p[1])], { type: m ? m[1] : '' }); }catch(e){ return null; } } return v; }
  async function dumpDb(name){
    var db = await idbOpen(name); if(!db) return null;
    var out = { v: db.version, stores: {} };
    for(var sn of Array.from(db.objectStoreNames)){
      var rows = await new Promise(function(res){ var R = []; try{ var s = db.transaction(sn, 'readonly').objectStore(sn), meta = { kp: s.keyPath, ai: s.autoIncrement, ix: Array.from(s.indexNames).map(function(n){ var x = s.index(n); return [n, x.keyPath, x.unique, x.multiEntry]; }) };
        var c = s.openCursor(); c.onsuccess = function(){ var cu = c.result; if(cu){ R.push([cu.primaryKey, cu.value]); cu.continue(); } else res({ meta: meta, R: R }); }; c.onerror = function(){ res({ meta: meta, R: R }); }; }catch(e){ res({ meta: {}, R: R }); } });
      for(var r of rows.R) r[1] = await enc(r[1]);
      out.stores[sn] = rows;
    }
    db.close(); return out;
  }
  function counts(X){ var c = { ls: Object.keys(X.ls).length, db: {} }; Object.keys(X.db).forEach(function(d){ var x = X.db[d]; if(!x) return; Object.keys(x.stores).forEach(function(s){ c.db[d + '/' + s] = x.stores[s].R.length; }); }); try{ if(C.count) c.main = C.count(X.ls); }catch(e){} return c; }
  async function collect(skipOpt, top){
    var X = { app: C.app, at: Date.now(), from: location.href, ls: {}, db: {}, top: !!top };
    for(var i = 0; i < LS.length; i++){ var k = LS.key(i); if(mine(k)) X.ls[k] = LS.getItem(k); }
    for(var d of C.dbs){ if(top || (skipOpt && (C.optDbs || []).indexOf(d) >= 0)) continue; X.db[d] = await dumpDb(d); }
    X.count = counts(X); return X;
  }
  async function gz(u8, inflate){ var cs = inflate ? new DecompressionStream('gzip') : new CompressionStream('gzip'); return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer()); }
  /* ===== پرانا پتہ: بھیجنا ===== */
  async function moveOut(top){
    top = top === true;
    try{
      ov(top ? 'آپ کا اکاؤنٹ نئے گھر بھیج رہے ہیں…' : 'آپ کا ڈیٹا تیار ہو رہا ہے…', 5);
      var X = await collect(false, top), z = await gz(new TextEncoder().encode(JSON.stringify(X)));
      if(z.length * 1.37 > 100 * CHUNK && (C.optDbs || []).length){ X = await collect(true); z = await gz(new TextEncoder().encode(JSON.stringify(X))); }   /* بہت بڑا ہو تو حفاظتی نقلیں چھوڑ کر (اصل ڈیٹا پورا) */
      var key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
      var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, z)), kraw = new Uint8Array(await crypto.subtle.exportKey('raw', key));
      var all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
      var s = b64(all), n = Math.ceil(s.length / CHUNK), id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(function(x){ return ('0' + x.toString(16)).slice(-2); }).join('');
      if(n > 100) throw new Error('too big');
      for(var i = 0; i < n; i++){ ov('نئے گھر بھیج رہے ہیں… (' + (i + 1) + '/' + n + ')', 10 + 80 * (i + 1) / n);
        var r = await post({ act: 'put', id: id, part: i, n: n, app: C.app, data: s.slice(i * CHUNK, (i + 1) * CHUNK) }); if(!r.ok) throw new Error(r.reason || 'put'); }
      LS.setItem(K.move, JSON.stringify({ id: id, at: Date.now(), count: X.count }));
      ov('نیا گھر کھل رہا ہے…', 100);
      var k = b64(kraw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      location.href = NEW + '?mhome=' + id + '#mk=' + k;
    }catch(e){ ov('⚠️ منتقلی شروع نہیں ہوئی — کچھ نہیں بدلا، آپ کا ڈیٹا یہیں محفوظ ہے۔ (' + (e && e.message || e) + ')', 0); setTimeout(function(){ var o = document.getElementById('pbtHomeOv'); if(o) o.remove(); }, 6000); }
  }
  /* ===== نیا پتہ: لانا، لگانا، گنتی ملانا (ایپ چلنے سے پہلے) ===== */
  async function putDb(name, x){
    if(!x) return;
    var db = await new Promise(function(res){ var r = indexedDB.open(name, x.v || 1); r.onupgradeneeded = function(){ var d = r.result; Object.keys(x.stores).forEach(function(sn){ if(d.objectStoreNames.contains(sn)) return; var m = x.stores[sn].meta || {}, o = {}; if(m.kp != null) o.keyPath = m.kp; if(m.ai) o.autoIncrement = true; var s = d.createObjectStore(sn, o); (m.ix || []).forEach(function(q){ try{ s.createIndex(q[0], q[1], { unique: !!q[2], multiEntry: !!q[3] }); }catch(e){} }); }); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ res(null); }; });
    if(!db) throw new Error('idb ' + name);
    for(var sn of Object.keys(x.stores)){
      if(!db.objectStoreNames.contains(sn)) continue;
      var rows = x.stores[sn].R, kp = (x.stores[sn].meta || {}).kp;
      await new Promise(function(res, rej){ var t = db.transaction(sn, 'readwrite'), s = t.objectStore(sn); rows.forEach(function(r){ var v = dec(r[1]); if(kp != null) s.put(v); else s.put(v, r[0]); }); t.oncomplete = res; t.onerror = function(){ rej(t.error); }; });
    }
    db.close();
  }
  async function moveIn(id, k){
    var r0 = await post({ act: 'get', id: id, part: 0 }); if(!r0.ok) throw new Error(r0.reason || 'get');
    var parts = [r0.data]; for(var i = 1; i < r0.n; i++){ ov('ڈیٹا آ رہا ہے… (' + (i + 1) + '/' + r0.n + ')', 10 + 60 * (i + 1) / r0.n); var r = await post({ act: 'get', id: id, part: i }); if(!r.ok) throw new Error(r.reason || 'get'); parts.push(r.data); }
    var all = unb64(parts.join('')), key = await crypto.subtle.importKey('raw', unb64(k.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((k.length + 3) % 4)), { name: 'AES-GCM' }, false, ['decrypt']);
    var z = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(0, 12) }, key, all.subarray(12)));
    var X = JSON.parse(new TextDecoder().decode(await gz(z, true)));
    if(X.app !== C.app) throw new Error('app');
    if(X.top){
      /* 🧩 MA#176 کمی پوری کرنا: صرف وہ کلیدیں جو یہاں ہیں ہی نہیں (اکاؤنٹ / ID) — نئے گھر کا کوئی ریکارڈ نہیں بدلتا */
      var add = Object.keys(X.ls).filter(function(k2){ return mine(k2) && LS.getItem(k2) === null; });
      add.forEach(function(k2){ LS.setItem(k2, X.ls[k2]); });
      var bad = add.filter(function(k2){ return LS.getItem(k2) !== X.ls[k2]; });
      if(bad.length){ await post({ act: 'fail', id: id, info: ('top ' + bad.join(',')).slice(0, 290) }); throw new Error('top ' + bad[0]); }
      await post({ act: 'ok', id: id, info: 'top ' + add.length });
      try{ LS.setItem(K.top, JSON.stringify({ n: 9, t: Date.now(), add: add.length })); }catch(e){}
      return { main: 0, top: add.length };
    }
    ov('ڈیٹا لگ رہا ہے…', 80);
    for(var d of Object.keys(X.db)) await putDb(d, X.db[d]);
    Object.keys(X.ls).forEach(function(k2){ if(mine(k2)) LS.setItem(k2, X.ls[k2]); });
    var miss = [];
    Object.keys(X.ls).forEach(function(k2){ if(mine(k2) && LS.getItem(k2) !== X.ls[k2]) miss.push('ls:' + k2); });
    for(var d2 of Object.keys(X.db)){ var x = X.db[d2]; if(!x) continue; var got = await dumpDb(d2); Object.keys(x.stores).forEach(function(sn){ var have = got && got.stores[sn] ? got.stores[sn].R.length : 0; if(have < x.stores[sn].R.length) miss.push(d2 + '/' + sn + ' ' + have + '<' + x.stores[sn].R.length); }); }
    var info = JSON.stringify(X.count).slice(0, 250);
    if(miss.length){ await post({ act: 'fail', id: id, info: miss.join(', ').slice(0, 290) }); throw new Error('count ' + miss[0]); }
    await post({ act: 'ok', id: id, info: info });
    LS.setItem(K.from, JSON.stringify({ at: Date.now(), from: X.from, count: X.count }));
    return X.count;
  }
  /* ===== پرانا پتہ: پچھلی منتقلی کا نتیجہ ===== */
  function inApp(){ try{ if(/^android-app:/.test(document.referrer)) sessionStorage.setItem('pbtHomeInApp', '1');
    return !!sessionStorage.getItem('pbtHomeInApp') || /; wv\)/.test(navigator.userAgent) || (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)); }catch(e){ return true; } }
  async function checkOld(){
    var m = null; try{ m = JSON.parse(LS.getItem(K.move) || 'null'); }catch(e){}
    var q = new URLSearchParams(location.search), app = inApp();
    if(LS.getItem(K.done) && !q.has('stay') && !app){ location.replace(NEW + location.pathname.replace(C.path, '') + location.hash); return; }
    if(!m || !m.id){ autoOld(q, app); return; }
    try{ var r = await post({ act: 'status', id: m.id });
      if(r.st === 'ok'){ LS.setItem(K.done, String(Date.now())); LS.removeItem(K.move); if(!q.has('stay') && !app) location.replace(NEW); }
      else if(r.st === 'fail' || r.st === 'none'){ LS.removeItem(K.move); autoOld(q, app); }
    }catch(e){}
  }
  /* 🚚 MA#175 — خودکار منتقلی (مالک کی منظوری): کروم وغیرہ میں پرانا پتہ کھلے تو گاہک کو کچھ نہیں کرنا — ڈیٹا خود نئے گھر؛ ایپ کے اندر کبھی نہیں؛
     ناکام ہو تو دن میں ایک بار ہی دوبارہ؛ اپنا ڈیٹا ہی نہ ہو تو سیدھا نیا پتہ */
  function hasOwn(){ for(var i = 0; i < LS.length; i++) if(mine(LS.key(i))) return true; return false; }
  function autoOld(q, app){
    if(app || q.has('stay') || q.has('movehome') || LS.getItem(K.done)) return;
    if(!hasOwn()){ try{ LS.setItem(K.done, String(Date.now())); }catch(e){} location.replace(NEW + location.pathname.replace(C.path, '') + '?nobridge=1' + location.hash); return; }
    var t = +LS.getItem(K.tryk) || 0; if(Date.now() - t < 864e5 || navigator.onLine === false) return;
    try{ LS.setItem(K.tryk, String(Date.now())); }catch(e){}
    setTimeout(moveOut, 2500);
  }
  window.pbtMoveHome = moveOut;
  if(isNew && C.driveOk === false && !/; wv\)/.test(navigator.userAgent)){   /* APK ویب ویو کی ڈرائیو اپنے راستے (pbtapp.js) سے چلتی ہے */
    /* نئے پتے کو گوگل نے ابھی ڈرائیو کی اجازت نہیں دی (origin_mismatch) — گوگل کی «Access blocked» کھڑکی نہ کھلے؛ اجازت ملنے پر driveOk: true */
    var dg = setInterval(function(){ try{ var o = window.google && google.accounts && google.accounts.oauth2; if(!o || o.__pbtHome) return; clearInterval(dg); var f = o.initTokenClient; o.__pbtHome = 1;
      o.initTokenClient = function(cfg){ var c = f.apply(this, arguments); c.requestAccessToken = function(){ var e = { type: 'origin_pending', error: 'origin_pending', error_description: 'نئے پتے پر گوگل ڈرائیو ابھی جڑ رہی ہے — ابھی بیک اپ فائل استعمال کریں' }; setTimeout(function(){ try{ if(cfg && typeof cfg.error_callback === 'function') cfg.error_callback(e); else if(c.callback) c.callback(e); else if(cfg && typeof cfg.callback === 'function') cfg.callback(e); }catch(x){} }, 0); }; return c; }; }catch(e){} }, 500);
    setTimeout(function(){ clearInterval(dg); }, 120000);
  }
  if(isNew){
    var q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)), id = q.get('mhome'), k = h.get('mk');
    var bo = null; try{ bo = JSON.parse(LS.getItem(K.bounce) || 'null'); }catch(e){} if(typeof bo === 'number') bo = { n: 1, t: bo };
    if(q.has('nobridge') && !(bo && bo.n >= 3)){ try{ LS.setItem(K.bounce, JSON.stringify({ n: 3, t: Date.now() })); }catch(e){} }
    else if(!(id && k) && !LS.getItem(K.from) && !hasOwn() && navigator.onLine !== false && (!bo || (bo.n < 3 && Date.now() - bo.t > 60000))){
      /* نئے پتے پر پہلی بار (یا پچھلی کوشش ادھوری — زیادہ سے زیادہ 3 بار، یہاں اپنا کوئی ڈیٹا نہ ہو تب ہی) — پرانے پتے سے ڈیٹا لانے جائیں؛ پرانا خالی ہو تب بھی واپس یہیں */
      try{ LS.setItem(K.bounce, JSON.stringify({ n: (bo ? bo.n : 0) + 1, t: Date.now() })); }catch(e){}
      try{ window.stop(); }catch(e){} location.replace(OLD + '?movehome=1'); return;   /* پہلے روکیں پھر جائیں */
    }
    else if(!(id && k) && LS.getItem(K.from) && (C.must || []).some(function(m){ return LS.getItem(m) === null; }) && navigator.onLine !== false){
      /* 🧩 MA#176: منتقل ہو چکے مگر اکاؤنٹ (C.must) نہیں آیا تھا — پرانے پتے سے صرف کمی والی کلیدیں (زیادہ سے زیادہ 2 بار) */
      var tp = null; try{ tp = JSON.parse(LS.getItem(K.top) || 'null'); }catch(e){}
      if(!tp || (tp.n < 2 && Date.now() - tp.t > 60000)){
        try{ LS.setItem(K.top, JSON.stringify({ n: (tp ? tp.n : 0) + 1, t: Date.now() })); }catch(e){}
        try{ window.stop(); }catch(e){} location.replace(OLD + '?movehome=1&mtop=1'); return;
      }
    }
    if(id && k){
      try{ window.stop(); }catch(e){}   /* ایپ ابھی نہ چلے — پہلے ڈیٹا پورا لگے */
      ov('نئے گھر میں خوش آمدید — آپ کا ڈیٹا لا رہے ہیں…', 8);
      moveIn(id, k).then(function(c){ ov(c.top != null ? '✅ آپ کا اکاؤنٹ بھی آ گیا — ایپ کھل رہی ہے…' : '✅ آپ کا سارا ڈیٹا محفوظ طریقے سے آ گیا' + (c.main ? ' (' + c.main + ')' : '') + ' — ایپ کھل رہی ہے…', 100); setTimeout(function(){ location.replace(location.pathname); }, 1500); })
        .catch(function(e){ if(LS.getItem(K.from)){ ov('⚠️ اکاؤنٹ ابھی نہیں آ سکا — تھوڑی دیر بعد خود دوبارہ کوشش ہو گی۔', 0); setTimeout(function(){ location.replace(location.pathname); }, 3000); return; } ov('⚠️ ڈیٹا نہیں آ سکا — آپ کا ڈیٹا پرانے پتے پر محفوظ ہے۔ پرانا پتہ کھل رہا ہے…', 0); setTimeout(function(){ location.replace(OLD + '?stay=1'); }, 4000); });
    }
  } else if(isOld){
    var go = function(){ var q0 = new URLSearchParams(location.search); if(q0.has('movehome')) setTimeout(function(){ moveOut(q0.has('mtop')); }, 2500); else checkOld(); };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
})();
