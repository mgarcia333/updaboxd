/** Prints the CHANGELOG.md section of one version, for the GitHub release body. */
import { readFile } from "node:fs/promises";

const version = (process.argv[2] || "").replace(/^v/, "");
const markdown = await readFile(new URL("../../CHANGELOG.md", import.meta.url), "utf8");
const sections = markdown.split(/^## /m).slice(1);
const section = sections.find((s) => s.startsWith(`[${version}]`));
if (!section) {
  console.error(`CHANGELOG.md has no entry for ${version || "(no version given)"}`);
  process.exit(1);
}
process.stdout.write(section.slice(section.indexOf("\n")).trim() + "\n");
