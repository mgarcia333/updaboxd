/* Updaboxd — integra todo en las páginas de letterboxd.com. */
(function () {
  const R = globalThis.Updaboxd;
  const { esc, ui } = R;
  if (window.__updaboxdLoaded) return;
  window.__updaboxdLoaded = true;

  const path = location.pathname;
  const contentWrap = () => document.querySelector("#content .content-wrap") || document.querySelector("#content") || document.querySelector("main");

  // Usamos las mismas tipografías que la página (serif de los títulos incluida).
  function adoptFonts() {
    const serifEl = document.querySelector(".headline-1, .film-title-wrapper, h1.title-1, h1");
    const serif = serifEl && getComputedStyle(serifEl).fontFamily;
    if (serif && !/graphik|sans/i.test(serif)) document.documentElement.style.setProperty("--upd-serif", serif);
  }

  /* ---------- usuario conectado ---------- */
  function detectUsername() {
    // 1) El menú de la cuenta enlaza a /<usuario>/films/diary/, /<usuario>/watchlist/…
    const own = document.querySelector(
      ".main-nav .js-nav-account a[href$='/films/diary/'], .main-nav .js-nav-account a[href$='/watchlist/'], header a[href$='/films/diary/']"
    );
    let m = own?.getAttribute("href")?.match(/^\/([^/]+)\//);
    if (m) return m[1];
    // 2) Los scripts de la página guardan person.username al iniciar sesión.
    for (const s of document.scripts) {
      m = (s.textContent || "").match(/person\.username\s*=\s*["']([^"']+)["']/);
      if (m) return m[1];
    }
    // 3) El avatar de la cuenta enlaza a /<usuario>/
    const a = document.querySelector(".main-nav .js-nav-account > a[href^='/'], .main-nav a.avatar[href^='/']");
    m = a?.getAttribute("href")?.match(/^\/([^/]+)\/$/);
    return m ? m[1] : null;
  }

  /* ---------- enlace en la barra de navegación ----------
   * Clonamos un elemento real del menú (Journal, Members…) para heredar exactamente sus clases,
   * su tipografía y su comportamiento; y lo mostramos u ocultamos a la vez que el original
   * cuando la ventana se estrecha.
   */
  function injectNav() {
    if (document.querySelector(".upd-navitem")) return;
    const nav = document.querySelector(".main-nav .navitems");
    if (!nav) return;
    const model =
      nav.querySelector(":scope > li.main-nav-journal") ||
      nav.querySelector(":scope > li.main-nav-people") ||
      [...nav.children].find((li) => li.querySelector(':scope > a[href^="/journal"], :scope > a[href^="/members"], :scope > a[href^="/lists"]'));
    if (!model) return;
    const li = model.cloneNode(true);
    li.className = [...model.classList].filter((c) => !/^main-nav-|selected|active/.test(c)).concat("upd-navitem").join(" ");
    li.querySelectorAll(".subnav, ul").forEach((n) => n.remove());
    const a = li.querySelector("a");
    if (!a) return;
    [...a.attributes].forEach((at) => { if (at.name.startsWith("data-")) a.removeAttribute(at.name); });
    a.setAttribute("href", "/#updaboxd");
    // Cambiamos solo el texto visible, sin tocar los <span> que lo envuelven.
    const walker = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
    let replaced = false;
    while (walker.nextNode()) {
      if (walker.currentNode.nodeValue.trim()) {
        if (!replaced) { walker.currentNode.nodeValue = walker.currentNode.nodeValue.replace(/\S.*\S|\S/, "Following"); replaced = true; }
        else walker.currentNode.nodeValue = "";
      }
    }
    if (!replaced) a.textContent = "Following";
    model.after(li);
    a.addEventListener("click", (e) => {
      if (location.pathname === "/") { e.preventDefault(); location.hash = "updaboxd"; }
    });
    const follow = () => { li.style.display = getComputedStyle(model).display === "none" ? "none" : ""; };
    follow();
    if ("ResizeObserver" in window) new ResizeObserver(follow).observe(nav);
  }

  /* ---------- vista Updaboxd (letterboxd.com/#updaboxd) ----------
   * Se monta fuera de #content (que ocultamos con una clase en <html>) y se vuelve a montar si
   * la portada de Letterboxd reconstruye la página después de cargar.
   */
  const TABS = { "": "following", diario: "diary" };
  let viewName = null;
  let app = null;
  let guard = null;

  const tabFromHash = () => {
    const m = location.hash.match(/^#updaboxd\/?([a-z]*)/);
    return m ? TABS[m[1]] || "following" : null;
  };

  function mount() {
    document.documentElement.classList.add("upd-mode");
    // Dentro de #content: así heredamos su fondo, su ancho y el hueco bajo la cabecera.
    // El CSS oculta el resto de hijos de #content, aunque la portada los vuelva a pintar.
    const host = document.getElementById("content") || document.querySelector("main") || document.body;
    if (app.parentNode !== host) host.prepend(app);
  }

  function openView(tab) {
    viewName = tab;
    if (!app) {
      app = ui.el(`
        <div id="upd-app" class="upd">
          <nav class="upd-tabs">
            <a href="#updaboxd" data-tab="following">Following</a>
            <a href="#updaboxd/diario" data-tab="diary">Diario</a>
          </nav>
          <div class="upd-app__body"></div>
        </div>`);
    }
    mount();
    clearInterval(guard);
    // La portada puede repintarse después de cargar: comprobamos una vez por segundo (coste ínfimo).
    guard = setInterval(() => { if (viewName) mount(); }, 1000);
    document.title = { following: "Following", diary: "Tu diario" }[tab] + " • Letterboxd";
    app.querySelectorAll(".upd-tabs a").forEach((a) => a.classList.toggle("is-active", a.dataset.tab === tab));
    const body = app.querySelector(".upd-app__body");
    body.innerHTML = ui.loading();
    window.scrollTo(0, 0);
    if (tab === "following") R.views.following(body);
    else R.views.diary(body);
  }

  function closeView() {
    viewName = null;
    clearInterval(guard);
    app?.remove();
    document.documentElement.classList.remove("upd-mode");
  }

  window.addEventListener("hashchange", () => {
    if (location.pathname !== "/") return;
    if (/^#updaboxd\/ajustes/.test(location.hash)) return history.replaceState(null, "", "/#updaboxd"), openView("following");
    const tab = tabFromHash();
    tab ? openView(tab) : closeView();
  });

  /* ---------- páginas de persona: botón Seguir ---------- */
  function personName() {
    const el = document.querySelector("span.name") || document.querySelector("#content h1, h1.title-1");
    if (el) {
      const c = el.cloneNode(true);
      c.querySelectorAll(".context").forEach((n) => n.remove());
      const lines = c.innerText ? c.innerText.split("\n").map((t) => t.trim()).filter(Boolean) : [c.textContent.trim()];
      const t = (lines[lines.length - 1] || "").replace(/^(?:films?|movies?)\b.*?\b(?:by|starring|with|featuring)\s+/i, "").trim();
      if (t) return t;
    }
    const og = document.querySelector('meta[property="og:title"]')?.content || "";
    return og.replace(/\s*•.*$/, "").replace(/^.*\b(by|starring)\s+/i, "").trim();
  }

  function personAvatar() {
    return R.findAvatar(document);
  }

  function filmsInPage() {
    const els = [...document.querySelectorAll("[data-item-slug], [data-film-slug]")].filter((el) => !el.closest(".upd"));
    const seen = new Map();
    for (const el of els) {
      const slug = el.getAttribute("data-item-slug") || el.getAttribute("data-film-slug");
      if (!slug || seen.has(slug)) continue;
      const { name, year } = R.splitNameYear(el.getAttribute("data-item-name") || el.getAttribute("data-film-name") || "");
      const img = el.querySelector("img");
      const src = img?.currentSrc || img?.getAttribute("src") || "";
      const watched = !!(el.querySelector('[data-watched="true"]') || el.closest('[data-watched="true"]'));
      seen.set(slug, { slug, name: name || R.slugToTitle(slug), year, poster: /ltrbxd\.com\/resized/.test(src) && !/empty-poster/.test(src) ? src : null, watched });
    }
    return [...seen.values()];
  }

  // Lee el contador nativo "You've watched X of Y" de la columna lateral.
  function nativeProgress() {
    const panel = document.querySelector(".progress-panel");
    if (!panel) return null;
    const seen = parseInt((panel.querySelector(".js-progress-count")?.textContent || "").replace(/\D/g, ""), 10);
    const m = panel.textContent.replace(/,/g, "").match(/(?:of|\/)\s*(\d+)/);
    return Number.isFinite(seen) && m ? { seen, total: +m[1] } : null;
  }

  async function enhancePerson(role, slug) {
    const key = `${role}/${slug}`;
    const box = ui.el(`
      <div class="upd upd-follow">
        <button type="button" class="upd-follow__btn"></button>
        <p class="upd-follow__hint"></p>
      </div>`);
    const anchor = document.querySelector(".sidebar .progress-panel") || document.querySelector(".sidebar .actions");
    if (anchor) anchor.before(box);
    else (document.querySelector(".avatar.person-image") || document.querySelector("#content h1, h1"))?.after(box);
    if (!box.isConnected) return;

    const btn = box.querySelector("button");
    const hint = box.querySelector(".upd-follow__hint");
    const paint = (on) => {
      btn.classList.toggle("is-on", on);
      btn.innerHTML = on ? `<span class="on">Siguiendo</span><span class="off">Dejar de seguir</span>` : "Seguir";
      hint.innerHTML = on ? `Sus películas nuevas aparecerán en <a href="/#updaboxd">Following</a>.` : "Te avisaremos de sus películas nuevas y estrenos.";
    };
    paint(await R.people.isFollowing(key));

    btn.addEventListener("click", async () => {
      if (await R.people.isFollowing(key)) {
        await R.people.unfollow(key);
        paint(false);
      } else {
        await R.people.follow({ role, slug, name: personName(), avatar: personAvatar() });
        await sync();
        paint(true);
        chrome.runtime.sendMessage({ type: "checkNow", key }).catch(() => {});
      }
      chrome.runtime.sendMessage({ type: "updateBadge" }).catch(() => {});
    });

    // Si la sigues, mantenemos al día su filmografía, foto y contador con lo que muestra la página.
    async function sync() {
      if (!(await R.people.isFollowing(key))) return;
      const films = filmsInPage();
      const p = await R.people.get(key);
      if (!p) return;
      p.avatar = personAvatar() || p.avatar;
      p.name = p.name || personName();
      const prog = nativeProgress();
      if (prog) p.progress = prog;
      await R.people.save(p);
      if (films.length) await R.people.mergeFilms(key, films, "dom");
    }
    let t = null;
    const debounced = () => { clearTimeout(t); t = setTimeout(sync, 800); };
    // Letterboxd marca los vistos al hidratar los pósters; tras unos segundos dejamos de observar.
    const mo = new MutationObserver(debounced);
    mo.observe(document.querySelector("#content") || document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-watched", "src"] });
    setTimeout(() => mo.disconnect(), 20000);
    debounced();
  }

  /* ---------- portada: tal día como hoy ---------- */
  async function homeOnThisDay(user) {
    const now = new Date();
    const sec = ui.el(`
      <section class="upd upd-home">
        <h2 class="upd-heading"><span>Tal día como hoy</span><span class="upd-heading__aside"><a href="/#updaboxd/diario">Diario</a></span></h2>
        <div class="upd-section__body"></div>
      </section>`);
    const place = () => { const w = contentWrap(); if (w && !w.contains(sec)) w.prepend(sec); };
    place();
    const found = await R.views.onThisDay(sec.querySelector(".upd-section__body"), { user, compact: true, date: now });
    if (!found) return sec.remove();
    // La portada carga secciones después; si nos borran, volvemos a colocarnos.
    const iv = setInterval(() => { if (viewName) return; place(); }, 1000);
    setTimeout(() => clearInterval(iv), 15000);
  }

  /* ---------- página del diario: lista / calendario ---------- */
  async function diaryCalendar(user, y, m) {
    const table = document.querySelector("#diary-table");
    if (!table) return;
    const s = await R.getSettings();
    const box = ui.el(`
      <div class="upd upd-diaryswitch">
        <p class="upd-switch"><a href="#" data-v="list">Lista</a><a href="#" data-v="cal">Calendario</a></p>
        <div class="upd-diarycal" hidden></div>
      </div>`);
    table.before(box);
    const calRoot = box.querySelector(".upd-diarycal");
    const toHide = [table, ...document.querySelectorAll(".pagination, .paginate-pages")];
    let drawn = false;
    const set = async (v) => {
      box.querySelectorAll("[data-v]").forEach((a) => a.classList.toggle("is-active", a.dataset.v === v));
      calRoot.hidden = v !== "cal";
      toHide.forEach((n) => n.classList.toggle("upd-hidden", v === "cal"));
      if (v === "cal" && !drawn) { drawn = true; R.views.calendar(calRoot, { user, year: y, month: m }); }
      await R.saveSettings({ diaryView: v });
    };
    box.querySelectorAll("[data-v]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); set(a.dataset.v); }));
    set(s.diaryView === "cal" ? "cal" : "list");
  }

  /* ---------- arranque ---------- */
  (async () => {
    adoptFonts();
    const detected = detectUsername();
    let s = await R.getSettings();
    if (detected && detected !== s.username) s = await R.saveSettings({ username: detected });

    try { injectNav(); } catch (e) { console.warn("[Updaboxd] menú:", e); }

    const person = path.match(R.PERSON_PATH);
    const diary = path.match(/^\/([^/]+)\/(?:films\/)?diary\/(?:for\/(\d{4})\/(?:(\d{2})\/)?)?/);

    if (path === "/") {
      const tab = tabFromHash();
      if (tab) openView(tab);
      else if (s.username) homeOnThisDay(s.username);
    } else if (person) {
      enhancePerson(person[1], person[2]);
    } else if (diary) {
      const now = new Date();
      const y = diary[2] ? +diary[2] : now.getFullYear();
      const m = diary[3] ? +diary[3] : diary[2] ? 1 : now.getMonth() + 1;
      diaryCalendar(diary[1], y, m);
    }
  })();
})();
