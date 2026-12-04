// TahtaKilit PIN — internetsiz tahta açma (https sayfa; telefona kaydedilir, ana bilgisayar kapalıyken de açılır).
// Okulun öğretmen uygulaması (Ben → İnternetsiz PIN) bu sayfayı #e=… ile açar: içinde yalnız öğretmenin tahta
// anahtarları var (ana gizli anahtarı değil). Bu sayfa hiçbir yere istek atmaz; anahtarlar yalnız bu telefonda durur.
// PIN = HMAC(tahtaAnahtarı, "pin:" + soruKodu) → 6 hane; tahta aynı hesabı kendi içinde yapar.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const KEY = 'tkpin1';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // ---- eşleştirme verisi: adres çubuğundaki #e= (ilk açılış / ana ekrandan açılış) ya da telefonda kayıtlı
  function decode(s) {
    try {
      const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
      const j = JSON.parse(decodeURIComponent(escape(b)));
      if (j && j.v === 1 && Array.isArray(j.b) && j.b.every((x) => Array.isArray(x) && /^[A-Za-z0-9_-]{2,40}$/.test(x[0]) && /^[0-9a-f]{64}$/.test(x[2]))) return j;
    } catch {}
    return null;
  }
  let data = null;
  const m = /^#e=([A-Za-z0-9_-]+)$/.exec(location.hash);
  const fromUrl = m ? decode(m[1]) : null;
  if (fromUrl) { try { localStorage.setItem(KEY, JSON.stringify(fromUrl)); } catch {} data = fromUrl; }
  else { try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {} }
  // ana ekrana eklenmiş uygulamada adresteki anahtarlar silinir (Safari'de ana ekrana eklenebilsin diye kalır)
  if (fromUrl && standalone) history.replaceState(null, '', location.pathname);

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  async function hmacHex(keyHex, msg) {
    const raw = new Uint8Array(keyHex.match(/../g).map((h) => parseInt(h, 16)));
    const key = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
    return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function makePin(k, challenge) {
    const h = await hmacHex(k, 'pin:' + challenge);
    return String(parseInt(h.slice(0, 8), 16) % 1000000).padStart(6, '0');
  }

  const app = $('app');
  function render() {
    if (!data) {
      $('who').textContent = 'Eşleştirilmemiş';
      app.innerHTML = `<div class="card"><b>Önce okulunuzun uygulamasından kurun</b>
        <ol class="muted"><li>Okuldayken TahtaKilit öğretmen uygulamasını açın.</li><li><b>Ben → İnternetsiz PIN uygulaması</b>'na basın.</li><li>Bu sayfa açılınca ana ekrana ekleyin.</li></ol>
        <p class="muted">Bu uygulama ana bilgisayar kapalıyken, internet yokken de tahtayı açmanızı sağlar.</p></div>`;
      return;
    }
    $('who').textContent = `${data.u || ''}${data.s ? ' · ' + data.s : ''}`;
    const install = !standalone ? `<div class="card warn"><b>📲 Ana ekrana ekleyin</b><p class="muted" style="margin:6px 0 0">${isIOS
      ? 'Alttaki <b>Paylaş</b> düğmesi → <b>Ana Ekrana Ekle</b>. Sonra her zaman ana ekrandaki "TK PIN" simgesinden açın.'
      : 'Sağ üstteki <b>⋮</b> → <b>Ana ekrana ekle</b> (ya da Uygulamayı yükle). Sonra ana ekrandaki "TK PIN" simgesinden açın.'}</p></div>` : '';
    app.innerHTML = `${install}<div class="card"><b>Tahtayı internetsiz açma</b><p class="muted" style="margin:6px 0 0">Tahtada <b>"PIN ile aç"</b>a basın; ekranda karekod ve 6 haneli soru kodu çıkar.</p>
        <button class="btn pri big" id="scan">📷 Karekodu okut</button>
        <button class="btn" id="manual">⌨ Soru kodunu yaz</button></div>
      <div class="card hide" id="man"><label class="muted">Tahta</label><select id="bd">${data.b.map((x) => `<option value="${esc(x[0])}">${esc(x[1])}</option>`).join('')}</select>
        <label class="muted" style="display:block;margin-top:10px">Tahtadaki soru kodu</label><input class="code" id="ch" inputmode="numeric" maxlength="7" placeholder="000 000" autocomplete="off">
        <button class="btn pri" id="go">PIN üret</button></div>
      <div class="card hide" id="res"></div>
      <p class="muted" style="text-align:center;font-size:12px">${data.b.length} tahta · eşleştirme ${new Date(data.t || Date.now()).toLocaleDateString('tr-TR')}. Yeni tahta eklendiyse uygulamadan yeniden kurun.</p>`;
    $('scan').onclick = scan;
    $('manual').onclick = () => { $('man').classList.toggle('hide'); $('ch').focus(); };
    $('go').onclick = () => show($('bd').value, $('ch').value.replace(/\D/g, ''));
  }
  async function show(boardId, challenge) {
    const b = data.b.find((x) => x[0] === boardId), res = $('res');
    res.classList.remove('hide');
    if (!b) { res.innerHTML = '<b style="color:var(--bad)">Bu tahta sizin listenizde yok</b><p class="muted">Okulunuzun uygulamasından PIN uygulamasını yeniden kurun (yeni eklenen tahtalar için).</p>'; return; }
    if (!/^\d{6}$/.test(challenge)) { res.innerHTML = '<b style="color:var(--bad)">Soru kodu 6 haneli olmalı</b>'; return; }
    const pin = await makePin(b[2], challenge);
    res.innerHTML = `<div class="muted" style="text-align:center">${esc(b[1])} için PIN</div><div class="pin">${pin.slice(0, 3)} ${pin.slice(3)}</div>
      <p class="muted" style="text-align:center;margin:0">Tahtadaki tuş takımına girin. Yalnız bu tahta ve bu soru kodu için geçerlidir.</p>`;
    res.scrollIntoView({ behavior: 'smooth' });
    navigator.vibrate?.(40);
  }

  // ---- kamera ile karekod: …/t/#p=<tahta>.<soruKodu>
  let stream = null, raf = 0;
  const cam = $('cam'), v = $('v'), c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
  function stopCam() { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; cam.classList.add('hide'); }
  $('camX').onclick = stopCam;
  async function scan() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } });
    } catch { alert('Kamera açılamadı. Kamera izni verin ya da "Soru kodunu yaz"ı kullanın.'); return; }
    cam.classList.remove('hide'); v.srcObject = stream; try { await v.play(); } catch {}
    let last = 0;
    const loop = (ts) => {
      if (!stream) return;
      if (ts - last > 120 && v.videoWidth) {
        last = ts;
        const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
        c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
        ctx.drawImage(v, 0, 0, c.width, c.height);
        const r = window.jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
        const mm = r && /#p=([A-Za-z0-9_-]{2,40})\.(\d{6})\b/.exec(r.data);
        if (mm) { stopCam(); show(mm[1], mm[2]); return; }
        if (r && /#u=/.test(r.data)) $('st').textContent = 'Bu, internetli açma karekodu. Tahtada "PIN ile aç"a basın.';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }
  render();
})();
