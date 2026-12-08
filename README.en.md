<div align="center">

<img src="app/icons/icon-192.png" width="96" alt="Mis fichajes icon">

# Mis fichajes

**Personal time and pay tracker: encrypted, serverless.**
An installable web app (PWA) for clocking your working hours from your phone: a free alternative to paid time-clock apps.

[Castellano](README.md) · **English**

[Open the app](https://mis-fichajes.pages.dev) · [Security](SECURITY.md#english) · [License](LICENSE)

</div>

---

<p align="center">
  <img src="docs/img/fichar.png" width="200" alt="Clock-in screen">
  <img src="docs/img/calendario.png" width="200" alt="Calendar">
  <img src="docs/img/bloqueo.png" width="200" alt="Lock screen">
</p>
<p align="center"><sub>Real screenshots of the running app, with demo data. The interface is in Spanish.</sub></p>

## Features

| | |
|---|---|
| **Clock in/out** | Start, break, resume and finish with one tap, with an 8-second undo. When you clock out you can log tips and a note. |
| **Planned shifts** | Schedule your start time; nothing is counted until you tap **Entrar** (clock in). The reminder arrives as a phone Calendar alarm (5, 10, 15 or 30 minutes before), even with the app closed and without sending data to any server. |
| **Night shifts** | A shift that crosses midnight counts on the day it started. Split shifts are supported. |
| **Pay** | Hourly or fixed monthly salary. Calculates overtime, night premium (22:00–06:00, configurable), holiday and Sunday premium, estimated gross and net pay, and tips. |
| **Pay rises** | You can have different rates by date: each shift is paid at the rate in force that day. |
| **Calendar** | Hours per day, plus days marked as vacation, day off, sick leave, personal leave or public holiday. Tracks your yearly vacation balance. |
| **Payslip and notes** | Compares the estimate with the net amount on your real payslip to spot differences, and lets you keep monthly notes (e.g. surplus hours paid at month end), which also appear in the PDF. |
| **Reports** | Time sheet as PDF, and CSV for Excel, for any period. |
| **Offline** | Works without internet once installed. |

## Security and privacy

Your data **never leaves your phone**: no server, no accounts, no analytics, no third-party requests.

- **AES-256-GCM encryption** of all data, with the key derived from your password using **PBKDF2-SHA256** (600,000 iterations). The password is never stored.
- **Optional password**, which you can turn on or off in Settings. With it, the app **auto-locks** when idle or sent to the background, and after several failed attempts the wait between tries grows. Without it, data is still encrypted with a random, non-exportable key that only exists in that browser, but anyone with the unlocked phone can see it.
- **Encrypted backups** using the same scheme.
- **Strict CSP** with no inline scripts, **Subresource Integrity** on the libraries, and validation of every piece of incoming data.
- **Security headers** (HSTS, `frame-ancestors`, COOP/COEP/CORP, Permissions-Policy) on the deployment.

Details, the tests that were run and the remaining risks are in [SECURITY.md](SECURITY.md#english).

> [!IMPORTANT]
> If you forget your password, **your data cannot be recovered**: that is the price of real encryption. Keep it in a password manager and make backups from time to time.

## Installing on your phone

1. Open **https://mis-fichajes.pages.dev**.
   - **iPhone:** in Safari → Share → **Add to Home Screen**.
   - **Android:** in Chrome → ⋮ menu → **Install app**.
2. Create your password (at least 10 characters) or choose **Usar sin contraseña** (use without a password). You can change this at any time in Settings.
3. In **Ajustes** (Settings), enter your contract hours, your pay and the premiums in your collective agreement.

It installs like an app: its own icon, full screen, offline use, and data kept apart from Safari or Chrome. Deleting the icon deletes its data, so back up first.

## Deploying your own copy

The app is a static site with no build step. Everything that needs publishing is in the [`app/`](app) folder.

**Cloudflare Pages** (recommended, free):
- From this repository: *Workers & Pages → Create → Pages → Connect to Git*. Leave the *build command* empty and set the *build output directory* to `app`.
- Or by upload: *Create → Pages → Upload assets* and drop the `app` folder.

The [`app/_headers`](app/_headers) file applies the security headers automatically.

**Your own server with nginx:** copy `app/` to the server and use [`deploy/nginx-fichajes.conf`](deploy/nginx-fichajes.conf).

> GitHub Pages works for testing but cannot set HTTP headers: the CSP still applies (it ships in a `<meta>` tag), but there is no custom HSTS or `frame-ancestors`.

## Project layout

```
app/                  Deployable site (PWA)
├── index.html        UI and styles
├── app.js            Logic, encryption and storage
├── sw.js             Service worker (offline use, same-origin only)
├── manifest.webmanifest
├── _headers          Security headers (Cloudflare Pages / Netlify)
├── fonts/            Barlow and Barlow Condensed, self-hosted
├── icons/
└── lib/              jsPDF 4.2.1 and jspdf-autotable 5.0.9
deploy/               Example nginx configuration
docs/img/             Screenshots
licenses/             Third-party licenses
```

## Tech

HTML, CSS and JavaScript with no frameworks and no runtime dependencies beyond the PDF libraries included in the repository. Encryption uses the browser's built-in Web Crypto API.

## License

[MIT](LICENSE) © Kristina Solomatova Sabitova.
Third-party components: jsPDF and jspdf-autotable (MIT), and the Barlow fonts (SIL Open Font License 1.1). Their licenses are in [`licenses/`](licenses).

> Amounts are estimates only: your actual collective agreement, income tax and social security can change the figures. This app does not replace your employer's official working-time record.
