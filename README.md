# Updaboxd

Updaboxd es una extensión de Chrome para Letterboxd. Con ella puedes seguir a directores, actores o cualquier persona del equipo de una película, enterarte cuando aparece algo nuevo suyo y mirar tu diario de otra manera: lo que viste un día como hoy, un calendario con los pósters y un mapa del año.

La web con la descarga está en [updaboxd.mgarciap.workers.dev](https://updaboxd.mgarciap.workers.dev).

![La sección Following, con las novedades, los próximos estrenos y la gente que sigues](web/public/shots/following.webp)

La captura usa datos de ejemplo y carteles en dominio público.

## Instalación

Se instala a mano porque no está en la Chrome Web Store. Descarga el .zip desde la [web](https://updaboxd.mgarciap.workers.dev/descargar) o desde la [última versión](https://github.com/mgarcia333/updaboxd/releases/latest), descomprímelo y cárgalo en `chrome://extensions` con el modo de desarrollador activado. Los pasos completos, qué hace cada parte y qué datos guarda están en el [README de la extensión](extension/README.md).

Si algo no funciona, puedes [abrir una incidencia](https://github.com/mgarcia333/updaboxd/issues/new/choose). Lo que cambia en cada versión está en el [registro de cambios](CHANGELOG.md).

## Qué hay en el repositorio

- `extension/` es la extensión, en JavaScript sin dependencias ni compilación.
- `web/` es la página de presentación y descarga, hecha con Nuxt y generada en estático.
- `tools/screenshots/` saca las capturas de la web usando la propia extensión con datos de ejemplo.
- `CHANGELOG.md` es el historial de versiones. La web lo lee al compilar para la página de cambios.

## Trabajar con la web

Hace falta Node 24.11 o superior y npm 11.

```bash
cd web
npm install
npm run dev        # http://localhost:3000
npm run build      # deja el sitio en web/.output/public
npm run preview    # lo compila y lo sirve como lo haría Cloudflare
```

Para rehacer las capturas necesitas tener Google Chrome instalado:

```bash
cd tools/screenshots
npm install
npm run capture
```

## Publicar una versión

Primero subo el número de `version` en `extension/manifest.json` y añado la entrada en `CHANGELOG.md` con el formato `## [x.y.z] - AAAA-MM-DD`. Si los dos no coinciden, la web no compila. Al subir los cambios a `main`, Cloudflare vuelve a publicar la web con la descarga nueva.

La release de GitHub la creo después:

```bash
cd web
npm run prepare:release
node scripts/release-notes.mjs x.y.z > notes.tmp
gh release create vx.y.z public/downloads/updaboxd-x.y.z.zip --title "Updaboxd x.y.z" --notes-file notes.tmp
rm notes.tmp
```

## Despliegue

La web es un Worker de Cloudflare que solo sirve archivos estáticos. Al importar el repositorio valen los ajustes por defecto, con `npx wrangler deploy` como comando de despliegue, porque el `wrangler.jsonc` de la raíz compila la web antes de subirla. Si se usa un dominio propio hay que definir la variable de compilación `SITE_URL`.

## Licencia y créditos

El código tiene licencia [MIT](LICENSE). Los carteles y retratos de las capturas figuran como dominio público en Wikimedia Commons y su procedencia está en la [página de créditos](https://updaboxd.mgarciap.workers.dev/creditos). Las tipografías son Public Sans y Source Serif 4 (SIL OFL) y los datos históricos vienen de Wikidata (CC0).

Es un proyecto personal. No es oficial ni tiene relación con Letterboxd Limited, y Letterboxd es una marca de su propietario.
