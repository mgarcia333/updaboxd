<script setup lang="ts">
usePageSeo("Créditos", "Procedencia de los carteles, retratos y tipografías usados en la web de Updaboxd.");

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(" ", "_"))}`;

const images = [
  ["metropolis", "Metropolis (1927)", "Metropolis (1926 US ad sheet - Paramount).jpg"],
  ["the-cabinet-of-dr-caligari", "El gabinete del doctor Caligari (1920)", "The Cabinet of Doctor Caligari Movie poster.jpg"],
  ["the-general", "The General (1926)", "The General (1926) - Movie Poster 2.png"],
  ["sherlock-jr", "Sherlock Jr. (1924)", "Sherlock jr poster.jpg"],
  ["the-navigator", "The Navigator (1924)", "Buster Keaton - The Navigator film poster.jpg"],
  ["the-kid-1921", "The Kid (1921)", "The Kid (1921) poster.jpg"],
  ["the-gold-rush", "The Gold Rush (1925)", "Gold rush poster.jpg"],
  ["the-circus", "The Circus (1928)", "The Circus (1928) - Hap Hadley poster.jpg"],
  ["sunrise", "Sunrise (1927)", "Sunrise - A Song of Two Humans.jpg"],
  ["faust-1926", "Faust (1926)", "Faust-1926-Poster-MGM.jpg"],
  ["safety-last", "Safety Last! (1923)", "Safety last poster.jpg"],
  ["the-phantom-of-the-opera", "El fantasma de la ópera (1925)", "The Phantom of the Opera (1925).jpg"],
  ["p-buster-keaton", "Retrato de Buster Keaton", "Busterkeaton edit.jpg"],
  ["p-charlie-chaplin", "Retrato de Charlie Chaplin", "Chaplin signed c1920 (cropped).jpg"],
  ["p-f-w-murnau", "Retrato de F. W. Murnau", "F W Murnau 01.jpg"],
  ["p-harold-lloyd", "Retrato de Harold Lloyd", "Harold Lloyd Portrait in Who's Who on the Screen.jpg"],
];
</script>

<template>
  <div class="wrap">
    <h1 class="page-title">Créditos</h1>
    <p class="page-lead">
      Las capturas usan cine mudo cuyos carteles y retratos figuran como dominio público en Wikimedia Commons.
    </p>

    <h2 class="heading">Imágenes</h2>
    <ul class="grid">
      <li v-for="[slug, title, file] in images" :key="slug">
        <a :href="commons(file!)" rel="noopener">
          <img :src="`/posters/${slug}.webp`" alt="" loading="lazy">
          <span>{{ title }}</span>
        </a>
      </li>
    </ul>

    <section class="section prose narrow">
      <h2>Tipografías</h2>
      <p>
        <strong>Public Sans</strong> y <strong>Source Serif 4</strong>, ambas bajo la SIL Open Font License.
      </p>
      <h2>Datos</h2>
      <p>Los estrenos históricos de la extensión salen de <strong>Wikidata</strong> (CC0).</p>
      <h2>Letterboxd</h2>
      <p>
        La paleta y la disposición de la extensión y de esta web siguen las de Letterboxd para que Updaboxd no
        desentone. No es un producto suyo y no cuenta con su respaldo.
      </p>
    </section>
  </div>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 20px 10px; }
.grid img { width: 100%; aspect-ratio: 2 / 3; object-fit: cover; border-radius: 4px; }
.grid span { display: block; margin-top: 6px; font-size: 12px; line-height: 1.35; }
.grid a { color: var(--text); }
.grid a:hover { color: var(--link); }
.narrow { max-width: 650px; }

@media (max-width: 760px) {
  .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
