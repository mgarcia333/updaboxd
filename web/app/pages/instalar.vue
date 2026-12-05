<script setup lang="ts">
const release = useRelease();
const { repoUrl } = useRuntimeConfig().public;
usePageSeo("Instalar", "Cómo instalar, actualizar y desinstalar Updaboxd en Chrome, paso a paso.");

const copied = ref(false);
async function copyExtensionsUrl() {
  try {
    await navigator.clipboard.writeText("chrome://extensions");
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    // Clipboard access can be denied; the address stays visible to type by hand.
  }
}
</script>

<template>
  <div class="wrap">
    <h1 class="page-title">Instalar Updaboxd</h1>
    <p class="page-lead">Un minuto, cuatro pasos y ningún registro. Necesitas Google Chrome en un ordenador.</p>

    <div class="columns">
      <div>
        <h2 class="heading">Primera instalación</h2>
        <ol class="steps">
          <li>
            <h3>Descarga y descomprime</h3>
            <p>
              Baja <a :href="release.url" download>{{ release.fileName }}</a> y extrae la carpeta
              <code>updaboxd</code> en un sitio donde vaya a quedarse, por ejemplo dentro de Documentos.
              Chrome carga la extensión desde ahí: si la borras, desaparece.
            </p>
          </li>
          <li>
            <h3>Abre la página de extensiones</h3>
            <p>
              Escribe <code>chrome://extensions</code> en la barra de direcciones. Chrome no permite enlazarla desde
              una web.
            </p>
            <button type="button" class="button button--grey" @click="copyExtensionsUrl">
              {{ copied ? "Copiado" : "Copiar dirección" }}
            </button>
          </li>
          <li>
            <h3>Activa el modo de desarrollador</h3>
            <p>Es el interruptor <strong>Modo de desarrollador</strong>, arriba a la derecha.</p>
          </li>
          <li>
            <h3>Carga la carpeta</h3>
            <p>
              Pulsa <strong>Cargar descomprimida</strong> y elige la carpeta <code>updaboxd</code>, la que
              contiene el archivo <code>manifest.json</code>. Después entra en
              <a href="https://letterboxd.com/" rel="noopener">letterboxd.com</a> con tu cuenta: Updaboxd detecta el
              usuario solo.
            </p>
          </li>
        </ol>

        <div class="prose">
          <h2>Actualizar a una versión nueva</h2>
          <p>
            Descomprime el .zip nuevo <strong>encima de la misma carpeta</strong>, pulsa el botón de recargar en la
            tarjeta de Updaboxd dentro de <code>chrome://extensions</code> y refresca la pestaña de Letterboxd.
          </p>
          <p>
            No cambies la carpeta de sitio: Chrome identifica una extensión cargada así por su ruta, y desde otra
            ruta la trataría como nueva, sin la gente que sigues.
          </p>
          <p>
            Para enterarte de las versiones nuevas, mira el <NuxtLink to="/cambios">registro de cambios</NuxtLink> o
            suscríbete a su <a href="/cambios.xml">canal Atom</a>.
          </p>

          <h2>Si algo no va</h2>
          <ul>
            <li><strong>«Falta el archivo de manifiesto»:</strong> has elegido la carpeta de fuera. Entra una más.</li>
            <li><strong>No sale Following en el menú:</strong> recarga la pestaña de Letterboxd. En ventanas estrechas el enlace se oculta, igual que sus vecinos; puedes abrirlo desde el icono de la extensión.</li>
            <li><strong>No aparece tu diario:</strong> comprueba que has iniciado sesión.</li>
            <li><strong>Una película sale «Sin fecha» en tu país:</strong> puede que Letterboxd no la tenga o que Updaboxd no haya sabido leerla.</li>
            <li><strong>Cualquier otra cosa:</strong> <a :href="`${repoUrl}/issues/new/choose`" rel="noopener">abre una incidencia en GitHub</a>.</li>
          </ul>

          <h2>Desinstalar</h2>
          <p>
            En <code>chrome://extensions</code>, pulsa <strong>Quitar</strong>. Se borran con ella todos los datos
            que Updaboxd había guardado. Después puedes eliminar la carpeta.
          </p>
        </div>
      </div>

      <aside class="side">
        <DownloadPanel />
      </aside>
    </div>
  </div>
</template>

<style scoped>
.steps { counter-reset: step; margin-bottom: 40px; }
.steps li { position: relative; min-height: 60px; padding: 18px 0 18px 62px; border-bottom: 1px solid var(--panel); counter-increment: step; }
.steps li:first-child { padding-top: 2px; }
.steps li::before { content: counter(step); position: absolute; left: 0; top: 18px; width: 40px; color: var(--green); font: 700 38px/1 var(--serif); text-align: center; }
.steps li:first-child::before { top: 2px; }
.steps h3 { margin-bottom: 5px; font-size: 19px; }
.steps p { font-size: 14px; line-height: 1.65; }
.steps .button { margin-top: 10px; }
.prose a { text-decoration: underline; text-underline-offset: 2px; }

@media (max-width: 760px) {
  .side { order: -1; }
  .steps li { padding-left: 50px; }
}
</style>
