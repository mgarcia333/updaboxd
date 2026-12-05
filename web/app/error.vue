<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number } }>();
const missing = computed(() => props.error.statusCode === 404);
useSeoMeta({ title: "No encontrado • Updaboxd", robots: "noindex" });
</script>

<template>
  <SiteShell>
    <div class="wrap missing">
      <p class="code">{{ error.statusCode || 500 }}</p>
      <h1>{{ missing ? "Esta escena se quedó en la sala de montaje." : "Algo ha fallado al proyectar la página." }}</h1>
      <p>{{ missing ? "La página que buscas no existe." : "Prueba a cargarla otra vez." }}</p>
      <p><a class="button button--grey" href="/">Volver al inicio</a></p>
    </div>
  </SiteShell>
</template>

<style scoped>
.missing { padding: 80px 0 40px; text-align: center; }
.code { color: var(--muted); font-size: 13px; letter-spacing: 0.075em; }
h1 { max-width: 560px; margin: 8px auto 12px; font-size: 30px; }
p + p { margin-top: 24px; }
</style>
