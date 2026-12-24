/* Standings, Drivers, Teams and Circuits. */
(function () {
  "use strict";
  const A = window.APEX, html = A.html, { useState, useEffect, useMemo } = A.R;
  const surname = (n) => n.split(" ").slice(-1)[0];

  /* ---------- shared detail blocks ---------- */
  function Form({ x }) {
    return html`<div class="form">${x.recent.map((r) => html`<span key=${r.round} class=${r.position === 1 ? "w" : r.position <= 3 ? "p" : ""} title=${r.race_name + ", started P" + r.grid + ", " + r.status}>Round ${r.round}: P${r.position}</span>`)}</div>`;
  }
  function DriverDetail({ x, color }) {
    if (!x) return html`<p class="soft">No race data for this driver this season yet.</p>`;
    return html`<div class="stack" style=${{ "--team": color }}>
      <div class="row"><${A.Stat} label="Wins" value=${x.wins.length} /><${A.Stat} label="Podiums" value=${x.podiums} /><${A.Stat} label="Poles" value=${x.poles} /><${A.Stat} label="Did not finish" value=${x.dnfs} /><${A.Stat} label="Races" value=${x.races} /></div>
      <div><h3 class="display" style=${{ fontSize: "1.5rem", marginBottom: "10px" }}>Races won</h3>
        ${x.wins.length ? html`<div class="grid cols-2" style=${{ gap: "8px" }}>${x.wins.map((w) => html`<div class="win" key=${w.round}><b>Round ${w.round}</b><span class="name">${w.race_name}</span><span>${A.fmtDate(w.date)}</span></div>`)}</div>`
          : html`<p class="soft">No wins yet this season. Best finish: P${x.best_finish}.</p>`}</div>
      <div><h3 class="display" style=${{ fontSize: "1.5rem", marginBottom: "10px" }}>Last five results</h3><${Form} x=${x} /></div></div>`;
  }
  function TeamDetail({ row, drivers, points }) {
    const k = A.tkey(row.cid, row.name), T = k && A.TEAMS[k], P = T && A.PU[T.pu], mine = drivers.filter((d) => d.constructor_id === row.cid);
    return html`<div class="stack">
      ${T ? html`<div class="facts">${[["Team principal / manager", T.tp], ["Chassis", T.ch], ["Power unit", P.n + ", built by " + P.by], ["Engine supply", T.role]].map(([l, v]) => html`<div key=${l}><small>${l}</small>${v}</div>`)}</div>` : null}
      <h3 class="display" style=${{ fontSize: "1.5rem" }}>What the drivers are doing</h3>
      ${mine.length ? html`<div class="grid cols-2">${mine.map((d) => {
        const last = d.recent[d.recent.length - 1];
        return html`<div class="panel panel-pad stack" key=${d.driver_id} style=${{ "--team": A.dcol(d.driver, d.constructor_id, d.constructor), borderTop: "3px solid var(--team)" }}>
          <div><b class="display" style=${{ fontSize: "1.6rem" }}>${d.driver}</b><div class="note">${points[d.driver_id] != null ? points[d.driver_id] + " points. " : ""}Last race: P${last.position}, ${last.race_name}</div></div>
          <${DriverDetail} x=${d} color=${A.dcol(d.driver, d.constructor_id, d.constructor)} /></div>`;
      })}</div>` : html`<p class="soft">No driver data for this team yet.</p>`}</div>`;
  }

  /* ---------- Standings ---------- */
  function Standings() {
    const ss = A.useApi("/api/seasons"), season = ss.data && ss.data[0];
    const st = A.useApi(season ? `/api/standings/${season}` : null), cs = A.useApi(season ? `/api/constructors/${season}` : null), dr = A.useApi(season ? `/api/drivers/${season}` : null);
    const [view, setView] = useState("drivers"), [sort, setSort] = useState("points"), [open, setOpen] = useState(null);
    const drivers = dr.data || [], byId = Object.fromEntries(drivers.map((x) => [x.driver_id, x])), pts = Object.fromEntries((st.data || []).map((x) => [x.driver_id, x.points]));
    const isD = view === "drivers";
    const rows = useMemo(() => {
      const src = isD ? st.data : cs.data;
      if (!src) return [];
      const r = src.map((x) => isD ? { id: x.driver_id || x.driver, name: x.driver, team: x.constructor, cid: x.constructor_id, points: x.points, wins: x.wins, color: A.dcol(x.driver, x.constructor_id, x.constructor), x: byId[x.driver_id] }
        : { id: x.constructor_id || x.constructor, name: x.constructor, team: drivers.filter((d) => d.constructor_id === x.constructor_id).map((d) => surname(d.driver)).join(", "), cid: x.constructor_id, points: x.points, wins: x.wins, color: A.tcol(x.constructor_id, x.constructor) });
      return r.sort((a, b) => b[sort] - a[sort] || b.points - a.points);
    }, [view, sort, st.data, cs.data, dr.data]);
    if (ss.error || st.error) return html`<main id="main" class="container page"><${A.PageHead} title="Standings" /><${A.Empty} title="Standings need your race data" cmd=${"python -m src.data\npython -m uvicorn app.main:app --reload"}>These tables come from your own API and are never invented.<//></main>`;
    if (!st.data || !cs.data) return html`<main id="main" class="container page"><${A.PageHead} title="Standings" /><${A.Loading} /></main>`;
    const lead = rows[0] ? rows[0].points : 0, source = (isD ? st.data : cs.data)[0].source || "";
    return html`<main id="main" class="container page"><${A.PageHead} title="Standings" sub=${"Season " + season + ". Select a row for " + (isD ? "the races that driver has won and their recent form." : "the team's manager, engine and what each driver is doing.")}>
      <div class="row"><${A.Seg} label="Championship" value=${view} onChange=${(v) => { setView(v); setOpen(null); }} options=${[["drivers", "Drivers"], ["constructors", "Constructors"]]} />
      <${A.Seg} label="Sort by" value=${sort} onChange=${setSort} options=${[["points", "Points"], ["wins", "Wins"]]} /></div><//>
      <div class="panel"><div class="tr head cols-std"><span>Pos</span><span>${isD ? "Driver" : "Team"}</span><span class="hide-sm">${isD ? "Team" : "Drivers"}</span><span>Points</span><span class="hide-sm">Wins</span><span></span></div>
        ${rows.map((r, i) => html`<div key=${r.id}>
          <button class="tr cols-std" style=${{ "--team": r.color }} aria-expanded=${open === r.id} onClick=${() => setOpen(open === r.id ? null : r.id)}>
            <span class="pos ${i < 3 ? "top" : ""}">${i + 1}</span>
            <span class="who"><span class="team-bar"></span><span class="name">${r.name}</span></span>
            <span class="hide-sm soft" style=${{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>${r.team}</span>
            <span><b class="num big">${r.points}</b>${i > 0 ? html`<small class="muted num" style=${{ display: "block" }}>−${lead - r.points}</small>` : null}</span>
            <span class="hide-sm num">${r.wins}</span>
            <span style=${{ transform: open === r.id ? "rotate(180deg)" : "none", transition: "transform .2s" }}><${A.Icon} n="chev" /></span></button>
          ${open === r.id ? html`<div class="panel-pad fade" style=${{ background: "var(--bg-2)", borderBottom: "1px solid var(--line)" }}>${isD ? html`<${DriverDetail} x=${r.x} color=${r.color} />` : html`<${TeamDetail} row=${r} drivers=${drivers} points=${pts} />`}</div>` : null}</div>`)}
      </div><p class="note" style=${{ marginTop: "12px" }}>${source}</p></main>`;
  }

  /* ---------- Drivers ---------- */
  function Drivers() {
    const readDriver = () => {
      const key = location.hash.split("/")[2];
      const d = key && A.DRIVERS.find(x => A.slug(x.key) === key);
      return d ? d.name : null;
    };
    const [sel, setSel] = useState(readDriver), ss = A.useApi("/api/seasons"), season = ss.data && ss.data[0];
    useEffect(() => {
      const update = () => setSel(readDriver());
      window.addEventListener("hashchange", update);
      return () => window.removeEventListener("hashchange", update);
    }, []);
    const st = A.useApi(season ? `/api/standings/${season}` : null), dr = A.useApi(season ? `/api/drivers/${season}` : null);
    if (sel) {
      const d = A.DRIVERS.filter((x) => x.name === sel)[0], T = A.TEAMS[d.team], x = (dr.data || []).filter((z) => A.lastKey(z.driver) === d.key)[0], row = (st.data || []).filter((z) => A.lastKey(z.driver) === d.key)[0];
      const first = d.name.split(" ")[0], rest = d.name.split(" ").slice(1).join(" ");
      return html`<main id="main" class="container page stack">
        <button class="back" onClick=${() => { setSel(null); location.hash = "#/drivers"; }}>← All drivers</button>
        <section class="hero-driver" style=${{ "--team": T.c }}><div class="no num" aria-hidden="true">${d.no}</div><${A.Portrait} name=${d.name} />
          <div style=${{ position: "relative", fontSize: "1.6rem", fontStyle: "italic" }}>${first}</div><h1 class="display">${rest}</h1>
          <div class="meta"><span>${A.flag(A.NAT[d.key])} ${A.NATN[A.NAT[d.key]] || ""}</span><span>${T.n}</span><span class="num">Number ${d.no}</span></div></section>
        <div class="row"><${A.Stat} label="Championship" value=${row ? "P" + row.position : "–"} /><${A.Stat} label="Points" value=${row ? row.points : "–"} /><${A.Stat} label="Wins" value=${row ? row.wins : "–"} /></div>
        <div class="panel panel-pad">${dr.error ? html`<p class="soft">Season stats come from your API. Run <code>python -m src.data</code> and refresh.</p>` : html`<${DriverDetail} x=${x} color=${T.c} />`}</div></main>`;
    }
    return html`<main id="main" class="container page"><${A.PageHead} title="Drivers" sub="The 2026 grid. Select a driver for the races they have won and how they are doing." />
      <div class="grid cols-4">${A.DRIVERS.map((d) => html`<button key=${d.name} class="dcard" style=${{ "--team": A.TEAMS[d.team].c }} onClick=${() => { setSel(d.name); location.hash = "#/drivers/" + A.slug(d.key); window.scrollTo(0, 0); }} aria-label=${d.name + ", " + A.TEAMS[d.team].short}>
        <span class="no num" aria-hidden="true">${d.no}</span><${A.Portrait} name=${d.name} alt="" />
        <span class="t"><small>${d.name.split(" ")[0]}</small><b>${d.name.split(" ").slice(1).join(" ")}</b><span>${A.flag(A.NAT[d.key])} ${A.TEAMS[d.team].short}</span></span></button>`)}</div></main>`;
  }

  /* ---------- Teams ---------- */
  const scriptP = {};
  const loadScript = (src) => scriptP[src] || (scriptP[src] = new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
  const CARFILE = { redbull: "red-bull", astonmartin: "aston-martin", racingbulls: "racing-bulls" };

  function LocalModel({ src, name }) {
    const [ready, setReady] = useState(!!(window.customElements && window.customElements.get("model-viewer")));
    useEffect(() => { if (!ready) loadScript("./vendor/model-viewer-umd.min.js").then(() => setReady(true)).catch(() => {}); }, []);
    return ready ? html`<model-viewer src=${src} alt=${name + " 3D model"} camera-controls="" auto-rotate="" shadow-intensity="1" exposure="0.9" interaction-prompt="none"></model-viewer>` : html`<${A.Loading}>Loading the 3D viewer…<//>`;
  }
  function Sketchfab({ m, T }) {
    const [on, setOn] = useState(false);
    return on ? html`<iframe title=${m.t + " 3D model"} src=${"https://sketchfab.com/models/" + m.id + "/embed?autostart=1&ui_theme=dark"} allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen=${true}></iframe>`
      : html`<div class="poster" style=${{ "--team": T.c }}><div class="display">${T.short}</div><button class="btn primary" onClick=${() => setOn(true)}>Load the 3D model</button><p class="note">Opens the Sketchfab viewer. Drag to rotate, scroll to zoom.</p></div>`;
  }
  function Viewer({ k, T }) {
    const m = A.SKFB[k], get = A.usePhotos(), photo = get("cars", A.slug(CARFILE[k] || k));
    const [glb, setGlb] = useState(null), [mode, setMode] = useState("model");
    const [creds, setCreds] = useState({});
    useEffect(() => {
      setGlb(null); let off = false; const url = `./models/${k}.glb`;
      fetch(url, { method: "HEAD" }).then((r) => { if (!off) setGlb(r.ok ? url : false); }).catch(() => { if (!off) setGlb(false); });
      fetch("./models/credits.json").then((r) => r.ok ? r.json() : {}).then((c) => { if (!off) setCreds(c); }).catch(() => {});
      return () => { off = true; };
    }, [k]);
    const hasModel = !!glb || !!m, showPhoto = mode === "photo" || (!hasModel && glb === false && photo);
    const cr = creds[k];
    return html`<div class="stack" style=${{ "--gap": "10px" }}>
      ${(hasModel && photo) ? html`<${A.Seg} label="View" value=${mode} onChange=${setMode} options=${[["model", "3D model"], ["photo", "Photo"]]} />` : null}
      <div class="viewer" style=${{ "--team": T.c }}>
        ${showPhoto && photo ? html`<img class=${photo.cutout ? "is-cutout" : ""} src=${photo.src} alt=${T.short + " car"} />`
          : glb ? html`<${LocalModel} src=${glb} name=${T.short} />`
          : m ? html`<${Sketchfab} m=${m} T=${T} />`
          : glb === null ? html`<${A.Loading} />`
          : html`<div class="poster"><div class="display">${T.short}</div><p class="soft" style=${{ maxWidth: "46ch" }}>There is no real 3D model for this team on this site yet. Add a licensed one at <code>app/static/models/${k}.glb</code> and it shows up here.</p></div>`}
      </div>
      <p class="note">${glb ? (cr ? html`Model: ${cr.title || ""} ${cr.author ? "by " + cr.author : ""} ${cr.license ? "(" + cr.license + ")" : ""}. ` : "Your own model file. ")
        : m ? html`Model: ${m.t} by <a href="https://sketchfab.com/excalibur" target="_blank" rel="noopener noreferrer">Excalibur</a> on <a href=${"https://sketchfab.com/models/" + m.id} target="_blank" rel="noopener noreferrer">Sketchfab</a>. Fan-made${m.y < 2026 ? ", " + m.y + " specification, not the 2026 car" : ""}. Check its licence before reusing it. ` : ""}
        ${photo ? html`Photo credit: ${photo.credit.author || "see photo list"}${photo.credit.license ? ", " + photo.credit.license : ""}.` : ""}</p></div>`;
  }
  function Teams() {
    const [k, setK] = useState("mclaren"), T = A.TEAMS[k], P = A.PU[T.pu];
    return html`<main id="main" class="container page"><${A.PageHead} title="Teams" sub="Cars, engines and who runs each team. Real 3D models are shown where one exists." />
      <div class="teams"><nav class="teamlist" aria-label="Teams">${A.ORDER.map((x) => html`<button key=${x} style=${{ "--team": A.TEAMS[x].c }} aria-pressed=${x === k} onClick=${() => setK(x)}>${A.TEAMS[x].short}</button>`)}</nav>
        <div class="stack" key=${k}>
          <div><h2 class="display h-sec" style=${{ margin: 0, color: T.c }}>${T.n}</h2></div>
          <${Viewer} k=${k} T=${T} />
          <div class="facts">${[["Team principal / manager", T.tp], ["Chassis", T.ch], ["Power unit (engine code)", P.n], ["Engine built by", P.by + ", " + P.at], ["Engine supply", T.role + ". The same unit also powers: " + P.teams]].map(([l, v]) => html`<div key=${l}><small>${l}</small>${v}</div>`)}</div>
          ${T.note ? html`<p class="note">${T.note}</p>` : null}
          <div class="grid cols-2">${T.dr.map(([nm, no]) => html`<div class="panel panel-pad row" key=${nm} style=${{ flexWrap: "nowrap", "--team": T.c, borderLeft: "4px solid var(--team)" }}><span class="big num" style=${{ minWidth: "2.2ch" }}>${no}</span><div><b class="name">${nm}</b><div class="note">${A.flag(A.NAT[A.lastKey(nm)])} ${A.NATN[A.NAT[A.lastKey(nm)]] || ""}</div></div></div>`)}</div>
        </div></div>
      <div class="panel" style=${{ marginTop: "40px" }}><div class="panel-head"><span>2026 power units</span><span class="note">1.6 litre V6 turbo hybrid, no MGU-H, 350 kW MGU-K, about 1,000 hp, fully sustainable fuel</span></div>
        <div class="scroll-x"><table class="pu"><thead><tr><th>Engine code</th><th>Built by</th><th>Based in</th><th>Powers</th></tr></thead><tbody>${Object.values(A.PU).map((p) => html`<tr key=${p.n}><td><b>${p.n}</b></td><td>${p.by}</td><td>${p.at}</td><td>${p.teams}</td></tr>`)}</tbody></table></div></div>
      <p class="note" style=${{ marginTop: "12px" }}>Sources: Wikipedia (2026 season and team pages), Formula1.com, Motorsport.com, The Race, checked 15 Oct 2026. Staff change often.</p></main>`;
  }

  /* ---------- Circuits ---------- */
  function TrackMap({ track, name }) {
    if (!track || !track.d) return html`<span class="track-unavailable">Outline unavailable</span>`;
    return html`<svg class="track-map" viewBox=${track.viewBox} role="img" aria-label=${name + " circuit outline"}>
      <path d=${track.d} />
    </svg>`;
  }

  function Circuits() {
    const cs = A.useApi("/api/circuits"), maps = A.useApi("/api/track-maps"), ss = A.useApi("/api/seasons");
    const season = (ss.data && ss.data[0]) || new Date().getFullYear();
    const sc = A.useApi(ss.loading ? null : `/api/schedule/${season}`);
    const [q, setQ] = useState(""), [scope, setScope] = useState("cal");
    if (cs.loading || maps.loading || ss.loading || sc.loading) return html`<main id="main" class="container page"><${A.Loading} /></main>`;
    if (cs.error) return html`<main id="main" class="container page"><${A.PageHead} title="Circuits" /><p class="soft">Circuit data is unavailable.</p></main>`;
    const races = sc.data || [], byId = Object.fromEntries(races.map(r => [r.circuit_id, r]));
    const next = races.find(r => r.date >= A.today()), last = races.filter(r => r.date < A.today()).slice(-1)[0];
    const feature = next || last, all = cs.data.circuits, sk = races.length ? scope : "all";
    const list = all.filter(c => (sk === "all" || byId[c.id]) && (c.name + " " + c.locality + " " + c.country).toLowerCase().includes(q.toLowerCase()))
      .sort((a,b) => Number(b.id === feature?.circuit_id) - Number(a.id === feature?.circuit_id));
    return html`<main id="main" class="container page">
      <${A.PageHead} title="Circuits" sub="Explore circuit layouts and the season's race venues." />
      ${feature ? html`<section class="circuit-feature">
        <div><p class="circuit-kicker">${next ? "Next race" : "Last race"} · Round ${feature.round}</p>
          <h2 class="display">${feature.circuit_name}</h2><p>${feature.race_name} · ${A.fmtDate(feature.date)}</p>
          <p>${feature.locality}, ${feature.country}</p></div>
        <${TrackMap} track=${maps.data && maps.data[feature.circuit_id]} name=${feature.circuit_name} />
      </section>` : null}
      <div class="row circuit-controls">
        ${races.length ? html`<${A.Seg} label="Which circuits" value=${sk} onChange=${setScope} options=${[["cal", season + " calendar"], ["all", "All circuits"]]} />` : null}
        <input class="input" value=${q} onChange=${e => setQ(e.target.value)} placeholder="Search circuits" aria-label="Search circuits" />
      </div>
      <div class="grid cols-3">${list.map(c => {
        const r = byId[c.id], isNext = next && next.circuit_id === c.id;
        return html`<article class=${"ccard circuit-card" + (isNext ? " circuit-next" : "")} key=${c.id}>
          <div class="circuit-card-head"><span class="circuit-kicker">${isNext ? "Next race" : r ? "Round " + r.round : "Historic circuit"}</span>
            <h3>${c.name}</h3><p>${c.locality}, ${c.country}</p></div>
          <${TrackMap} track=${maps.data && maps.data[c.id]} name=${c.name} />
          <a href=${"https://www.openstreetmap.org/?mlat=" + c.lat + "&mlon=" + c.long + "#map=15/" + c.lat + "/" + c.long} target="_blank" rel="noopener noreferrer">View location ↗</a>
        </article>`;
      })}</div>
      ${!list.length ? html`<p class="soft">No circuits match your search.</p>` : null}
      <p class="note circuit-attribution">Circuit list: Jolpica/Ergast. Layouts adapted from <a href="https://github.com/julesr0y/f1-circuits-svg" target="_blank" rel="noopener noreferrer">f1-circuits-svg by julesr0y</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Layouts shown use the latest available edition.</p>
    </main>`;
  }


  A.TrackMap = TrackMap;
  A.Standings = Standings; A.Drivers = Drivers; A.Teams = Teams; A.Circuits = Circuits;
})();
