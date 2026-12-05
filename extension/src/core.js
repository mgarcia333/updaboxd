/* Updaboxd — núcleo compartido (almacenamiento, utilidades, constantes). */
(function () {
  const R = (globalThis.Updaboxd = globalThis.Updaboxd || {});

  R.ORIGIN = "https://letterboxd.com";

  // Roles de las páginas de persona en Letterboxd (letterboxd.com/<rol>/<slug>/)
  R.ROLES = {
    director: "Dirección",
    actor: "Reparto",
    writer: "Guion",
    "original-writer": "Autoría original",
    story: "Historia",
    producer: "Producción",
    "executive-producer": "Prod. ejecutiva",
    cinematography: "Fotografía",
    "camera-operator": "Cámara",
    editor: "Montaje",
    composer: "Música",
    songs: "Canciones",
    sound: "Sonido",
    casting: "Casting",
    "production-design": "Diseño de producción",
    "art-direction": "Dirección de arte",
    "set-decoration": "Decorados",
    "costume-design": "Vestuario",
    makeup: "Maquillaje",
    hairstyling: "Peluquería",
    "visual-effects": "Efectos visuales",
    "special-effects": "Efectos especiales",
    stunts: "Especialistas",
    choreography: "Coreografía",
    "title-design": "Diseño de títulos",
    lighting: "Iluminación",
    "additional-directing": "Dirección adicional",
    "assistant-director": "Ayudante de dirección",
  };

  R.PERSON_PATH = new RegExp("^/(" + Object.keys(R.ROLES).join("|") + ")/([^/]+)/");

  // Letterboxd muestra los países en inglés en la pestaña de estrenos.
  R.COUNTRIES = [
    ["Spain", "España"], ["Mexico", "México"], ["Argentina", "Argentina"], ["Chile", "Chile"],
    ["Colombia", "Colombia"], ["Peru", "Perú"], ["USA", "Estados Unidos"], ["UK", "Reino Unido"],
    ["France", "Francia"], ["Germany", "Alemania"], ["Italy", "Italia"], ["Portugal", "Portugal"],
    ["Brazil", "Brasil"], ["Canada", "Canadá"], ["Australia", "Australia"], ["Japan", "Japón"],
  ];

  R.DEFAULT_SETTINGS = {
    username: "",
    country: "Spain",
    intervalHours: 6,
    notify: true,
  };

  /* ---------- almacenamiento ---------- */
  const area = () => chrome.storage.local;
  R.store = {
    async get(key, fallback) {
      const out = await area().get(key);
      return out[key] === undefined ? fallback : out[key];
    },
    async set(key, value) {
      await area().set({ [key]: value });
    },
    async remove(key) {
      await area().remove(key);
    },
  };

  R.getSettings = async () => Object.assign({}, R.DEFAULT_SETTINGS, await R.store.get("settings", {}));
  R.saveSettings = async (patch) => {
    const s = Object.assign(await R.getSettings(), patch);
    await R.store.set("settings", s);
    return s;
  };

  // Caché con caducidad. ttl en ms; Infinity = no caduca.
  R.cache = {
    async get(key, ttl) {
      const hit = await R.store.get("c:" + key);
      if (!hit) return undefined;
      if (ttl !== Infinity && Date.now() - hit.t > ttl) return undefined;
      return hit.v;
    },
    async set(key, value) {
      await R.store.set("c:" + key, { v: value, t: Date.now() });
    },
  };

  /* ---------- utilidades ---------- */
  R.esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  R.decodeEntities = (s) =>
    String(s ?? "")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

  // "Past Lives (2023)" -> { name: "Past Lives", year: 2023 }
  R.splitNameYear = (raw) => {
    const m = String(raw || "").match(/^(.*)\s\((\d{4})\)$/);
    return m ? { name: m[1], year: +m[2] } : { name: String(raw || ""), year: null };
  };

  /*
   * Lee las películas de una página de Letterboxd a partir del HTML en bruto (sirve también en el
   * service worker, que no tiene DOMParser). Cada póster es un elemento con data-item-slug y
   * data-item-name="Título (Año)"; las versiones antiguas usaban data-film-slug / data-film-name.
   */
  R.parsePostersFromHtml = (html) => {
    const films = [];
    const seen = new Set();
    const tagRe = /<(?:div|li|a)\b[^>]*\bdata-(?:item|film)-slug="([^"]+)"[^>]*>/g;
    let m;
    while ((m = tagRe.exec(html))) {
      const tag = m[0];
      const slug = m[1];
      if (seen.has(slug)) continue;
      seen.add(slug);
      const rawName = (tag.match(/\bdata-item-name="([^"]*)"/) || tag.match(/\bdata-film-name="([^"]*)"/) || [])[1];
      const { name, year } = R.splitNameYear(R.decodeEntities(rawName || ""));
      const yAttr = (tag.match(/\bdata-film-release-year="(\d{4})"/) || [])[1];
      films.push({ slug, name: name || R.slugToTitle(slug), year: year || (yAttr ? +yAttr : null) });
    }
    return films;
  };

  // Foto de una persona a partir del HTML de su página (bloque .person-image o, si no, og:image).
  const goodImg = (u) => !!u && /^https?:\/\//.test(u) && !/empty|placeholder|default-avatar|static\/img/i.test(u);
  R.isGoodAvatar = goodImg;
  R.avatarFromHtml = (html) => {
    const block = html.match(/class="[^"]*person-image[^"]*"[\s\S]{0,1200}?<img\b[^>]*>/);
    if (block) {
      const tag = block[0].slice(block[0].lastIndexOf("<img"));
      for (const attr of ["src", "data-src", "srcset", "data-srcset"]) {
        const v = (tag.match(new RegExp(`\\b${attr}="([^"]+)"`)) || [])[1];
        const u = v && R.decodeEntities(v.split(/[\s,]+/)[0]);
        if (goodImg(u)) return u;
      }
    }
    const og = (html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/) || html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/) || [])[1];
    const u = og && R.decodeEntities(og);
    return goodImg(u) && /resized|tmdb/i.test(u) ? u : null;
  };

  // Número de la última página enlazada en la paginación (1 si no hay).
  R.lastPageFromHtml = (html) => {
    let max = 1;
    for (const m of html.matchAll(/\/page\/(\d+)\//g)) max = Math.max(max, +m[1]);
    return max;
  };

  R.slugToTitle = (slug) =>
    String(slug || "").split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

  R.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Cola con concurrencia limitada y una pausa entre peticiones, para no saturar Letterboxd.
  R.queue = (concurrency = 3, gap = 250) => {
    let active = 0;
    const waiting = [];
    const next = () => {
      if (active >= concurrency || !waiting.length) return;
      active++;
      const { fn, resolve, reject } = waiting.shift();
      Promise.resolve()
        .then(fn)
        .then(resolve, reject)
        .finally(async () => {
          await R.sleep(gap);
          active--;
          next();
        });
    };
    return (fn) => new Promise((resolve, reject) => { waiting.push({ fn, resolve, reject }); next(); });
  };

  R.pad = (n) => String(n).padStart(2, "0");
  R.ymd = (d) => `${d.getFullYear()}-${R.pad(d.getMonth() + 1)}-${R.pad(d.getDate())}`;
  R.MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  R.MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  R.WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

  R.fmtDate = (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return `${d} ${R.MONTHS_SHORT[m - 1]} ${y}`;
  };

  R.timeAgo = (ts) => {
    if (!ts) return "nunca";
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60) return "hace un momento";
    if (s < 3600) return `hace ${Math.round(s / 60)} min`;
    if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
    return `hace ${Math.round(s / 86400)} d`;
  };

  /* ---------- personas seguidas ----------
   * "followIndex": lista de claves "rol/slug"
   * "p:rol/slug": { key, role, slug, name, avatar, addedAt, lastChecked, lastError, baselineDone, films: {slug: {...}} }
   * "news": [{ id, personKey, personName, role, slug, name, year, detectedAt, seen }]
   */
  R.people = {
    async keys() {
      return R.store.get("followIndex", []);
    },
    async get(key) {
      return R.store.get("p:" + key, null);
    },
    async all() {
      const keys = await this.keys();
      if (!keys.length) return [];
      const got = await chrome.storage.local.get(keys.map((k) => "p:" + k));
      return keys.map((k) => got["p:" + k]).filter(Boolean);
    },
    async save(p) {
      await R.store.set("p:" + p.key, p);
    },
    async follow({ role, slug, name, avatar }) {
      const key = `${role}/${slug}`;
      const keys = await this.keys();
      if (!keys.includes(key)) await R.store.set("followIndex", [...keys, key]);
      const existing = await this.get(key);
      const p = existing || { key, role, slug, films: {}, addedAt: Date.now(), baselineDone: false };
      if (name) p.name = name;
      if (avatar) p.avatar = avatar;
      await this.save(p);
      return p;
    },
    async unfollow(key) {
      const keys = await this.keys();
      await R.store.set("followIndex", keys.filter((k) => k !== key));
      await R.store.remove("p:" + key);
      const news = await R.store.get("news", []);
      await R.store.set("news", news.filter((n) => n.personKey !== key));
    },
    async isFollowing(key) {
      return (await this.keys()).includes(key);
    },
    /*
     * Mezcla una lista de películas en la ficha de la persona y devuelve las que son novedad.
     * source: "fetch" (comprobación completa en segundo plano) o "dom" (página visitada).
     * Mientras no haya una primera comprobación completa, nada cuenta como novedad: así no
     * aparecen como "nuevas" películas antiguas de la página 2, 3…
     */
    async mergeFilms(key, films, source) {
      const p = await this.get(key);
      if (!p) return [];
      const now = Date.now();
      const thisYear = new Date().getFullYear();
      const fresh = [];
      for (const f of films) {
        const prev = p.films[f.slug];
        if (!prev) {
          p.films[f.slug] = { name: f.name, year: f.year ?? null, poster: f.poster || null, watched: !!f.watched, firstSeen: now };
          // Solo avisamos de películas recientes o futuras: un crédito de 1987 recién catalogado no es noticia.
          if (p.baselineDone && (!f.year || f.year >= thisYear - 1)) fresh.push(f);
        } else {
          if (f.name) prev.name = f.name;
          if (f.year) prev.year = f.year;
          if (f.poster) prev.poster = f.poster;
          if (typeof f.watched === "boolean" && source === "dom") prev.watched = f.watched;
        }
      }
      if (source === "fetch") {
        p.baselineDone = true;
        p.lastChecked = now;
        p.lastError = null;
      } else if (source === "dom" && !p.baselineDone && p.lastError) {
        // La lectura automática falla: usamos lo que se ve en la página como referencia.
        p.baselineDone = true;
      }
      await this.save(p);
      if (fresh.length) {
        const news = await R.store.get("news", []);
        const ids = new Set(news.map((n) => n.id));
        for (const f of fresh) {
          const id = `${key}|${f.slug}`;
          if (ids.has(id)) continue;
          news.unshift({ id, personKey: key, personName: p.name || R.slugToTitle(p.slug), role: p.role, slug: f.slug, name: f.name, year: f.year ?? null, detectedAt: now, seen: false });
        }
        await R.store.set("news", news.slice(0, 200));
      }
      return fresh;
    },
  };

  R.stars = (rating) => {
    if (rating == null) return "";
    const full = Math.floor(rating);
    return "★".repeat(full) + (rating % 1 ? "½" : "");
  };
})();
