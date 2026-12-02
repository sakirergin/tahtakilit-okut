// TahtaKilit karekod okuyucu.
// Telefon tarayıcıları canlı kamerayı yalnız https sayfalara verir; okul sunucusu çoğu zaman okul içinde http'dir.
// Bu sayfa https bir adreste durur: kamerayı açar, tahtadaki karekodu okur ve öğretmeni karekoddaki adrese
// (okulun kendi sunucusundaki öğretmen sayfasına) gönderir. Kilidi açan okulun sunucusudur; bu sayfa hiçbir yere
// istek atmaz, hiçbir şey saklamaz (yalnız seçilen kamerayı bu telefonda hatırlar).
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const v = $('v'), st = $('st'), cams = $('cams'), torchBtn = $('torch');
  const q = new URLSearchParams(location.search);
  let stream = null, track = null, torchOn = false, done = false, lastBad = 0;

  // Yalnız TahtaKilit öğretmen sayfasının karekodları kabul edilir (…/t/#u=… ya da …/t/#p=…)
  function tahtaUrl(text) {
    try {
      const u = new URL(String(text).trim());
      if (!/^https?:$/.test(u.protocol) || !/\/t\/$/.test(u.pathname) || u.search) return null;
      if (!/^#(u|p)=[A-Za-z0-9._-]{4,200}$/.test(u.hash)) return null;
      return u.href;
    } catch { return null; }
  }
  // "Geri" düğmesi: öğretmen sayfasına dönüş (yalnız …/t/ adresleri)
  const geri = (() => {
    try { const u = new URL(q.get('geri') || ''); return /^https?:$/.test(u.protocol) && /\/t\/?$/.test(u.pathname) ? u.origin + u.pathname : null; } catch { return null; }
  })();
  if (geri) for (const id of ['back', 'back2']) { $(id).classList.remove('hide'); $(id).onclick = () => location.replace(geri); }

  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function fail(title, text) {
    stop();
    $('mh').textContent = title; $('mp').textContent = text;
    $('msg').classList.remove('hide');
  }
  $('retry').onclick = () => { $('msg').classList.add('hide'); start(); };

  function stop() { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; track = null; }

  async function start(deviceId) {
    stop();
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      return fail('Kamera açılamıyor', 'Bu sayfa https adresinden açılmalı. Tahtadaki karekodu telefonun kendi kamera uygulamasıyla da okutabilirsiniz.');
    }
    st.textContent = 'Kamera açılıyor…';
    const saved = deviceId || localStorage.getItem('tk_cam') || '';
    const video = { width: { ideal: 1280 }, height: { ideal: 720 } };
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: saved ? { ...video, deviceId: { exact: saved } } : { ...video, facingMode: { ideal: 'environment' } } });
    } catch (e) {
      if (saved && !deviceId) { localStorage.removeItem('tk_cam'); return start(); } // kayıtlı kamera artık yok
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) {
        return fail('Kamera izni verilmedi', isIOS
          ? 'Adres çubuğundaki "aA" (ya da ⋯) → Web Sitesi Ayarları → Kamera → İzin Ver deyip "Tekrar dene"ye basın.'
          : 'Adres çubuğundaki kilit simgesi → İzinler → Kamera → İzin ver deyip "Tekrar dene"ye basın.');
      }
      return fail('Kamera açılamadı', 'Kamerayı başka bir uygulama kullanıyor olabilir. Kapatıp "Tekrar dene"ye basın.');
    }
    track = stream.getVideoTracks()[0];
    v.srcObject = stream;
    try { await v.play(); } catch { /* iOS: autoplay muted playsinline ile açılır */ }
    st.textContent = 'Tahtadaki karekodu çerçeveye getirin';
    if (isIOS) { $('hint').textContent = 'Okumuyorsa telefonu biraz uzaklaştırın ya da yukarıdan başka kamera seçin.'; $('hint').classList.remove('hide'); }
    listCams();
    setupTorch();
    loop();
  }

  // Kamera değiştir: yeni telefonlarda arkada 2-3 kamera var; bazıları yakına odaklanamaz
  async function listCams() {
    try {
      const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
      if (all.length < 2) { cams.classList.add('hide'); return; }
      const cur = track?.getSettings?.().deviceId || '';
      cams.innerHTML = '';
      all.forEach((d, i) => {
        const o = document.createElement('option');
        o.value = d.deviceId; o.textContent = trName(d.label) || `Kamera ${i + 1}`;
        if (d.deviceId === cur) o.selected = true;
        cams.append(o);
      });
      cams.classList.remove('hide');
    } catch { cams.classList.add('hide'); }
  }
  function trName(l) {
    return String(l || '')
      .replace(/Back Ultra Wide Camera/i, 'Arka ultra geniş').replace(/Back Dual Wide Camera/i, 'Arka çift geniş')
      .replace(/Back Triple Camera/i, 'Arka üçlü (otomatik)').replace(/Back Dual Camera/i, 'Arka çift (otomatik)')
      .replace(/Back Telephoto Camera/i, 'Arka yakınlaştırma').replace(/Back Camera/i, 'Arka kamera').replace(/Front Camera/i, 'Ön kamera')
      .replace(/camera2 (\d+), facing back/i, 'Arka kamera $1').replace(/camera2 (\d+), facing front/i, 'Ön kamera $1');
  }
  cams.onchange = () => { localStorage.setItem('tk_cam', cams.value); start(cams.value); };

  // Fener (destekleyen Android telefonlarda)
  function setupTorch() {
    torchOn = false; torchBtn.classList.remove('on');
    const caps = track?.getCapabilities?.() || {};
    torchBtn.classList.toggle('hide', !caps.torch);
  }
  torchBtn.onclick = async () => {
    try { torchOn = !torchOn; await track.applyConstraints({ advanced: [{ torch: torchOn }] }); torchBtn.classList.toggle('on', torchOn); }
    catch { torchOn = false; torchBtn.classList.add('hide'); }
  };

  const c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
  let lastScan = 0;
  function loop(ts = 0) {
    if (done || !stream) return;
    if (ts - lastScan > 110 && v.readyState >= 2 && v.videoWidth) {
      lastScan = ts;
      // ortadaki kare (çerçeve) ve bütün görüntü sırayla taranır
      const vw = v.videoWidth, vh = v.videoHeight, side = Math.min(vw, vh);
      const full = (Math.floor(ts / 110) % 3) === 2;
      const sx = full ? 0 : (vw - side) / 2, sy = full ? 0 : (vh - side) / 2, sw = full ? vw : side, sh = full ? vh : side;
      const k = Math.min(1, 720 / Math.max(sw, sh));
      c.width = Math.round(sw * k); c.height = Math.round(sh * k);
      ctx.drawImage(v, sx, sy, sw, sh, 0, 0, c.width, c.height);
      const r = window.jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
      if (r && r.data) {
        const url = tahtaUrl(r.data);
        if (url) return found(url);
        if (ts - lastBad > 2500) { lastBad = ts; st.textContent = 'Bu karekod bir TahtaKilit tahtasına ait değil'; setTimeout(() => { if (!done) st.textContent = 'Tahtadaki karekodu çerçeveye getirin'; }, 2200); }
      }
    }
    requestAnimationFrame(loop);
  }

  function found(url) {
    done = true;
    navigator.vibrate?.(60);
    $('fr').classList.add('ok');
    st.textContent = 'Okundu, tahta açılıyor…';
    stop();
    location.replace(url); // okulun öğretmen sayfası açılır, kilidi o açar (öğretmenin oturumu orada)
  }

  // sayfaya geri dönülünce (geri tuşu, sekme değişimi) kamera yeniden açılır
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (!done) stop(); }
    else if (!done && !stream && $('msg').classList.contains('hide')) start();
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) { done = false; $('fr').classList.remove('ok'); start(); } });
  start();
})();
