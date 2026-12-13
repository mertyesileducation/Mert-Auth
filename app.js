// Auth Easy: uygulama mantığı
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const STORE = 'authEasy.vault';
  const LEGACY = 'merta_keys'; // eski Mert Auth kayıtları
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let accounts = [];
  let vaultKey = null;   // şifreli kasa açıkken bellekteki AES anahtarı
  let vaultSalt = null;
  let editingId = null;

  // ---------- Tema ----------
  const root = document.documentElement;
  if (localStorage.getItem('authEasy.theme')) root.dataset.theme = localStorage.getItem('authEasy.theme');
  $('#themeBtn').onclick = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('authEasy.theme', root.dataset.theme);
  };

  // ---------- Bildirim ----------
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 1800);
  }

  // ---------- Şifreleme (PBKDF2 + AES-GCM) ----------
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function deriveKey(pass, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function encrypt(key, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)));
    return { iv: b64(iv), data: b64(ct) };
  }
  async function decrypt(key, enc) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(enc.iv) }, key, unb64(enc.data));
    return JSON.parse(new TextDecoder().decode(pt));
  }

  // ---------- Depolama ----------
  function readVault() {
    try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; }
  }
  async function persist() {
    if (vaultKey) {
      const enc = await encrypt(vaultKey, accounts);
      localStorage.setItem(STORE, JSON.stringify({ v: 1, enc: { salt: b64(vaultSalt), ...enc } }));
    } else {
      localStorage.setItem(STORE, JSON.stringify({ v: 1, accounts }));
    }
  }
  function migrateLegacy() {
    let old;
    try { old = JSON.parse(localStorage.getItem(LEGACY) || '[]'); } catch { old = []; }
    if (!Array.isArray(old) || !old.length) return 0;
    let n = 0;
    for (const k of old) {
      const a = toAccount(k.secret, { issuer: k.name || '' });
      if (a && !accounts.some(x => x.secret === a.secret)) { accounts.push(a); n++; }
    }
    localStorage.removeItem(LEGACY);
    return n;
  }

  // ---------- Hesap modeli ----------
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function toAccount(input, extra = {}) {
    const raw = String(input || '').trim();
    let a;
    if (/^otpauth:/i.test(raw)) {
      a = TOTP.parseOtpauth(raw);
      if (!a || a.error) return null;
    } else {
      const secret = TOTP.cleanSecret(raw);
      if (!TOTP.isValidSecret(secret)) return null;
      a = { secret, issuer: '', name: '', algorithm: 'SHA1', digits: 6, period: 30 };
    }
    for (const [k, v] of Object.entries(extra)) if (v !== '' && v != null) a[k] = v;
    return { id: uid(), ...a };
  }

  // ---------- Liste ----------
  function render() {
    const q = $('#search').value.trim().toLocaleLowerCase('tr');
    const items = accounts.filter(a => !q || `${a.issuer} ${a.name}`.toLocaleLowerCase('tr').includes(q));
    $('#empty').classList.toggle('hidden', accounts.length > 0);
    $('#toolbar').classList.toggle('hidden', accounts.length === 0);
    $('#addBtn').classList.toggle('hidden', accounts.length === 0);
    $('#list').innerHTML = items.map(a => {
      const title = a.issuer || a.name || 'Hesap';
      return `<div class="acct" data-id="${a.id}" title="Kopyalamak için tıkla" tabindex="0">
        <div class="avatar" style="background:${TOTP.avatarColor(title)}">${esc(title[0].toLocaleUpperCase('tr'))}</div>
        <div class="info">
          <div class="issuer">${esc(title)}</div>
          ${a.issuer && a.name ? `<div class="name">${esc(a.name)}</div>` : ''}
          <div class="code">--- ---</div>
          <div class="next">sonraki: <span>---</span></div>
        </div>
        <div class="ring">${TOTP.ringSVG()}</div>
        <button class="icon-btn menu-btn" data-menu="${a.id}" title="Seçenekler" aria-label="Seçenekler">⋮</button>
      </div>`;
    }).join('') || (accounts.length ? '<p class="muted">Sonuç bulunamadı.</p>' : '');
    tick();
  }

  async function tick() {
    const now = Date.now();
    for (const el of $$('#list .acct')) {
      const a = accounts.find(x => x.id === el.dataset.id);
      if (!a) continue;
      try {
        const left = TOTP.remaining(a.period, now);
        const [cur, nxt] = await Promise.all([TOTP.totp(a, now), TOTP.totp(a, now, 1)]);
        const codeEl = el.querySelector('.code');
        codeEl.textContent = TOTP.formatCode(cur);
        codeEl.classList.toggle('low', left <= 5);
        el.dataset.code = cur;
        el.querySelector('.next span').textContent = TOTP.formatCode(nxt);
        TOTP.updateRing(el.querySelector('.ring'), left, a.period);
      } catch {
        el.querySelector('.code').textContent = 'Hata';
      }
    }
  }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const t = document.createElement('textarea');
      t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
    }
  }

  // Kart tıklamaları
  $('#list').addEventListener('click', e => {
    const menuBtn = e.target.closest('[data-menu]');
    closeMenus();
    if (menuBtn) { e.stopPropagation(); openMenu(menuBtn); return; }
    const card = e.target.closest('.acct');
    if (card && card.dataset.code) { copy(card.dataset.code); toast('✓ Kod kopyalandı'); }
  });
  $('#list').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.classList.contains('acct')) e.target.click();
  });
  document.addEventListener('click', e => { if (!e.target.closest('.menu')) closeMenus(); });
  function closeMenus() { $$('.menu').forEach(m => m.remove()); }
  function openMenu(btn) {
    const id = btn.dataset.menu;
    const m = document.createElement('div');
    m.className = 'menu';
    m.innerHTML = `<button data-act="edit">✏️ Düzenle</button><button data-act="up">⬆️ Yukarı taşı</button><button data-act="del" class="del">🗑️ Sil</button>`;
    m.onclick = async e => {
      e.stopPropagation();
      const act = e.target.dataset.act;
      const i = accounts.findIndex(a => a.id === id);
      closeMenus();
      if (act === 'edit') openAdd(accounts[i]);
      if (act === 'up' && i > 0) { [accounts[i - 1], accounts[i]] = [accounts[i], accounts[i - 1]]; await persist(); render(); }
      if (act === 'del') {
        const a = accounts[i];
        if (confirm(`"${a.issuer || a.name || 'Hesap'}" silinsin mi?\n\nBu siteye giriş yapabilmek için önce 2FA'yı kapattığından ya da kurtarma kodların olduğundan emin ol.`)) {
          accounts.splice(i, 1); await persist(); render(); toast('Hesap silindi');
        }
      }
    };
    btn.closest('.acct').append(m);
  }
  $('#search').oninput = render;

  // ---------- Hesap ekle / düzenle ----------
  const addDlg = $('#addDlg');
  function setMode(mode) {
    $$('#addSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    $$('#addDlg [data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== mode));
    mode === 'camera' ? startCamera() : stopCamera();
  }
  $$('#addSeg button').forEach(b => b.onclick = () => setMode(b.dataset.mode));

  function openAdd(acct = null) {
    editingId = acct ? acct.id : null;
    $('#addTitle').textContent = acct ? 'Hesabı düzenle' : 'Hesap ekle';
    $('#addSeg').classList.toggle('hidden', !!acct);
    $('#fSecret').value = acct ? acct.secret : '';
    $('#fSecret').readOnly = !!acct;
    $('#fIssuer').value = acct ? acct.issuer : '';
    $('#fName').value = acct ? acct.name : '';
    $('#fAlgo').value = acct ? acct.algorithm : 'SHA1';
    $('#fDigits').value = acct ? acct.digits : 6;
    $('#fPeriod').value = acct ? acct.period : 30;
    $('#formErr').textContent = $('#imgErr').textContent = '';
    setMode('manual');
    addDlg.showModal();
    if (!acct) $('#fSecret').focus();
  }
  ['#addBtn', '#addBtn2', '#addBtn3'].forEach(s => $(s).onclick = () => openAdd());

  // otpauth bağlantısı yapıştırılınca alanları otomatik doldur
  $('#fSecret').addEventListener('input', () => {
    const v = $('#fSecret').value.trim();
    if (/^otpauth:/i.test(v)) fillFromUri(v);
  });
  function fillFromUri(uri) {
    const p = TOTP.parseOtpauth(uri);
    if (!p) { $('#formErr').textContent = 'Bu bir 2FA QR kodu değil.'; return false; }
    if (p.error) { $('#formErr').textContent = p.error; return false; }
    $('#fSecret').value = p.secret;
    $('#fIssuer').value = p.issuer;
    $('#fName').value = p.name;
    $('#fAlgo').value = p.algorithm;
    $('#fDigits').value = p.digits;
    $('#fPeriod').value = p.period;
    $('#formErr').textContent = '';
    return true;
  }
  function onQrText(text) {
    stopCamera();
    if (/^otpauth-migration:/i.test(text)) {
      $('#imgErr').textContent = 'Google Authenticator dışa aktarma QR kodları henüz desteklenmiyor. Sitenin kendi 2FA QR kodunu kullan.';
      return;
    }
    setMode('manual');
    if (fillFromUri(text)) { toast('✓ QR kod okundu'); $('#fIssuer').focus(); }
  }

  $('#acctForm').onsubmit = async e => {
    e.preventDefault();
    const extra = {
      issuer: $('#fIssuer').value.trim(),
      name: $('#fName').value.trim(),
      algorithm: $('#fAlgo').value,
      digits: +$('#fDigits').value,
      period: Math.min(300, Math.max(5, +$('#fPeriod').value || 30)),
    };
    if (editingId) {
      Object.assign(accounts.find(a => a.id === editingId), extra);
    } else {
      const a = toAccount($('#fSecret').value, extra);
      if (!a) { $('#formErr').textContent = 'Geçersiz anahtar. Yalnızca A–Z ve 2–7 karakterleri içermeli.'; return; }
      if (accounts.some(x => x.secret === a.secret && x.issuer === a.issuer && x.name === a.name)) { $('#formErr').textContent = 'Bu hesap zaten ekli.'; return; }
      accounts.unshift(a);
    }
    await persist();
    addDlg.close();
    render();
    toast(editingId ? '✓ Hesap güncellendi' : '✓ Hesap eklendi');
  };

  // ---------- QR: kamera ----------
  let stream = null, scanTimer = null;
  const scanCanvas = document.createElement('canvas');
  const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
  function decodeFrom(source, w, h) {
    if (!window.jsQR) return null;
    const max = 1000, s = Math.min(1, max / Math.max(w, h));
    scanCanvas.width = Math.round(w * s); scanCanvas.height = Math.round(h * s);
    scanCtx.drawImage(source, 0, 0, scanCanvas.width, scanCanvas.height);
    const img = scanCtx.getImageData(0, 0, scanCanvas.width, scanCanvas.height);
    const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
    return r && r.data;
  }
  async function startCamera() {
    const video = $('#video');
    $('#camHint').textContent = 'QR kodu çerçevenin içine getir.';
    if (!navigator.mediaDevices?.getUserMedia) { $('#camHint').textContent = 'Bu tarayıcı kamerayı desteklemiyor. "Görsel" sekmesini kullan.'; return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      video.srcObject = stream;
      await video.play();
      scanTimer = setInterval(() => {
        if (video.readyState < 2) return;
        const text = decodeFrom(video, video.videoWidth, video.videoHeight);
        if (text) onQrText(text);
      }, 250);
    } catch {
      $('#camHint').textContent = 'Kameraya erişilemedi. İzin verdiğinden emin ol ya da "Görsel" sekmesini kullan.';
    }
  }
  function stopCamera() {
    clearInterval(scanTimer); scanTimer = null;
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  addDlg.addEventListener('close', stopCamera);

  // ---------- QR: görsel ----------
  function decodeImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const text = decodeFrom(img, img.naturalWidth, img.naturalHeight);
      URL.revokeObjectURL(url);
      if (text) onQrText(text);
      else $('#imgErr').textContent = 'Görselde QR kod bulunamadı. Daha net bir görüntü dene.';
    };
    img.src = url;
  }
  $('#fileIn').onchange = e => { decodeImageFile(e.target.files[0]); e.target.value = ''; };
  const drop = $('#drop');
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); decodeImageFile(e.dataTransfer.files[0]); });
  document.addEventListener('paste', e => {
    const file = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/'))?.getAsFile();
    if (!file) return;
    if (!addDlg.open) openAdd();
    decodeImageFile(file);
  });

  // ---------- Diyalog kapatma ----------
  $$('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  // ---------- Ayarlar ----------
  function refreshSettings() {
    $('#encState').textContent = vaultKey ? 'Açık: hesaplar AES-256 ile şifreli' : 'Kapalı: hesaplar şifresiz saklanıyor';
    $('#encBtn').textContent = vaultKey ? 'Değiştir' : 'Şifre belirle';
    $('#lockBtn').classList.toggle('hidden', !vaultKey);
  }
  $('#settingsBtn').onclick = () => { refreshSettings(); $('#setDlg').showModal(); };

  $('#encBtn').onclick = () => {
    $('#pass1').value = $('#pass2').value = '';
    $('#passErr').textContent = '';
    $('#passTitle').textContent = vaultKey ? 'Şifreyi değiştir' : 'Şifre belirle';
    $('#passDlg').showModal();
  };
  $('#passForm').onsubmit = async e => {
    e.preventDefault();
    const p1 = $('#pass1').value, p2 = $('#pass2').value;
    if (p1 !== p2) { $('#passErr').textContent = 'Şifreler eşleşmiyor.'; return; }
    if (!p1) {
      if (vaultKey && !confirm('Şifre kaldırılsın mı? Hesaplar şifresiz saklanacak.')) return;
      vaultKey = vaultSalt = null;
    } else {
      if (p1.length < 4) { $('#passErr').textContent = 'Şifre en az 4 karakter olmalı.'; return; }
      vaultSalt = crypto.getRandomValues(new Uint8Array(16));
      vaultKey = await deriveKey(p1, vaultSalt);
    }
    await persist();
    $('#passDlg').close();
    refreshSettings();
    toast(vaultKey ? '🔒 Kasa şifrelendi' : 'Şifre kaldırıldı');
  };
  $('#lockBtn').onclick = () => location.reload();

  $('#exportBtn').onclick = () => {
    if (!accounts.length) { toast('Dışa aktarılacak hesap yok'); return; }
    if (!confirm('Yedek dosyası anahtarlarını ŞİFRESİZ içerir. Güvenli bir yerde sakla ve kimseyle paylaşma. Devam edilsin mi?')) return;
    const data = { app: 'auth-easy', v: 1, exported: new Date().toISOString(), accounts: accounts.map(({ id, ...a }) => ({ ...a, uri: TOTP.buildOtpauth(a) })) };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `auth-easy-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#importBtn').onclick = () => $('#importIn').click();
  $('#importIn').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    let list = [];
    try {
      const j = JSON.parse(text);
      const arr = Array.isArray(j) ? j : j.accounts || [];
      list = arr.map(x => x.uri ? toAccount(x.uri) : toAccount(x.secret, { issuer: x.issuer || x.name || '', name: x.issuer ? x.name || '' : '', algorithm: x.algorithm, digits: x.digits, period: x.period }));
    } catch {
      list = text.split(/\r?\n/).filter(l => /^otpauth:/i.test(l.trim())).map(l => toAccount(l));
    }
    let n = 0;
    for (const a of list) {
      if (a && !accounts.some(x => x.secret === a.secret && x.issuer === a.issuer && x.name === a.name)) { accounts.push(a); n++; }
    }
    await persist();
    render();
    toast(n ? `✓ ${n} hesap içe aktarıldı` : 'Yeni hesap bulunamadı');
  };
  $('#wipeBtn').onclick = async () => {
    if (!accounts.length) return;
    if (prompt(`Tüm ${accounts.length} hesap silinecek. Onaylamak için SİL yaz:`)?.trim().toLocaleUpperCase('tr') !== 'SİL') return;
    accounts = [];
    await persist();
    $('#setDlg').close();
    render();
    toast('Tüm hesaplar silindi');
  };

  // ---------- Başlangıç ----------
  function showApp() {
    $('#lockScreen').classList.add('hidden');
    $('#appRoot').classList.remove('hidden');
    refreshSettings();
    render();
  }

  async function init() {
    const v = readVault();
    if (v && v.enc) {
      $('#lockScreen').classList.remove('hidden');
      $('#unlockPass').focus();
      $('#unlockForm').onsubmit = async e => {
        e.preventDefault();
        $('#unlockErr').textContent = 'Açılıyor…';
        try {
          const salt = unb64(v.enc.salt);
          const key = await deriveKey($('#unlockPass').value, salt);
          accounts = await decrypt(key, v.enc);
          vaultKey = key; vaultSalt = salt;
          if (migrateLegacy()) await persist();
          showApp();
        } catch {
          $('#unlockErr').textContent = 'Şifre yanlış.';
          $('#unlockPass').select();
        }
      };
      return;
    }
    accounts = (v && Array.isArray(v.accounts)) ? v.accounts : [];
    const migrated = migrateLegacy();
    if (migrated) await persist();
    showApp();
    if (migrated) toast(`✓ Eski Mert Auth'tan ${migrated} anahtar taşındı`);

    // ?secret= ya da #otpauth://... ile gelen bağlantı (eski sürümle uyumluluk)
    const params = new URLSearchParams(location.search);
    const incoming = params.get('secret') || (location.hash.startsWith('#otpauth') ? decodeURIComponent(location.hash.slice(1)) : '');
    if (incoming) {
      history.replaceState(null, '', location.pathname);
      openAdd();
      $('#fSecret').value = incoming;
      if (/^otpauth:/i.test(incoming)) fillFromUri(incoming);
    }
  }
  init();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
