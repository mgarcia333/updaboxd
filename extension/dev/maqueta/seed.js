(function(){
  if (!/seed=1/.test(location.search)) return;
  const now = Date.now(), H = 3600e3;
  const watchedSets = { 'director/denis-villeneuve': [1,2,3,4,5,6,7], 'director/celine-song':[1], 'actor/paul-mescal':[2,3,4], 'director/kelly-reichardt':[1,2,3] };
  const keys = Object.keys(__PEOPLE);
  __mem.followIndex = keys;
  keys.forEach(k => {
    const P = __PEOPLE[k], films = {};
    P.films.forEach(([s,n,y],i) => films[s] = { name:n, year:y, poster:null, watched:(watchedSets[k]||[]).includes(i), firstSeen: now - 40*24*H });
    const [role, slug] = k.split('/');
    __mem['p:'+k] = { key:k, role, slug, name:P.name, avatar:null, addedAt: now-40*24*H, lastChecked: now-2*H, baselineDone:true, films };
  });
  __mem.news = [
    { id:'director/denis-villeneuve|dune-part-three', personKey:'director/denis-villeneuve', personName:'Denis Villeneuve', role:'director', slug:'dune-part-three', name:'Dune: Part Three', year:2026, detectedAt: now-5*H, seen:false },
    { id:'actor/paul-mescal|the-beatles-a-four-film-cinematic-event', personKey:'actor/paul-mescal', personName:'Paul Mescal', role:'actor', slug:'the-beatles-a-four-film-cinematic-event', name:'The Beatles', year:2028, detectedAt: now-26*H, seen:false },
    { id:'director/celine-song|untitled-celine-song-project', personKey:'director/celine-song', personName:'Celine Song', role:'director', slug:'untitled-celine-song-project', name:'Untitled Celine Song Project', year:null, detectedAt: now-4*24*H, seen:true },
  ];
  __mem.lastRun = now - 2*H;
  __mem.settings = { username:'pablo', usernameAuto:true, country:'Spain', intervalHours:6, notify:true, homeOnThisDay:true };
})();
