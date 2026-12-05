/**
 * Runs before `dev` and `build`. From ../extension and ../CHANGELOG.md it produces:
 *   public/downloads/updaboxd-<version>.zip   the file people install
 *   app/generated/release.json                        version, size, checksum and changelog
 *   public/{_redirects,cambios.xml,sitemap.xml,robots.txt}
 * It fails if the manifest version and the newest changelog entry disagree.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join, relative, sep } from "node:path";
import { zipSync, strToU8 } from "fflate";
import { parseChangelog, toAtom } from "./changelog.mjs";
import { AUTHOR, ROUTES, SITE_URL } from "../site.config.mjs";

const web = fileURLToPath(new URL("..", import.meta.url));
const root = join(web, "..");
const extensionDir = join(root, "extension");
const publicDir = join(web, "public");
const downloadsDir = join(publicDir, "downloads");

// Only what Chrome needs reaches the people installing the extension.
const PACKAGED = ["manifest.json", "background.js", "icons", "src"];
const FOLDER = "updaboxd";

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "Thumbs.db") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else files.push(path);
  }
  return files;
}

const manifest = JSON.parse(await readFile(join(extensionDir, "manifest.json"), "utf8"));
const { releases, roadmap } = parseChangelog(await readFile(join(root, "CHANGELOG.md"), "utf8"));
const current = releases[0];
if (current.version !== manifest.version) {
  throw new Error(`manifest.json is ${manifest.version} but the newest CHANGELOG.md entry is ${current.version}`);
}

const installNotes = `Updaboxd ${manifest.version}

1. Guarda esta carpeta en un sitio fijo (no la borres: Chrome la usa desde ahí).
2. Abre chrome://extensions y activa el "Modo de desarrollador".
3. Pulsa "Cargar descomprimida" y elige esta carpeta.
4. Entra en letterboxd.com con tu cuenta iniciada.

Para actualizar, copia la versión nueva encima de esta misma carpeta y pulsa el botón
de recargar en la tarjeta de la extensión.

${SITE_URL}/instalar

Proyecto personal no oficial, sin relación con Letterboxd Limited.
`;

const entries = { [`${FOLDER}/LEEME.txt`]: strToU8(installNotes.replace(/\n/g, "\r\n")) };
const packaged = (await walk(extensionDir)).filter((file) => PACKAGED.includes(relative(extensionDir, file).split(sep)[0]));
for (const file of packaged.sort()) {
  entries[`${FOLDER}/${relative(extensionDir, file).split(sep).join("/")}`] = new Uint8Array(await readFile(file));
}
entries[`${FOLDER}/LICENSE.txt`] = new Uint8Array(await readFile(join(root, "LICENSE")));

// A fixed timestamp (noon of the release date) keeps the archive, and its checksum, reproducible.
const [year, month, day = 1] = current.date.split("-").map(Number);
const zip = zipSync(entries, { level: 9, mtime: new Date(year, month - 1, day, 12) });
const fileName = `${FOLDER}-${manifest.version}.zip`;

await rm(downloadsDir, { recursive: true, force: true });
await mkdir(downloadsDir, { recursive: true });
await mkdir(join(web, "app", "generated"), { recursive: true });
await writeFile(join(downloadsDir, fileName), zip);

const release = {
  version: manifest.version,
  date: current.date,
  fileName,
  url: `/downloads/${fileName}`,
  bytes: zip.length,
  sha256: createHash("sha256").update(zip).digest("hex"),
  releases,
  roadmap,
};
await writeFile(join(web, "app", "generated", "release.json"), JSON.stringify(release, null, 2) + "\n");

await writeFile(join(publicDir, "_redirects"), `/descargar ${release.url} 302\n`);
await writeFile(join(publicDir, "cambios.xml"), toAtom(releases, SITE_URL, AUTHOR));
await writeFile(
  join(publicDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ROUTES.map(
    (r) => `  <url><loc>${SITE_URL}${r}</loc></url>`
  ).join("\n")}\n</urlset>\n`
);
await writeFile(join(publicDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`Updaboxd ${release.version}: ${fileName} (${Math.round(release.bytes / 1024)} kB, ${Object.keys(entries).length} files)`);
