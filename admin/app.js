/* Operátorská mapa — čte VŠECHNY poptávky (RLS operator policy) a ukazuje je
   na mapě + v seznamu. Bezpečnost: veškerý uživatelský/AI text jde do DOM přes
   textContent (NIKDY innerHTML) → žádný stored XSS z textu poptávky. */
(function () {
  'use strict';
  var cfg = window.AGORA_CONFIG || {};
  var app = document.getElementById('app');
  if (!cfg.url || !cfg.anon) {
    app.textContent = 'Chybí config.js (SUPABASE URL + anon key).';
    return;
  }
  // session: persistSession false → token nezůstává v localStorage (menší útočná plocha).
  var sb = window.supabase.createClient(cfg.url, cfg.anon, {
    auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: false },
  });

  function el(tag, props, text) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) { e.setAttribute(k, props[k]); });
    if (text != null) e.textContent = text; // vždy textContent — escape
    return e;
  }

  function renderLogin(msg) {
    app.innerHTML = '';
    var wrap = el('div', { class: 'login' });
    wrap.appendChild(el('h1', null, 'Operátor'));
    wrap.appendChild(el('p', { class: 'muted' }, 'Přihlaste se e-mailem, pošleme kód.'));
    var email = el('input', { type: 'email', placeholder: 'vas@email.cz', autocomplete: 'email' });
    var code = el('input', { type: 'text', placeholder: '6-místný kód', inputmode: 'numeric' });
    code.style.display = 'none';
    var btn = el('button', null, 'Poslat kód');
    var err = el('div', { class: 'err' });
    if (msg) err.textContent = msg;
    var sent = false;
    btn.onclick = function () {
      err.textContent = '';
      if (!sent) {
        sb.auth.signInWithOtp({ email: email.value.trim(), options: { shouldCreateUser: false } })
          .then(function (r) {
            if (r.error) { err.textContent = 'Nepodařilo se poslat kód.'; return; }
            sent = true; code.style.display = 'block'; btn.textContent = 'Přihlásit';
          });
      } else {
        sb.auth.verifyOtp({ email: email.value.trim(), token: code.value.trim(), type: 'email' })
          .then(function (r) {
            if (r.error) { err.textContent = 'Kód nesedí nebo vypršel.'; return; }
            start();
          });
      }
    };
    wrap.appendChild(email); wrap.appendChild(code); wrap.appendChild(btn); wrap.appendChild(err);
    app.appendChild(wrap);
  }

  function specTitle(job) {
    var s = job.edited_spec || job.ai_spec;
    if (s && s.workType) return s.workType;
    if (job.status === 'error') return 'Nepodařilo se přečíst';
    return 'Zpracovává se…';
  }

  function renderApp(jobs) {
    app.innerHTML = '';
    var header = el('header');
    header.appendChild(el('span', { class: 'brand' }, 'AGORA · OPERÁTOR'));
    header.appendChild(el('span', { class: 'muted' }, jobs.length + ' poptávek'));
    app.appendChild(header);

    var main = el('main');
    var mapDiv = el('div', { id: 'map' });
    var list = el('div', { id: 'list' });
    main.appendChild(mapDiv); main.appendChild(list);
    app.appendChild(main);

    var map = L.map(mapDiv).setView([49.8, 15.5], 7); // střed ČR
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap',
    }).addTo(map);

    // Vlastní pin (divIcon) — bez externího obrázku (CSP-safe), v barvě appky.
    var PIN = L.divIcon({ className: 'agora-pin', html: '<span></span>', iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -8] });
    var located = jobs.filter(function (j) { return j.lat != null && j.lng != null; });
    var markers = [];
    located.forEach(function (job) {
      var m = L.marker([job.lat, job.lng], { icon: PIN }).addTo(map);
      // popup obsah bezpečně přes DOM (textContent), ne HTML string
      var pop = el('div');
      pop.appendChild(el('strong', null, specTitle(job)));
      pop.appendChild(el('div', { class: 'muted' }, statusLabel(job)));
      m.bindPopup(pop);
      markers.push(m);
    });
    if (markers.length) map.fitBounds(L.featureGroup(markers).getBounds().pad(0.2));

    // Seznam VŠECH poptávek — vč. bucketu bez polohy (jinak by zmizely z fronty).
    var noloc = jobs.filter(function (j) { return j.lat == null || j.lng == null; });
    if (noloc.length) {
      list.appendChild(sectionLabel('BEZ POLOHY — ' + noloc.length));
      noloc.forEach(function (j) { list.appendChild(jobRow(j, map, null)); });
    }
    if (located.length) {
      list.appendChild(sectionLabel('S POLOHOU — ' + located.length));
      located.forEach(function (j, i) { list.appendChild(jobRow(j, map, markers[i])); });
    }
  }

  function sectionLabel(text) {
    var d = el('div', { class: 'row' });
    d.style.cursor = 'default';
    d.appendChild(el('div', { class: 'meta' }, text));
    return d;
  }

  function statusLabel(job) {
    var d = new Date(job.created_at);
    return job.status.toUpperCase() + ' · ' + d.getDate() + '. ' + (d.getMonth() + 1) + '.';
  }

  function jobRow(job, map, marker) {
    var row = el('div', { class: 'row' });
    row.appendChild(el('h3', null, specTitle(job)));
    var meta = el('div', { class: 'meta' }, statusLabel(job) + (job.lat == null ? ' · BEZ POLOHY' : ''));
    if (job.lat == null) meta.className = 'meta noloc';
    row.appendChild(meta);
    if (job.user_text) row.appendChild(el('div', { class: 'muted' }, job.user_text));
    row.onclick = function () {
      if (marker) { map.setView([job.lat, job.lng], 15); marker.openPopup(); }
    };
    return row;
  }

  function start() {
    app.innerHTML = '';
    app.appendChild(el('p', { class: 'muted', style: 'padding:20px' }, 'Načítám…'));
    sb.from('job_requests')
      .select('id,status,user_text,lat,lng,ai_spec,edited_spec,created_at')
      .order('created_at', { ascending: false })
      .then(function (r) {
        if (r.error) { renderLogin('Načtení selhalo: ' + r.error.message); return; }
        renderApp(r.data || []);
      });
  }

  sb.auth.getSession().then(function (r) {
    if (r.data && r.data.session) start(); else renderLogin('');
  });
})();
