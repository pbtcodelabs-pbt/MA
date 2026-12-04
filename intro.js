/* MA1911TH164 (مالک کا حکم): لاگ اِن صفحے پر «🎬 تعارفی ویڈیو» — ویڈیو ہیلپ ڈیسک کی help/media/maktaba-ur.mp4 (بغیر موسیقی)؛
   ⬇️ ڈاؤن لوڈ، 📤 شیئر (ویڈیو پہلے لا کر یاد، پھر «ابھی شیئر کریں» — فون کی اجازت ختم نہ ہو) */
(function(){
  var SRC = 'https://pbtcodelabs-pbt.github.io/help/media/maktaba-ur.mp4', POS = 'https://pbtcodelabs-pbt.github.io/help/media/maktaba-ur.jpg', FILE = null;
  function open(){
    var o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(3,20,16,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px;direction:rtl';
    o.innerHTML = '<video src="' + SRC + '" poster="' + POS + '" controls autoplay playsinline style="max-width:100%;max-height:74vh;border-radius:14px;border:2px solid #e9c97a;background:#000"></video>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">' +
      '<a style="background:#e9c97a;color:#14463a;border:0;border-radius:12px;padding:10px 16px;font-weight:700;font-size:16px;font-family:inherit;min-height:44px;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer" href="' + SRC + '" download="Mera-Maktaba.mp4">⬇️ ڈاؤن لوڈ</a>' +
      '<button type="button" style="background:#e9c97a;color:#14463a;border:0;border-radius:12px;padding:10px 16px;font-weight:700;font-size:16px;font-family:inherit;min-height:44px;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer" data-x="sh">📤 شیئر</button>' +
      '<button type="button" style="background:#e9c97a;color:#14463a;border:0;border-radius:12px;padding:10px 16px;font-weight:700;font-size:16px;font-family:inherit;min-height:44px;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer;background:transparent;color:#e9c97a;border:1.5px solid #e9c97a" data-x="x">✕ بند</button></div>';
    document.body.appendChild(o);
    o.addEventListener('click', function(e){
      var b = e.target.closest('[data-x]'); if (!b && e.target !== o) return;
      if (!b || b.dataset.x === 'x') { o.remove(); return; }
      if (FILE) { var d = { files: [FILE], title: 'میرا مکتبہ', text: 'میرا مکتبہ — پورا مکتبہ ایک ایپ میں\nhttps://pbtcodelabs-pbt.github.io/MA/get.html' };
        if (navigator.canShare && navigator.canShare(d)) navigator.share(d).catch(function(){}); else window.open(SRC, '_blank'); return; }
      b.textContent = '⏳ ویڈیو تیار ہو رہی ہے…';
      fetch(SRC).then(function(r){ return r.blob(); }).then(function(bl){ FILE = new File([bl], 'Mera-Maktaba.mp4', { type: 'video/mp4' }); b.textContent = '📤 ابھی شیئر کریں ✓'; })
        .catch(function(){ b.textContent = '📤 شیئر'; window.open(SRC, '_blank'); });
    });
  }
  window.maIntroVideo = open;
  document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('[data-maintro]')) { e.preventDefault(); open(); } }, true);
})();

/* MA0412FR171 (مالک کا حکم، 4 دسمبر 2026): سائن اپ / پن (لاگ اِن) اور سبسکرپشن صفحے کے نیچے پیلا «? Help Desk» (سوال / مسئلہ)
   + «📲 ایپ شیئر کریں» (موبائل ایپ APK کا پکا لنک + کمپیوٹر کا ویب لنک)۔ */
(function () {
  'use strict';
  var APK = 'https://github.com/pbtcodelabs-pbt/pbtcodelabs-pbt.github.io/releases/download/apk-maktaba/Maktaba.apk', WEB = 'https://pbtcodelabs-pbt.github.io/MA/';
  var Y = '<span class="pbthd-sos" style="display:inline-flex;align-items:center;gap:4px;background:linear-gradient(#fde047,#facc15);color:#111;border-radius:999px;padding:2px 9px;font:800 12px/1.35 Arial,sans-serif;box-shadow:0 2px 0 #ca8a04;white-space:nowrap;vertical-align:middle;direction:ltr">? Help Desk</span>';
  function hd() { try { if (typeof window.openHelpDesk === 'function') window.openHelpDesk(); else window.open('https://pbtcodelabs-pbt.github.io/help/?app=MA#/app/MA', '_blank'); } catch (e) {} }
  function share() {
    var t = '📚 میرا مکتبہ — کتب خانہ، ڈائری اور مصروفیات ایک ایپ میں\n\n📲 موبائل ایپ ڈاؤن لوڈ کریں (انسٹال کرتے وقت «Install anyway» دبائیں):\n' + APK + '\n\n🌐 کمپیوٹر / Chrome:\n' + WEB;
    if (navigator.share) navigator.share({ title: 'میرا مکتبہ', text: t }).catch(function () {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  }
  function fix() {
    ['maAccOv', 'licOv'].forEach(function (id) {
      var o = document.getElementById(id); if (!o || o.querySelector('.ma171')) return;
      var w = document.createElement('div'); w.className = 'ma171';
      w.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:14px auto 18px;padding:0 10px;position:relative;z-index:5';
      var b = 'border:0;border-radius:999px;padding:9px 16px;font:700 15px Noori,Tahoma,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.35);display:inline-flex;align-items:center;gap:6px;cursor:pointer;';
      w.innerHTML = '<button type="button" data-k="hd" style="' + b + 'background:#fff!important;color:#111!important">' + Y + '</button><button type="button" data-k="sh" style="' + b + 'background:linear-gradient(#22c55e,#15803d)!important;color:#fff!important">📲 ایپ شیئر کریں</button>';
      w.addEventListener('click', function (e) { var k = e.target.closest('[data-k]'); if (!k) return; e.preventDefault(); e.stopPropagation(); if (k.dataset.k === 'hd') hd(); else share(); });
      o.appendChild(w);
    });
  }
  setInterval(fix, 1500); fix();
})();
