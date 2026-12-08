<div align="center">

<img src="app/icons/icon-192.png" width="96" alt="Icono de Mis fichajes">

# Mis fichajes

**Control de jornada y sueldo personal, cifrado y sin servidor.**
Una app web instalable (PWA) para fichar tus horas desde el móvil, una alternativa gratuita a las apps de fichaje de pago.

**Castellano** · [English](README.en.md)

[Abrir la app](https://mis-fichajes.pages.dev) · [Seguridad](SECURITY.md) · [Licencia](LICENSE)

</div>

---

<p align="center">
  <img src="docs/img/fichar.png" width="200" alt="Pantalla de fichar">
  <img src="docs/img/calendario.png" width="200" alt="Calendario">
  <img src="docs/img/bloqueo.png" width="200" alt="Pantalla de bloqueo">
</p>
<p align="center"><sub>Capturas reales de la app en funcionamiento, con datos de demostración.</sub></p>

## Qué hace

| | |
|---|---|
| **Fichar** | Entrada, pausa, vuelta y salida con un toque, y 8 segundos para deshacer. Al salir puedes apuntar las propinas y una nota. |
| **Turnos previstos** | Programas la hora de entrada y la app no cuenta nada hasta que pulsas **Entrar**. El aviso llega como alarma del Calendario del móvil (5, 10, 15 o 30 minutos antes), aunque la app esté cerrada y sin enviar datos a ningún servidor. |
| **Turnos de noche** | Un turno que pasa de medianoche cuenta en el día en que empezó. También admite turno partido. |
| **Sueldo** | Puedes cobrar por horas o con sueldo fijo. Calcula horas extra, plus de nocturnidad (22:00–06:00, configurable), plus de festivos y domingos, bruto y neto estimados, y propinas. |
| **Subidas de sueldo** | Puedes tener tarifas distintas según la fecha: cada turno se calcula con la que estaba vigente ese día. |
| **Calendario** | Horas de cada día y días de vacaciones, libre, baja, asuntos propios o festivo. Lleva la cuenta de las vacaciones del año. |
| **Nómina y notas** | Compara la estimación con el neto real de tu nómina para detectar diferencias, y apunta notas de cada mes (por ejemplo, horas sobrantes pagadas a final de mes), que también salen en el PDF. |
| **Informes** | Registro de jornada en PDF y CSV para Excel, de cualquier periodo. |
| **Sin conexión** | Funciona sin internet una vez instalada. |

## Seguridad y privacidad

Tus datos **no salen nunca del móvil**: no hay servidor, cuentas, analítica ni peticiones a terceros.

- **Cifrado AES-256-GCM** de todos los datos, con la clave derivada de tu contraseña por **PBKDF2-SHA256** (600.000 iteraciones). La contraseña no se guarda en ningún sitio.
- **Contraseña opcional**, que puedes activar o desactivar en Ajustes. Con ella, la app se **bloquea sola** cuando no la usas o pasa a segundo plano, y tras varios intentos fallidos la espera entre intentos crece. Sin ella, los datos se cifran igualmente con una clave aleatoria que no se puede exportar y solo existe en ese navegador, pero cualquiera con el móvil desbloqueado podrá verlos.
- **Copias de seguridad cifradas** con el mismo esquema.
- **CSP estricta** sin scripts en línea, **Subresource Integrity** en las librerías y validación de todo dato que entra.
- **Cabeceras de seguridad** (HSTS, `frame-ancestors`, COOP/COEP/CORP, Permissions-Policy) en el despliegue.

Los detalles, las pruebas realizadas y los riesgos que quedan están en [SECURITY.md](SECURITY.md).

> [!IMPORTANT]
> Si olvidas la contraseña, **los datos no se pueden recuperar**: es la contrapartida de un cifrado de verdad. Guárdala en un gestor de contraseñas y haz copias de seguridad de vez en cuando.

## Instalación en el móvil

1. Abre **https://mis-fichajes.pages.dev**.
   - **iPhone:** en Safari → Compartir → **Añadir a pantalla de inicio**.
   - **Android:** en Chrome → menú ⋮ → **Instalar app**.
2. Crea tu contraseña (mínimo 10 caracteres) o elige **Usar sin contraseña**. Puedes cambiarlo cuando quieras en Ajustes.
3. En **Ajustes**, indica tus horas de contrato, lo que cobras y los pluses de tu convenio.

Se instala como una app: icono propio, pantalla completa, funcionamiento sin conexión y datos aislados de Safari o Chrome. Si borras el icono, se borran sus datos, así que haz antes una copia de seguridad.

## Desplegar tu propia copia

La app es un sitio estático, sin pasos de compilación. Todo lo que hay que publicar está en la carpeta [`app/`](app).

**Cloudflare Pages** (recomendado, gratuito):
- Desde este repositorio: *Workers & Pages → Create → Pages → Connect to Git*. Deja el *build command* vacío y pon `app` como *build output directory*.
- O subiendo la carpeta: *Create → Pages → Upload assets* y arrastra la carpeta `app`.

El archivo [`app/_headers`](app/_headers) aplica automáticamente las cabeceras de seguridad.

**Servidor propio con nginx:** copia `app/` al servidor y usa [`deploy/nginx-fichajes.conf`](deploy/nginx-fichajes.conf).

> GitHub Pages sirve para probarla, pero no permite poner cabeceras HTTP: la CSP se mantiene (va en una etiqueta `<meta>`), pero no hay HSTS propio ni `frame-ancestors`.

## Estructura

```
app/                  Sitio publicable (PWA)
├── index.html        Interfaz y estilos
├── app.js            Lógica, cifrado y almacenamiento
├── sw.js             Service worker (uso sin conexión, solo mismo origen)
├── manifest.webmanifest
├── _headers          Cabeceras de seguridad (Cloudflare Pages / Netlify)
├── fonts/            Barlow y Barlow Condensed, servidas en local
├── icons/
└── lib/              jsPDF 4.2.1 y jspdf-autotable 5.0.9
deploy/               Configuración de ejemplo para nginx
docs/img/             Capturas
licenses/             Licencias de terceros
```

## Tecnología

HTML, CSS y JavaScript sin frameworks ni dependencias en tiempo de ejecución, más allá de las librerías del PDF incluidas en el repositorio. El cifrado usa la Web Crypto API nativa del navegador.

## Licencia

[MIT](LICENSE) © Kristina Solomatova Sabitova.
Componentes de terceros: jsPDF y jspdf-autotable (MIT), y las fuentes Barlow (SIL Open Font License 1.1). Sus licencias están en [`licenses/`](licenses).

> Los importes son estimaciones orientativas: el convenio, el IRPF y la Seguridad Social reales pueden cambiar las cifras. Esta app no sustituye al registro de jornada oficial de la empresa.
