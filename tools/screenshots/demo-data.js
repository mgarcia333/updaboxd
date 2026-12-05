/*
 * Sample data for the website screenshots.
 * The extension runs unmodified: this file only fakes `chrome.*` and pre-fills its cache.
 * Films are silent-era classics whose posters are in the public domain.
 */
(function () {
  const NOW = Date.now();
  const HOUR = 3600e3;
  const USER = "demo";

  const FILMS = {
    "the-general": ["The General", 1926],
    "sherlock-jr": ["Sherlock Jr.", 1924],
    "the-navigator": ["The Navigator", 1924],
    "the-kid-1921": ["The Kid", 1921],
    "the-gold-rush": ["The Gold Rush", 1925],
    "the-circus": ["The Circus", 1928],
    sunrise: ["Sunrise", 1927],
    "faust-1926": ["Faust", 1926],
    "safety-last": ["Safety Last!", 1923],
    metropolis: ["Metropolis", 1927],
    "the-cabinet-of-dr-caligari": ["The Cabinet of Dr. Caligari", 1920],
    "the-phantom-of-the-opera": ["The Phantom of the Opera", 1925],
  };
  const SLUGS = Object.keys(FILMS);
  const posterUrl = (slug) => `/posters/${slug}.webp`;

  const mem = {};
  const cache = (key, value) => { mem["c:" + key] = { v: value, t: NOW }; };
  SLUGS.forEach((s) => cache(`poster:${s}`, posterUrl(s)));

  /* ---------- followed people ---------- */
  // `undated` films have no year, so the extension treats them as upcoming releases.
  function person(role, slug, name, seen, total, films, undated) {
    const key = `${role}/${slug}`;
    const entry = (s, year) => ({ name: FILMS[s][0], year, poster: posterUrl(s), watched: true, firstSeen: NOW });
    mem["p:" + key] = {
      key, role, slug, name, avatar: `/posters/p-${slug}.webp`, addedAt: NOW, lastChecked: NOW, baselineDone: true,
      progress: { seen, total },
      films: Object.fromEntries([...films.map((s) => [s, entry(s, FILMS[s][1])]), ...undated.map((s) => [s, entry(s, null)])]),
    };
    return key;
  }
  mem.followIndex = [
    person("director", "buster-keaton", "Buster Keaton", 14, 19, ["sherlock-jr", "the-navigator"], ["the-general"]),
    person("actor", "charlie-chaplin", "Charlie Chaplin", 31, 82, ["the-kid-1921", "the-circus"], ["the-gold-rush"]),
    person("director", "f-w-murnau", "F. W. Murnau", 5, 12, ["faust-1926"], ["sunrise"]),
    person("actor", "harold-lloyd", "Harold Lloyd", 3, 27, [], ["safety-last"]),
  ];

  const news = (personKey, personName, slug, hoursAgo, seen) => ({
    id: `${personKey}|${slug}`, personKey, personName, role: personKey.split("/")[0], slug,
    name: FILMS[slug][0], year: FILMS[slug][1], detectedAt: NOW - hoursAgo * HOUR, seen,
  });
  mem.news = [
    news("actor/charlie-chaplin", "Charlie Chaplin", "the-circus", 5, false),
    news("director/buster-keaton", "Buster Keaton", "sherlock-jr", 26, false),
    news("director/f-w-murnau", "F. W. Murnau", "faust-1926", 96, true),
    news("director/buster-keaton", "Buster Keaton", "the-navigator", 170, true),
    news("actor/charlie-chaplin", "Charlie Chaplin", "the-kid-1921", 290, true),
  ];
  mem.lastRun = NOW - 2 * HOUR;
  mem.settings = { username: USER, country: "Spain" };

  [
    ["the-general", "2026-12-11", "Cines"],
    ["sunrise", "2026-12-18", "Cines (limitado)"],
    ["the-gold-rush", "2026-12-26", "Cines"],
    ["safety-last", "2027-01-08", "Digital"],
  ].forEach(([s, date, type]) => cache(`release:${s}:Spain`, { date, type, scope: "country", year: null }));

  /* ---------- diary ---------- */
  const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11);
  const pad = (n) => String(n).padStart(2, "0");
  const entry = (y, m, d, slug, rating, liked = false, rewatch = false) => ({
    id: `${y}-${m}-${d}-${slug}`, date: `${y}-${pad(m)}-${pad(d)}`, slug, name: FILMS[slug][0], year: FILMS[slug][1], rating, liked, rewatch,
  });

  // A step of 5 over 12 titles walks through all of them before repeating one.
  let turn = 0;
  function randomMonth(y, m, lastDay) {
    const rows = [];
    for (let d = lastDay; d >= 1; d--) {
      const h = hash(`${y}-${m}-${d}`);
      const streak = m === 11 && d >= 9 && d <= 17;
      const n = h % 11 === 0 ? 2 : h % 3 === 0 || streak ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const pick = turn++ * 5;
        rows.push(entry(y, m, d, SLUGS[pick % SLUGS.length], 2.5 + ((h >>> 5) % 6) / 2, (h >>> 7) % 3 === 0, (h >>> 9) % 6 === 0));
      }
    }
    return rows;
  }
  for (let m = 1; m <= 12; m++) {
    cache(`v2:diary:${USER}:2026-${pad(m)}`, randomMonth(2026, m, m === 12 ? 4 : new Date(2026, m, 0).getDate()));
  }

  const onThisDay = {
    2025: [entry(2025, 12, 5, "metropolis", 4.5, true), entry(2025, 12, 5, "the-cabinet-of-dr-caligari", 4)],
    2024: [entry(2024, 12, 5, "the-gold-rush", 5, true, true)],
    2022: [entry(2022, 12, 5, "sunrise", 4.5, true), entry(2022, 12, 5, "faust-1926", 3.5), entry(2022, 12, 5, "the-phantom-of-the-opera", 3.5)],
    2021: [entry(2021, 12, 5, "sherlock-jr", 5, true)],
    2020: [entry(2020, 12, 5, "the-kid-1921", 4, false, true), entry(2020, 12, 5, "safety-last", 4)],
  };
  for (let y = 2025; y >= 2000; y--) cache(`v2:diary:${USER}:${y}-12`, onThisDay[y] || []);

  /* ---------- chrome.* ---------- */
  window.chrome = {
    storage: {
      local: {
        async get(keys) {
          if (keys == null) return structuredClone(mem);
          const out = {};
          (Array.isArray(keys) ? keys : [keys]).forEach((k) => { if (k in mem) out[k] = structuredClone(mem[k]); });
          return out;
        },
        async set(obj) { Object.assign(mem, structuredClone(obj)); },
        async remove(keys) { (Array.isArray(keys) ? keys : [keys]).forEach((k) => delete mem[k]); },
      },
    },
    runtime: {
      async sendMessage(msg) { return msg.type === "historyFilms" ? { items: [] } : { ok: true }; },
    },
  };

  // Nothing leaves the machine: any request to letterboxd.com gets an empty page.
  const realFetch = window.fetch.bind(window);
  window.fetch = (url, opts) =>
    String(url).startsWith("https://letterboxd.com")
      ? Promise.resolve(new Response('<table id="diary-table"></table>', { status: 200 }))
      : realFetch(url, opts);
})();
