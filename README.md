<div align="center">

<img src="web/public/icon.svg" alt="" width="96" height="96">

# Updaboxd

**Lo nuevo para tu Letterboxd: sigue a quien hace cine, entérate de lo que estrena y recuerda lo que viste.**

Extensión de Chrome (Manifest V3) que añade a letterboxd.com lo que le falta, sin que se note qué es suyo y qué no.

[Web y descarga](https://updaboxd.mgarciap.workers.dev) · [Instalación](https://updaboxd.mgarciap.workers.dev/instalar) · [Cambios](CHANGELOG.md) · [Avisar de un fallo](https://github.com/mgarcia333/updaboxd/issues/new/choose)

[![CI](https://github.com/mgarcia333/updaboxd/actions/workflows/ci.yml/badge.svg)](https://github.com/mgarcia333/updaboxd/actions/workflows/ci.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-456?labelColor=2c3440)](LICENSE)

<img src="web/public/shots/following.webp" alt="Vista Following de Updaboxd: novedades, próximos estrenos y personas seguidas" width="900">

<sub>Capturas con datos de ejemplo y carteles en dominio público.</sub>

</div>

## Qué hace

- **Following.** Sigue a directores, actores o cualquier persona del equipo. Updaboxd avisa cuando aparece una película nueva suya, lista sus próximos estrenos en tu país (exportables a `.ics`) y recuerda cuántas has visto.
- **Diario.** «Tal día como hoy», las cuatro películas más conocidas estrenadas en la fecha, un calendario mensual de pósters y un mapa del año con tus rachas.
- **Integrada.** Enlace en el menú, botón *Seguir* en las páginas de persona, franja en la portada e interruptor lista/calendario en tu diario.
- **Privada.** Sin cuenta nueva, sin servidor y sin analítica: todo vive en `chrome.storage.local`.

## Instalar

1. [Descarga el .zip](https://updaboxd.mgarciap.workers.dev/descargar) y descomprímelo en una carpeta fija.
2. Abre `chrome://extensions` y activa **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta `updaboxd`.
4. Entra en letterboxd.com con tu cuenta iniciada.

Desde el código: haz lo mismo eligiendo la carpeta [`extension/`](extension/).

## El repositorio

```
extension/            La extensión. JavaScript puro, sin dependencias ni compilación
  dev/maqueta/        Imitación de Letterboxd para probarla sin conexión
  README.md           Qué hace la extensión y cómo se usa
web/                  Web de presentación y descarga (Nuxt, generada en estático)
  scripts/            Empaqueta el .zip y lee el CHANGELOG antes de compilar
tools/screenshots/    Genera las capturas de la web a partir de la extensión real
CHANGELOG.md          Fuente única del historial de versiones
.github/              Integración continua y plantillas de incidencias
```

## Desarrollo

La web necesita Node 24.11 o superior, con npm 11.

```bash
cd web
npm install
npm run dev        # http://localhost:3000
npm run build      # sitio estático en web/.output/public
npm run preview    # compila y lo sirve con el emulador de Cloudflare
```

Para la extensión no hay nada que compilar: cárgala desde `extension/` y pulsa ↻ tras cada cambio. La maqueta se explica en [su README](extension/README.md#para-tocar-el-código).

### Rehacer las capturas

```bash
cd tools/screenshots
npm install
npm run capture    # usa el Google Chrome instalado
```

Carga los archivos de `extension/` sin modificarlos, rellena su caché con datos de ejemplo y escribe las imágenes en `web/public/shots/`.

## Publicar una versión

1. Sube `version` en [`extension/manifest.json`](extension/manifest.json).
2. Añade la entrada en [`CHANGELOG.md`](CHANGELOG.md) con el formato `## [x.y.z] - AAAA-MM-DD`. Si no coincide con el manifest, la compilación falla.
3. Confirma y sube a `main`. Cloudflare republica la web con la descarga, el registro de cambios y el canal Atom actualizados.
4. Crea la *release* de GitHub con el .zip:

```bash
cd web
npm run prepare:release
node scripts/release-notes.mjs x.y.z > notes.tmp
gh release create vx.y.z public/downloads/updaboxd-x.y.z.zip --title "Updaboxd x.y.z" --notes-file notes.tmp
rm notes.tmp
```

## Despliegue en Cloudflare

La web es un Worker de solo archivos estáticos. En **Workers & Pages → Create → Import a repository** sirven los valores por defecto:

| Ajuste | Valor |
|---|---|
| Nombre del proyecto | `updaboxd` |
| Root directory | `/` |
| Build command | vacío |
| Deploy command | `npx wrangler deploy` |

El [`wrangler.jsonc`](wrangler.jsonc) de la raíz compila la web antes de subirla. También funciona con `web` como Root directory y `npm run build` como Build command, usando [`web/wrangler.jsonc`](web/wrangler.jsonc).

Con un dominio propio, añade la variable de compilación `SITE_URL` para que las URL canónicas, el mapa del sitio y el canal Atom apunten a él.

También se puede publicar a mano con `cd web && npm run deploy`.

## Estado

Updaboxd está en la serie 0.x. Letterboxd no ofrece una API abierta, así que la extensión lee el HTML de la web y un cambio en ella puede romper algo. Las partes más delicadas se cuentan en [el README de la extensión](extension/README.md#cosas-a-tener-en-cuenta).

## Licencia y créditos

Código bajo licencia [MIT](LICENSE). Los carteles y retratos de las capturas figuran como dominio público en Wikimedia Commons ([procedencia](https://updaboxd.mgarciap.workers.dev/creditos)). Tipografías Public Sans y Source Serif 4 (SIL OFL). Datos históricos de Wikidata (CC0).

Proyecto personal no oficial, sin afiliación ni respaldo de Letterboxd Limited. Letterboxd es una marca de su propietario.
