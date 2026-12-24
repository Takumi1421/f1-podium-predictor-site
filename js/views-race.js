/* Home, Forecast and Calendar. */
(function () {
  "use strict";
  const A = window.APEX, html = A.html, { useState, useMemo } = A.R;
  const surname = (n) => n.split(" ").slice(-1)[0];
  const pct = (x) => Math.round(x * 100);

  function titleLines(name) {
    const base = name.replace(/ Grand Prix$/, ""), w = base.split(" ");
    const lines = w.length > 1 && base.length > 12 ? [w.slice(0, Math.ceil(w.length / 2)).join(" "), w.slice(Math.ceil(w.length / 2)).join(" ")] : [base];
    return lines.concat(["Grand Prix"]);
  }

  /* ---------- the starting-grid graphic: the model's most likely finishers laid out like grid slots ---------- */
  function GridBoard({ preds, qualifying, historical }) {
    return html`<div class="board" role="list" aria-label="Forecast: most likely podium finishers">
      ${preds.slice(0, 8).map((p, i) => html`<div class="slot" role="listitem" key=${p.driver_id} style=${{ "--i": i, "--team": A.dcol(p.driver, p.constructor_id, p.constructor) }}>
        <div class="pn">Forecast P${i + 1}</div>
        <div class="dn">${surname(p.driver)}</div>
        <div class="tm"><i></i>${p.constructor}</div>
        <div class="pc"><b class="num">${pct(p.probability)}%</b><div class="bar"><i style=${{ width: pct(p.probability) + "%" }}></i></div></div>
      </div>`)}
      <p class="board-cap">Chance of a podium finish. ${historical ? "Historical model estimates using the race grid." : qualifying ? "Based on the real qualifying grid." : "The grid is estimated until qualifying is done."}</p>
    </div>`;
  }

  function Weather({ w }) {
    if (!w || w.temperature_max_c == null) return html`<div><small>Weather</small><b class="soft">Forecast opens closer to the race</b></div>`;
    return html`<div><small>Forecast for race day</small><b class="num">${Math.round(w.temperature_min_c)}–${Math.round(w.temperature_max_c)} °C, ${w.precipitation_probability_max}% rain, wind ${Math.round(w.wind_speed_max_kmh)} km/h</b></div>`;
  }

  function StartGantry({ phase }) {
    return html`<div class=${"gantry-wrap " + (phase >= 6 ? "departing" : "")} aria-hidden="true">
      <svg class="start-gantry" viewBox="0 0 900 280" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="beam-metal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8b939a"/><stop offset=".08" stopColor="#444b52"/><stop offset=".19" stopColor="#22282e"/>
            <stop offset=".7" stopColor="#14181d"/><stop offset=".92" stopColor="#353c43"/><stop offset="1" stopColor="#101419"/>
          </linearGradient>
          <linearGradient id="housing-face" x1="0" y1="0" x2="1" y2=".9">
            <stop offset="0" stopColor="#4d555d"/><stop offset=".13" stopColor="#252a30"/><stop offset=".55" stopColor="#15191e"/>
            <stop offset=".88" stopColor="#23282e"/><stop offset="1" stopColor="#0d1014"/>
          </linearGradient>
          <linearGradient id="visor-metal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#555e66"/><stop offset=".18" stopColor="#2d343c"/><stop offset=".65" stopColor="#11151a"/><stop offset="1" stopColor="#07090c"/>
          </linearGradient>
          <radialGradient id="glass-off" cx=".34" cy=".22" r=".82">
            <stop offset="0" stopColor="#343d44"/><stop offset=".24" stopColor="#21272d"/><stop offset=".66" stopColor="#13171b"/><stop offset="1" stopColor="#080a0d"/>
          </radialGradient>
          <radialGradient id="glass-red" cx=".46" cy=".43" r=".64">
            <stop offset="0" stopColor="#ffb298"/><stop offset=".19" stopColor="#ff5038"/><stop offset=".55" stopColor="#f12416"/>
            <stop offset=".82" stopColor="#8b130d"/><stop offset="1" stopColor="#300b09"/>
          </radialGradient>
          <radialGradient id="glass-green" cx=".46" cy=".43" r=".64">
            <stop offset="0" stopColor="#e3ffb9"/><stop offset=".19" stopColor="#75f98a"/><stop offset=".55" stopColor="#23c95b"/>
            <stop offset=".82" stopColor="#106633"/><stop offset="1" stopColor="#092718"/>
          </radialGradient>
          <pattern id="carbon-weave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <path d="M0 0h4v4H0zM4 4h4v4H4z" fill="#a1a9b0" opacity=".1"/>
          </pattern>
          <pattern id="led-array" width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.15" fill="#fff" opacity=".38"/>
            <circle cx="2.5" cy="3.4" r="1.1" fill="#240500" opacity=".26"/>
          </pattern>
          <filter id="assembly-shadow" x="-25%" y="-35%" width="150%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
          <filter id="signal-bloom" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
          <g id="signal-module">
            <path d="M26 0h18v22H26z" fill="url(#beam-metal)" stroke="#646c74" strokeWidth="1.5"/>
            <path d="M7 18h59l8 8v158l-8 8H7z" fill="#101318" stroke="#515960" strokeWidth="1.5"/>
            <rect x="0" y="17" width="67" height="173" rx="8" fill="url(#housing-face)" stroke="#697179" strokeWidth="1.5"/>
            <rect x="2" y="19" width="63" height="169" rx="7" fill="url(#carbon-weave)"/>
            <path d="M5 25v155M62 25v155" stroke="#788087" opacity=".45"/>
            ${[[7,25],[60,25],[7,182],[60,182]].map(([x,y]) => html`<g key=${x+"-"+y} transform=${"translate("+x+" "+y+")"}>
              <circle r="2.8" fill="#0b0e11" stroke="#777e84" strokeWidth="1"/><path d="M-1.4 0h2.8" stroke="#aab0b5" strokeWidth=".8"/>
            </g>`)}
          </g>
          <g id="signal-rim">
            <circle r="28" fill="#080a0d" stroke="#626a72" strokeWidth="1.5"/>
            <circle r="25" fill="url(#visor-metal)" stroke="#090b0e" strokeWidth="2"/>
            <circle r="22.5" fill="#090b0e" stroke="#41484f" strokeWidth="1"/>
          </g>
          <g id="signal-hood">
            <path d="M-26 1Q-33 -25 -12 -32Q0 -37 16 -30Q32 -22 26 1L21 -8Q17 -24 0 -24Q-17 -24 -21 -8Z"
              fill="url(#visor-metal)" stroke="#383f46" strokeWidth="1.2"/>
            <path d="M-22 -17Q-9 -34 10 -29" fill="none" stroke="#737c84" opacity=".55" strokeWidth="1.2"/>
          </g>
        </defs>
        <path d="M24 36H876V63H24Z M230 70h440v158H230Z" fill="#000" opacity=".4" filter="url(#assembly-shadow)"/>
        <path d="M8 25H892L900 34H0Z" fill="#555d64" stroke="#70777d" strokeWidth="1"/>
        <path d="M0 34H900V59H0Z" fill="url(#beam-metal)" stroke="#242a30" strokeWidth="2"/>
        <path d="M0 38H900M0 55H900" stroke="#858d94" opacity=".5" strokeWidth="1"/>
        ${Array.from({length:28}, (_,i) => html`<path key=${i} d=${"M"+(i*33+2)+" 52l18 -12"} stroke="#737b82" strokeWidth="2.5" opacity=".65"/>`)}
        <path d="M0 59H900V64H0Z" fill="#101419"/>
        ${[0,1,2,3,4].map(i => {
          const state = phase >= 6 ? "green" : phase > i ? "red" : "off";
          return html`<g key=${i} class=${"signal-module " + state} transform=${"translate("+(234+i*90)+" 59)"}>
            <use href="#signal-module"/>
            ${[64,143].map(y => html`<g key=${y} transform=${"translate(33.5 "+y+")"}>
              <use href="#signal-rim"/>
              <circle r="19.5" fill="url(#glass-off)"/>
              <g class="signal-illuminated">
                <circle r="23" class="signal-bloom" filter="url(#signal-bloom)"/>
                <circle r="19.5" class="signal-glass"/>
                <circle r="18.5" fill="url(#led-array)" opacity=".7"/>
              </g>
              <path d="M-15 -10Q-5 -19 7 -15" fill="none" stroke="#fff" opacity=".2" strokeWidth="2" strokeLinecap="round"/>
              <use href="#signal-hood"/>
            </g>`)}
          </g>`;
        })}
      </svg>
    </div>`;
  }

  function RaceHighlights({ race }) {
    const { useEffect, useRef } = A.R;
    const [phase, setPhase] = useState(0), [run, setRun] = useState(0);
    const [inView, setInView] = useState(false), [url, setUrl] = useState("");
    const [playing, setPlaying] = useState(false), [muted, setMuted] = useState(true);
    const [message, setMessage] = useState("");
    const stage = useRef(null), video = useRef(null), localUrl = useRef(""), autoPaused = useRef(false);
    const winner = race?.results?.[0], team = winner ? A.dcol(winner.driver, null, winner.constructor) : "#3872b9";
    useEffect(() => {
      let live = true;
      fetch("./media/highlights.mp4", {method:"HEAD"}).then(r => {
        if (live && r.ok && (r.headers.get("content-type") || "").startsWith("video/") && !localUrl.current) setUrl("./media/highlights.mp4");
      }).catch(() => {});
      return () => { live = false; if (localUrl.current) URL.revokeObjectURL(localUrl.current); };
    }, []);
    useEffect(() => {
      if (!("IntersectionObserver" in window)) { setInView(true); return; }
      const observer = new IntersectionObserver(([entry]) => {
        const on = entry.isIntersecting && entry.intersectionRatio >= .12;
        setInView(on);
        if (!on && video.current && !video.current.paused) { autoPaused.current = true; video.current.pause(); }
      }, {threshold:.12});
      observer.observe(stage.current);
      return () => observer.disconnect();
    }, []);
    useEffect(() => {
      if (!inView || phase >= 7) return;
      const timers = [];
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setPhase(7); return; }
      setPhase(0);
      for (let i=1;i<=5;i++) timers.push(setTimeout(() => setPhase(i), i*320));
      timers.push(setTimeout(() => setPhase(6), 1950));
      timers.push(setTimeout(() => setPhase(7), 2550));
      return () => timers.forEach(clearTimeout);
    }, [inView, run]);
    useEffect(() => {
      if (!video.current || phase < 7 || !inView) return;
      if (autoPaused.current || !playing) {
        autoPaused.current = false;
        video.current.play().catch(() => setMessage("Press play to start the video."));
      }
    }, [phase, url, inView]);
    const choose = e => {
      const file = e.target.files?.[0]; if (!file) return;
      if (localUrl.current) URL.revokeObjectURL(localUrl.current);
      localUrl.current = URL.createObjectURL(file);
      setUrl(localUrl.current); setPlaying(false); setMessage("");
    };
    const sound = () => {
      if (!video.current) return;
      video.current.muted = !video.current.muted;
      setMuted(video.current.muted);
      if (video.current.paused) video.current.play().catch(() => {});
    };
    const replay = () => {
      if (video.current) { video.current.pause(); video.current.currentTime = 0; }
      setPlaying(false); setPhase(0); setRun(n => n+1);
    };
    const full = () => { stage.current?.requestFullscreen?.().catch(() => {}); };
    return html`<section class="race-hero" aria-label="Race centre highlights">
      <div class="race-hero-stage" ref=${stage} style=${{"--hero-team":team}}>
        <div class="race-hero-art">
          <div class="hero-track-lines" aria-hidden="true"></div>
          <div class="hero-race-copy">
            <p class="hero-eyebrow"><span></span> APEX F1 · Race centre</p>
            <h1 class="display">${race?.race_name || "Race highlights"}</h1>
            ${winner ? html`<p class="hero-winner">Race winner · ${winner.driver}</p>` : null}
            <div class="hero-actions">
              ${url && !playing ? html`<button class="hero-action primary" onClick=${() => { if (video.current) { video.current.muted = false; setMuted(false); video.current.play().catch(() => setMessage("Press play to start the video.")); } }}>Play with sound</button>` : null}
              <label class="hero-action local-video-picker">${url ? "Replace video" : "Choose highlights video"}<input type="file" accept="video/*" onChange=${choose}/></label>
              <button class="hero-action" onClick=${replay}>Replay start</button>
            </div>
            ${!url ? html`<p class="hero-note">Highlights playback requires a video you have permission to use.</p>` : null}
            ${message ? html`<p class="hero-note" role="status">${message}</p>` : null}
          </div>
          ${winner ? html`<div class="hero-portrait"><${A.Portrait} name=${winner.driver} alt="" /></div>` : null}
        </div>
        ${url ? html`<video key=${url} ref=${video} class=${"race-hero-video " + (playing ? "is-playing" : "")}
          src=${url} muted=${muted} playsInline controls
          onPlay=${() => { setPlaying(true); setMessage(""); }}
          onPause=${() => setPlaying(false)} onVolumeChange=${e => setMuted(e.currentTarget.muted)}
          onError=${() => { setPlaying(false); setMessage("This video format could not be played. Choose another file."); }} />` : null}
        ${phase < 7 ? html`<${StartGantry} phase=${phase} />` : null}
        <div class="hero-tools">
          ${url ? html`<button onClick=${sound}>${muted ? "Enable sound" : "Mute"}</button>` : null}
          <button onClick=${full}>Fullscreen</button>
        </div>
      </div>
    </section>`;
  }

  function Spotlight({ p, rank, forecast }) {
    const d = A.driverByKey(p.driver), team = d ? A.TEAMS[d.team] : null;
    const key = A.slug(A.lastKey(p.driver));
    return html`<a class="spot-card" href=${"#/drivers/" + key} style=${{ "--team": team ? team.c : A.dcol(p.driver, p.constructor_id, p.constructor) }} aria-label=${p.driver + ", view driver profile"}>
      <span class="spot-number" aria-hidden="true">${d ? d.no : ""}</span>
      <span class="spot-tag">${forecast ? "Model rank " + rank : "Driver spotlight"}</span>
      <${A.Portrait} name=${p.driver} alt="" />
      <span class="spot-info"><span class="spot-first">${p.driver.split(" ")[0]}</span><strong>${p.driver.split(" ").slice(1).join(" ")}</strong>
        <span class="spot-team">${team ? team.short : p.constructor}</span>
        ${forecast ? html`<span class="spot-odds"><b>${pct(p.probability)}%</b> podium chance</span>` : null}
      </span><span class="spot-arrow" aria-hidden="true">↗</span>
    </a>`;
  }

  function PodiumCard({ p }) {
    const d = A.driverByKey(p.driver), team = d ? A.TEAMS[d.team] : null;
    return html`<a class=${"podium-card podium-p" + p.position} href=${"#/drivers/" + A.slug(A.lastKey(p.driver))}
      style=${{ "--team": A.dcol(p.driver, null, p.constructor) }} aria-label=${p.driver + ", podium position " + p.position + ", view profile"}>
      <span class="podium-number" aria-hidden="true">${d ? d.no : ""}</span>
      <span class="podium-badge">${p.position === 1 ? "Race winner" : "P" + p.position}</span>
      <${A.Portrait} name=${p.driver} alt="" />
      <span class="podium-label"><small>${p.driver.split(" ")[0]}</small><strong>${p.driver.split(" ").slice(1).join(" ")}</strong><span>${p.constructor}</span></span>
      <span class="podium-arrow" aria-hidden="true">↗</span>
    </a>`;
  }

  function HomeFeature({ race, predictions, report, last }) {
    const historical = !predictions.length && !!(report && report.predictions && report.predictions.length);
    const chosen = predictions.length ? predictions : historical ? report.predictions : [];
    const raceName = historical ? report.race.race_name : race ? race.race_name : null;
    return html`<section class="container home-feature">
      <div class="home-intro">
        <div class="home-kicker"><span></span> APEX F1 Race Centre</div>
        <h1 class="display">${race ? race.race_name : "F1 Race Centre"}</h1>
        <p class="home-lead">Explore podium forecasts, race results and the drivers behind the grid.</p>
        <div class="row home-actions"><a class="btn primary" href="#/forecast">Explore forecast ↗</a><a class="btn" href="#/drivers">Meet the drivers</a></div>
      </div>
      ${last && last.results && last.results.length >= 3 ? html`
        <div class="home-feature-head"><div><p class="home-kicker">Last race podium</p><h2 class="display">${last.race_name}</h2><p class="home-caption">${A.fmtDate(last.date)} · Race results</p></div>
        <a class="home-text-link" href="#/calendar">Race calendar →</a></div>
        <div class="podium-grid">${last.results.slice(0,3).map(p => html`<${PodiumCard} key=${p.position} p=${p} />`)}</div>` : null}
      ${chosen.length ? html`
        <div class="home-feature-head"><div><p class="home-kicker">${historical ? "Historical model forecast" : "Next race forecast"}</p><h2 class="display">${raceName || "Podium chances"}</h2>
          ${historical ? html`<p class="home-caption">${A.fmtDate(report.race.date)} · Pre-race model estimates</p>` : null}</div>
          <a class="home-text-link" href="#/forecast">Full forecast →</a></div>
        <div class="spot-grid">${chosen.slice(0,3).map((p,i) => html`<${Spotlight} key=${p.driver} p=${p} rank=${i+1} forecast=${true} />`)}</div>` : null}
    </section>`;
  }


  function ExploreLinks() {
    const links = [
      { title: "Drivers", detail: "Profiles, numbers and results", route: "drivers", people: ["Norris", "Verstappen"] },
      { title: "Teams", detail: "Cars, engines and team details", route: "teams", people: ["Hamilton", "Leclerc"] },
      { title: "Calendar", detail: "Race weekends and results", route: "calendar", people: [] }
    ];
    return html`<section class="container home-explore">
      <div class="home-feature-head"><div><p class="home-kicker">Explore the site</p><h2 class="display">Around the grid</h2></div></div>
      <div class="explore-grid">${links.map((l,i) => html`<a key=${l.route} class="explore-card explore-${i}" href=${"#/" + l.route}>
        <span class="explore-art" aria-hidden="true">${l.people.length ? l.people.map(n => html`<${A.Portrait} key=${n} name=${n} alt="" />`) : html`<span class="calendar-art">GP<br/>CAL</span>`}</span>
        <span class="explore-label"><strong>${l.title}</strong><small>${l.detail}</small></span><span class="explore-arrow" aria-hidden="true">→</span>
      </a>`)}</div>
    </section>`;
  }


  function Home() {
    const next = A.useApi("/api/race/next"), pred = A.useApi("/api/predictions/next"), status = A.useApi("/api/status"), seasons = A.useApi("/api/seasons");
    const season = seasons.data && seasons.data[0], lr = status.data && status.data.last_race;
    const last = A.useApi(lr ? `/api/races/${lr.season}/${lr.round}` : null);
    const stand = A.useApi(season ? `/api/standings/${season}` : null);
    const rep = A.useApi("/api/predictions/last");
    const race = next.data && next.data.race, preds = (pred.data && pred.data.predictions) || [];
    const days = race ? A.daysUntil(race.date) : null;
    return html`<main id="main">
      <${RaceHighlights} race=${last.data} />
      <${HomeFeature} race=${race} predictions=${preds} report=${rep.data} last=${last.data} />
      <${ExploreLinks} />

      <section class="container" style=${{ paddingBottom: "90px" }}>
        <div class="split">
          <div class="panel panel-pad">
            <h2 class="display h-sec">Last race</h2>
            ${last.data ? html`<p class="soft" style=${{ marginBottom: "14px" }}>${last.data.race_name}, ${A.fmtDate(last.data.date)}</p>
              <div class="podium3">${last.data.results.slice(0, 3).map((r) => html`<div key=${r.position} style=${{ "--team": A.dcol(r.driver, null, r.constructor) }}>
                <div class="p">P${r.position}</div><div class="d">${surname(r.driver)}</div><small>${r.constructor}<br />from P${r.grid || "pit"}</small></div>`)}</div>
              <p style=${{ marginTop: "14px" }}><a href="#/calendar">All results</a></p>`
              : html`<${A.Loading} />`}
          </div>
          <div class="panel panel-pad">
            <h2 class="display h-sec">Championship</h2>
            ${stand.data ? html`<div class="mini">${stand.data.slice(0, 5).map((r, i) => html`<div key=${r.driver}><span class="pos ${i < 3 ? "top" : ""}">${i + 1}</span><span class="who"><span class="team-bar" style=${{ "--team": A.dcol(r.driver, r.constructor_id, r.constructor) }}></span><span class="name">${r.driver}</span></span><b class="num">${r.points}</b></div>`)}</div>
              <p style=${{ marginTop: "12px" }}><a href="#/standings">Full standings</a></p>` : html`<${A.Loading} />`}
          </div>
          <div class="panel panel-pad">
            <h2 class="display h-sec">Model track record</h2>
            ${rep.data && rep.data.metrics ? html`<div class="row" style=${{ gap: "10px", marginBottom: "12px" }}><${A.Stat} label="Podium places called" value=${rep.data.metrics.podium_hits + "/3"} /><${A.Stat} label="Winner" value=${rep.data.metrics.winner_correct ? "Right" : "Missed"} /></div>
              <p class="soft">For the ${rep.data.race.race_name}, retrained only on earlier races.</p><p style=${{ marginTop: "12px" }}><a href="#/forecast">See the report card</a></p>`
              : rep.loading ? html`<${A.Loading} />` : html`<p class="soft">The last race report card is currently unavailable.</p>`}
          </div>
        </div>
      </section></main>`;
  }

  /* ---------- Forecast ---------- */
  function NextForecast() {
    const pred = A.useApi("/api/predictions/next");
    const [grid, setGrid] = useState({}), [override, setOverride] = useState(null), [open, setOpen] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState(null);
    const preds = override || (pred.data && pred.data.predictions) || [];
    const initial = useMemo(() => Object.fromEntries(((pred.data && pred.data.predictions) || []).map((p) => [p.driver_id, p.grid])), [pred.data]);
    if (pred.loading) return html`<${A.Loading} />`;
    if (pred.error || !preds.length) return html`<div class="stack"><p class="soft">No upcoming race forecast is available. Explore the last race model report below.</p><${LastForecast} /></div>`;
    const value = (p) => (grid[p.driver_id] !== undefined ? grid[p.driver_id] : initial[p.driver_id]);
    const recalc = async () => {
      setBusy(true); setErr(null);
      try {
        const entries = Object.keys(initial).map((id) => ({ driver_id: id, grid: Math.min(30, Math.max(1, Math.round(+(grid[id] !== undefined ? grid[id] : initial[id])) || 20)) }));
        setOverride((await A.post("/api/predict/custom", { entries })).predictions);
      } catch (e) { setErr(e.message); }
      setBusy(false);
    };
    const race = pred.data.race;
    return html`<div class="stack">
      <div class="row" style=${{ justifyContent: "space-between" }}>
        <div><h2 class="display h-sec" style=${{ margin: 0 }}>${race ? race.race_name : "Next race"}</h2><p class="note">${pred.data.qualifying_available ? "Using the real qualifying grid." : "Qualifying has not happened yet, so the starting grid is estimated from recent form."} Change a grid slot to see how the odds move.</p></div>
        <div class="row"><button class="btn" onClick=${() => { setGrid({}); setOverride(null); setErr(null); }}>Reset</button><button class="btn primary" disabled=${busy} onClick=${recalc}>${busy ? "Working…" : "Recalculate"}</button></div>
      </div>
      ${err ? html`<p class="error" role="alert">${err}</p>` : null}
      <div class="panel"><div class="fc note" style=${{ background: "var(--surface-2)" }}><span>#</span><span>Driver</span><span>Grid slot</span><span class="barcell">Podium chance</span></div>
        ${preds.map((p, i) => {
          const c = A.dcol(p.driver, p.constructor_id, p.constructor);
          return html`<div key=${p.driver_id}>
            <div class="fc" style=${{ "--team": c }}>
              <span class="pos ${i < 3 ? "top" : ""}">${i + 1}</span>
              <button class="back who" onClick=${() => setOpen(open === p.driver_id ? null : p.driver_id)} aria-expanded=${open === p.driver_id} style=${{ textAlign: "left" }}><span class="team-bar"></span><span><span class="name">${p.driver}</span><small class="muted" style=${{ display: "block" }}>${p.constructor}</small></span></button>
              <input class="input gridin num" type="number" min="1" max="30" value=${value(p)} aria-label=${"Grid slot for " + p.driver} onChange=${(e) => setGrid({ ...grid, [p.driver_id]: e.target.value })} />
              <div class="barcell row" style=${{ flexWrap: "nowrap" }}><b class="num" style=${{ minWidth: "3.2ch", textAlign: "right" }}>${pct(p.probability)}%</b><div class="bar" style=${{ flex: 1 }}><i style=${{ width: pct(p.probability) + "%" }}></i></div></div>
            </div>
            ${open === p.driver_id && p.features ? html`<div class="feat">${Object.entries(p.features).map(([k, v]) => html`<span key=${k}>${k.replace(/_/g, " ")}: <b>${v == null ? "n/a" : v}</b></span>`)}</div>` : null}
          </div>`;
        })}
      </div>
      <p class="note">Tap a driver to see the numbers the model used. A podium forecast is an estimate: weather, safety cars and mistakes are not in the data.</p></div>`;
  }

  function LastForecast() {
    const rep = A.useApi("/api/predictions/last");
    if (rep.loading) return html`<${A.Loading} />`;
    if (rep.error || !rep.data) return html`<${A.Empty} title="Report card unavailable">The report card re-predicts the last race using only earlier races, then compares it with what happened.<//>`;
    const d = rep.data, A1 = d.actual, P = d.predictions, rk = (n) => P.findIndex((p) => A.lastKey(p.driver) === A.lastKey(n)) + 1;
    const top3 = A1.slice(0, 3).map((a) => A.lastKey(a.driver)), hits = P.slice(0, 3).filter((p) => top3.includes(A.lastKey(p.driver))).length, win = A.lastKey(P[0].driver) === A.lastKey(A1[0].driver);
    return html`<div class="stack">
      <div><h2 class="display h-sec" style=${{ margin: 0 }}>${d.race.race_name}</h2><p class="note">${A.fmtDate(d.race.date)}. The model only saw races before this one.</p></div>
      <div class="grid cols-3">
        <div class="panel panel-pad"><small class="muted">Race winner</small><div class="display" style=${{ fontSize: "2.4rem", marginTop: "6px", color: A.dcol(A1[0].driver, null, A1[0].constructor) }}>${A1[0].driver}</div><p class="soft">${A1[0].constructor}</p></div>
        <div class="panel panel-pad"><small class="muted">Model picked to win</small><div class="display" style=${{ fontSize: "2.4rem", marginTop: "6px" }}>${P[0].driver}</div><p class=${"hit " + (win ? "good" : "bad")}>${win ? "Correct" : "Missed"}</p></div>
        <div class="panel panel-pad"><small class="muted">Podium places called right</small><div class="display" style=${{ fontSize: "2.4rem", marginTop: "6px" }}>${hits} of 3</div><p class="soft">Predicted ${P.slice(0, 3).map((p) => surname(p.driver)).join(", ")}</p></div>
      </div>
      <div class="panel"><div class="panel-head">Predicted rank against actual finish</div>
        ${A1.slice(0, 10).map((a) => {
          const r = rk(a.driver), diff = r ? r - a.position : null;
          return html`<div class="rep" key=${a.driver} style=${{ "--team": A.dcol(a.driver, null, a.constructor) }}>
            <span class="pos top">P${a.position}</span><span class="ph"><${A.Portrait} name=${a.driver} alt="" /></span>
            <span class="who"><span class="team-bar"></span><span><span class="name">${a.driver}</span><small class="muted">${a.constructor}, started P${a.grid || "pit"}</small></span></span>
            <span class="num ${diff === 0 ? "hit good" : ""}">${!r ? "Not in the top " + P.length : "Forecast P" + r}${diff === 0 ? " (exact)" : diff > 0 ? ", finished " + diff + " better" : diff < 0 ? ", finished " + -diff + " worse" : ""}</span></div>`;
        })}
      </div></div>`;
  }

  function Forecast() {
    const [mode, setMode] = useState("next");
    return html`<main id="main" class="container page"><${A.PageHead} title="Forecast" sub="The model estimates each driver's chance of finishing on the podium. See the next race, or check how it did on the last one.">
        <${A.Seg} label="Forecast view" value=${mode} onChange=${setMode} options=${[["next", "Next race"], ["last", "Last race report card"]]} /><//>
      ${mode === "next" ? html`<${NextForecast} />` : html`<${LastForecast} />`}</main>`;
  }

  /* ---------- Calendar ---------- */
  function RaceCard({ r, winner, next, track }) {
    return html`<article class=${"rcard race-map-card" + (next ? " race-next" : "")}>
      <div class="race-card-label">Round ${r.round} ${next ? html`<b>Next race</b>` : null}</div>
      <h3>${A.country(r.country)}</h3><p>${r.race_name}</p><p>${r.circuit_name}</p>
      <${A.TrackMap} track=${track} name=${r.circuit_name} />
      <div class="race-card-foot"><strong>${A.fmtRange(r.date)}</strong>${winner ? html`<span>Winner · ${winner}</span>` : null}</div>
    </article>`;
  }

  function Calendar() {
    const ss = A.useApi("/api/seasons"), season = (ss.data && ss.data[0]) || new Date().getFullYear();
    const sc = A.useApi(ss.loading ? null : `/api/schedule/${season}`), rc = A.useApi(ss.loading ? null : `/api/races/${season}`);
    const maps = A.useApi("/api/track-maps");
    const races = sc.data || [], next = races.find(r => r.date >= A.today());
    const winners = Object.fromEntries((rc.data || []).map(x => [x.round, x.winner]));
    return html`<main id="main" class="container page">
      <${A.PageHead} title="Calendar" sub=${"Race weekends and circuit layouts for " + season + "."} />
      ${sc.loading || ss.loading || maps.loading ? html`<${A.Loading} />`
        : sc.error ? html`<p class="soft">The calendar is unavailable.</p>`
        : html`<div class="grid cols-3">${races.map(r => html`<${RaceCard} key=${r.round} r=${r} winner=${winners[r.round]} next=${next && next.round === r.round} track=${maps.data && maps.data[r.circuit_id]} />`)}</div>`}
      <p class="note circuit-attribution">Layouts adapted from <a href="https://github.com/julesr0y/f1-circuits-svg" target="_blank" rel="noopener noreferrer">f1-circuits-svg by julesr0y</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>.</p>
    </main>`;
  }


  A.Home = Home; A.Forecast = Forecast; A.Calendar = Calendar;
})();
