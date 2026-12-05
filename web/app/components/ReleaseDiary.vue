<script setup lang="ts">
/** The changelog laid out like a Letterboxd diary: month, day, title. */
const props = defineProps<{ limit?: number; detailed?: boolean }>();
const release = useRelease();
const entries = computed(() => release.releases.slice(0, props.limit ?? release.releases.length));

const groupClass: Record<string, string> = { Añadido: "is-added", Cambiado: "is-changed", Corregido: "is-fixed" };

const firstLine = (entry: (typeof release.releases)[number]) => entry.summary || entry.groups[0]?.items[0] || "";

/** Splits `code` spans out of a changelog line. */
const parts = (text: string) => text.split("`").map((value, i) => ({ value, code: i % 2 === 1 }));

const repeatsMonth = (index: number) =>
  index > 0 && entries.value[index - 1]!.date.slice(0, 7) === entries.value[index]!.date.slice(0, 7);
</script>

<template>
  <ol class="diary">
    <li v-for="(entry, index) in entries" :id="detailed ? `v${entry.version}` : undefined" :key="entry.version" class="diary__row">
      <div class="diary__month">
        <div v-if="!repeatsMonth(index)" class="tile">
          <span class="tile__month">{{ dateParts(entry.date).monthShort }}</span>
          <span class="tile__year">{{ dateParts(entry.date).year }}</span>
        </div>
      </div>
      <time class="diary__day" :datetime="entry.date" :title="dateParts(entry.date).long">
        {{ dateParts(entry.date).day || "—" }}
      </time>
      <div class="diary__body">
        <component :is="detailed ? 'h2' : 'h3'" class="diary__title">
          <NuxtLink :to="`/cambios#v${entry.version}`">Updaboxd {{ entry.version }}</NuxtLink>
          <small v-if="index === 0">actual</small>
        </component>
        <template v-if="detailed">
          <p v-if="entry.summary" class="diary__summary">{{ entry.summary }}</p>
          <section v-for="group in entry.groups" :key="group.title" class="group">
            <h3 class="group__title" :class="groupClass[group.title]">{{ group.title }}</h3>
            <ul>
              <li v-for="item in group.items" :key="item">
                <template v-for="(part, i) in parts(item)" :key="i">
                  <code v-if="part.code">{{ part.value }}</code>
                  <template v-else>{{ part.value }}</template>
                </template>
              </li>
            </ul>
          </section>
        </template>
        <p v-else class="diary__summary">{{ firstLine(entry) }}</p>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.diary__row { display: grid; grid-template-columns: 62px 46px minmax(0, 1fr); gap: 0 16px; padding: 16px 0; border-bottom: 1px solid var(--panel); scroll-margin-top: 16px; }
.diary__row:first-child { padding-top: 2px; }
.tile { overflow: hidden; width: 54px; border-radius: 3px; background: var(--slate); text-align: center; text-transform: uppercase; }
.tile__month { display: block; padding: 5px 0 4px; background: var(--text); color: var(--bg); font-size: 13px; font-weight: 700; letter-spacing: 0.075em; line-height: 1; }
.tile__year { display: block; padding: 5px 0; color: var(--link); font-size: 11px; line-height: 1; }
.diary__day { color: var(--text); font-size: 30px; font-weight: 400; line-height: 1; text-align: center; }
.diary__title { font-size: 20px; }
.diary__title a { color: #fff; }
.diary__title a:hover { color: var(--blue); }
.diary__title small { margin-left: 8px; color: var(--green); font: 400 11px var(--sans); letter-spacing: 0.075em; text-transform: uppercase; }
.diary__summary { margin-top: 4px; font: 400 15px/1.6 var(--serif); }
.group { margin-top: 14px; }
.group__title { margin-bottom: 4px; color: var(--text); font: 700 11px var(--sans); letter-spacing: 0.075em; text-transform: uppercase; }
.group__title.is-added { color: var(--green); }
.group__title.is-changed { color: var(--blue); }
.group__title.is-fixed { color: var(--orange); }
.group li { position: relative; padding-left: 16px; margin-bottom: 4px; font-size: 13px; }
.group li::before { content: "–"; position: absolute; left: 0; color: var(--muted); }

@media (max-width: 560px) {
  .diary__row { grid-template-columns: 54px minmax(0, 1fr); }
  .diary__day { grid-column: 1; grid-row: 2; margin-top: 8px; font-size: 24px; width: 54px; }
  .diary__month { grid-column: 1; grid-row: 1; }
  .diary__body { grid-column: 2; grid-row: 1 / span 2; }
}
</style>
