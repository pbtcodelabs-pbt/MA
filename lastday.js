/* 🔴 MA#208 (عبدالحفیظ صاحب کا حکم، 2 جنوری 2027): پیکج کا آخری دن — ہوم (index.html) اور مکتبہ (maktaba.html) دونوں پر پکی لال پٹی (`#maLastDay`)۔
   بند نہیں ہوتی؛ نیا پیکج لگتے ہی خود غائب۔ ٹرائل، معطل اور نئے موبائل پر جا چکی ID پر نہیں۔ روز والا پوسٹر account.js ← showRem */
(function () {
  const jget = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } };
  const CSS = `#maLastDay:not(:empty){margin:6px 0;padding:6px 12px 11px;border-radius:16px;background:linear-gradient(145deg,#dc2626,#7f1d1d);border:2px solid #fecaca;color:#fff;text-align:center;direction:rtl;line-height:2;position:relative;z-index:1}
    #maLastDay b{display:block;font-size:20px;font-weight:700}#maLastDay p{margin:0;font-size:16px}#maLastDay p+p{font-size:15px}
    #maLastDay a{display:block;margin-top:6px;border-radius:12px;background:#fff;color:#b91c1c;text-decoration:none;font-size:18px;line-height:1.7;padding:7px 8px 9px}`;
  function paint() {
    const el = document.getElementById('maLastDay'); if (!el) return;
    const L = jget('maktaba-aziz-lic'), m = jget('maIdV1'), d = new Date();
    const t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const k = L.exp !== t || L.blk || m.out ? '' : m.want && m.want.paid ? 'paid' : 'on';
    if ((el.dataset.k || '') === k) return; el.dataset.k = k; el.hidden = !k;
    el.innerHTML = !k ? '' : `<b>⚠️ آج آپ کی سبسکرپشن کا آخری دن ہے</b>
      <p>${k === 'paid' ? 'آپ کی درخواست اور رقم کی اطلاع پہنچ چکی ہے، منظوری ہوتے ہی نیا پیکج خود لگ جائے گا۔' : 'آج ہی سبسکرپشن لے لیں، ورنہ کل آپ کی ایپ کام کرنا بند کر دے گی۔'}</p>
      <p>🔒 آپ کا سارا ڈیٹا محفوظ رہے گا، مگر سبسکرپشن لینے تک ایپ بند رہے گی۔</p>
      <a href="maktaba.html?buy=1">${k === 'paid' ? '📦 درخواست دیکھیں' : '📦 ابھی پیکج لیں'}</a>`;
  }
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#maLastDay a'); if (a && window.MA_LIC) { e.preventDefault(); window.MA_LIC.gate(); } });
  paint(); setInterval(paint, 3000); window.addEventListener('pageshow', paint);
})();
