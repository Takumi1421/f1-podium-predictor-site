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

  function loadYouTubeAPI() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (!window.apexYouTubeAPI) window.apexYouTubeAPI = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (previous) previous(); resolve(window.YT); };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = () => { window.apexYouTubeAPI = null; reject(new Error("YouTube API unavailable")); script.remove(); };
      document.head.appendChild(script);
    });
    return window.apexYouTubeAPI;
  }

  function RaceHighlights() {
    const { useEffect, useRef } = A.R;
    const [clip, setClip] = useState({video_id:"gYVEQWkpIMA", title:"Race Highlights | 2026 Abu Dhabi Grand Prix", race_name:"Abu Dhabi Grand Prix", race_date:"2026-12-06",
      playback:{video_id:"elY3Uy4AwdY",source:"Sky Sports F1",title:"Abu Dhabi Grand Prix Extended Highlights"}});
    const [inView, setInView] = useState(false), [phase, setPhase] = useState(0);
    const [started, setStarted] = useState(false), [run, setRun] = useState(0);
    const [error, setError] = useState(""), [ready, setReady] = useState(false);
    const [sound, setSound] = useState(false), [blocked, setBlocked] = useState(false);
    const [localUrl, setLocalUrl] = useState("");
    const stage = useRef(null), host = useRef(null), player = useRef(null), localVideo = useRef(null), visible = useRef(false);
    useEffect(() => () => { if (localUrl) URL.revokeObjectURL(localUrl); }, [localUrl]);
    const videoId = clip.playback?.video_id || clip.video_id;
    const source = clip.playback?.source || "Formula 1";
    useEffect(() => {
      let live = true;
      const accept = j => {
        if (live && j && /^[A-Za-z0-9_-]{11}$/.test(j.video_id || "")) {
          setClip(old => (j.published_at || j.race_date || "") >= (old.published_at || old.race_date || "") ? j : old);
        }
      };
      fetch("./api/highlights.json").then(r => r.ok ? r.json() : null).then(accept).catch(() => {});
      fetch("https://raw.githubusercontent.com/Takumi1421/f1-podium-predictor-site/main/api/highlights.json?t=" + Math.floor(Date.now()/600000))
        .then(r => r.ok ? r.json() : null).then(accept).catch(() => {});
      return () => { live = false; };
    }, []);
    useEffect(() => {
      if (!("IntersectionObserver" in window)) { visible.current = true; setInView(true); return; }
      const observer = new IntersectionObserver(entries => {
        const on = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.12;
        visible.current = on; setInView(on);
        if (!on) { player.current?.pauseVideo?.(); localVideo.current?.pause(); }
      }, {threshold:0.12});
      observer.observe(stage.current);
      return () => observer.disconnect();
    }, []);
    useEffect(() => {
      if (started || !inView) return;
      const timers = [];
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setPhase(0);
      if (reduced) {
        timers.push(setTimeout(() => setPhase(6), 100));
        timers.push(setTimeout(() => setStarted(true), 400));
      } else {
        for (let i=1;i<=5;i++) timers.push(setTimeout(() => setPhase(i), 450*i));
        timers.push(setTimeout(() => setPhase(6), 2850));
        timers.push(setTimeout(() => setStarted(true), 3500));
      }
      return () => timers.forEach(clearTimeout);
    }, [inView, started, run]);
    useEffect(() => {
      if (!started || localUrl || !host.current) return;
      let live = true, instance;
      setError(""); setReady(false); setSound(false); setBlocked(false);
      loadYouTubeAPI().then(YT => {
        if (!live || !host.current) return;
        const target = document.createElement("div");
        host.current.replaceChildren(target);
        instance = new YT.Player(target, {
          host:"https://www.youtube-nocookie.com", videoId,
          playerVars:{autoplay:0,playsinline:1,origin:location.origin,rel:0},
          events:{
            onReady:e => {
              if (!live) return;
              player.current = e.target; setReady(true);
              if (visible.current) { e.target.mute(); e.target.playVideo(); }
            },
            onStateChange:e => { if (live && e.data === 1) setBlocked(false); },
            onAutoplayBlocked:() => { if (live) setBlocked(true); },
            onError:e => {
              if (live) setError([101,150].includes(e.data)
                ? "The rights holder does not allow this video to play on this website."
                : "YouTube could not play this video here (error " + e.data + ").");
            }
          }
        });
      }).catch(() => { if (live) setError("The YouTube player could not load. Check your connection or content blocker."); });
      return () => {
        live = false;
        if (instance) { try { instance.destroy(); } catch (_) {} }
        player.current = null;
      };
    }, [started, videoId, run, localUrl]);
    const chooseFile = e => {
      const file = e.target.files?.[0];
      if (file) setLocalUrl(URL.createObjectURL(file));
    };
    const replay = () => { setStarted(false); setPhase(0); setRun(n => n+1); };
    const withSound = () => {
      if (!player.current) return;
      player.current.unMute(); player.current.setVolume(100); player.current.playVideo();
      setSound(true); setBlocked(false);
    };
    return html`<section class="highlights-feature" aria-label="Latest race highlights">
      <div class="highlights-stage" ref=${stage}>
        ${started ? localUrl ? html`<video class="highlights-local-video" ref=${localVideo} src=${localUrl} controls autoPlay playsInline />` : html`<div class="highlights-player-host" ref=${host}></div>
          ${error ? html`<div class="highlights-message" role="alert"><h2>Video unavailable</h2><p>${error}</p>
            <button class="stage-control" onClick=${() => setRun(n => n+1)}>Retry player</button>
            <label class="stage-control local-video-picker">Choose a video file<input type="file" accept="video/*" onChange=${chooseFile} /></label>
            <small>Use a video you have permission to play. This file stays in your browser.</small></div>`
            : blocked ? html`<button class="highlights-sound-prompt" onClick=${withSound}>Play with sound</button>`
            : ready && !sound ? html`<button class="highlights-enable-sound" onClick=${withSound}>Enable sound</button>` : null}`
        : html`<div class="start-sequence">
          <div class="sequence-lights" role="img" aria-label=${phase === 6 ? "Green lights, race start" : phase + " of 5 red lights"}>
            ${[1,2,3,4,5].map(i => html`<span key=${i} class=${"sequence-light " + (phase === 6 ? "green" : phase >= i ? "red" : "")}></span>`)}
          </div>
          <p class="sequence-status" aria-live="polite">${phase === 6 ? "Lights green · Start" : "Race start"}</p>
          <button class="stage-control" onClick=${() => { setPhase(6); setStarted(true); }}>Skip lights</button>
        </div>`}
      </div>
      <div class="highlights-caption">
        <div><p class="home-kicker">${localUrl ? "Local video preview" : source + " highlights"}</p><h1 class="display">${clip.race_name}</h1></div>
        <div class="sequence-actions">
          ${localUrl ? html`<button class="stage-control" onClick=${() => { setLocalUrl(""); setRun(n => n+1); }}>Return to YouTube player</button>` : null}
          ${started && ready && !error && !localUrl ? html`<button class="stage-control" onClick=${withSound} disabled=${sound}>${sound ? "Sound enabled" : "Enable sound"}</button>` : null}
          <button class="stage-control" onClick=${replay}>Replay start</button>
          <button class="stage-control" onClick=${() => stage.current?.requestFullscreen?.().catch(() => {})}>Fullscreen</button>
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
      <${RaceHighlights} />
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
