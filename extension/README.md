# Updaboxd

Extensión de Chrome (Manifest V3) que añade a **letterboxd.com** dos cosas que la web no tiene:

1. **Following**: seguir a directores, actores o cualquier persona del equipo, recibir avisos cuando aparece una película nueva suya, ver sus próximos estrenos en tu país y cuántas de sus películas has visto.
2. **Diario**: "Tal día como hoy" (lo que viste este día en años anteriores), las 4 películas más conocidas **estrenadas** un día como hoy, un calendario mensual con pósters y un mapa del año con tus rachas.

Es JavaScript puro, sin dependencias ni compilación. Todo se guarda en el navegador (`chrome.storage.local`), sin servidor propio.

Versión actual: **0.4.0**

---

## Índice

1. [Instalar y probar](#1-instalar-y-probar)
2. [Principios de diseño (importante)](#2-principios-de-diseño-importante)
3. [Qué hace y dónde aparece](#3-qué-hace-y-dónde-aparece)
4. [Arquitectura y archivos](#4-arquitectura-y-archivos)
5. [Modelo de datos](#5-modelo-de-datos)
6. [Fuentes de datos y selectores de Letterboxd](#6-fuentes-de-datos-y-selectores-de-letterboxd)
7. [Rendimiento](#7-rendimiento)
8. [Maqueta de pruebas (`dev/maqueta`)](#8-maqueta-de-pruebas-devmaqueta)
9. [Estado: qué está probado y qué no](#9-estado-qué-está-probado-y-qué-no)
10. [Historial de cambios](#10-historial-de-cambios)
11. [Ideas pendientes](#11-ideas-pendientes)
12. [Depurar](#12-depurar)

---

## 1. Instalar y probar

1. Abre `chrome://extensions` y activa **Modo de desarrollador**.
2. Pulsa **Cargar descomprimida** y elige esta carpeta (la que contiene `manifest.json`).
3. Entra en letterboxd.com **con tu cuenta iniciada**. El usuario se detecta solo.
4. Tras cambiar código: pulsa ↻ en la tarjeta de la extensión y recarga la pestaña de Letterboxd.

La carpeta `dev/` no la usa la extensión. Chrome la ignora y puedes excluirla si algún día se publica.

---

## 2. Principios de diseño (importante)

Son las preferencias del autor y deben respetarse en cualquier cambio:

- **Totalmente integrado en Letterboxd.** No debe notarse qué parte es de la extensión. Se usan la misma paleta, las mismas tipografías (heredadas de la página), las mismas cabeceras de sección y los mismos pósters. **Nada de aspecto "generado por IA"**: sin tarjetas con degradados, sin pastillas de colores, sin paneles de estadísticas llamativos, sin emojis.
- **Sencillo, sin ajustes.** La extensión decide sola cómo funcionar. No hay pestaña de Ajustes. El usuario se detecta automáticamente, las novedades se buscan cada 6 horas y los avisos siempre están activos. El **único** ajuste es el país de los estrenos, que se elige en el propio título de la sección ("Próximos estrenos en España ▾").
- **Ligera.** No debe ralentizar Chrome ni cargar Letterboxd: peticiones en cola, mucha caché y observadores que se apagan solos.
- **Elementos nativos antes que imitaciones.** El enlace "Following" del menú es un **clon** de un elemento real del menú. En la página de una persona se usa el contador nativo "You've watched X of Y" en lugar de uno propio.
- **Idioma:** la interfaz está en español de España.

### Paleta (la de Letterboxd)

| Uso | Color |
|---|---|
| Fondo de página | `#14181c` |
| Líneas finas, fondos de póster vacío | `#2c3440` |
| Línea bajo cabeceras de sección, panel de acciones | `#456` |
| Texto normal | `#9ab` |
| Texto secundario | `#678` |
| Enlaces y nombres | `#def` (hover `#40bcf4`) |
| Títulos de película | `#fff`, tipografía serif de la página (`--upd-serif`) |
| Verde (vistas, estrellas, acento) | `#00e054` / `#00c030` |
| Naranja (me gusta) | `#ff9010` |

Las cabeceras de sección van en mayúsculas pequeñas: 12px, `letter-spacing: .075em` y una línea `#456` debajo. Si hay un enlace, va a la derecha en 11px. Todo el CSS está bajo el prefijo `.upd` para no pisar estilos de Letterboxd.

---

## 3. Qué hace y dónde aparece

| Lugar en Letterboxd | Qué añade |
|---|---|
| Barra de navegación | Enlace **Following**, clonado de "Journal" (o "Members"). Mismo estilo; se oculta a la vez que el original en ventanas estrechas |
| `letterboxd.com/#updaboxd` | Vista **Following**: novedades (rejilla de pósters), próximos estrenos en tu país (filas como el diario, exportables a `.ics`), y en la columna derecha "Sigues a N" (foto, nombre, rol, "X de Y vistas") |
| `letterboxd.com/#updaboxd/diario` | Vista **Diario**: Tal día como hoy (4 años y "Ver N años más"), "Estrenadas un 5 de diciembre", calendario mensual con navegación, mapa del año clicable y estadísticas en la columna derecha |
| Página de una persona (`/director/…`, `/actor/…` y unos 25 roles más) | Botón **Seguir** en la columna derecha, encima del contador nativo |
| Portada | Franja "Tal día como hoy" (se oculta si no hay nada) |
| Diario nativo (`/<usuario>/films/diary/`) | Interruptor **Lista / Calendario** |
| Icono de la extensión | Abre Following. Su número indica las novedades sin ver |
| Notificaciones de Chrome | "Nueva película de X" al detectar novedades |

Comportamientos clave:

- **Seguir a alguien**: guarda su filmografía visible como referencia y lanza una comprobación completa en segundo plano. **La primera comprobación no genera novedades**, solo fija la referencia.
- **Novedades**: solo se avisa de películas del año pasado, de este año, futuras o sin año. Así no se notifican créditos antiguos recién catalogados.
- **Calendario**: si el mes actual está vacío, se abre en el anterior. Al hacer clic en un día verde del mapa del año, el calendario salta a ese mes y marca el día.
- **#updaboxd** se monta *dentro* de `#content`. Los demás hijos de `#content` se ocultan por CSS (`html.upd-mode`), y un `setInterval` de 1 s lo vuelve a montar si la portada se repinta. Esto arregló un fallo: la vista desaparecía al recargar.

---

## 4. Arquitectura y archivos

```
manifest.json
background.js          Service worker: alarmas, comprobación de novedades, notificaciones,
                       contador del icono, consulta a Wikidata, limpieza de caché
src/core.js            Espacio de nombres global `Updaboxd` (R). Almacenamiento, caché con TTL,
                       personas seguidas (R.people), utilidades, parseo por regex
                       (sirve también en el service worker, que no tiene DOMParser)
src/api.js             Lectura de datos desde la página (DOMParser): diario, pósters,
                       fechas de estreno por país, foto de persona, estrenos históricos
src/ui.js              Piezas de interfaz: póster, estrellas, sección, avisos, avatar
src/view-following.js  Vista Following
src/view-diary.js      Vistas del diario: tal día como hoy, estrenadas hoy, calendario,
                       mapa del año + estadísticas
src/content.js         Integración en cada página: menú, montaje de #updaboxd, botón Seguir,
                       portada, interruptor del diario. Es el punto de arranque
src/updaboxd.css          Todos los estilos
icons/                 Iconos (3 puntos naranja/verde/azul; el verde con "+")
dev/maqueta/           Maqueta de Letterboxd para probar sin conexión (ver sección 8)
```

- Los content scripts **no son módulos ES**. Se cargan en el orden del manifest y comparten `globalThis.Updaboxd`.
- `background.js` hace `importScripts("src/core.js")`. Por eso `core.js` no puede usar `window` ni el DOM.
- Mensajes del content script al service worker (`chrome.runtime.sendMessage`):
  - `{type:"checkNow", key?}`: comprobar novedades (de todos o de una persona). Devuelve `{found}`.
  - `{type:"updateBadge"}`: actualizar el número del icono.
  - `{type:"openView"}`: abrir o enfocar `letterboxd.com/#updaboxd`.
  - `{type:"historyFilms", month, day}`: consultar Wikidata. Devuelve `{items:[{qid, imdb, date, links}]}`.
  - `{type:"reschedule"}`: reprogramar la alarma (ya no se usa desde la interfaz).

---

## 5. Modelo de datos

Todo en `chrome.storage.local` (permiso `unlimitedStorage`):

| Clave | Contenido |
|---|---|
| `settings` | `{ username, country: "Spain", intervalHours: 6, notify: true, diaryView: "list"\|"cal" }`. `username` se rellena solo |
| `followIndex` | `["director/martin-scorsese", "actor/paul-mescal", …]` |
| `p:<rol>/<slug>` | `{ key, role, slug, name, avatar, addedAt, lastChecked, lastError, baselineDone, progress:{seen,total}, films:{ <slug>: {name, year, poster, watched, firstSeen} } }` |
| `news` | `[{ id, personKey, personName, role, slug, name, year, detectedAt, seen }]` (máx. 200) |
| `lastRun` | Marca de tiempo de la última comprobación |
| `c:<clave>` | Caché `{ v, t }`. La duración se decide al leer (`R.cache.get(key, ttl)`) |

Claves de caché y duración:

| Clave | Duración |
|---|---|
| `c:v2:diary:<user>:<AAAA-MM>` | Mes actual 20 min, mes anterior 2 días, el resto 60 días |
| `c:miss:…` | Página del diario sin tabla: se reintenta pasadas 6 h (o 20 min si es el mes actual) |
| `c:poster:<slug>` | 30 días |
| `c:release:<slug>:<país>` | 3 días; 60 días si el estreno ya pasó |
| `c:avatar:<rol>/<slug>` | 30 días |
| `c:imdb:<tt…>` | 1 año (de IMDb a slug de Letterboxd) |
| `c:releasedOn:<m>-<d>` y `c:history:<m>-<d>` | 6 meses |

`background.js → pruneCache()` borra las entradas `c:` de más de 90 días después de cada comprobación.

---

## 6. Fuentes de datos y selectores de Letterboxd

**La API oficial de Letterboxd no está disponible** (solo bajo petición), así que todo sale del HTML de la web, con la sesión del usuario. Los selectores se tomaron de proyectos de código abierto activos en 2026 (letterboxdpy, Letterboxd-Extras, letterboxd-tweaks). Si Letterboxd cambia su HTML, se tocan estos puntos:

| Dato | Origen | Código |
|---|---|---|
| Pósters de una página | Elementos con `data-item-slug` y `data-item-name="Título (Año)"` (antes `data-film-slug`) | `core.js → parsePostersFromHtml` (regex), `content.js → filmsInPage` (DOM) |
| Película vista | `[data-watched="true"]` dentro del póster (solo con sesión iniciada) | `content.js → filmsInPage` |
| Contador nativo | `.progress-panel .js-progress-count` y el texto "of N" | `content.js → nativeProgress` |
| Nombre de la persona | `span.name` o `h1` (quitando `.context`) | `content.js → personName` |
| Foto de la persona | `.avatar.person-image img` (src, data-src, srcset), estilo `background-image` u `og:image` | `api.js → R.findAvatar`, `core.js → R.avatarFromHtml` |
| Columna derecha de persona | `.sidebar .progress-panel` o `.sidebar .actions` (el botón Seguir va justo antes) | `content.js → enhancePerson` |
| Filmografía en segundo plano | `/<rol>/<slug>/by/release/` (3 páginas). Si falla, `/<rol>/<slug>/` (8 páginas) y `/page/N/` | `background.js → fetchPersonFilms` |
| Diario | `/<user>/films/diary/for/AAAA/MM/` (50 por página, `/page/N/`). Tabla `#diary-table`, filas `tr[data-viewing-id]`. Fecha en el enlace `…/AAAA/MM/DD` (con o sin `/` final). Nota en la clase `rated-N` (N/2). `.icon-liked`. Revisionado si `td.*rewatch` no tiene `icon-status-off` | `api.js → parseDiary` |
| Imagen del póster | `GET /film/<slug>/poster/std/150/` (JSON con `url`); respaldo `/film/<slug>/json/` (`image150`) | `api.js → poster` |
| Estreno por país | Página `/film/<slug>/`, panel `#tab-panel-releases` (o `#tab-releases`). Se recorre en orden: tipo (Theatrical, Digital…), fecha "12 Dec 2026", país. Preferencia: cines, luego digital/físico/TV y por último festival | `api.js → parseRelease` |
| Usuario conectado | Enlace del menú de cuenta a `/<user>/films/diary/`, `person.username` en scripts o el avatar del menú | `content.js → detectUsername` |
| Menú | `.main-nav .navitems > li.main-nav-journal` (o `li.main-nav-people`), clonado | `content.js → injectNav` |
| Contenedor principal | `#content` (y `#content .content-wrap` para la portada) | `content.js` |
| De IMDb a película | `letterboxd.com/imdb/<tt…>/` redirige a `/film/<slug>/` (se usa `res.url`) | `api.js → filmFromImdb` |

**Estrenadas un día como hoy** (Wikidata, `background.js → historyFilms`):
- **Consulta principal:** toma las películas (`wd:Q11424`) con IMDb y al menos 35 sitelinks, y calcula la **primera** fecha de publicación con precisión de día (`p:P577/psv:P577`, `timePrecision 11`). Filtra por mes y día y ordena por sitelinks, que es la medida de "fama".
- **Respaldo:** si la principal tarda más de 30 s o falla, se usa otra más simple (`wdt:P577` y 60 sitelinks o más).
- Se muestran las 4 primeras que se resuelven en Letterboxd.

---

## 7. Rendimiento

- **Cola de peticiones:** `R.queue(3, 200)`, como mucho 3 a la vez y 200 ms entre peticiones.
- **Tal día como hoy:** lee el **mes completo** de cada año, en bloques de 4 años, y para tras 3 años seguidos sin nada en ese mes (máximo 25 años). Solo hace peticiones la primera vez de cada mes.
- **Mapa del año:** 12 meses en caché; solo el mes actual se refresca a menudo.
- **Pósters:** se cargan con `IntersectionObserver`, solo cuando entran en pantalla.
- **Observadores:**
  - Página de persona: `MutationObserver` que se apaga a los 20 s.
  - Portada: se recoloca durante 15 s.
  - `#updaboxd`: comprobación cada 1 s solo mientras la vista está abierta.
  - Menú: un `ResizeObserver`.
- **Service worker:**
  - **Alarma:** cada 6 h. Al iniciar Chrome no se repite la comprobación si se hizo hace menos de 3 h.
  - **Comprobaciones:** una persona tras otra, con pausas de 0,9 a 1,5 s.
  - **Caché:** las entradas de más de 90 días se borran.
- **Permisos mínimos:** `storage`, `unlimitedStorage`, `alarms`, `notifications`, y acceso a `letterboxd.com`, `*.ltrbxd.com` y `query.wikidata.org`.

---

## 8. Maqueta de pruebas (`dev/maqueta`)

Una imitación de Letterboxd para probar sin conexión: simula `chrome.*`, las respuestas de letterboxd.com, Wikidata y el repintado de la portada.

```bash
cd dev/maqueta
python3 server.py                  # http://127.0.0.1:8765
pip install playwright && playwright install chromium
python3 shoot.py                   # capturas en dev/maqueta/shots/ y errores de consola
python3 shoot.py following diario  # solo algunas
python3 flow.py                    # flujo: seguir → nueva película → novedad
```

| Archivo | Qué hace |
|---|---|
| `server.py` | Sirve la maqueta (cabecera, menú y `#content`) y carga la extensión desde `../../` |
| `stub.js` | Simula `chrome.storage`/`runtime` e intercepta `fetch` con datos inventados (personas, diario, estrenos, `/imdb/`) |
| `seed.js` | Con `?seed=1`, rellena 4 personas seguidas y algunas novedades |
| `page.js` | Pinta el contenido de cada ruta (persona, diario, portada) |

Rutas útiles: `/?seed=1#updaboxd`, `/?seed=1#updaboxd/diario`, `/?seed=1`, `/director/kelly-reichardt/?seed=1`, `/director/celine-song/`, `/pablo/films/diary/`.

**Ojo:** la maqueta usa la estructura *supuesta* de Letterboxd. Que algo funcione en la maqueta no garantiza que funcione en la web real.

---

## 9. Estado: qué está probado y qué no

Comprobado en la web real (por capturas del autor):
- El diario se lee bien (tal día como hoy, estadísticas del año, mapa).
- El montaje dentro de `#content` y el fondo correcto (v0.2.1).

Probado solo en la maqueta (falta confirmarlo en la web real):
- El menú clonado: que existan `li.main-nav-journal` o `li.main-nav-people` y que el texto se sustituya bien.
- La foto de la persona (`.avatar.person-image`, `og:image`).
- La consulta a Wikidata y su tiempo de respuesta.
- Las **fechas de estreno por país**. Es la parte menos segura: nadie más parsea esa pestaña. Si falla, las películas salen en "Sin fecha en España".
- La comprobación en segundo plano de la filmografía. Si las páginas de persona cargan los pósters por JavaScript y no vienen en el HTML, falla, pero visitar la página de la persona la actualiza igualmente.

---

## 10. Historial de cambios

Está en [`CHANGELOG.md`](../CHANGELOG.md), en la raíz del repositorio. La web genera desde ahí su página de cambios.

---

## 11. Ideas pendientes

Del análisis de quejas de usuarios de Letterboxd (Reddit), sin hacer todavía:
- Autoguardado de borradores de reseñas (hay quien los pierde al cerrar la pestaña).
- Filtro del feed de actividad: ocultar las entradas de "añadido a la watchlist" y las reseñas de una línea.
- Buscador de listas con carpetas, para quien tiene más de 70 listas, y un orden alfabético que se quede guardado.
- Etiquetas: buscador, limpieza de duplicados (`scifi` / `sci-fi`) y etiquetado en bloque.
- Etiquetas rápidas al registrar una película (cine, streaming, director's cut, DNF).

Mejoras posibles de lo existente:
- Botón "Añadir a la watchlist" en las novedades (necesita el token CSRF de Letterboxd).
- Ver la filmografía completa de una persona dentro de Following.
- Avisar también cuando una película anunciada recibe fecha de estreno en tu país.

---

## 12. Depurar

- **Consola del service worker:** `chrome://extensions` → Updaboxd → "service worker".
- **Consola de la página:** errores de las vistas y del content script. Los avisos de la extensión empiezan por `[Updaboxd]`.
- **Ver los datos guardados:** en la consola del service worker, `chrome.storage.local.get(null).then(console.log)`.
- **Vaciar la caché:** en la consola del service worker:
  ```js
  chrome.storage.local.get(null).then(a => chrome.storage.local.remove(Object.keys(a).filter(k => k.startsWith("c:"))))
  ```
- **Forzar una comprobación de novedades:** en la consola del service worker, `checkAll()`.
- **Si el diario no se lee:** en la consola de una pestaña de Letterboxd, `Updaboxd.api.diaryMisses` lista las URLs donde no se encontró la tabla. La consola tiene que estar en el contexto de la extensión: selector de contexto → "Updaboxd".

Proyecto personal no oficial, sin relación con Letterboxd Limited.
