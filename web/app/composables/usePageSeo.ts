export function usePageSeo(title: string, description: string) {
  const { siteUrl } = useRuntimeConfig().public;
  const route = useRoute();
  const url = `${siteUrl}${route.path === "/" ? "/" : route.path.replace(/\/$/, "")}`;
  const fullTitle = route.path === "/" ? title : `${title} • Updaboxd`;

  useSeoMeta({
    title: fullTitle,
    description,
    ogTitle: fullTitle,
    ogDescription: description,
    ogType: "website",
    ogUrl: url,
    ogLocale: "es_ES",
    ogSiteName: "Updaboxd",
    ogImage: `${siteUrl}/og.png`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    twitterCard: "summary_large_image",
  });
  useHead({ link: [{ rel: "canonical", href: url }] });
}
