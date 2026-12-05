/*
 * Renders the extension (straight from ../../extension) on a minimal page with sample data
 * and writes the screenshots and the social preview image into web/public.
 *
 *   npm install && npm run capture
 *
 * Uses an installed Google Chrome. Set CHROME_PATH if it lives somewhere unusual.
 */
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { extname, join, normalize, sep } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = join(here, "..", "..");
const publicDir = join(root, "web", "public");
const shotsDir = join(publicDir, "shots");

const ROUTES = {
  "/ext/": join(root, "extension"),
  "/posters/": join(publicDir, "posters"),
  "/fonts/": join(here, "node_modules", "@fontsource"),
};
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff" };

const FONT_CSS = ["public-sans/latin-400.css", "public-sans/latin-600.css", "public-sans/latin-700.css", "source-serif-4/latin-400.css", "source-serif-4/latin-700.css"]
  .map((f) => `<link rel="stylesheet" href="/fonts/${f}">`)
  .join("");

const BASE_CSS = `
  body { margin: 0; background: #14181c; color: #9ab; font-family: "Public Sans", sans-serif; }
  #content { padding: 24px 0; }
  .content-wrap { width: 950px; margin: 0 auto; }
  h1.title-1 { position: absolute; left: -9999px; font-family: "Source Serif 4", Georgia, serif; }
  .sidebar { width: 230px; padding: 24px; }
  .person-image img { display: block; width: 230px; border-radius: 4px; margin-bottom: 12px; }
  .progress-panel { border-top: 1px solid #456; border-bottom: 1px solid #456; padding: 12px 0; font-size: 12px; line-height: 1.6; }
  .progress-panel strong { color: #def; font-weight: 600; }
`;

const SCRIPTS = ["core", "api", "ui", "view-following", "view-diary", "content"]
  .map((n) => `<script src="/ext/src/${n}.js"></script>`)
  .join("");

function page(path) {
  const body = path.startsWith("/director/")
    ? `<h1 class="title-1">Buster Keaton</h1>
       <aside class="sidebar"><div class="avatar person-image"><img src="/posters/p-buster-keaton.webp" alt=""></div>
       <div class="progress-panel">You’ve watched <strong><span class="js-progress-count">14</span> of 19</strong></div></aside>`
    : `<h1 class="title-1">Updaboxd</h1><div class="content-wrap"></div>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">${FONT_CSS}<style>${BASE_CSS}</style>
    <link rel="stylesheet" href="/ext/src/updaboxd.css"></head>
    <body><div id="content">${body}</div><script src="/demo-data.js"></script>${SCRIPTS}</body></html>`;
}

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  try {
    if (path === "/demo-data.js") {
      res.writeHead(200, { "content-type": TYPES[".js"] });
      return res.end(await readFile(join(here, "demo-data.js")));
    }
    const prefix = Object.keys(ROUTES).find((p) => path.startsWith(p));
    if (prefix) {
      const base = ROUTES[prefix];
      const file = normalize(join(base, path.slice(prefix.length)));
      if (!file.startsWith(base + sep)) throw new Error("outside root");
      const data = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
      return res.end(data);
    }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(page(path));
  } catch {
    res.writeHead(404);
    res.end();
  }
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;
await mkdir(shotsDir, { recursive: true });

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }
);
const context = await browser.newContext({ viewport: { width: 1000, height: 1100 }, deviceScaleFactor: 2, locale: "es-ES" });
const errors = [];

async function open(path, waitFor) {
  const tab = await context.newPage();
  tab.on("pageerror", (e) => errors.push(`${path}: ${e.message}`));
  await tab.clock.setFixedTime(new Date("2026-12-05T18:00:00"));
  await tab.goto(origin + path);
  await tab.waitForSelector(waitFor);
  return tab;
}

// Posters load lazily: scroll through the page and wait until every one has its image.
async function settle(tab) {
  const height = await tab.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= height; y += 500) {
    await tab.evaluate((top) => window.scrollTo(0, top), y);
    await tab.waitForTimeout(80);
  }
  await tab.evaluate(async () => {
    window.scrollTo(0, 0);
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  await tab.waitForTimeout(500);
}

async function save(locator, name) {
  const png = await locator.screenshot({ animations: "disabled" });
  const info = await sharp(png).webp({ quality: 86 }).toFile(join(shotsDir, `${name}.webp`));
  console.log(`${name}.webp  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} kB`);
}

// Adds breathing room around an element so the crop does not touch its edges.
const frame = (tab, selector) =>
  tab.addStyleTag({ content: `${selector} { min-height: 0 !important; padding: 24px !important; margin: 0 !important; background: #14181c; box-sizing: content-box !important; }` });

let tab = await open("/#updaboxd", ".upd-rows li");
await frame(tab, "#upd-app");
await tab.addStyleTag({ content: ".upd-main > .upd-section:last-child, .upd-aside > .upd-section { margin-bottom: 0; }" });
await settle(tab);
await save(tab.locator("#upd-app"), "following");
await tab.close();

tab = await open("/#updaboxd/diario", ".upd-heat__grid");
await settle(tab);
await tab.click('.upd-monthnav [data-nav="-1"]');
await tab.waitForFunction(() => document.querySelector(".upd-cal__foot")?.textContent.includes("días"));
await settle(tab);
await tab.mouse.move(999, 1);
await tab.addStyleTag({ content: `.upd-section { padding: 22px 22px 4px; margin: 0 !important; background: #14181c; } .upd-aside .upd-section, .upd-section:has(.upd-heat) { padding-bottom: 22px; }` });
await tab.waitForTimeout(300);
const section = (title) => tab.locator(".upd-main .upd-section", { has: tab.locator(".upd-heading", { hasText: title }) });
await save(section("Tal día como hoy"), "on-this-day");
await save(section("Calendario"), "calendar");
await save(section("Tu 2026"), "year-map");
await save(tab.locator(".upd-aside .upd-section"), "year-stats");
await tab.close();

tab = await open("/director/buster-keaton/", ".upd-follow__btn:not(:empty)");
await tab.waitForSelector(".upd-follow__btn.is-on");
await settle(tab);
await save(tab.locator(".sidebar"), "person");
await tab.close();

tab = await open("/", ".upd-home .upd-strip li");
await frame(tab, ".upd-home");
await settle(tab);
await save(tab.locator(".upd-home"), "home-strip");
await tab.close();

/* ---------- social preview (1200x630) ---------- */
tab = await context.newPage();
await tab.setViewportSize({ width: 1200, height: 630 });
await tab.goto(origin + "/");
const posters = ["sunrise", "the-general", "metropolis", "the-circus", "the-cabinet-of-dr-caligari", "sherlock-jr", "the-gold-rush"];
const icon = (await readFile(join(publicDir, "icon.svg"))).toString("base64");
await tab.setContent(`<!doctype html><base href="${origin}/">${FONT_CSS}<style>
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #14181c; font-family: "Public Sans", sans-serif; text-align: center; }
  .brand { display: flex; align-items: center; justify-content: center; gap: 14px; padding-top: 46px; color: #fff; font-size: 30px; font-weight: 700; }
  .brand img { width: 52px; height: 52px; }
  .brand span { color: #9ab; font-weight: 400; }
  h1 { margin: 30px 0 38px; color: #fff; font: 700 50px/1.18 "Source Serif 4", serif; letter-spacing: -0.01em; }
  .row { display: flex; justify-content: center; gap: 14px; }
  .row img { width: 150px; height: 225px; border-radius: 6px; box-shadow: 0 0 0 1px rgba(221,238,255,.35); }
  .bar { position: absolute; left: 0; bottom: 0; width: 100%; height: 10px; display: flex; }
  .bar i { flex: 1; }
</style>
<div class="brand"><img src="data:image/svg+xml;base64,${icon}">Updaboxd <span>para Letterboxd</span></div>
<h1>Sigue a quien hace cine.<br>Recuerda lo que viste.</h1>
<div class="row">${posters.map((p) => `<img src="/posters/${p}.webp">`).join("")}</div>
<div class="bar"><i style="background:#ff8000"></i><i style="background:#00e054"></i><i style="background:#40bcf4"></i></div>`);
await tab.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
const og = await tab.screenshot();
await sharp(og).resize(1200, 630).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(join(publicDir, "og.png"));
console.log("og.png");

await sharp(join(publicDir, "icon.svg"), { density: 300 }).resize(180, 180).png().toFile(join(publicDir, "apple-touch-icon.png"));

await browser.close();
server.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
}
