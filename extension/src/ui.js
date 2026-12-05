/* Updaboxd — piezas de interfaz reutilizables, con el aspecto de Letterboxd. */
(function () {
  const R = globalThis.Updaboxd;
  const esc = R.esc;

  const ui = (R.ui = {});

  ui.el = (html) => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };

  // Póster como los de Letterboxd. size: "p35" | "p70" | "fill" (ocupa la celda que lo contiene).
  ui.poster = (f, size = "fill") => {
    const title = `${f.name || R.slugToTitle(f.slug)}${f.year ? ` (${f.year})` : ""}`;
    return `<a class="upd-poster upd-poster--${size}" href="/film/${esc(f.slug)}/" data-slug="${esc(f.slug)}"
       ${f.poster ? `data-src="${esc(f.poster)}"` : ""} title="${esc(title)}"><span class="upd-poster__title">${esc(f.name || R.slugToTitle(f.slug))}</span></a>`;
  };

  // Estrellas y corazón bajo el póster, como en los perfiles.
  ui.viewing = (e) => {
    const parts = [];
    if (e.rating != null) parts.push(`<span class="upd-rating">${R.stars(e.rating)}</span>`);
    if (e.liked) parts.push(`<span class="upd-like" title="Te gustó">♥</span>`);
    if (e.rewatch) parts.push(`<span class="upd-rewatch" title="Revisionado">↻</span>`);
    return parts.length ? `<p class="upd-viewing">${parts.join(" ")}</p>` : "";
  };

  // Carga las imágenes de los pósters cuando entran en pantalla.
  let io = null;
  const load = async (a) => {
    a.dataset.hydrated = "1";
    const url = a.dataset.src || (await R.api.poster(a.dataset.slug).catch(() => null));
    if (!url) return;
    const img = new Image();
    img.alt = "";
    img.onload = () => a.classList.add("has-img");
    img.src = url;
    a.prepend(img);
  };
  ui.hydrate = (root) => {
    const items = root.querySelectorAll(".upd-poster[data-slug]:not([data-hydrated])");
    if (!("IntersectionObserver" in window)) return items.forEach(load);
    io = io || new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); load(e.target); } });
    }, { rootMargin: "300px" });
    items.forEach((a) => io.observe(a));
  };

  // Sección con cabecera estilo Letterboxd: título en versalitas a la izquierda, enlace a la derecha.
  ui.section = (title, aside = "") =>
    ui.el(`
      <section class="upd-section">
        <h2 class="upd-heading"><span>${title}</span>${aside ? `<span class="upd-heading__aside">${aside}</span>` : ""}</h2>
        <div class="upd-section__body"></div>
      </section>`);

  ui.empty = (text) => `<p class="upd-note">${text}</p>`;
  ui.loading = (text = "Cargando…") => `<p class="upd-note upd-note--loading">${text}</p>`;

  ui.toast = (text) => {
    document.querySelector(".upd-toast")?.remove();
    const t = ui.el(`<div class="upd-toast">${esc(text)}</div>`);
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("is-on"));
    setTimeout(() => { t.classList.remove("is-on"); setTimeout(() => t.remove(), 300); }, 2400);
  };

  ui.avatar = (p, size = 32) =>
    p.avatar
      ? `<img class="upd-avatar" src="${esc(p.avatar)}" alt="" width="${size}" height="${size}">`
      : `<span class="upd-avatar upd-avatar--empty" style="width:${size}px;height:${size}px"></span>`;
})();
