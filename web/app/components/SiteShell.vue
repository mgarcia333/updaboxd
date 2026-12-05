<script setup lang="ts">
const release = useRelease();
const { repoUrl, author, authorUrl } = useRuntimeConfig().public;

const nav = [
  { to: "/#funciones", label: "Funciones" },
  { to: "/instalar", label: "Instalar" },
  { to: "/cambios", label: "Cambios" },
];
</script>

<template>
  <div class="shell">
    <a class="skip" href="#contenido">Saltar al contenido</a>

    <header class="header">
      <div class="wrap header__inner">
        <NuxtLink to="/" class="logo">
          <img src="/icon.svg" alt="" width="36" height="36">
          <span class="logo__name">Updaboxd</span>
          <span class="logo__for">para Letterboxd</span>
        </NuxtLink>
        <nav class="nav" aria-label="Principal">
          <NuxtLink v-for="item in nav" :key="item.to" :to="item.to">{{ item.label }}</NuxtLink>
          <a :href="repoUrl" rel="noopener">GitHub</a>
        </nav>
        <a class="button header__download" :href="release.url" download>Descargar</a>
      </div>
    </header>

    <main id="contenido" class="main">
      <slot />
    </main>

    <footer class="footer">
      <div class="wrap">
        <nav class="footer__nav" aria-label="Pie">
          <NuxtLink to="/instalar">Instalar</NuxtLink>
          <NuxtLink to="/cambios">Cambios</NuxtLink>
          <NuxtLink to="/privacidad">Privacidad</NuxtLink>
          <NuxtLink to="/creditos">Créditos</NuxtLink>
          <a href="/cambios.xml">Atom</a>
          <a :href="`${repoUrl}/issues`" rel="noopener">Avisar de un fallo</a>
        </nav>
        <p>
          Updaboxd {{ release.version }} · Hecho por <a :href="authorUrl" rel="noopener">{{ author }}</a>.
        </p>
        <p>
          Proyecto personal no oficial, sin afiliación ni respaldo de Letterboxd Limited. Letterboxd es una marca
          de su propietario.
        </p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.shell { display: flex; flex-direction: column; min-height: 100vh; background: var(--bg); }
.main { flex: 1; padding-bottom: 72px; }

.header__inner { display: flex; align-items: center; gap: 28px; height: 72px; }
.logo { display: flex; align-items: center; gap: 9px; margin-right: auto; white-space: nowrap; }
.logo__name { color: #fff; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
.logo__for { color: var(--text); font-size: 13px; }
.nav { display: flex; gap: 22px; }
.nav a { color: var(--nav); font-size: 13px; font-weight: 700; letter-spacing: 0.075em; text-transform: uppercase; }
.nav a:hover { color: #fff; }

.footer { padding: 28px 0 40px; background: var(--panel); font-size: 12px; }
.footer__nav { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-bottom: 14px; }
.footer__nav a { color: var(--text); font-size: 13px; font-weight: 700; }
.footer__nav a:hover { color: #fff; }
.footer p { margin-top: 2px; }
.footer p a { color: var(--soft); }

@media (max-width: 760px) {
  .header__inner { flex-wrap: wrap; gap: 0 16px; height: auto; padding: 14px 0 0; }
  .logo__for { display: none; }
  .nav { order: 3; width: 100%; justify-content: space-between; margin-top: 12px; padding: 11px 0; border-top: 1px solid var(--panel); border-bottom: 1px solid var(--panel); }
  .nav a { font-size: 12px; }
}
</style>
