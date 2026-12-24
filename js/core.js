/* Shared helpers: hooks, formatting, API access, photo manifest, small UI parts. */
(function () {
  "use strict";
  var R = React, html = htm.bind(R.createElement);
  var A = (window.APEX = { html: html, R: R });
  var useState = R.useState, useEffect = R.useEffect, useCallback = R.useCallback;

  /* ---------- text + colour ---------- */
  A.norm = function (s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); };
  A.lastKey = function (n) { return A.norm(n).split(/\s+/).pop(); };           // "Max Verstappen" -> "verstappen"
  A.slug = function (s) { return A.norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  A.rgb = function (h) { h = h.replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };
  A.mix = function (a, b, t) { var x = A.rgb(a), y = A.rgb(b); return "#" + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0"); }).join(""); };

  /* ---------- dates ---------- */
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  A.fmtDate = function (ds) { var d = new Date(ds + "T00:00:00Z"); return d.getUTCDate() + " " + MON[d.getUTCMonth()] + " " + d.getUTCFullYear(); };
  A.fmtRange = function (ds) {                                                  // race weekend: Fri to Sun
    var end = new Date(ds + "T00:00:00Z"), st = new Date(end.getTime() - 2 * 864e5);
    return st.getUTCMonth() === end.getUTCMonth() ? st.getUTCDate() + "–" + end.getUTCDate() + " " + MON[end.getUTCMonth()]
      : st.getUTCDate() + " " + MON[st.getUTCMonth()] + " – " + end.getUTCDate() + " " + MON[end.getUTCMonth()];
  };
  A.today = function () { return new Date().toISOString().slice(0, 10); };
  A.daysUntil = function (ds) { return Math.round((new Date(ds + "T00:00:00Z") - new Date(A.today() + "T00:00:00Z")) / 864e5); };
  var CN = { USA: "United States", UK: "Great Britain", UAE: "Abu Dhabi" };
  A.country = function (c) { return CN[c] || c; };
  A.flag = function (cc) { return cc ? String.fromCodePoint.apply(null, cc.split("").map(function (c) { return 127397 + c.charCodeAt(0); })) : ""; };

  /* ---------- API access ---------- */
  A.useApi = function (url) {
    var st = useState({ data: null, error: null, loading: !!url }), s = st[0], set = st[1];
    useEffect(function () {
      if (!url) { set({ data: null, error: null, loading: false }); return undefined; }
      var off = false;
      set(function (x) { return { data: x.data, error: null, loading: true }; });
      fetch(url).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then(function (d) { if (!off) set({ data: d, error: null, loading: false }); })
        .catch(function (e) { if (!off) set({ data: null, error: String(e.message || e), loading: false }); });
      return function () { off = true; };
    }, [url]);
    return s;
  };
  A.post = function (url, body) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.detail || "Request failed (" + r.status + ")"); e.status = r.status; throw e; } return j; }); });
  };

  /* ---------- photos: a picture is only shown if it is approved in /img/credits.json ---------- */
  var manifestP = null;
  function loadManifest() { return manifestP || (manifestP = fetch("./img/credits.json?v=photo-8").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })); }
  A.resetManifest = function () { manifestP = null; };
  A.usePhotos = function () {
    var st = useState(null), m = st[0], set = st[1];
    useEffect(function () { var off = false; loadManifest().then(function (x) { if (!off) set(x); }); return function () { off = true; }; }, []);
    return useCallback(function (kind, slug) {
      if (!m) return null;
      var exts = ["webp", "png", "jpg"];
      for (var i = 0; i < exts.length; i++) {
        var k = kind + "/" + slug + "." + exts[i], e = m[k];
        if (e && e.verified && e.verified !== "pending") return { src: "./img/" + k + "?v=" + (e.v || 1), cutout: exts[i] !== "jpg", credit: e };
      }
      return null;
    }, [m]);
  };
  A.Portrait = function (p) {
    var get = A.usePhotos(), ph = get("drivers", A.slug(A.lastKey(p.name)));
    if (!ph) return null;
    return html`<img class=${"portrait " + (ph.cutout ? "is-cutout" : "is-photo")} src=${ph.src} alt=${p.alt === undefined ? p.name : p.alt} loading="lazy" onError=${function (e) { e.currentTarget.style.display = "none"; }} />`;
  };

  /* ---------- theme ---------- */
  A.useTheme = function () {
    var st = useState(function () { return document.documentElement.classList.contains("light") ? "light" : "dark"; }), t = st[0], set = st[1];
    var toggle = useCallback(function () {
      var n = t === "light" ? "dark" : "light", c = document.documentElement.classList;
      c.remove("light", "dark"); c.add(n);
      try { localStorage.setItem("f1-theme", n); } catch (e) { /* private mode */ }
      set(n);
    }, [t]);
    return [t, toggle];
  };

  /* ---------- small UI parts ---------- */
  A.Seg = function (p) {
    return html`<div class="seg" role="group" aria-label=${p.label}>${p.options.map(function (o) {
      return html`<button key=${o[0]} aria-pressed=${p.value === o[0]} onClick=${function () { p.onChange(o[0]); }}>${o[1]}</button>`;
    })}</div>`;
  };
  A.Stat = function (p) { return html`<div class="stat"><small>${p.label}</small><b class="num">${p.value}</b></div>`; };
  A.Empty = function (p) {
    return html`<div class="empty"><h3 class="display" style=${{ fontSize: "1.6rem" }}>${p.title}</h3>${p.children ? html`<p class="soft" style=${{ marginTop: "8px", maxWidth: "62ch" }}>${p.children}</p>` : null}${p.cmd ? html`<pre>${p.cmd}</pre>` : null}</div>`;
  };
  A.Loading = function (p) { return html`<p class="muted" role="status">${p.children || "Loading…"}</p>`; };
  A.PageHead = function (p) {
    return html`<div class="page-head"><div><h1 class="display h-page">${p.title}</h1>${p.sub ? html`<p class="lead" style=${{ marginTop: "10px" }}>${p.sub}</p>` : null}</div>${p.children || null}</div>`;
  };
  A.Icon = function (p) {
    var P = { moon: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z", sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M12 2v2 M12 20v2 M4.93 4.93l1.41 1.41 M17.66 17.66l1.41 1.41 M2 12h2 M20 12h2 M6.34 17.66l-1.41 1.41 M19.07 4.93l-1.41 1.41", chev: "m6 9 6 6 6-6" };
    return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${P[p.n]} /></svg>`;
  };
})();
