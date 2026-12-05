/**
 * Parses CHANGELOG.md.
 * Releases look like `## [1.2.3] - 2026-12-05` (the day is optional) and may hold a summary
 * paragraph plus `### Group` lists. The `## [Pendiente]` section is the roadmap.
 */
export function parseChangelog(markdown) {
  const releases = [];
  const roadmap = [];
  let release = null;
  let group = null;
  let inRoadmap = false;
  let last = null; // list or release that a wrapped line continues

  for (const line of markdown.split(/\r?\n/)) {
    let match;
    if ((match = line.match(/^## \[([^\]]+)\](?:\s*-\s*(\d{4}-\d{2}(?:-\d{2})?))?\s*$/))) {
      const [, version, date] = match;
      inRoadmap = version === "Pendiente";
      group = null;
      last = null;
      if (inRoadmap) {
        release = null;
        continue;
      }
      if (!date) throw new Error(`CHANGELOG.md: release ${version} has no date`);
      release = { version, date, summary: "", groups: [] };
      releases.push(release);
    } else if ((match = line.match(/^### (.+)$/)) && release) {
      group = { title: match[1].trim(), items: [] };
      release.groups.push(group);
      last = null;
    } else if ((match = line.match(/^- (.+)$/))) {
      const list = inRoadmap ? roadmap : group?.items;
      if (!list) continue;
      list.push(match[1].trim());
      last = list;
    } else if (/^\s{2,}\S/.test(line) && last) {
      last[last.length - 1] += " " + line.trim();
    } else if (line.trim() && release && !group) {
      release.summary = `${release.summary} ${line.trim()}`.trim();
    } else if (!line.trim()) {
      last = null;
    }
  }
  if (!releases.length) throw new Error("CHANGELOG.md: no releases found");
  return { releases, roadmap };
}

const escapeXml = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const isoDate = (date) => `${date.length === 7 ? `${date}-01` : date}T00:00:00Z`;

export function toAtom(releases, siteUrl, author) {
  const entries = releases.map((r) => {
    const body = [
      r.summary && `<p>${escapeXml(r.summary)}</p>`,
      ...r.groups.map((g) => `<h3>${escapeXml(g.title)}</h3><ul>${g.items.map((i) => `<li>${escapeXml(i)}</li>`).join("")}</ul>`),
    ].filter(Boolean).join("");
    return `  <entry>
    <title>Updaboxd ${r.version}</title>
    <id>${siteUrl}/cambios#v${r.version}</id>
    <link href="${siteUrl}/cambios#v${r.version}"/>
    <updated>${isoDate(r.date)}</updated>
    <content type="html">${escapeXml(body)}</content>
  </entry>`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="es">
  <title>Updaboxd: cambios</title>
  <id>${siteUrl}/cambios</id>
  <link href="${siteUrl}/cambios"/>
  <link rel="self" href="${siteUrl}/cambios.xml"/>
  <updated>${isoDate(releases[0].date)}</updated>
  <author><name>${escapeXml(author)}</name></author>
${entries.join("\n")}
</feed>
`;
}
