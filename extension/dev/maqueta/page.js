(function(){
  const wrap = document.querySelector('#content .content-wrap');
  const p = location.pathname;
  let m;
  if ((m = p.match(/^\/((?:director|actor)\/[^/]+)\/$/)) && __PEOPLE[m[1]]) {
    const P = __PEOPLE[m[1]];
    const doc = new DOMParser().parseFromString(personPageHtml(m[1]), 'text/html');
    const seen = doc.querySelectorAll('[data-watched="true"]').length;
    wrap.innerHTML = `<div class="cols"><div style="flex:1"><h1 class="title-1"><span class="context">Films directed by </span><span class="name">${P.name}</span></h1>
      <div class="poster-grid">${doc.querySelector('ul').outerHTML}</div></div>
      <aside class="sidebar"><div class="avatar person-image"><img src="http://127.0.0.1:8765/ext/icons/icon128.png" style="width:230px"></div>
      <p style="font-size:12px">${P.name} is a filmmaker. Biography text from TMDb…</p>
      <div class="actions"><div class="progress-panel">You’ve watched <span class="progress-count"><span class="js-progress-count">${seen}</span> of ${P.films.length}</span></div></div></aside></div>`;
  } else if ((m = p.match(/^\/([^/]+)\/films\/diary\/(?:for\/(\d{4})\/(\d{2})\/)?$/))) {
    const doc = new DOMParser().parseFromString(diaryHtml(m[1], +(m[2]||2026), +(m[3]||11)), 'text/html');
    wrap.innerHTML = '<h1 class="title-1">Diary</h1><section class="diary">' + doc.body.innerHTML + '</section><div class="pagination">Older →</div>';
  } else if (p === '/') {
    const home = '<section><h2 class="section-heading">New from friends</h2><div class="home-hero">Welcome back, pablo…</div></section>';
    wrap.innerHTML = home;
    // Simula que la portada se reconstruye y quita el #hash tras cargar
    setTimeout(() => { document.querySelector('#content').innerHTML = '<div class="content-wrap">' + home + '<section><h2 class="section-heading">Popular with friends</h2><div class="home-hero">Rebuilt</div></section></div>'; history.replaceState(null, '', '/'); }, 1500);
  }
})();