/* Banco de pruebas: simula chrome.* y las respuestas de letterboxd.com con datos inventados. */
(function () {
  const mem = {};
  const listeners = [];
  window.chrome = {
    storage: {
      local: {
        async get(keys) {
          if (keys == null) return { ...mem };
          const list = Array.isArray(keys) ? keys : [keys];
          const o = {};
          list.forEach((k) => { if (k in mem) o[k] = JSON.parse(JSON.stringify(mem[k])); });
          return o;
        },
        async set(obj) {
          const changes = {};
          for (const [k, v] of Object.entries(obj)) { changes[k] = { newValue: v }; mem[k] = JSON.parse(JSON.stringify(v)); }
          listeners.forEach((l) => l(changes));
        },
        async remove(keys) { (Array.isArray(keys) ? keys : [keys]).forEach((k) => delete mem[k]); },
      },
      onChanged: { addListener: (f) => listeners.push(f) },
    },
    runtime: {
      async sendMessage(msg) {
        if (msg.type === "checkNow") {
          await new Promise((r) => setTimeout(r, 400));
          const keys = msg.key ? [msg.key] : await Updaboxd.people.keys();
          let found = 0;
          for (const k of keys) {
            const html = await (await fetch(`https://letterboxd.com/${k}/`)).text();
            found += (await Updaboxd.people.mergeFilms(k, Updaboxd.parsePostersFromHtml(html), "fetch")).length;
          }
          return { found };
        }
        if (msg.type === "historyFilms") {
          await new Promise((r) => setTimeout(r, 300));
          return { items: [
            { qid: "Q1", imdb: "tt0087469", date: "1984-12-05", links: 90 },
            { qid: "Q2", imdb: "tt0099999", date: "2001-12-05", links: 80 },
            { qid: "Q3", imdb: "tt0111111", date: "1997-12-05", links: 70 },
            { qid: "Q4", imdb: "tt0000404", date: "1990-12-05", links: 65 },
            { qid: "Q5", imdb: "tt0222222", date: "1961-12-05", links: 60 },
          ] };
        }
        return { ok: true };
      },
    },
  };
  window.__mem = mem;

  /* ---------- datos inventados ---------- */
  const COLORS = ["#c0392b", "#2980b9", "#8e44ad", "#16a085", "#d35400", "#2c3e50", "#7f8c8d", "#27ae60", "#b9770e", "#1f618d"];
  const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  window.posterSvg = (slug) => {
    const c1 = COLORS[hash(slug) % COLORS.length], c2 = COLORS[(hash(slug) >> 3) % COLORS.length];
    const title = slug.split("-").slice(0, 3).join(" ").toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="225"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="150" height="225" fill="url(#g)"/><circle cx="${40 + (hash(slug) % 70)}" cy="80" r="${18 + (hash(slug) % 30)}" fill="rgba(255,255,255,.18)"/><text x="12" y="200" font-family="Georgia" font-size="13" fill="#fff">${title}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  };

  const PEOPLE = {
    "director/celine-song": { name: "Celine Song", films: [["materialists", "Materialists", 2025], ["past-lives", "Past Lives", 2023], ["untitled-celine-song-project", "Untitled Celine Song Project", null]] },
    "director/denis-villeneuve": { name: "Denis Villeneuve", films: [["dune-part-three", "Dune: Part Three", 2026], ["dune-part-two", "Dune: Part Two", 2024], ["dune-2021", "Dune", 2021], ["blade-runner-2049", "Blade Runner 2049", 2017], ["arrival-2016", "Arrival", 2016], ["sicario", "Sicario", 2015], ["prisoners", "Prisoners", 2013], ["enemy", "Enemy", 2013], ["incendies", "Incendies", 2010], ["polytechnique", "Polytechnique", 2009]] },
    "actor/paul-mescal": { name: "Paul Mescal", films: [["hamnet", "Hamnet", 2025], ["the-history-of-sound", "The History of Sound", 2025], ["gladiator-ii", "Gladiator II", 2024], ["all-of-us-strangers", "All of Us Strangers", 2023], ["aftersun", "Aftersun", 2022], ["the-beatles-a-four-film-cinematic-event", "The Beatles", 2028]] },
    "director/kelly-reichardt": { name: "Kelly Reichardt", films: [["the-mastermind", "The Mastermind", 2025], ["showing-up", "Showing Up", 2022], ["first-cow", "First Cow", 2019], ["certain-women", "Certain Women", 2016], ["meeks-cutoff", "Meek's Cutoff", 2010], ["wendy-and-lucy", "Wendy and Lucy", 2008], ["old-joy", "Old Joy", 2006]] },
  };
  window.__PEOPLE = PEOPLE;

  const posterDiv = (slug, name, year, watched) =>
    `<div class="react-component poster film-poster" data-component-class="LazyPoster" data-item-slug="${slug}" data-item-name="${name.replace(/'/g, "&#039;")}${year ? ` (${year})` : ""}" data-film-id="${hash(slug)}">
       <div class="poster"><img src="${posterSvg(slug)}" alt="${name}" width="70" height="105">${watched ? `<span data-watched="true"></span>` : ""}</div></div>`;

  window.personPageHtml = (key, extra = []) => {
    const p = PEOPLE[key];
    const films = [...extra, ...p.films];
    return `<html><body><div id="content"><div class="avatar person-image"><img src="http://127.0.0.1:8765/ext/icons/icon128.png"></div><h1 class="title-1"><span class="context">Films directed by </span>${p.name}</h1>
      <ul class="poster-list">${films.map(([s, n, y], i) => `<li class="posteritem">${posterDiv(s, n, y, i % 3 === 1)}</li>`).join("")}</ul></div></body></html>`;
  };

  // Diario: entradas deterministas entre 2019 y hoy, con algunas el 3 de diciembre.
  const POOL = ["in-the-mood-for-love", "paris-texas", "perfect-days", "the-zone-of-interest", "anatomy-of-a-fall", "aftersun", "past-lives", "close-up", "la-haine", "yi-yi", "stalker", "tokyo-story", "fallen-angels", "the-holdovers", "drive-my-car", "portrait-of-a-lady-on-fire", "burning-2018", "the-worst-person-in-the-world", "first-cow", "decision-to-leave", "poor-things", "the-substance", "anora", "challengers", "dune-part-two", "petite-maman", "columbus-2017", "certain-women", "lady-bird", "moonlight-2016"];
  const title = (s) => s.replace(/-\d{4}$/, "").split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  function diaryEntries(user, y, m, d) {
    const out = [];
    const days = new Date(y, m, 0).getDate();
    for (let day = days; day >= 1; day--) {
      if (d && day !== d) continue;
      const iso = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (iso > "2026-11-30") continue;
      const h = hash(user + iso);
      let n = h % 5 === 0 ? 2 : h % 3 === 0 ? 1 : 0;
      if (m === 12 && day === 3 && [2025, 2023, 2021, 2019].includes(y)) n = y === 2023 ? 2 : 1;
      if (y === 2026 && m === 12 && day === 3) n = 0;
      for (let i = 0; i < n; i++) {
        const slug = POOL[(h + i * 7) % POOL.length];
        out.push({ iso, slug, rating: ((h >> (i + 2)) % 8) + 3, liked: (h >> 4) % 3 === 0, rewatch: (h >> 6) % 5 === 0 });
      }
    }
    return out;
  }
  window.diaryHtml = (user, y, m, d) => {
    const rows = diaryEntries(user, y, m, d).map((e, i) => `
      <tr class="diary-entry-row viewing-poster-container" data-viewing-id="${hash(e.iso + e.slug + i)}">
        <td class="td-calendar"></td>
        <td class="td-daydate"><a href="/${user}/films/diary/for/${e.iso.replace(/-/g, "/")}">${+e.iso.slice(8)}</a></td>
        <td class="td-production"><div class="react-component" data-item-slug="${e.slug}" data-item-name="${title(e.slug)} (20${10 + (hash(e.slug) % 15)})"></div><h3>${title(e.slug)}</h3></td>
        <td class="td-releaseyear">20${10 + (hash(e.slug) % 15)}</td>
        <td class="td-rating"><span class="rating rated-${e.rating}"></span></td>
        <td class="td-like">${e.liked ? '<span class="icon-liked"></span>' : ""}</td>
        <td class="td-rewatch ${e.rewatch ? "" : "icon-status-off"}"></td>
        <td class="td-review"></td>
        <td class="td-actions"></td>
      </tr>`).join("");
    return `<html><body><table id="diary-table"><thead><tr><th class="col-month"></th><th class="col-daydate"></th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
  };

  // Ficha de película con una pestaña de estrenos al estilo de Letterboxd (estructura supuesta).
  const RELEASES = {
    "dune-part-three": [["Theatrical", "18 Dec 2026", ["USA", "UK", "Spain", "France"]]],
    "the-beatles-a-four-film-cinematic-event": [["Theatrical", "07 Apr 2028", ["USA", "UK"]], ["Theatrical", "14 Apr 2028", ["Spain"]]],
    "hamnet": [["Premiere", "29 Aug 2025", ["USA"]], ["Theatrical", "09 Jan 2026", ["Spain"]]],
    "materialists": [["Theatrical", "13 Jun 2025", ["USA"]], ["Digital", "15 Dec 2026", ["Spain"]]],
    "the-history-of-sound": [["Theatrical", "21 Nov 2026", ["Spain"]]],
    "the-mastermind": [["Theatrical", "17 Oct 2025", ["USA"]], ["Theatrical", "23 Jan 2027", ["Spain"]]],
  };
  window.filmHtml = (slug) => {
    const rel = RELEASES[slug] || [];
    const groups = {};
    rel.forEach(([t, d, cs]) => (groups[t] ??= []).push([d, cs]));
    const panel = Object.entries(groups).map(([t, rows]) => `
      <h3 class="release-type">${t}</h3>
      <div class="release-table -bydate">${rows.map(([d, cs]) => `
        <div class="listitem"><div class="cell -date"><h5 class="date">${d}</h5></div>
        <div class="cell -countries"><ul class="release-countries">${cs.map((c) => `<li class="release-country"><span class="flag"></span><span class="name">${c}</span></li>`).join("")}</ul></div></div>`).join("")}
      </div>`).join("");
    const y = { "untitled-celine-song-project": null }[slug] ?? 2026;
    return `<html><head><meta property="og:title" content="${title(slug)}${y ? ` (${y})` : ""}"></head><body>
      <div id="tab-panel-releases">${panel}</div></body></html>`;
  };

  /* ---------- fetch simulado ---------- */
  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, opts) => {
    const u = String(url);
    if (!u.startsWith("https://letterboxd.com")) return realFetch(url, opts);
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 60));
    const p = new URL(u).pathname;
    let m;
    const html = (s) => new Response(s, { status: 200, headers: { "content-type": "text/html" } });
    if ((m = p.match(/^\/imdb\/(tt\d+)\/$/))) {
      const map = { tt0087469: ["dune-1984", "Dune", 1984], tt0099999: ["amelie", "Amélie", 2001], tt0111111: ["titanic-1997", "Titanic", 1997], tt0222222: ["breakfast-at-tiffanys", "Breakfast at Tiffany's", 1961] };
      const f = map[m[1]];
      if (!f) return new Response("nf", { status: 404 });
      const res = new Response(`<html><head><meta property="og:title" content="${f[1]} (${f[2]})"></head></html>`, { status: 200 });
      Object.defineProperty(res, "url", { value: `https://letterboxd.com/film/${f[0]}/` });
      return res;
    }
    if ((m = p.match(/^\/film\/([^/]+)\/poster\/std\/150\/$/))) return new Response(JSON.stringify({ url: posterSvg(m[1]) }), { status: 200 });
    if ((m = p.match(/^\/([^/]+)\/films\/diary\/for\/(\d{4})\/(\d{2})\/(?:(\d{2})\/)?(?:page\/\d+\/)?$/))) return html(diaryHtml(m[1], +m[2], +m[3], m[4] ? +m[4] : null));
    if ((m = p.match(/^\/film\/([^/]+)\/$/))) return html(filmHtml(m[1]));
    if ((m = p.match(/^\/((?:director|actor)\/[^/]+)\/(?:by\/release\/)?$/)) && PEOPLE[m[1]]) {
      const extra = window.__extraFilms?.[m[1]] || [];
      return html(personPageHtml(m[1], extra));
    }
    return new Response("not found", { status: 404 });
  };
})();
