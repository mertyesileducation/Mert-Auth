<div align="center">

<img src="icon.svg" width="88" alt="Auth Easy">

# Auth Easy

**A free, ad-free two-factor authentication (2FA) app that runs in your browser.**

Get the 6-digit sign-in code for GitHub, Google, Instagram and any site that supports 2FA in seconds.
No install, no account. Your keys never leave your device.

**[🚀 Open the app](https://mertyesileducation.github.io/auth-easy/app.html)** · **[🌐 Website](https://mertyesileducation.github.io/auth-easy/)**

English · [Türkçe](#-türkçe)

</div>

---

## ✨ Features

- 📷 **QR code scanning:** scan with your camera, upload a screenshot, drag and drop, or paste with Ctrl+V
- ⌨️ **Manual entry:** paste the setup key or an `otpauth://` link
- ⚡ **Live codes:** every account's code on one screen, with the next code and a countdown ring
- 📋 **One-click copy**
- 🔐 **Encrypted vault (optional):** PBKDF2 (310,000 iterations) + AES-GCM 256
- 💾 **Back up and restore:** JSON file or an `otpauth://` list
- 🔎 Search, edit and reorder
- 🧩 SHA-1 / SHA-256 / SHA-512, 6 / 7 / 8 digits, custom period
- 📴 **Works offline (PWA):** install it with "Add to Home Screen"
- 🌓 Dark and light themes
- 🌍 English and Turkish (open with `?lang=tr` for Turkish)

## 🔒 Privacy

Auth Easy is a fully static web page. There is no server, database, analytics or ads.
Codes are computed with the browser's built-in **Web Crypto API** following [RFC 6238](https://datatracker.ietf.org/doc/html/rfc6238).
Accounts are stored only in the browser's local storage (`localStorage`).

> ⚠️ If you clear your browser data, your accounts are deleted too. Back up regularly from **Settings → Back up**, and keep the recovery codes that sites give you somewhere safe.

## 🚀 Host your own copy (GitHub Pages)

1. **Fork** this repository.
2. Under **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**.
3. Every push to `main` publishes the site at `https://<your-username>.github.io/auth-easy/`

To try it locally, any static server will do:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The camera only works over `https` or on `localhost`.

## 📁 Files

| File | Description |
|---|---|
| `index.html` | Website (landing page) |
| `app.html`, `app.js` | The app |
| `totp.js` | TOTP core (RFC 6238 / 4226) |
| `i18n.js` | English and Turkish texts |
| `style.css` | Shared design |
| `sw.js`, `manifest.webmanifest` | Offline support and installability |
| `vendor/jsQR.js` | QR code decoder ([jsQR](https://github.com/cozmo/jsQR), Apache-2.0) |

To add a language, copy the `en` block in `i18n.js`, translate it, and add the language code to `LANGS`.

## 📜 License

[MIT](LICENSE.md) © 2026 Mert Yeşil Education and Technology

---

## 🇹🇷 Türkçe

**Auth Easy**, tarayıcında çalışan ücretsiz ve reklamsız bir iki adımlı doğrulama (2FA) uygulamasıdır. GitHub, Google, Instagram ve 2FA destekleyen her sitenin 6 haneli kodunu saniyeler içinde üretir. Kurulum ve üyelik gerekmez; anahtarların cihazından hiç çıkmaz.

- QR kodu kamerayla tara, ekran görüntüsü yükle ya da kurulum anahtarını yapıştır.
- Tüm hesapların kodları canlı olarak aynı ekranda; koda tıklayınca kopyalanır.
- İsteğe bağlı şifreli kasa (AES-256), yedekleme ve geri yükleme.
- İnternet olmadan çalışır, telefona uygulama gibi kurulur.

Uygulama varsayılan olarak İngilizce açılır. Sağ üstteki **TR** düğmesiyle Türkçeye geçebilir ya da bağlantının sonuna `?lang=tr` ekleyebilirsin. Seçimin hatırlanır.

**[🚀 Uygulamayı Türkçe aç](https://mertyesileducation.github.io/auth-easy/app.html?lang=tr)**
