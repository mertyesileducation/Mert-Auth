<div align="center">

<img src="icon.svg" width="88" alt="Auth Easy">

# Auth Easy

**Tarayıcında çalışan, ücretsiz ve reklamsız iki adımlı doğrulama (2FA) uygulaması.**

GitHub, Google, Instagram ve 2FA destekleyen her sitenin 6 haneli giriş kodunu saniyeler içinde üret.
Kurulum yok, üyelik yok. Anahtarların cihazından hiç çıkmaz.

**[🚀 Uygulamayı aç](https://mertyesileducation.github.io/auth-easy/app.html)** · **[🌐 Tanıtım sayfası](https://mertyesileducation.github.io/auth-easy/)**

</div>

---

## ✨ Özellikler

- 📷 **QR kod okuma:** kamerayla tara, ekran görüntüsü yükle, sürükle-bırak ya da Ctrl+V ile yapıştır
- ⌨️ **Elle ekleme:** kurulum anahtarını ya da `otpauth://` bağlantısını yapıştır
- ⚡ **Canlı kodlar:** tüm hesapların kodları aynı ekranda; sıradaki kod ve geri sayım halkası da görünür
- 📋 **Tek tıkla kopyalama**
- 🔐 **Şifreli kasa (isteğe bağlı):** PBKDF2 (310.000 tur) + AES-GCM 256
- 💾 **Yedekle ve geri yükle:** JSON dosyası ya da `otpauth://` listesi
- 🔎 Arama, düzenleme, sıralama
- 🧩 SHA-1 / SHA-256 / SHA-512, 6 / 7 / 8 hane, özel süre
- 📴 **Çevrimdışı çalışır (PWA):** telefona "Ana ekrana ekle" ile kurulur
- 🌓 Karanlık ve aydınlık tema

## 🔒 Gizlilik

Auth Easy tamamen statik bir web sayfasıdır. Sunucu, veritabanı, analiz aracı ya da reklam yoktur.
Kodlar tarayıcının yerleşik **Web Crypto API**'si ile [RFC 6238](https://datatracker.ietf.org/doc/html/rfc6238) standardına göre hesaplanır.
Hesaplar yalnızca tarayıcının yerel depolamasında (`localStorage`) tutulur.

> ⚠️ Tarayıcı verilerini temizlersen hesapların da silinir. **Ayarlar → Yedek al** ile düzenli yedek al ve sitelerin verdiği kurtarma kodlarını güvenli bir yerde sakla.

## 🚀 Kendi kopyanı yayınla (GitHub Pages)

1. Bu depoyu **Fork**'la.
2. **Settings → Pages → Build and deployment → Source** alanında **GitHub Actions**'ı seç.
3. `main` dalına yapılan her gönderimde site otomatik yayınlanır: `https://<kullanıcı-adın>.github.io/auth-easy/`

Yerelde denemek için herhangi bir statik sunucu yeterli:

```bash
python3 -m http.server 8000
```

Ardından `http://localhost:8000` adresini aç. Kamera yalnızca `https` ya da `localhost` üzerinde çalışır.

## 📁 Dosyalar

| Dosya | Açıklama |
|---|---|
| `index.html` | Tanıtım (anasayfa) |
| `app.html`, `app.js` | Uygulama |
| `totp.js` | TOTP çekirdeği (RFC 6238 / 4226) |
| `style.css` | Ortak tasarım |
| `sw.js`, `manifest.webmanifest` | Çevrimdışı çalışma ve kurulabilirlik |
| `vendor/jsQR.js` | QR kod çözücü ([jsQR](https://github.com/cozmo/jsQR), Apache-2.0) |

## 📜 Lisans

[MIT](LICENSE.md) © 2026 Mert Yeşil Education and Technology
