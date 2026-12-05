/* Updaboxd — service worker: comprobaciones periódicas, avisos y contador. */
importScripts("src/core.js");
const R = globalThis.Updaboxd;

const ALARM = "updaboxd-check";
const VIEW_URL = R.ORIGIN + "/#updaboxd";

async function schedule() {
  const s = await R.getSettings();
  const period = Math.max(1, Number(s.intervalHours) || 6) * 60;
  await chrome.alarms.clear(ALARM);
  chrome.alarms.create(ALARM, { periodInMinutes: period, delayInMinutes: 1 });
}

chrome.runtime.onInstalled.addListener(() => { schedule(); updateBadge(); });
chrome.runtime.onStartup.addListener(() => { schedule(); updateBadge(); });
chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== ALARM) return;
  // Si se acaba de comprobar (p. ej. al reiniciar Chrome), no repetimos.
  const last = await R.store.get("lastRun", 0);
  if (Date.now() - last < 3 * 3600e3) return;
  checkAll();
});

async function getHtml(url) {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/*
 * Descarga la filmografía de una persona. Primero intenta el orden "más recientes primero"
 * (basta con las primeras páginas para ver lo nuevo); si no funciona, recorre la vista normal.
 */
async function fetchPersonFilms(key) {
  const attempts = [
    { base: `${R.ORIGIN}/${key}/by/release/`, maxPages: 3 },
    { base: `${R.ORIGIN}/${key}/`, maxPages: 8 },
  ];
  let lastErr = null;
  for (const { base, maxPages } of attempts) {
    try {
      const first = await getHtml(base);
      const avatar = R.avatarFromHtml(first);
      let films = R.parsePostersFromHtml(first);
      if (!films.length) { lastErr = new Error("sin pósters en el HTML"); continue; }
      const last = Math.min(R.lastPageFromHtml(first), maxPages);
      for (let n = 2; n <= last; n++) {
        await R.sleep(900);
        films = films.concat(R.parsePostersFromHtml(await getHtml(`${base}page/${n}/`)));
      }
      return { films, avatar };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("no se pudo leer la filmografía");
}

let running = null;
async function checkAll(onlyKey) {
  if (running) return running;
  running = (async () => {
    const s = await R.getSettings();
    const keys = onlyKey ? [onlyKey] : await R.people.keys();
    const allFresh = [];
    for (const key of keys) {
      try {
        const { films, avatar } = await fetchPersonFilms(key);
        const fresh = await R.people.mergeFilms(key, films, "fetch");
        const p = await R.people.get(key);
        if (p && avatar && !p.avatar) { p.avatar = avatar; await R.people.save(p); }
        fresh.forEach((f) => allFresh.push({ ...f, personName: p?.name || R.slugToTitle(key.split("/")[1]) }));
      } catch (e) {
        const p = await R.people.get(key);
        if (p) { p.lastError = String(e.message || e); p.lastChecked = Date.now(); await R.people.save(p); }
      }
      await R.sleep(1500);
    }
    await R.store.set("lastRun", Date.now());
    pruneCache().catch(() => {});
    if (s.notify && allFresh.length) notify(allFresh);
    await updateBadge();
    return allFresh.length;
  })();
  try { return await running; } finally { running = null; }
}

function notify(fresh) {
  const first = fresh[0];
  const title = fresh.length === 1 ? `Nueva película de ${first.personName}` : `${fresh.length} novedades en tu Following`;
  const message = fresh.slice(0, 3).map((f) => `${f.name}${f.year ? ` (${f.year})` : ""} — ${f.personName}`).join("\n");
  chrome.notifications.create("updaboxd-" + Date.now(), {
    type: "basic",
    iconUrl: "icons/icon128.png",
    title,
    message,
    priority: 1,
  });
}

async function updateBadge() {
  const news = await R.store.get("news", []);
  const unseen = news.filter((n) => !n.seen).length;
  await chrome.action.setBadgeBackgroundColor({ color: "#00c030" });
  await chrome.action.setBadgeText({ text: unseen ? String(Math.min(unseen, 99)) : "" });
}

async function openView() {
  const tabs = await chrome.tabs.query({ url: R.ORIGIN + "/*" });
  const viewTab = tabs.find((t) => (t.url || "").includes("#updaboxd"));
  if (viewTab) {
    await chrome.tabs.update(viewTab.id, { active: true });
    await chrome.windows.update(viewTab.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url: VIEW_URL });
  }
}

/* ---------- películas estrenadas un día como hoy (Wikidata) ----------
 * "Famosa" = con artículo en muchas Wikipedias (sitelinks). Se toma la PRIMERA fecha de estreno
 * con precisión de día, para no confundir un estreno local con el original.
 */
const WDQS = "https://query.wikidata.org/sparql?format=json&query=";
const queries = (m, d) => [
  `SELECT ?f ?i ?d ?s WHERE {
     { SELECT ?f (MIN(?t) AS ?d) (SAMPLE(?x) AS ?s) WHERE {
         ?f wdt:P31 wd:Q11424 ; wikibase:sitelinks ?x ; wdt:P345 ?imdbAny ;
            p:P577/psv:P577 [ wikibase:timeValue ?t ; wikibase:timePrecision 11 ] .
         FILTER(?x >= 35)
       } GROUP BY ?f }
     FILTER(MONTH(?d) = ${m} && DAY(?d) = ${d})
     ?f wdt:P345 ?i .
   } ORDER BY DESC(?s) LIMIT 16`,
  // Respaldo más ligero si la primera consulta tarda demasiado.
  `SELECT ?f ?i ?d ?s WHERE {
     ?f wdt:P31 wd:Q11424 ; wikibase:sitelinks ?s ; wdt:P577 ?d ; wdt:P345 ?i .
     FILTER(?s >= 60 && MONTH(?d) = ${m} && DAY(?d) = ${d})
   } ORDER BY DESC(?s) LIMIT 16`,
];

async function historyFilms(m, d) {
  const key = `c:history:${m}-${d}`;
  const hit = (await chrome.storage.local.get(key))[key];
  if (hit && Date.now() - hit.t < 180 * 864e5) return hit.v;
  for (const q of queries(m, d)) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      const res = await fetch(WDQS + encodeURIComponent(q.replace(/\s+/g, " ")), {
        headers: { Accept: "application/sparql-results+json" },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const rows = (await res.json()).results.bindings;
      const seen = new Set();
      const items = [];
      for (const r of rows) {
        const qid = r.f.value.split("/").pop();
        if (seen.has(qid)) continue;
        seen.add(qid);
        items.push({ qid, imdb: r.i.value, date: r.d.value.slice(0, 10), links: +r.s.value });
      }
      if (items.length) {
        await chrome.storage.local.set({ [key]: { v: items, t: Date.now() } });
        return items;
      }
    } catch (_) {}
  }
  return [];
}

/* ---------- limpieza de caché: borra entradas de más de 90 días ---------- */
async function pruneCache() {
  const all = await chrome.storage.local.get(null);
  const old = Object.keys(all).filter((k) => k.startsWith("c:") && Date.now() - (all[k]?.t || 0) > 90 * 864e5);
  if (old.length) await chrome.storage.local.remove(old);
}

chrome.action.onClicked.addListener(openView);
chrome.notifications.onClicked.addListener(openView);

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    switch (msg?.type) {
      case "checkNow": return { found: await checkAll(msg.key) };
      case "updateBadge": await updateBadge(); return { ok: true };
      case "reschedule": await schedule(); return { ok: true };
      case "openView": await openView(); return { ok: true };
      case "historyFilms": return { items: await historyFilms(msg.month, msg.day) };
      default: return { ok: false };
    }
  })().then(sendResponse, (e) => sendResponse({ error: String(e) }));
  return true; // respuesta asíncrona
});
