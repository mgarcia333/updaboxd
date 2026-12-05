<script setup lang="ts">
const release = useRelease();
const { repoUrl } = useRuntimeConfig().public;
usePageSeo("Registro de cambios", "Historial de versiones de Updaboxd: qué se ha añadido, cambiado y corregido.");
</script>

<template>
  <div class="wrap">
    <h1 class="page-title">Registro de cambios</h1>
    <p class="page-lead">El diario de Updaboxd: qué ha entrado en cada versión.</p>

    <div class="columns">
      <div>
        <h2 class="heading"><span>{{ release.releases.length }} versiones</span><a href="/cambios.xml">Canal Atom</a></h2>
        <ReleaseDiary detailed />
      </div>

      <aside>
        <DownloadPanel />

        <section class="section">
          <h2 class="heading">Versiones</h2>
          <ul class="list">
            <li v-for="entry in release.releases" :key="entry.version">
              <a :href="`#v${entry.version}`">{{ entry.version }}</a>
              <span>{{ dateParts(entry.date).monthShort }} {{ dateParts(entry.date).year }}</span>
            </li>
          </ul>
        </section>

        <section v-if="release.roadmap.length" class="section">
          <h2 class="heading">Lista de pendientes</h2>
          <ul class="list list--plain">
            <li v-for="idea in release.roadmap" :key="idea">{{ idea }}</li>
          </ul>
          <p class="note"><a :href="`${repoUrl}/issues/new/choose`" rel="noopener">Proponer una idea</a></p>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.list li { display: flex; justify-content: space-between; gap: 10px; padding: 7px 0; border-bottom: 1px solid var(--panel); font-size: 13px; }
.list span { color: var(--muted); }
.list--plain li { display: block; font-size: 12px; line-height: 1.5; }
.note { margin-top: 10px; }
aside .section { margin-top: 36px; }
</style>
