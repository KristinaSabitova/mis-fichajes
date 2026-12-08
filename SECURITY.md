# Seguridad · Security

**Castellano** · [English](#english)

## Modelo de amenazas

Mis fichajes guarda datos personales (horarios, sueldo, propinas, ausencias) **solo en el dispositivo**. No hay servidor, cuentas ni sincronización. Por tanto, los riesgos principales son: alguien con acceso al móvil o a una copia de seguridad, código malicioso inyectado en la app y la manipulación del código publicado.

## Controles

**Cifrado en reposo**
- AES-GCM de 256 bits. La clave se deriva con PBKDF2-SHA256 (600.000 iteraciones, lo que recomienda OWASP) y una sal aleatoria de 16 bytes.
- Cada escritura usa un IV aleatorio nuevo de 12 bytes, con datos autenticados (AAD) propios de la app. Si alguien manipula el texto cifrado, el descifrado falla.
- La clave no se puede exportar y vive solo en memoria. La contraseña no se guarda.
- Las copias de seguridad usan el mismo esquema. Sin contraseña en la app, cada copia pide su propia contraseña, porque es un archivo que sale del móvil.
- **Modo sin contraseña (opcional):** se usa una clave AES-256 aleatoria, generada con `extractable: false` y guardada en IndexedDB. Los datos siguen cifrados en reposo y la clave no se puede leer ni exportar, pero cualquiera con acceso al navegador desbloqueado puede abrir la app. Quitar la contraseña exige escribir la actual. Si la clave del navegador desaparece, la app no borra nada por su cuenta: avisa, y solo se empieza de cero escribiendo BORRAR.

**Acceso**
- Contraseña de al menos 10 caracteres.
- A partir del tercer intento fallido, la espera entre intentos crece de forma exponencial, hasta 5 minutos. Es un freno en la interfaz: frente a un ataque sin conexión, la protección real es el coste de PBKDF2.
- Bloqueo automático por inactividad (1–15 min) o en segundo plano. El contenido se difumina en el selector de apps.

**Integridad y superficie de ataque**
- CSP: `default-src 'none'; script-src 'self'`, sin scripts en línea, con `connect-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'` y `frame-ancestors 'none'`.
- Subresource Integrity (SHA-384) en las librerías que se cargan bajo demanda.
- Ningún recurso de terceros: las fuentes y las librerías se sirven desde el propio dominio.
- Se comprueban el tipo, el formato y el rango de todos los datos al importar y al leer del almacenamiento, y todo se escapa al mostrarlo.
- Las celdas del CSV que empiezan por `= + - @` se neutralizan (inyección de fórmulas).
- El service worker solo atiende peticiones del propio origen.
- La app se vacía si se carga dentro de un iframe.
- Cabeceras: HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, Permissions-Policy, COOP, COEP y CORP.

**Dependencias**
- jsPDF 4.2.1 y jspdf-autotable 5.0.9, con los CVE-2025-29907, CVE-2025-57810 y CVE-2025-68428 corregidos. `npm audit`: 0 vulnerabilidades a 7 de diciembre de 2026.

## Pruebas realizadas

Automatizadas con Playwright y Chromium, sirviendo la app con las cabeceras de producción:

- El almacenamiento no contiene ningún dato en claro: solo un sobre cifrado.
- Contraseñas incorrectas rechazadas y frenado de intentos activo.
- Un texto cifrado manipulado (un bit cambiado) se rechaza.
- Una copia de seguridad cifrada se restaura en otro "dispositivo" con su contraseña, y se rechaza con una contraseña incorrecta.
- Restaurar una copia maliciosa (XSS en todos los campos, `__proto__`, rutas falsas, fórmulas CSV) no ejecuta nada: 0 elementos inyectados, sin contaminación de prototipos y con las entradas inválidas descartadas.
- Sin peticiones a otros orígenes. La app no se renderiza dentro de un iframe.
- Se ha verificado que el despliegue en producción sirve los mismos archivos (mismo hash SHA-256) y las 9 cabeceras.

## Riesgos que quedan

- Sin la contraseña, los datos no se pueden recuperar.
- Mientras la app está desbloqueada, los datos están descifrados en la memoria del navegador.
- Un dispositivo comprometido (malware con acceso al navegador) queda fuera de lo que una app web puede proteger.
- Los PDF y CSV exportados no van cifrados.
- `style-src` admite `'unsafe-inline'` por los atributos `style` de la interfaz. No permite ejecutar código.
- Quien controle este repositorio o la cuenta de despliegue controla el código de la app: ambas cuentas deben tener 2FA.

## Informar de una vulnerabilidad

Usa **Security → Report a vulnerability** en este repositorio (aviso privado). No abras un *issue* público con los detalles.

---

<a id="english"></a>
# English

[Castellano](#seguridad--security) · **English**

## Threat model

Mis fichajes stores personal data (schedules, pay, tips, absences) **only on the device**. There is no server, no accounts and no sync. The main risks are therefore: someone with access to the phone or to a backup, malicious code injected into the app, and tampering with the published code.

## Controls

**Encryption at rest**
- AES-GCM with a 256-bit key. The key is derived with PBKDF2-SHA256 (600,000 iterations, as OWASP recommends) and a random 16-byte salt.
- Every write uses a fresh random 12-byte IV, with app-specific authenticated data (AAD). If someone tampers with the ciphertext, decryption fails.
- The key cannot be exported and lives only in memory. The password is never stored.
- Backups use the same scheme. When the app has no password, each backup asks for its own password, because it is a file that leaves the phone.
- **Password-less mode (optional):** a random AES-256 key, generated with `extractable: false` and stored in IndexedDB. Data stays encrypted at rest and the key cannot be read or exported, but anyone with access to the unlocked browser can open the app. Turning the password off requires the current one. If the browser key disappears, the app deletes nothing on its own: it warns you, and you only start over by typing BORRAR.

**Access**
- Password of at least 10 characters.
- From the third failed attempt, the wait between attempts grows exponentially, up to 5 minutes. This is a UI brake: against an offline attack, the real protection is the cost of PBKDF2.
- Auto-lock on inactivity (1–15 min) or when sent to the background. Content is blurred in the app switcher.

**Integrity and attack surface**
- CSP: `default-src 'none'; script-src 'self'`, no inline scripts, with `connect-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'` and `frame-ancestors 'none'`.
- Subresource Integrity (SHA-384) on the libraries loaded on demand.
- No third-party resources: fonts and libraries are served from the app's own domain.
- All data has its type, format and range checked on import and when read from storage, and everything is escaped before it is displayed.
- CSV cells starting with `= + - @` are neutralised (formula injection).
- The service worker only handles same-origin requests.
- The app blanks itself if loaded inside an iframe.
- Headers: HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, Permissions-Policy, COOP, COEP and CORP.

**Dependencies**
- jsPDF 4.2.1 and jspdf-autotable 5.0.9, with CVE-2025-29907, CVE-2025-57810 and CVE-2025-68428 fixed. `npm audit`: 0 vulnerabilities as of 7 December 2026.

## Tests performed

Automated with Playwright and Chromium, serving the app with the production headers:

- Storage contains no plaintext data: only an encrypted envelope.
- Wrong passwords are rejected and attempt throttling works.
- Tampered ciphertext (one bit flipped) is rejected.
- An encrypted backup restores on another "device" with its password, and is rejected with a wrong one.
- Restoring a malicious backup (XSS in every field, `__proto__`, fake paths, CSV formulas) executes nothing: 0 injected elements, no prototype pollution, and invalid entries dropped.
- No requests to other origins. The app does not render inside an iframe.
- The production deployment was verified to serve the same files (same SHA-256 hash) and all 9 headers.

## Remaining risks

- Without the password, the data cannot be recovered.
- While the app is unlocked, the data is decrypted in the browser's memory.
- A compromised device (malware with access to the browser) is beyond what any web app can protect against.
- Exported PDF and CSV files are not encrypted.
- `style-src` allows `'unsafe-inline'` because of the UI's `style` attributes. This does not allow code execution.
- Whoever controls this repository or the deployment account controls the app's code: both accounts must use 2FA.

## Reporting a vulnerability

Use **Security → Report a vulnerability** in this repository (private advisory). Please do not open a public issue with the details.
