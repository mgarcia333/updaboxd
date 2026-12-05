<script setup lang="ts">
const release = useRelease();
const { repoUrl } = useRuntimeConfig().public;
usePageSeo("Privacidad", "Qué guarda Updaboxd, con quién se conecta y para qué sirve cada permiso.");

const stored = [
  ["Ajustes", "Tu nombre de usuario de Letterboxd, el país de los estrenos y si prefieres el diario en lista o calendario."],
  ["Gente que sigues", "Nombre, oficio, foto, filmografía y cuántas de sus películas has visto."],
  ["Novedades", "Las películas nuevas detectadas, hasta un máximo de 200."],
  ["Caché", "Páginas de tu diario, pósters, fechas de estreno y consultas ya hechas, para no repetirlas. Lo que supera los 90 días se borra."],
];

const connections = [
  ["letterboxd.com y ltrbxd.com", "Leer tu diario, filmografías, pósters y estrenos, con la sesión que ya tienes abierta."],
  ["query.wikidata.org", "Preguntar qué películas conocidas se estrenaron en un día y mes concretos. No se envía nada sobre ti, aunque Wikidata ve tu dirección IP, como cualquier web que visitas."],
];

const permissions = [
  ["storage y unlimitedStorage", "Guardar todo lo anterior en tu navegador."],
  ["alarms", "Despertar cada seis horas para buscar novedades."],
  ["notifications", "Avisarte cuando aparece una película nueva."],
  ["Acceso a los tres dominios", "Poder hacer las conexiones de la tabla de arriba y añadir las secciones a Letterboxd."],
];
</script>

<template>
  <div class="wrap">
    <h1 class="page-title">Privacidad</h1>
    <p class="page-lead">
      Updaboxd no tiene servidor. El autor no recibe, almacena ni vende ningún dato tuyo. Esta página describe la
      versión {{ release.version }}.
    </p>

    <section>
      <h2 class="heading">Qué guarda en tu navegador</h2>
      <table class="table">
        <thead><tr><th scope="col">Dato</th><th scope="col">Contenido</th></tr></thead>
        <tbody><tr v-for="[name, what] in stored" :key="name"><td>{{ name }}</td><td>{{ what }}</td></tr></tbody>
      </table>
    </section>

    <section class="section">
      <h2 class="heading">Con quién se conecta</h2>
      <table class="table">
        <thead><tr><th scope="col">Destino</th><th scope="col">Para qué</th></tr></thead>
        <tbody><tr v-for="[name, what] in connections" :key="name"><td>{{ name }}</td><td>{{ what }}</td></tr></tbody>
      </table>
    </section>

    <section class="section">
      <h2 class="heading">Permisos que pide a Chrome</h2>
      <table class="table">
        <thead><tr><th scope="col">Permiso</th><th scope="col">Motivo</th></tr></thead>
        <tbody><tr v-for="[name, what] in permissions" :key="name"><td>{{ name }}</td><td>{{ what }}</td></tr></tbody>
      </table>
    </section>

    <section class="section prose narrow">
      <h2>Borrar tus datos</h2>
      <p>Al quitar la extensión en <code>chrome://extensions</code> se elimina todo lo que había guardado.</p>

      <h2>Esta web</h2>
      <p>
        No usa cookies, analítica ni recursos de terceros: las tipografías y las imágenes se sirven desde el propio
        sitio. Está alojada en Cloudflare, que como cualquier proveedor procesa los datos técnicos de cada visita
        para entregarla y protegerla.
      </p>

      <h2>Dudas</h2>
      <p>Escribe en las <a :href="`${repoUrl}/issues`" rel="noopener">incidencias del repositorio</a>.</p>
    </section>
  </div>
</template>

<style scoped>
.narrow { max-width: 650px; }
.narrow a { text-decoration: underline; text-underline-offset: 2px; }
</style>
