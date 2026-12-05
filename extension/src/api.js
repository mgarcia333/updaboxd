/* Updaboxd — lectura de datos de letterboxd.com (en el contexto de la página). */
(function () {
  const R = globalThis.Updaboxd;
  const q = R.queue(3, 200);
  const HOUR = 3600e3, DAY = 24 * HOUR;

  async function fetchText(url) {
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
    return res.text();
  }
  const fetchDoc = async (url) => new DOMParser().parseFromString(await fetchText(url), "text/html");

  /* ---------- diario ---------- */

  // Lee las filas del diario. La fecha sale del enlace .../AAAA/MM/DD (con o sin barra final);
  // si una fila no lo trae, hereda la fecha de la fila anterior (mismo día).
  function parseDiary(doc) {
    const table = doc.querySelector("#diary-table");
    let rows = [...doc.querySelectorAll("#diary-table tbody tr, tr.diary-entry-row, tr[data-viewing-id]")];
    rows = rows.filter((r, i) => rows.indexOf(r) === i);
    const out = [];
    let lastDate = null;
    rows.forEach((row) => {
      let date = null;
      for (const a of row.querySelectorAll("a[href]")) {
        const m = a.getAttribute("href").match(/\/(\d{4})\/(\d{2})\/(\d{2})\/?(?:[?#].*)?$/);
        if (m && /diary/.test(a.getAttribute("href"))) { date = `${m[1]}-${m[2]}-${m[3]}`; break; }
      }
      date = date || lastDate;
      lastDate = date;
      const p = row.querySelector("[data-item-slug], [data-film-slug]");
      if (!p || !date) return;
      const slug = p.getAttribute("data-item-slug") || p.getAttribute("data-film-slug");
      const { name, year } = R.splitNameYear(R.decodeEntities(p.getAttribute("data-item-name") || p.getAttribute("data-film-name") || ""));
      const ratedEl = row.querySelector('[class*="rated-"]');
      const rated = ratedEl && ratedEl.className.match(/rated-(\d+)/);
      const relCell = row.querySelector('td[class*="releaseyear"], td[class*="released"]');
      const rewatchCell = row.querySelector('td[class*="rewatch"]');
      const reviewCell = row.querySelector('td[class*="review"]');
      out.push({
        id: row.getAttribute("data-viewing-id") || `${date}-${slug}`,
        date,
        slug,
        name: name || R.slugToTitle(slug),
        year: year || (relCell && +relCell.textContent.trim()) || null,
        rating: rated ? +rated[1] / 2 : null,
        liked: !!row.querySelector(".icon-liked"),
        rewatch: !!rewatchCell && !rewatchCell.className.includes("icon-status-off"),
        review: !!(reviewCell && reviewCell.querySelector("a")),
      });
    });
    return { rows: out, found: !!table || rows.length > 0 };
  }

  async function diaryPages(baseUrl) {
    let all = [];
    for (let page = 1; page <= 20; page++) {
      const url = page === 1 ? baseUrl : `${baseUrl}page/${page}/`;
      const { rows, found } = parseDiary(await q(() => fetchDoc(url)));
      if (!found) R.api.diaryMisses.push(url);
      all = all.concat(rows);
      if (rows.length < 50) break; // el diario pagina de 50 en 50
    }
    return all;
  }

  R.api = {
    fetchDoc,
    diaryMisses: [], // páginas del diario en las que no se encontró la tabla (para diagnosticar)

    async diaryMonth(user, y, m) {
      const key = `v2:diary:${user}:${y}-${R.pad(m)}`;
      const now = new Date();
      const isCurrent = y === now.getFullYear() && m === now.getMonth() + 1;
      const isFuture = y > now.getFullYear() || (y === now.getFullYear() && m > now.getMonth() + 1);
      if (isFuture) return [];
      const isRecent = !isCurrent && (now.getFullYear() * 12 + now.getMonth()) - (y * 12 + m - 1) <= 1;
      const cached = await R.cache.get(key, isCurrent ? 20 * 60e3 : isRecent ? 2 * DAY : 60 * DAY);
      if (cached) return cached;
      if (await R.cache.get("miss:" + key, isCurrent ? 20 * 60e3 : 6 * HOUR)) return [];
      const misses = this.diaryMisses.length;
      const rows = await diaryPages(`${R.ORIGIN}/${user}/films/diary/for/${y}/${R.pad(m)}/`);
      if (rows.length || this.diaryMisses.length === misses) await R.cache.set(key, rows);
      else await R.cache.set("miss:" + key, true); // sin tabla: puede ser un día vacío; reintentamos en 6 h
      return rows;
    },

    async diaryDay(user, y, m, d) {
      const key = `v2:diaryday:${user}:${y}-${R.pad(m)}-${R.pad(d)}`;
      const cached = await R.cache.get(key, 14 * DAY);
      if (cached) return cached;
      if (await R.cache.get("miss:" + key, 6 * HOUR)) return [];
      const misses = this.diaryMisses.length;
      const rows = await diaryPages(`${R.ORIGIN}/${user}/films/diary/for/${y}/${R.pad(m)}/${R.pad(d)}/`);
      if (rows.length || this.diaryMisses.length === misses) await R.cache.set(key, rows);
      else await R.cache.set("miss:" + key, true); // sin tabla: puede ser un día vacío; reintentamos en 6 h
      return rows;
    },

    // "Tal día como hoy": usa el mes completo de cada año (una petición por año, que se reaprovecha
    // todo el mes) y para tras 3 años seguidos sin nada en ese mes (máx. 25 años).
    async onThisDay(user, date = new Date()) {
      const m = date.getMonth() + 1, d = date.getDate();
      const suffix = `-${R.pad(m)}-${R.pad(d)}`;
      const results = [];
      let emptyStreak = 0;
      // Bloques de 4 años en paralelo (la cola limita a 3 peticiones a la vez).
      for (let top = date.getFullYear() - 1; top >= date.getFullYear() - 25 && emptyStreak < 3; top -= 4) {
        const years = [top, top - 1, top - 2, top - 3];
        const months = await Promise.all(years.map((y) => this.diaryMonth(user, y, m).catch(() => [])));
        for (let i = 0; i < years.length; i++) {
          emptyStreak = months[i].length ? 0 : emptyStreak + 1;
          const rows = months[i].filter((r) => r.date.endsWith(suffix)).reverse();
          if (rows.length) results.push({ year: years[i], entries: rows });
          if (emptyStreak >= 3) break;
        }
      }
      return results;
    },

    async diaryYear(user, y) {
      const now = new Date();
      const last = y === now.getFullYear() ? now.getMonth() + 1 : 12;
      const months = [];
      for (let m = 1; m <= last; m++) months.push(this.diaryMonth(user, y, m));
      return (await Promise.all(months)).flat();
    },

    /* ---------- pósters ---------- */
    async poster(slug) {
      const key = `poster:${slug}`;
      const cached = await R.cache.get(key, 30 * DAY);
      if (cached !== undefined) return cached;
      let url = null;
      try {
        const res = await q(() => fetch(`${R.ORIGIN}/film/${slug}/poster/std/150/`, { credentials: "include" }));
        if (res.ok) url = (await res.json())?.url || null;
      } catch (_) {}
      if (!url) {
        try {
          const res = await q(() => fetch(`${R.ORIGIN}/film/${slug}/json/`, { credentials: "include" }));
          if (res.ok) url = (await res.json())?.image150 || null;
        } catch (_) {}
      }
      if (url && url.startsWith("/")) url = "https://a.ltrbxd.com" + url;
      if (url && /empty-poster/.test(url)) url = null;
      await R.cache.set(key, url);
      return url;
    },

    /* ---------- estrenos por país ---------- */
    async release(slug, country) {
      const key = `release:${slug}:${country}`;
      // Un estreno que ya pasó no va a cambiar: se guarda 60 días. Los futuros se revisan cada 3.
      const cached = await R.cache.get(key, 60 * DAY);
      const past = cached?.date && cached.date < R.ymd(new Date(Date.now() - 30 * DAY));
      if (cached && (past || (await R.cache.get(key, 3 * DAY)))) return cached;
      const doc = await q(() => fetchDoc(`${R.ORIGIN}/film/${slug}/`));
      const info = parseRelease(doc, country);
      await R.cache.set(key, info);
      return info;
    },
  };

  /* ---------- análisis de la pestaña "Releases" de una película ---------- */
  const MONTHS_EN = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const DATE_RE = /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{4})\b/gi;
  const TYPES = [
    [/theatrical\s*\(?limited/i, "Cines (limitado)", 2],
    [/theatrical/i, "Cines", 1],
    [/digital/i, "Digital", 3],
    [/physical/i, "Físico", 4],
    [/\btv\b/i, "TV", 5],
    [/premiere/i, "Festival", 6],
  ];
  const toIso = (m) => `${m[3]}-${R.pad(MONTHS_EN[m[2].slice(0, 3).toLowerCase()])}-${R.pad(m[1])}`;
  const datesIn = (text) => [...String(text).matchAll(DATE_RE)];

  function parseRelease(doc, country) {
    const year = filmYear(doc);
    const panel = doc.querySelector("#tab-panel-releases, #tab-releases, [id*='releases']");
    const found = [];
    if (panel) {
      // Recorremos el panel en orden: cabecera de tipo → fecha → países.
      let type = null, lastDate = null;
      const walker = doc.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
      const cname = country.toLowerCase();
      while (walker.nextNode()) {
        const text = walker.currentNode.nodeValue.trim();
        if (!text) continue;
        const t = TYPES.find(([re]) => re.test(text) && text.length < 40);
        if (t && !datesIn(text).length) { type = t; continue; }
        const ds = datesIn(text);
        if (ds.length) { lastDate = toIso(ds[ds.length - 1]); continue; }
        if (text.toLowerCase() === cname) {
          // Si la fila del país tiene su propia fecha, gana a la fecha "anterior".
          let el = walker.currentNode.parentElement, own = null;
          for (let i = 0; el && el !== panel && i < 4; i++, el = el.parentElement) {
            const inRow = datesIn(el.textContent);
            if (inRow.length === 1) { own = toIso(inRow[0]); break; }
            if (inRow.length > 1) break;
          }
          const date = own || lastDate;
          if (date) found.push({ date, type: type ? type[1] : null, rank: type ? type[2] : 9 });
        }
      }
    }
    if (found.length) {
      found.sort((a, b) => a.rank - b.rank || a.date.localeCompare(b.date));
      const best = found.find((f) => f.rank <= 2) || found.find((f) => f.rank <= 5) || found[0];
      return { date: best.date, type: best.type, scope: "country", year };
    }
    return { date: null, type: null, scope: year ? "year" : "unknown", year };
  }

  function filmYear(doc) {
    const a = doc.querySelector('.releasedate a, a[href^="/films/year/"]');
    if (a && /^\d{4}$/.test(a.textContent.trim())) return +a.textContent.trim();
    const og = doc.querySelector('meta[property="og:title"]')?.getAttribute("content") || "";
    const m = og.match(/\((\d{4})\)/);
    return m ? +m[1] : null;
  }

  // Foto de una persona en un documento (la página actual o una descargada).
  R.findAvatar = (doc) => {
    const imgs = doc.querySelectorAll(".avatar.person-image img, .person-image img, .sidebar .avatar img");
    for (const img of imgs) {
      const cands = [img.currentSrc, img.getAttribute("src"), img.getAttribute("data-src"), (img.getAttribute("srcset") || "").split(/[\s,]+/)[0]];
      const u = cands.find((c) => R.isGoodAvatar(c));
      if (u) return u;
    }
    const bg = doc.querySelector(".avatar.person-image, .person-image")?.getAttribute("style")?.match(/url\(["']?([^"')]+)/);
    if (bg && R.isGoodAvatar(bg[1])) return bg[1];
    const og = doc.querySelector('meta[property="og:image"]')?.getAttribute("content");
    return og && R.isGoodAvatar(og) && /resized|tmdb/i.test(og) ? og : null;
  };

  // Si una persona seguida no tiene foto, la buscamos una vez en su página.
  R.api.personAvatar = async (key) => {
    const ck = `avatar:${key}`;
    const cached = await R.cache.get(ck, 30 * DAY);
    if (cached !== undefined) return cached;
    let url = null;
    try { url = R.findAvatar(await q(() => fetchDoc(`${R.ORIGIN}/${key}/`))); } catch (_) {}
    await R.cache.set(ck, url);
    return url;
  };

  /* ---------- estrenadas un día como hoy ---------- */
  // De un identificador de IMDb a la ficha de Letterboxd (letterboxd.com/imdb/tt…/ redirige a la película).
  async function filmFromImdb(imdb) {
    const ck = `imdb:${imdb}`;
    const cached = await R.cache.get(ck, 365 * DAY);
    if (cached !== undefined) return cached;
    let film = null;
    try {
      const res = await q(() => fetch(`${R.ORIGIN}/imdb/${imdb}/`, { credentials: "include" }));
      const slug = res.ok && (res.url.match(/\/film\/([^/]+)\//) || [])[1];
      if (slug) {
        const doc = new DOMParser().parseFromString(await res.text(), "text/html");
        const og = doc.querySelector('meta[property="og:title"]')?.getAttribute("content") || "";
        const { name, year } = R.splitNameYear(og.replace(/\s*•.*$/, ""));
        film = { slug, name: name || R.slugToTitle(slug), year };
      }
    } catch (_) {}
    await R.cache.set(ck, film);
    return film;
  }

  // Las 4 películas más conocidas estrenadas un día como hoy (cualquier año anterior).
  R.api.releasedOn = async (date = new Date(), count = 4) => {
    const m = date.getMonth() + 1, d = date.getDate();
    const ck = `releasedOn:${m}-${d}`;
    const cached = await R.cache.get(ck, 180 * DAY);
    if (cached?.length) return cached;
    const res = await chrome.runtime.sendMessage({ type: "historyFilms", month: m, day: d }).catch(() => null);
    const out = [];
    for (const item of res?.items || []) {
      if (out.length >= count) break;
      if (+item.date.slice(0, 4) >= date.getFullYear()) continue;
      const film = await filmFromImdb(item.imdb);
      if (film) out.push({ ...film, released: item.date });
    }
    if (out.length) await R.cache.set(ck, out);
    return out;
  };

  R.api._parseDiary = parseDiary;
  R.api._parseRelease = parseRelease;
})();
