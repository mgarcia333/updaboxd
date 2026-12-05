/** Single place for the public URLs. Override SITE_URL at build time when a custom domain is added. */
export const SITE_URL = (process.env.SITE_URL || "https://updaboxd.mgarciap.workers.dev").replace(/\/$/, "");
export const REPO_URL = "https://github.com/mgarcia333/updaboxd";
export const AUTHOR = "Moisés García";
export const AUTHOR_URL = "https://github.com/mgarcia333";
export const ROUTES = ["/", "/instalar", "/cambios", "/privacidad", "/creditos"];
