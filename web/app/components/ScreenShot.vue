<script setup lang="ts">
const props = defineProps<{
  name: string;
  width: number;
  height: number;
  alt: string;
  /** Wide captures keep a readable size on phones and scroll sideways. */
  wide?: boolean;
  eager?: boolean;
}>();
const src = computed(() => `/shots/${props.name}.webp`);
</script>

<template>
  <figure class="shot" :class="{ 'shot--wide': wide }">
    <a class="shot__frame" :href="src" :aria-label="`Ver a tamaño completo: ${alt}`" target="_blank">
      <img :src="src" :width="width" :height="height" :alt="alt" :loading="eager ? 'eager' : 'lazy'" decoding="async">
    </a>
  </figure>
</template>

<style scoped>
.shot { margin: 0; }
.shot__frame { display: block; overflow: hidden; border: 1px solid var(--panel); border-radius: 4px; }
.shot__frame:hover { border-color: var(--slate); }
img { width: 100%; }

@media (max-width: 760px) {
  .shot--wide .shot__frame { overflow-x: auto; }
  .shot--wide img { width: 640px; max-width: none; }
}
</style>
