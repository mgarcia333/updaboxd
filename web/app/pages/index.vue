<script setup lang="ts">
const release = useRelease();
const { repoUrl, siteUrl, author, authorUrl } = useRuntimeConfig().public;

const description =
  "Extensión de Chrome para Letterboxd: sigue a directores y actores, recibe avisos de sus películas nuevas, mira estrenos en tu país y revive tu diario.";
usePageSeo("Updaboxd: lo nuevo para tu Letterboxd", description);

useHead({
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "Updaboxd",
        description,
        applicationCategory: "BrowserApplication",
        operatingSystem: "Chrome",
        softwareVersion: release.version,
        downloadUrl: `${siteUrl}${release.url}`,
        offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
        author: { "@type": "Person", name: author, url: authorUrl },
      }),
    },
  ],
});

const posters = [
  ["sunrise", "Sunrise"],
  ["the-general", "The General"],
  ["metropolis", "Metropolis"],
  ["the-circus", "The Circus"],
  ["the-cabinet-of-dr-caligari", "El gabinete del doctor Caligari"],
  ["safety-last", "Safety Last!"],
];

// Icon paths are drawn on a 24x24 grid.
const features = [
  { text: "Seguir a directores, actores o cualquier persona del equipo.", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M19 7v7M15.500 10.500h7" },
  { text: "Enterarte cuando aparece una película nueva suya.", icon: "M5 17V10a7 7 0 0 1 14 0v7l2 2H3zM9.500 21.500h5" },
  { text: "Ver sus próximos estrenos en tu país y llevarlos a tu calendario.", icon: "M3 5h18v16H3zM3 10h18M8 2v6M16 2v6M12 12.500v6M9 15.500h6" },
  { text: "Revisar lo que viste tal día como hoy en años anteriores.", icon: "M3.500 12a8.500 8.500 0 1 0 2.700-6.200M3 3v5h5M12 7v5l4 2" },
  { text: "Hojear tu diario en un calendario hecho de pósters.", icon: "M3 3h5v8H3zM9.500 3h5v8h-5zM16 3h5v8h-5zM3 13h5v8H3zM9.500 13h5v8h-5zM16 13h5v8h-5z" },
  { text: "Seguir tus rachas en un mapa de todo el año.", icon: "M3 3h4v4H3zM10 3h4v4h-4zM17 3h4v4h-4zM3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4zM3 17h4v4H3zM10 17h4v4h-4zM17 17h4v4h-4z" },
];

const places = [
  ["Barra de navegación", "Un enlace Following junto al resto del menú, con el mismo estilo."],
  ["Página de una persona", "Botón Seguir en la columna derecha, para dirección, reparto y una veintena larga de oficios."],
  ["letterboxd.com/#updaboxd", "Following: novedades, próximos estrenos y la lista de la gente que sigues."],
  ["letterboxd.com/#updaboxd/diario", "Tal día como hoy, estrenadas hoy, calendario, mapa del año y rachas."],
  ["Portada", "Una franja con lo que viste este mismo día. Si no hay nada, no aparece."],
  ["Tu diario", "Un interruptor para pasar de la lista al calendario."],
  ["Icono de la extensión", "El número indica las novedades sin ver. Chrome te avisa además con una notificación."],
];

const faq = [
  ["¿Es oficial?", "No. Es un proyecto personal sin relación con Letterboxd Limited."],
  ["¿Necesito Letterboxd Pro o Patron?", "No hace falta. Basta con una cuenta normal y la sesión iniciada en el navegador."],
  ["¿Cada cuánto busca novedades?", "Cada seis horas, mientras Chrome está abierto. La primera comprobación de una persona solo toma nota de lo que ya tiene."],
  ["¿Por qué no está en la Chrome Web Store?", "De momento se distribuye desde aquí. Se instala en un minuto con la opción «Cargar descomprimida» de Chrome."],
  ["¿Está terminada?", "Está en la serie 0.x. La extensión lee el HTML de Letterboxd, así que un cambio en su web puede romper algo; las fechas de estreno por país son la parte más delicada."],
  ["¿Funciona en el móvil?", "No. Las extensiones de Chrome solo funcionan en ordenador."],
];
</script>

<template>
  <div>
    <section class="hero wrap">
      <h1>
        Sigue a quien hace cine.<br>
        Entérate de lo que estrena.<br>
        Recuerda lo que viste.
      </h1>
      <div class="hero__actions">
        <a class="button button--large" :href="release.url" download>Descargar Updaboxd, es gratis</a>
        <NuxtLink class="button button--large button--grey" to="/instalar">Cómo se instala</NuxtLink>
      </div>
      <p class="hero__meta">
        Extensión de Chrome para Letterboxd · versión {{ release.version }} del {{ release.dateLong }} · {{ release.size }}
      </p>
      <ul class="posters">
        <li v-for="[slug, title] in posters" :key="slug">
          <img :src="`/posters/${slug}.webp`" :alt="`Cartel de ${title}`" width="300" height="450">
        </li>
      </ul>
    </section>

    <section id="funciones" class="section wrap">
      <h2 class="heading">Con Updaboxd puedes…</h2>
      <ul class="features">
        <li v-for="feature in features" :key="feature.text">
          <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path :d="feature.icon" /></svg>
          <p>{{ feature.text }}</p>
        </li>
      </ul>
    </section>

    <section class="section wrap">
      <h2 class="heading"><span>Following</span><span class="note">letterboxd.com/#updaboxd</span></h2>
      <div class="intro">
        <h3>La gente que te importa, en una sola página.</h3>
        <p>
          Updaboxd guarda la filmografía de cada persona que sigues y la compara cada pocas horas. Lo nuevo aparece
          arriba; debajo, sus estrenos con fecha en tu país, exportables a un archivo de calendario.
        </p>
      </div>
      <ScreenShot
        name="following" :width="1996" :height="1518" wide
        alt="Vista Following: pósters de novedades, lista de próximos estrenos en España y cuatro personas seguidas"
      />
      <p class="note caption">
        Capturas de la extensión con datos de ejemplo: nombres, fechas y cifras son de muestra.
        <NuxtLink to="/creditos">Carteles en dominio público</NuxtLink>.
      </p>
    </section>

    <section class="section wrap">
      <h2 class="heading">En la página de cada persona</h2>
      <div class="split">
        <ScreenShot name="person" :width="556" :height="832" alt="Botón Siguiendo bajo la foto de Buster Keaton" />
        <div class="prose">
          <h3>Un botón donde esperas encontrarlo.</h3>
          <p>
            En la página de un director, una montadora o un compositor aparece <strong>Seguir</strong> en la
            columna derecha, justo encima del contador de películas vistas que ya trae Letterboxd.
          </p>
          <p>
            Al pulsarlo, la extensión toma nota de lo que esa persona tiene publicado. A partir de ahí solo te
            avisa de películas recientes o por venir: un crédito antiguo recién catalogado no cuenta como noticia.
          </p>
          <ul>
            <li>Dirección, reparto, guion, fotografía, montaje, música y más.</li>
            <li>La lista lateral recuerda cuántas de sus películas has visto.</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section wrap">
      <h2 class="heading"><span>Tu diario, de otra manera</span><span class="note">letterboxd.com/#updaboxd/diario</span></h2>
      <div class="feature">
        <ScreenShot name="on-this-day" :width="1340" :height="1260" alt="Tal día como hoy: películas vistas un 5 de diciembre, agrupadas por año" />
        <div class="prose">
          <h3>Tal día como hoy.</h3>
          <p>
            Lo que viste este mismo día en años anteriores, con tus estrellas, tus corazones y tus revisionados.
          </p>
          <p>
            Justo debajo, la sección <strong>Estrenadas un día como hoy</strong> propone cuatro películas muy
            conocidas que llegaron al mundo en esta fecha.
          </p>
        </div>
      </div>
      <div class="feature feature--flip">
        <div class="prose">
          <h3>Un mes entero de un vistazo.</h3>
          <p>
            El calendario coloca cada película en su día. Si hubo sesión doble, un contador lo indica y te lleva a
            ese día del diario.
          </p>
          <p>También está en tu diario de siempre, con un interruptor entre <strong>Lista</strong> y <strong>Calendario</strong>.</p>
        </div>
        <ScreenShot name="calendar" :width="1340" :height="1804" alt="Calendario de noviembre con un póster en cada día en que se vio una película" />
      </div>
      <div class="year">
        <ScreenShot name="year-map" :width="1340" :height="326" wide alt="Mapa del año: una casilla por día, más verde cuantas más películas" />
        <ScreenShot name="year-stats" :width="460" :height="420" alt="Resumen del año: películas, días con película, racha actual y mejor racha" />
      </div>
      <p class="note caption">Pulsa un día verde del mapa y el calendario salta hasta él.</p>
    </section>

    <section class="section wrap">
      <h2 class="heading">Y en la portada</h2>
      <ScreenShot name="home-strip" :width="1900" :height="428" wide alt="Franja Tal día como hoy en la portada" />
    </section>

    <section class="section wrap">
      <h2 class="heading">Dónde aparece</h2>
      <table class="table">
        <thead><tr><th scope="col">Lugar</th><th scope="col">Qué añade</th></tr></thead>
        <tbody>
          <tr v-for="[place, what] in places" :key="place"><td>{{ place }}</td><td>{{ what }}</td></tr>
        </tbody>
      </table>
    </section>

    <section class="section wrap">
      <h2 class="heading"><span>Tus datos</span><NuxtLink to="/privacidad">Privacidad al detalle</NuxtLink></h2>
      <ul class="trio">
        <li>
          <h3>Sin cuenta nueva</h3>
          <p>Usa la sesión de Letterboxd que ya tienes abierta. No te pide contraseñas ni registros.</p>
        </li>
        <li>
          <h3>Sin servidor propio</h3>
          <p>A quién sigues y tus novedades se guardan en tu navegador. El autor no recibe nada.</p>
        </li>
        <li>
          <h3>Sin analítica</h3>
          <p>Ni la extensión ni esta web miden lo que haces. El código es JavaScript legible, sin minificar.</p>
        </li>
      </ul>
    </section>

    <section class="section wrap">
      <h2 class="heading"><span>Actualizaciones recientes</span><NuxtLink to="/cambios">Todos los cambios</NuxtLink></h2>
      <ReleaseDiary :limit="3" />
    </section>

    <section class="section wrap">
      <h2 class="heading">Preguntas frecuentes</h2>
      <dl class="faq">
        <div v-for="[question, answer] in faq" :key="question">
          <dt>{{ question }}</dt>
          <dd>{{ answer }}</dd>
        </div>
      </dl>
    </section>

    <section class="section wrap">
      <div class="closing">
        <img src="/icon.svg" alt="" width="64" height="64">
        <div>
          <h2>Pon tu Letterboxd al día.</h2>
          <p>Gratis, en español y con el código a la vista en <a :href="repoUrl" rel="noopener">GitHub</a>.</p>
        </div>
        <a class="button button--large" :href="release.url" download>Descargar {{ release.version }}</a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero { padding-top: 38px; text-align: center; }
.hero h1 { font-size: 42px; line-height: 1.22; letter-spacing: -0.01em; }
.hero__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 28px; }
.hero__meta { margin-top: 14px; color: var(--muted); font-size: 13px; }
.posters { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; margin-top: 40px; }
.posters li { position: relative; overflow: hidden; border-radius: 4px; background: var(--panel); }
.posters li::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px rgba(221, 238, 255, 0.35); pointer-events: none; }
.posters li:hover::after { box-shadow: inset 0 0 0 3px var(--green); }
.posters img { width: 100%; }

#funciones { scroll-margin-top: 16px; }
.features { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.features li { display: flex; align-items: center; gap: 16px; min-height: 92px; padding: 18px; border-radius: 4px; background: var(--slate); color: var(--link); }
.features svg { flex: none; fill: none; stroke: var(--soft); stroke-width: 1.6; stroke-linejoin: round; stroke-linecap: round; }
.features li:nth-child(3n + 1):hover { background: #00802b; }
.features li:nth-child(3n + 2):hover { background: #1a6f99; }
.features li:nth-child(3n + 3):hover { background: #a65300; }
.features li:hover { color: #fff; }
.features li:hover svg { stroke: #fff; }
.features p { font-size: 14px; line-height: 1.45; }

.intro { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 12px 40px; margin-bottom: 20px; }
.intro h3, .split h3, .feature h3 { font-size: 24px; }
.intro p { font: 400 16px/1.65 var(--serif); }
.caption { margin-top: 10px; }
.caption a { color: var(--text); text-decoration: underline; }

.split { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 40px; align-items: center; }
.split h3 { margin-bottom: 14px; }

.feature { display: grid; grid-template-columns: minmax(0, 590px) minmax(0, 1fr); gap: 40px; align-items: center; margin-bottom: 32px; }
.feature--flip { grid-template-columns: minmax(0, 1fr) minmax(0, 590px); }
.feature h3 { margin-bottom: 14px; }
.year { display: grid; grid-template-columns: minmax(0, 1fr) 230px; gap: 14px; align-items: start; margin-top: 14px; }

.trio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 30px; }
.trio h3 { margin-bottom: 6px; font-size: 19px; }

.faq { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 40px; }
.faq > div { padding: 14px 0; border-bottom: 1px solid var(--panel); }
.faq dt { margin-bottom: 5px; color: #fff; font: 700 17px/1.35 var(--serif); }

.closing { display: flex; align-items: center; gap: 22px; padding: 24px 26px; border-radius: 4px; background: var(--panel); }
.closing > div { margin-right: auto; }
.closing h2 { margin-bottom: 4px; font-size: 22px; }

@media (max-width: 760px) {
  .hero { padding-top: 26px; }
  .hero h1 { font-size: 28px; }
  .posters { grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: 30px; }
  .features, .trio, .faq, .intro, .feature { grid-template-columns: minmax(0, 1fr); }
  .feature { gap: 18px; }
  .feature > .prose { order: -1; }
  .features li { min-height: 0; }
  .split { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .split > :first-child { width: 100%; max-width: 280px; margin: 0 auto; }
  .year { grid-template-columns: minmax(0, 1fr); }
  .year > :last-child { width: 100%; max-width: 230px; }
  .closing { flex-direction: column; text-align: center; }
  .closing > div { margin: 0; }
}
</style>
