// Auth Easy: TOTP çekirdeği (RFC 6238 / RFC 4226)
// Tüm hesaplamalar tarayıcıda Web Crypto ile yapılır; anahtarlar hiçbir yere gönderilmez.
(function (global) {
  'use strict';

  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

  function cleanSecret(s) {
    return String(s || '').toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
  }

  function base32Decode(input) {
    const s = cleanSecret(input);
    if (!s || /[^A-Z2-7]/.test(s)) return null;
    let bits = 0, value = 0;
    const out = [];
    for (const ch of s) {
      value = (value << 5) | ALPHABET.indexOf(ch);
      bits += 5;
      if (bits >= 8) {
        out.push((value >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    return out.length ? new Uint8Array(out) : null;
  }

  function isValidSecret(s) {
    const b = base32Decode(s);
    return !!b && b.length >= 5;
  }

  // otpauth://totp/Issuer:hesap?secret=...&issuer=...&algorithm=SHA1&digits=6&period=30
  function parseOtpauth(uri) {
    let url;
    try { url = new URL(String(uri).trim()); } catch { return null; }
    if (url.protocol !== 'otpauth:') return null;
    // Tarayıcılar "otpauth://totp/Etiket" adresini farklı ayrıştırabiliyor: tür ya hostname'de ya da yolun başında olur.
    let path = url.pathname.replace(/^\/+/, '');
    let type = url.hostname.toLowerCase();
    if (!type) { type = path.split('/')[0].toLowerCase(); path = path.slice(type.length + 1); }
    if (type !== 'totp') return { error: 'Yalnızca zamana dayalı (TOTP) kodlar destekleniyor.' };
    const p = url.searchParams;
    let label;
    try { label = decodeURIComponent(path); } catch { label = path; }
    let issuer = p.get('issuer') || '';
    let name = label;
    if (label.includes(':')) {
      const i = label.indexOf(':');
      if (!issuer) issuer = label.slice(0, i);
      name = label.slice(i + 1);
    }
    const secret = cleanSecret(p.get('secret'));
    if (!isValidSecret(secret)) return { error: 'QR kodundaki gizli anahtar geçersiz.' };
    const algo = (p.get('algorithm') || 'SHA1').toUpperCase().replace('-', '');
    const digits = parseInt(p.get('digits') || '6', 10);
    const period = parseInt(p.get('period') || '30', 10);
    return {
      issuer: issuer.trim(),
      name: name.trim(),
      secret,
      algorithm: ['SHA1', 'SHA256', 'SHA512'].includes(algo) ? algo : 'SHA1',
      digits: [6, 7, 8].includes(digits) ? digits : 6,
      period: period > 0 && period <= 300 ? period : 30,
    };
  }

  function buildOtpauth(a) {
    const label = encodeURIComponent(a.issuer ? `${a.issuer}:${a.name || ''}` : (a.name || 'Hesap'));
    const q = new URLSearchParams({ secret: a.secret, algorithm: a.algorithm || 'SHA1', digits: a.digits || 6, period: a.period || 30 });
    if (a.issuer) q.set('issuer', a.issuer);
    return `otpauth://totp/${label}?${q}`;
  }

  const keyCache = new Map();
  async function getKey(secret, algorithm) {
    const id = algorithm + ':' + secret;
    if (!keyCache.has(id)) {
      const raw = base32Decode(secret);
      if (!raw) throw new Error('Geçersiz anahtar');
      const hash = { SHA1: 'SHA-1', SHA256: 'SHA-256', SHA512: 'SHA-512' }[algorithm] || 'SHA-1';
      keyCache.set(id, crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash }, false, ['sign']));
    }
    return keyCache.get(id);
  }

  async function hotp(secret, counter, digits = 6, algorithm = 'SHA1') {
    const key = await getKey(secret, algorithm);
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    view.setUint32(0, Math.floor(counter / 0x100000000));
    view.setUint32(4, counter >>> 0);
    const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
    const o = h[h.length - 1] & 0x0f;
    const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
    return String(bin % 10 ** digits).padStart(digits, '0');
  }

  async function totp(acct, now = Date.now(), offset = 0) {
    const period = acct.period || 30;
    const counter = Math.floor(now / 1000 / period) + offset;
    return hotp(acct.secret, counter, acct.digits || 6, acct.algorithm || 'SHA1');
  }

  function remaining(period = 30, now = Date.now()) {
    return period - (Math.floor(now / 1000) % period);
  }

  function formatCode(code) {
    if (code.length === 6) return code.slice(0, 3) + ' ' + code.slice(3);
    if (code.length === 8) return code.slice(0, 4) + ' ' + code.slice(4);
    return code;
  }

  function avatarColor(text) {
    let h = 0;
    for (const c of String(text)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const hue = h % 360;
    return `linear-gradient(135deg, hsl(${hue} 70% 52%), hsl(${(hue + 40) % 360} 75% 45%))`;
  }

  function ringSVG() {
    const c = 2 * Math.PI * 15;
    return `<svg width="38" height="38" viewBox="0 0 38 38"><circle class="bg" cx="19" cy="19" r="15"/><circle class="fg" cx="19" cy="19" r="15" stroke-dasharray="${c}" stroke-dashoffset="0"/></svg><span></span>`;
  }

  function updateRing(el, left, period) {
    const c = 2 * Math.PI * 15;
    el.querySelector('.fg').style.strokeDashoffset = String(c * (1 - left / period));
    el.querySelector('span').textContent = left;
    el.classList.toggle('low', left <= 5);
  }

  global.TOTP = { base32Decode, cleanSecret, isValidSecret, parseOtpauth, buildOtpauth, hotp, totp, remaining, formatCode, avatarColor, ringSVG, updateRing };
})(window);
