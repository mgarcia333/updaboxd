<script setup lang="ts">
const release = useRelease();
const { repoUrl } = useRuntimeConfig().public;
</script>

<template>
  <div>
    <div class="panel">
      <div class="top">
        <img src="/icon.svg" alt="" width="64" height="64">
        <p><strong>Updaboxd {{ release.version }}</strong></p>
        <p>{{ release.dateLong }}</p>
      </div>
      <div><a class="button button--block" :href="release.url" download>Descargar .zip</a></div>
      <div>{{ release.size }} · Manifest V3</div>
      <div><NuxtLink to="/cambios">Qué ha cambiado</NuxtLink></div>
      <div><a :href="repoUrl" rel="noopener">Código en GitHub</a></div>
    </div>
    <details class="checksum">
      <summary>Comprobar la descarga</summary>
      <p>SHA-256 de <code>{{ release.fileName }}</code>:</p>
      <p><code>{{ release.sha256 }}</code></p>
    </details>
  </div>
</template>

<style scoped>
.top img { margin: 8px auto 10px; }
.top strong { font-size: 15px; }
.top p:last-child { color: var(--soft); font-size: 12px; }
.checksum { margin-top: 12px; color: var(--muted); font-size: 12px; }
.checksum summary { cursor: pointer; }
.checksum p { margin-top: 8px; }
</style>
