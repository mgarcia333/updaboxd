/* Updaboxd — diario: tal día como hoy, calendario y resumen del año. */
(function () {
  const R = globalThis.Updaboxd;
  const { esc, ui } = R;
  R.views = R.views || {};

  const ago = (n) => (n === 1 ? "hace 1 año" : `hace ${n} años`);

  function missNote() {
    const url = R.api.diaryMisses[R.api.diaryMisses.length - 1];
    return url ? `<p class="upd-note upd-warn">No pude leer la tabla del diario en <a href="${esc(url)}">esta página</a>. Si ahí sí ves películas, avísame: Letterboxd ha cambiado algo.</p>` : "";
  }

  /* ---------- tal día como hoy ---------- */
  // compact: una fila de pósters (portada). Si no, una fila por año (pestaña Diario).
  R.views.onThisDay = async function (root, { user, compact = false, date = new Date() }) {
    root.innerHTML = ui.loading("Buscando en tu diario…");
    let years;
    try {
      years = await R.api.onThisDay(user, date);
    } catch (e) {
      root.innerHTML = ui.empty(`No pude leer el diario de ${esc(user)}.`);
      return 0;
    }
    if (!years.length) {
      root.innerHTML = ui.empty(`Ningún ${date.getDate()} de ${R.MONTHS[date.getMonth()]} en tu diario de años anteriores.`);
      return 0;
    }
    const now = date.getFullYear();
    if (compact) {
      const items = years.flatMap(({ year, entries }) => entries.map((e) => ({ ...e, ago: now - year })));
      root.innerHTML = `<ul class="upd-strip">${items.slice(0, 10).map((e) => `
        <li>${ui.poster(e)}${ui.viewing(e)}<p class="upd-caption">${ago(e.ago)}</p></li>`).join("")}</ul>`;
    } else {
      const row = ({ year, entries }) => `
        <li>
          <div class="upd-years__label"><a href="/${esc(user)}/films/diary/for/${year}/${R.pad(date.getMonth() + 1)}/">${year}</a><span>${ago(now - year)}</span></div>
          <ul class="upd-strip">${entries.map((e) => `<li>${ui.poster(e)}${ui.viewing(e)}</li>`).join("")}</ul>
        </li>`;
      // Los 4 años más recientes; el resto, a un clic.
      const rest = years.length - 4;
      root.innerHTML = `<ul class="upd-years">${years.slice(0, 4).map(row).join("")}</ul>
        ${rest > 0 ? `<p class="upd-note"><a href="#" data-more>Ver ${rest} ${rest === 1 ? "año más" : "años más"}</a></p>` : ""}`;
      root.querySelector("[data-more]")?.addEventListener("click", (e) => {
        e.preventDefault();
        root.querySelector(".upd-years").insertAdjacentHTML("beforeend", years.slice(4).map(row).join(""));
        e.target.parentElement.remove();
        ui.hydrate(root);
      });
    }
    ui.hydrate(root);
    return years.length;
  };

  /* ---------- estrenadas un día como hoy ---------- */
  R.views.releasedOn = async function (root, { date = new Date() } = {}) {
    root.innerHTML = ui.loading("Buscando en la historia del cine…");
    const films = await R.api.releasedOn(date, 4).catch(() => []);
    if (!films.length) { root.closest(".upd-section")?.remove(); return; }
    root.innerHTML = `<ul class="upd-grid upd-grid--4">${films.map((f) => {
      const y = +f.released.slice(0, 4);
      return `<li>${ui.poster(f)}<p class="upd-caption"><a href="/film/${esc(f.slug)}/">${esc(f.name)}</a><br>${y} · ${ago(date.getFullYear() - y)}</p></li>`;
    }).join("")}</ul>`;
    ui.hydrate(root);
  };

  /* ---------- calendario mensual ---------- */
  // headingEl: la cabecera donde va la navegación ‹ mes ›.
  R.views.calendar = async function (root, { user, year, month, headingEl }) {
    let first = true;
    const draw = async (y, m, focusDay = null) => {
      const now = new Date();
      const isLast = y > now.getFullYear() || (y === now.getFullYear() && m >= now.getMonth() + 1);
      const nav = `<span class="upd-heading__aside upd-monthnav">
          <a href="#" data-nav="-1" title="Mes anterior">‹</a>
          <span>${R.MONTHS[m - 1]} ${y}</span>
          ${isLast ? `<span class="is-off">›</span>` : `<a href="#" data-nav="1" title="Mes siguiente">›</a>`}
        </span>`;
      const host = headingEl || root;
      host.querySelector(".upd-monthnav")?.remove();
      if (headingEl) headingEl.insertAdjacentHTML("beforeend", nav);
      root.innerHTML = `${headingEl ? "" : nav}
        <div class="upd-cal">${R.WEEKDAYS.map((d) => `<div class="upd-cal__wd">${d}</div>`).join("")}</div>
        <div class="upd-cal__foot">${ui.loading()}</div>`;
      host.querySelectorAll(".upd-monthnav [data-nav]").forEach((a) =>
        a.addEventListener("click", (e) => {
          e.preventDefault();
          const d = new Date(y, m - 1 + Number(a.dataset.nav), 1);
          draw(d.getFullYear(), d.getMonth() + 1);
        })
      );

      let entries = [];
      try { entries = await R.api.diaryMonth(user, y, m); } catch (_) {}
      // Al abrir, si el mes en curso aún está vacío, mostramos el anterior.
      if (first && !entries.length && y === now.getFullYear() && m === now.getMonth() + 1) {
        first = false;
        const d = new Date(y, m - 2, 1);
        return draw(d.getFullYear(), d.getMonth() + 1);
      }
      first = false;
      const byDay = {};
      entries.forEach((e) => (byDay[+e.date.slice(8, 10)] ??= []).push(e));
      Object.values(byDay).forEach((list) => list.reverse()); // el diario viene del más reciente al más antiguo

      const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7; // la semana empieza en lunes
      const days = new Date(y, m, 0).getDate();
      const todayIso = R.ymd(now);
      let html = "";
      for (let i = 0; i < offset; i++) html += `<div class="upd-cal__day is-pad"></div>`;
      for (let d = 1; d <= days; d++) {
        const list = byDay[d] || [];
        const iso = `${y}-${R.pad(m)}-${R.pad(d)}`;
        const dayUrl = `/${esc(user)}/films/diary/for/${y}/${R.pad(m)}/${R.pad(d)}/`;
        html += `
          <div class="upd-cal__day${list.length ? " has-film" : ""}${iso === todayIso ? " is-today" : ""}${iso > todayIso ? " is-future" : ""}${d === focusDay ? " is-focus" : ""}" data-day="${d}">
            ${list[0] ? ui.poster(list[0]) : ""}
            <span class="upd-cal__num">${d}</span>
            ${list.length > 1 ? `<a class="upd-cal__more" href="${dayUrl}" title="${esc(list.map((e) => e.name).join(", "))}">+${list.length - 1}</a>` : ""}
          </div>`;
      }
      root.querySelector(".upd-cal").insertAdjacentHTML("beforeend", html);
      const rated = entries.filter((e) => e.rating != null);
      const avg = rated.length ? rated.reduce((a, e) => a + e.rating, 0) / rated.length : null;
      root.querySelector(".upd-cal__foot").innerHTML = entries.length
        ? `${entries.length} ${entries.length === 1 ? "película" : "películas"} en ${Object.keys(byDay).length} ${Object.keys(byDay).length === 1 ? "día" : "días"}${avg ? ` · nota media ${avg.toFixed(1)}` : ""}`
        : `Nada registrado en ${R.MONTHS[m - 1]}.`;
      ui.hydrate(root);
    };
    await draw(year, month);
    // Permite que otras piezas (el mapa del año) abran un día concreto.
    return { show: (y, m, d) => { first = false; return draw(y, m, d); } };
  };

  /* ---------- resumen del año (columna lateral) + mapa ---------- */
  async function yearSummary(aside, heatRoot, user, y, onPick) {
    const entries = await R.api.diaryYear(user, y).catch(() => []);
    const count = {};
    const byDate = {};
    entries.forEach((e) => { count[e.date] = (count[e.date] || 0) + 1; (byDate[e.date] ??= []).push(e); });
    const days = Object.keys(count).sort();

    let best = 0, run = 0, prev = null;
    for (const iso of days) {
      const d = new Date(iso + "T00:00:00");
      run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    }
    let current = 0;
    const probe = new Date();
    if (!count[R.ymd(probe)]) probe.setDate(probe.getDate() - 1);
    while (count[R.ymd(probe)]) { current++; probe.setDate(probe.getDate() - 1); }

    aside.innerHTML = `
      <section class="upd-section">
        <h2 class="upd-heading"><span>${y}</span></h2>
        <ul class="upd-stats">
          <li><strong>${entries.length}</strong><span>películas</span></li>
          <li><strong>${days.length}</strong><span>días con película</span></li>
          <li><strong>${current}</strong><span>racha actual</span></li>
          <li><strong>${best}</strong><span>mejor racha</span></li>
        </ul>
        <p class="upd-note"><a href="/${esc(user)}/films/diary/">Tu diario en Letterboxd</a></p>
        ${entries.length ? "" : missNote()}
      </section>`;

    // Mapa del año: una columna por semana, de lunes a domingo.
    const start = new Date(y, 0, 1);
    const offset = (start.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(`<i class="is-pad"></i>`);
    const labels = [];
    for (let d = new Date(start), i = offset; d.getFullYear() === y; d.setDate(d.getDate() + 1), i++) {
      const iso = R.ymd(d);
      const n = count[iso] || 0;
      if (d.getDate() === 1) labels.push(`<span style="grid-column:${Math.floor(i / 7) + 1}">${R.MONTHS_SHORT[d.getMonth()]}</span>`);
      const names = n ? (byDate[iso] || []).map((e) => e.name).join(", ") : "";
      cells.push(n
        ? `<i class="l${Math.min(n, 3)}" data-date="${iso}" title="${R.fmtDate(iso)} · ${esc(names)}"></i>`
        : `<i class="l0" title="${R.fmtDate(iso)}"></i>`);
    }
    const cols = Math.ceil(cells.length / 7);
    heatRoot.innerHTML = `
      <div class="upd-heat" style="--cols:${cols}">
        <div class="upd-heat__months">${labels.join("")}</div>
        <div class="upd-heat__grid">${cells.join("")}</div>
      </div>`;
    heatRoot.querySelector(".upd-heat__grid").addEventListener("click", (e) => {
      const iso = e.target.closest("[data-date]")?.dataset.date;
      if (!iso) return;
      heatRoot.querySelectorAll(".is-picked").forEach((c) => c.classList.remove("is-picked"));
      e.target.classList.add("is-picked");
      const [yy, mm, dd] = iso.split("-").map(Number);
      onPick?.(yy, mm, dd);
    });
  }

  /* ---------- pestaña Diario ---------- */
  R.views.diary = async function (root) {
    const s = await R.getSettings();
    if (!s.username) {
      root.innerHTML = ui.empty('No sé cuál es tu usuario. Inicia sesión en Letterboxd o escríbelo en <a href="#updaboxd/ajustes">Ajustes</a>.');
      return;
    }
    const now = new Date();
    root.innerHTML = `<div class="upd-cols"><div class="upd-main"></div><aside class="upd-aside">${ui.loading()}</aside></div>`;
    const main = root.querySelector(".upd-main");
    const aside = root.querySelector(".upd-aside");

    const otd = ui.section("Tal día como hoy", `${now.getDate()} de ${R.MONTHS[now.getMonth()]}`);
    const hist = ui.section(`Estrenadas un ${now.getDate()} de ${R.MONTHS[now.getMonth()]}`);
    const cal = ui.section("Calendario");
    const heat = ui.section(`Tu ${now.getFullYear()}`);
    main.append(otd, hist, cal, heat);
    R.views.releasedOn(hist.querySelector(".upd-section__body"), { date: now });

    R.views.onThisDay(otd.querySelector(".upd-section__body"), { user: s.username });
    const calCtl = R.views.calendar(cal.querySelector(".upd-section__body"), {
      user: s.username, year: now.getFullYear(), month: now.getMonth() + 1, headingEl: cal.querySelector(".upd-heading"),
    });
    heat.querySelector(".upd-section__body").innerHTML = ui.loading("Leyendo el año…");
    // Clic en un día del mapa: el calendario salta a ese mes y marca el día.
    yearSummary(aside, heat.querySelector(".upd-section__body"), s.username, now.getFullYear(), async (y, m, d) => {
      cal.scrollIntoView({ behavior: "smooth", block: "start" });
      await (await calCtl).show(y, m, d);
    });
  };
})();
