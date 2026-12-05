/* Updaboxd — vista Following: novedades, próximos estrenos y personas seguidas. */
(function () {
  const R = globalThis.Updaboxd;
  const { esc, ui } = R;
  R.views = R.views || {};

  const countryLabel = (c) => (R.COUNTRIES.find(([en]) => en === c) || [c, c])[1];

  R.views.following = async function (root) {
    const [people, news, settings, lastRun] = await Promise.all([
      R.people.all(), R.store.get("news", []), R.getSettings(), R.store.get("lastRun", 0),
    ]);
    root.innerHTML = `<div class="upd-cols"><div class="upd-main"></div><aside class="upd-aside"></aside></div>`;
    const main = root.querySelector(".upd-main");
    const aside = root.querySelector(".upd-aside");

    renderPeople(aside, people, lastRun, root);
    fillMissingAvatars(aside, people);

    if (!people.length) {
      main.innerHTML = `
        <section class="upd-section">
          <h2 class="upd-heading"><span>Novedades</span></h2>
          <p class="upd-lead">Aún no sigues a nadie.</p>
          <p class="upd-note">Abre la página de un director, actor o cualquier persona del equipo y pulsa
            <strong>Seguir</strong> en la columna derecha. Aquí aparecerán sus películas nuevas y sus estrenos
            en ${esc(countryLabel(settings.country))}.</p>
          <p class="upd-note">Por ejemplo: <a href="/director/celine-song/">Celine Song</a>,
            <a href="/director/kelly-reichardt/">Kelly Reichardt</a>, <a href="/actor/paul-mescal/">Paul Mescal</a>.</p>
        </section>`;
      return;
    }

    /* ---------- novedades ---------- */
    const unseen = news.filter((n) => !n.seen);
    const newsSec = ui.section("Novedades", unseen.length ? `<a href="#" data-act="seen">Marcar como vistas</a>` : "");
    main.appendChild(newsSec);
    const shown = news.slice(0, 15);
    newsSec.querySelector(".upd-section__body").innerHTML = shown.length
      ? `<ul class="upd-grid">${shown.map((n) => `
          <li class="${n.seen ? "" : "is-new"}">
            ${ui.poster(n)}
            <p class="upd-caption"><a href="/${esc(n.personKey)}/">${esc(n.personName)}</a><br>${R.timeAgo(n.detectedAt)}</p>
          </li>`).join("")}</ul>`
      : ui.empty("Nada nuevo por ahora. Cuando alguien que sigues tenga una película nueva en Letterboxd, aparecerá aquí.");
    newsSec.querySelector('[data-act="seen"]')?.addEventListener("click", async (e) => {
      e.preventDefault();
      await R.store.set("news", news.map((n) => ({ ...n, seen: true })));
      chrome.runtime.sendMessage({ type: "updateBadge" }).catch(() => {});
      R.views.following(root);
    });

    /* ---------- próximos estrenos ---------- */
    // El país se elige ahí mismo, en el título de la sección (es el único ajuste).
    const relSec = ui.section(`Próximos estrenos en <select class="upd-inline-select" aria-label="País">${R.COUNTRIES
      .map(([en, es]) => `<option value="${en}" ${en === settings.country ? "selected" : ""}>${es}</option>`).join("")}</select>`);
    main.appendChild(relSec);
    relSec.querySelector("select").addEventListener("change", async (e) => {
      const s2 = await R.saveSettings({ country: e.target.value });
      relSec.querySelector('[data-act="ics"]')?.parentElement.remove();
      renderUpcoming(relSec, people, s2);
    });
    renderUpcoming(relSec, people, settings);

    ui.hydrate(main);
  };

  /* ---------- columna lateral: personas ---------- */
  function renderPeople(aside, people, lastRun, root) {
    const sorted = [...people].sort((a, b) => (a.name || a.slug).localeCompare(b.name || b.slug));
    aside.innerHTML = `
      <section class="upd-section">
        <h2 class="upd-heading"><span>${people.length ? `Sigues a ${people.length}` : "Following"}</span></h2>
        ${people.length ? `<ul class="upd-people">${sorted.map(personRow).join("")}</ul>` : ui.empty("Nadie todavía.")}
        ${lastRun ? `<p class="upd-note">Actualizado ${R.timeAgo(lastRun)}</p>` : ""}
      </section>`;

    aside.querySelectorAll("[data-unfollow]").forEach((b) =>
      b.addEventListener("click", async () => {
        const p = people.find((x) => x.key === b.dataset.unfollow);
        if (!confirm(`¿Dejar de seguir a ${p?.name || "esta persona"}?`)) return;
        await R.people.unfollow(b.dataset.unfollow);
        chrome.runtime.sendMessage({ type: "updateBadge" }).catch(() => {});
        R.views.following(root);
      })
    );
  }

  async function fillMissingAvatars(aside, people) {
    for (const p of people.filter((x) => !x.avatar)) {
      const url = await R.api.personAvatar(p.key);
      if (!url) continue;
      const fresh = await R.people.get(p.key);
      if (fresh) { fresh.avatar = url; await R.people.save(fresh); }
      const slot = aside.querySelector(`li[data-key="${CSS.escape(p.key)}"] .upd-avatar`);
      if (slot) slot.outerHTML = ui.avatar({ avatar: url }, 32);
    }
  }

  function personRow(p) {
    const films = Object.values(p.films || {});
    // Preferimos el contador nativo de Letterboxd ("You've watched X of Y") si lo hemos leído.
    const seen = p.progress?.seen ?? films.filter((f) => f.watched).length;
    const total = p.progress?.total ?? films.length;
    const warn = p.lastError && !films.length;
    return `
      <li data-key="${esc(p.key)}">
        <a href="/${esc(p.key)}/">${ui.avatar(p, 32)}</a>
        <div class="upd-people__text">
          <a class="upd-people__name" href="/${esc(p.key)}/">${esc(p.name || R.slugToTitle(p.slug))}</a>
          <span>${esc(R.ROLES[p.role] || p.role)}${total ? ` · ${seen} de ${total} vistas` : ""}</span>
          ${warn ? `<span class="upd-warn" title="${esc(p.lastError)}">Visita su página para actualizar</span>` : ""}
        </div>
        <button class="upd-remove" data-unfollow="${esc(p.key)}" title="Dejar de seguir">×</button>
      </li>`;
  }

  /* ---------- próximos estrenos ---------- */
  async function renderUpcoming(sec, people, settings) {
    const body = sec.querySelector(".upd-section__body");
    const thisYear = new Date().getFullYear();
    const today = R.ymd(new Date());
    const recentLimit = R.ymd(new Date(Date.now() - 30 * 864e5));

    // Candidatas: películas del año pasado en adelante o sin año, sin repetir.
    const map = new Map();
    for (const p of people) {
      for (const [slug, f] of Object.entries(p.films || {})) {
        if (f.year && f.year < thisYear - 1) continue;
        const item = map.get(slug) || { slug, name: f.name, year: f.year, poster: f.poster, people: [] };
        item.people.push(p.name || R.slugToTitle(p.slug));
        map.set(slug, item);
      }
    }
    const candidates = [...map.values()].sort((a, b) => (b.year || 9999) - (a.year || 9999)).slice(0, 60);
    if (!candidates.length) {
      body.innerHTML = ui.empty("No hay películas anunciadas de la gente que sigues.");
      return;
    }
    body.innerHTML = ui.loading("Buscando fechas de estreno…");

    const results = await Promise.all(
      candidates.map((c) => R.api.release(c.slug, settings.country).then((r) => ({ ...c, rel: r }), () => ({ ...c, rel: null })))
    );

    const dated = [], undated = [];
    for (const r of results) {
      const d = r.rel?.date;
      if (d && d >= recentLimit) dated.push(r);
      else if (!d) {
        const y = r.rel?.year || r.year;
        if (!y || y >= thisYear) undated.push({ ...r, year: y });
      }
    }
    dated.sort((a, b) => a.rel.date.localeCompare(b.rel.date));

    const row = (r) => {
      const [y, m, d] = r.rel.date.split("-").map(Number);
      const past = r.rel.date < today;
      return `
        <li class="${past ? "is-past" : ""}">
          <div class="upd-date"><span>${R.MONTHS_SHORT[m - 1]}</span><strong>${d}</strong></div>
          ${ui.poster(r, "p35")}
          <div class="upd-row__text">
            <h3 class="upd-title"><a href="/film/${esc(r.slug)}/">${esc(r.name)}</a> <small>${r.year || r.rel.year || ""}</small></h3>
            <p>${esc(r.people.join(", "))}</p>
          </div>
          <span class="upd-row__type">${past ? "Ya en " : ""}${esc((r.rel.type || "").toLowerCase())}</span>
        </li>`;
    };

    let html = dated.length ? `<ul class="upd-rows">${dated.map(row).join("")}</ul>` : "";
    if (undated.length) {
      html += `<h3 class="upd-subheading">Sin fecha en ${esc(countryLabel(settings.country))}</h3>
        <ul class="upd-grid">${undated.map((r) => `
          <li>${ui.poster(r)}<p class="upd-caption">${r.year || "Anunciada"}<br>${esc(r.people.join(", "))}</p></li>`).join("")}</ul>`;
    }
    body.innerHTML = html || ui.empty("No encontré estrenos próximos.");
    ui.hydrate(body);

    const future = dated.filter((r) => r.rel.date >= today);
    if (future.length) {
      sec.querySelector(".upd-heading").insertAdjacentHTML("beforeend", `<span class="upd-heading__aside"><a href="#" data-act="ics">Añadir al calendario</a></span>`);
      sec.querySelector('[data-act="ics"]').addEventListener("click", (e) => { e.preventDefault(); downloadIcs(future, settings.country); });
    }
  }

  function downloadIcs(items, country) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const escIcs = (s) => String(s).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Updaboxd//ES", "CALSCALE:GREGORIAN"];
    for (const r of items) {
      const next = new Date(r.rel.date + "T00:00:00");
      next.setDate(next.getDate() + 1);
      lines.push(
        "BEGIN:VEVENT",
        `UID:${r.slug}-${country}@updaboxd`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${r.rel.date.replace(/-/g, "")}`,
        `DTEND;VALUE=DATE:${R.ymd(next).replace(/-/g, "")}`,
        `SUMMARY:${escIcs(`Estreno: ${r.name}${r.rel.type ? ` (${r.rel.type})` : ""}`)}`,
        `DESCRIPTION:${escIcs(`De: ${r.people.join(", ")}`)}`,
        `URL:${R.ORIGIN}/film/${r.slug}/`,
        "END:VEVENT"
      );
    }
    lines.push("END:VCALENDAR");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
    a.download = "estrenos-letterboxd.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
})();
