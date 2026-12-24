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

  async function videoSource(signal, forceBlob = false) {
    const root = new URL("./", location.href);
    if (!forceBlob && "serviceWorker" in navigator && window.isSecureContext) {
      try {
        await navigator.serviceWorker.register(new URL("video-sw-hd.js", root), {scope:root.pathname});
        const controlled = () => navigator.serviceWorker.controller?.scriptURL === new URL("video-sw-hd.js", root).href;
        if (!controlled()) await new Promise((resolve, reject) => {
          const done = () => { if (controlled()) { clearTimeout(timer); navigator.serviceWorker.removeEventListener("controllerchange", change); resolve(); } };
          const change = () => done();
          const timer = setTimeout(() => { navigator.serviceWorker.removeEventListener("controllerchange", change); reject(new Error("Worker unavailable")); }, 10000);
          navigator.serviceWorker.addEventListener("controllerchange", change); done();
        });
        return {src:new URL("media/highlights-hd-stream.mp4?v=19", root).href};
      } catch (_) { if (signal.aborted) throw new Error("Cancelled"); }
    }
    const chunks = [];
    for (let i=0; i<74; i++) {
      const path = "media/highlights-hd/part-" + String(i).padStart(2,"0") + ".bin";
      const response = await fetch(new URL(path, root), {signal});
      if (!response.ok) throw new Error("Video unavailable");
      chunks.push(await response.arrayBuffer());
    }
    const blobUrl = URL.createObjectURL(new Blob(chunks, {type:"video/mp4"}));
    return {src:blobUrl, revoke:() => URL.revokeObjectURL(blobUrl)};
  }

  function RaceHighlights() {
    const { useEffect, useRef } = A.R;
    const [src, setSrc] = useState(""), [ready, setReady] = useState(false);
    const [phase, setPhase] = useState(0), [run, setRun] = useState(0);
    const [muted, setMuted] = useState(false), [paused, setPaused] = useState(false);
    const [error, setError] = useState(""), [fallback, setFallback] = useState(false);
    const stage = useRef(null), video = useRef(null), started = useRef(false), beep = useRef(null);
    const scrollPaused = useRef(false), userPaused = useRef(false), soundChoice = useRef(null);

    const startVideo = v => {
      if (!v) return;
      v.play().catch(() => {
        if (!v.muted) {
          v.muted = true; setMuted(true);
          v.play().catch(() => setPaused(true));
        } else setPaused(true);
      });
    };
    const inRange = () => {
      const rect = stage.current?.getBoundingClientRect();
      return !!rect && rect.bottom > rect.height * .25 && rect.top < window.innerHeight;
    };
    useEffect(() => {
      const abort = new AbortController();
      fetch("./api/start-sound.json", {signal:abort.signal}).then(r => r.ok ? r.json() : null).then(config => {
        if (abort.signal.aborted || !config?.src || !/^media\/[A-Za-z0-9._/-]+$/.test(config.src) || config.src.includes("..")) return;
        const audio = new Audio(new URL(config.src, new URL("./", location.href)).href);
        audio.preload = "auto"; beep.current = audio;
      }).catch(() => {});
      return () => { abort.abort(); if (beep.current) { beep.current.pause(); beep.current = null; } };
    }, []);
    useEffect(() => {
      const abort = new AbortController(); let source;
      started.current = false; scrollPaused.current = false;
      setSrc(""); setReady(false); setPhase(0); setError(""); setPaused(false);
      videoSource(abort.signal, fallback).then(result => {
        if (abort.signal.aborted) { result.revoke?.(); return; }
        source = result; setSrc(result.src);
      }).catch(() => { if (!abort.signal.aborted) setError("The race video could not load."); });
      return () => { abort.abort(); source?.revoke?.(); };
    }, [run, fallback]);
    useEffect(() => {
      const header = document.querySelector(".top");
      if (header && stage.current) stage.current.style.setProperty("--hero-nav-height", header.getBoundingClientRect().height + "px");
      const scroll = () => {
        document.body.classList.toggle("race-video-at-top", window.scrollY < 24);
        const v = video.current;
        if (!v || !started.current) return;
        if (!inRange() || document.hidden) {
          if (!v.paused) { scrollPaused.current = true; v.pause(); }
        } else if (scrollPaused.current && !userPaused.current) {
          scrollPaused.current = false; startVideo(v);
        }
      };
      const unlock = event => {
        if (!event.isTrusted || event.target?.closest?.(".race-film-tools")) return;
        if (soundChoice.current !== null) return;
        const v = video.current;
        if (!v) return;
        soundChoice.current = true; v.muted = false; setMuted(false);
        if (started.current && inRange() && !userPaused.current) startVideo(v);
      };
      scroll();
      window.addEventListener("scroll", scroll, {passive:true});
      window.addEventListener("resize", scroll);
      document.addEventListener("visibilitychange", scroll);
      document.addEventListener("pointerdown", unlock, true);
      document.addEventListener("keydown", unlock, true);
      return () => {
        window.removeEventListener("scroll", scroll); window.removeEventListener("resize", scroll);
        document.removeEventListener("visibilitychange", scroll);
        document.removeEventListener("pointerdown", unlock, true); document.removeEventListener("keydown", unlock, true);
        document.body.classList.remove("race-video-at-top");
      };
    }, []);
    useEffect(() => {
      if (!ready || error) return;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const timers = [];
      if (reduced) timers.push(setTimeout(() => setPhase(7), 100));
      else {
        for (let i=1; i<=5; i++) timers.push(setTimeout(() => setPhase(i), 250*i));
        timers.push(setTimeout(() => setPhase(6), 1550));
        timers.push(setTimeout(() => setPhase(7), 2450));
      }
      return () => timers.forEach(clearTimeout);
    }, [ready, error]);
    useEffect(() => {
      if (phase < 1 || phase > 5 || !beep.current || soundChoice.current === false) return;
      const audio = beep.current;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }, [phase]);
    const panStarted = phase >= 6;
    useEffect(() => {
      const v = video.current;
      if (!panStarted || !v) return;
      started.current = true;
      v.muted = soundChoice.current === false; setMuted(v.muted);
      if (inRange() && !document.hidden) startVideo(v);
      else scrollPaused.current = true;
    }, [panStarted]);
    const toggleSound = () => {
      const v = video.current; if (!v) return;
      v.muted = !v.muted; soundChoice.current = !v.muted; setMuted(v.muted);
    };
    const togglePause = () => {
      const v = video.current; if (!v) return;
      if (userPaused.current || v.paused) {
        userPaused.current = false;
        if (inRange()) { scrollPaused.current = false; startVideo(v); }
        else scrollPaused.current = true;
      } else { userPaused.current = true; scrollPaused.current = false; v.pause(); }
    };
    return html`<section class="race-film" aria-label="Abu Dhabi race highlights">
      <div class=${"race-video-stage " + (panStarted ? "pan-started" : "")} ref=${stage}>
        ${src ? html`<video ref=${video} class="race-screen-video" src=${src} preload="auto" playsInline loop
          disablePictureInPicture disableRemotePlayback tabIndex="-1"
          onCanPlay=${() => setReady(true)} onVolumeChange=${e => setMuted(e.currentTarget.muted)}
          onPlay=${() => setPaused(false)} onPause=${() => setPaused(true)}
          onError=${() => { if (!fallback) setFallback(true); else setError("The race video could not load."); }} />` : null}
        ${phase < 7 || error ? html`<div class=${"race-start-overlay " + (phase === 6 && !error ? "departing" : "")}>
          <div class=${"race-start-dots " + (phase === 6 ? "green" : "")} role="img" aria-label=${phase === 6 ? "Green start lights" : phase + " of five red start lights"}>
            ${[0,1,2,3,4].map(i => html`<span key=${i} class=${phase === 6 || phase > i ? "lit" : ""}></span>`)}
          </div>
          ${error ? html`<div class="video-load-error" role="alert"><p>${error}</p><button onClick=${() => { setFallback(false); setRun(n => n+1); }}>Retry</button></div>` : null}
        </div>` : null}
      </div>
      ${phase === 7 ? html`<div class="race-film-tools" aria-label="Race film preferences">
        <span>Race film · Abu Dhabi</span>
        <button onClick=${toggleSound}>${muted ? "Enable sound" : "Mute sound"}</button>
        <button onClick=${togglePause}>${paused ? "Resume motion" : "Pause motion"}</button>
      </div>` : null}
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
