import { AUTHOR, AUTHOR_URL, REPO_URL, ROUTES, SITE_URL } from "./site.config.mjs";

export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  telemetry: false,
  devtools: { enabled: false },

  // The whole site is prerendered; Cloudflare only serves static files.
  nitro: {
    preset: "static",
    prerender: { routes: ROUTES, crawlLinks: false, failOnError: true },
  },
  experimental: { payloadExtraction: false },

  // Nuxt 4.5 + Rolldown: the async-context transform imports `unctx` by absolute path while the rest
  // of the server build imports the bare specifier, the two are externalised differently and the
  // build fails. Resolving the absolute path as the bare specifier makes them agree.
  vite: {
    plugins: [
      {
        name: "updaboxd:unify-unctx",
        enforce: "pre",
        resolveId(id: string, importer: string | undefined) {
          return id.endsWith("/node_modules/unctx/dist/index.mjs") ? this.resolve("unctx", importer) : null;
        },
      },
    ],
  },

  runtimeConfig: {
    public: { siteUrl: SITE_URL, repoUrl: REPO_URL, author: AUTHOR, authorUrl: AUTHOR_URL },
  },

  // Fonts are bundled so the site never calls a third party.
  css: [
    "@fontsource/public-sans/latin-400.css",
    "@fontsource/public-sans/latin-400-italic.css",
    "@fontsource/public-sans/latin-600.css",
    "@fontsource/public-sans/latin-700.css",
    "@fontsource/source-serif-4/latin-400.css",
    "@fontsource/source-serif-4/latin-700.css",
    "~/assets/css/main.css",
  ],

  app: {
    head: {
      htmlAttrs: { lang: "es" },
      meta: [
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "theme-color", content: "#14181c" },
        { name: "color-scheme", content: "dark" },
      ],
      link: [
        { rel: "icon", type: "image/svg+xml", href: "/icon.svg" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "alternate", type: "application/atom+xml", title: "Updaboxd: cambios", href: "/cambios.xml" },
      ],
    },
  },
});
