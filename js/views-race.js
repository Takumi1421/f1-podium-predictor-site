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

  function RaceStart() {
    const { useEffect, useRef } = A.R;
    const video = useRef(null), timers = useRef([]);
    const reduced = useRef(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const [phase, setPhase] = useState(0), [playing, setPlaying] = useState(false), [failed, setFailed] = useState(false);
    const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
    const play = () => { if (video.current) video.current.play().catch(() => setPlaying(false)); };
    const start = (replay) => {
      clearTimers(); setPhase(0);
      if (replay && video.current) { video.current.currentTime = 0; play(); }
      for (let i = 1; i <= 5; i++) timers.current.push(setTimeout(() => setPhase(i), i * 400));
      timers.current.push(setTimeout(() => setPhase(6), 2700));
    };
    useEffect(() => {
      if (!reduced.current) { play(); start(false); }
      return clearTimers;
    }, []);
    const toggle = () => { if (video.current?.paused) play(); else video.current?.pause(); };
    return html`<section class="race-stage" aria-label="F1 race centre video">
      <video ref=${video} class="race-video" src="./media/race-start.mp4?v=10" poster="./media/race-start.jpg?v=10"
        muted=${true} loop=${true} playsInline=${true} preload="metadata"
        onPlay=${() => setPlaying(true)} onPause=${() => setPlaying(false)} onError=${() => setFailed(true)} />
      <div class="stage-top">
        <div class="start-lights" role="img" aria-label=${phase === 6 ? "Green light, go" : phase + " of 5 red lights"}>
          ${[1,2,3,4,5].map(i => html`<span key=${i} class=${"start-light " + (phase === 6 ? "go" : phase >= i ? "red" : "")}></span>`)}
        </div>
        ${!failed ? html`<button class="stage-control" onClick=${toggle} aria-label=${playing ? "Pause race video" : "Play race video"}>${playing ? "Pause video" : "Play video"}</button>` : null}
      </div>
      <div class="stage-copy">
        <p class="stage-kicker"><span></span> APEX F1 Race Centre</p>
        <h1 class="display">Lights out</h1>
        <p>Explore the grid, race results and podium forecasts.</p>
        <div class="stage-actions">
          <button class="btn primary" onClick=${() => start(true)}>Run start sequence</button>
          <a class="btn" href="#/forecast">Explore forecast →</a>
        </div>
      </div>
      <span class="sr" role="status" aria-live="polite">${phase === 6 ? "Green light. Go." : ""}</span>
    </section>`;
  }

  function Home() {
    const status = A.useApi("/api/status"), lr = status.data && status.data.last_race;
    const last = A.useApi(lr ? `/api/races/${lr.season}/${lr.round}` : null);
    const report = A.useApi("/api/predictions/last");
    return html`<main id="main" class="container home-race-centre">
      <${RaceStart} />
      <p class="video-credit">Race footage by <a href="https://commons.wikimedia.org/wiki/File:2021_Russian_Grand_Prix_-_start_for_warm-up.webm" target="_blank" rel="noopener noreferrer">rubin16 / Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · Trimmed, muted and resized</p>
      ${last.data?.results?.length >= 3 ? html`<section class="home-result">
        <div class="result-heading"><div><p class="home-kicker">Last race podium</p><h2 class="display">${last.data.race_name}</h2><p class="home-caption">${A.fmtDate(last.data.date)}</p></div>
          <a class="home-text-link" href="#/calendar">Race calendar →</a></div>
        <div class="result-podium">${last.data.results.slice(0,3).map(p => html`
          <a key=${p.position} class=${"result-driver result-p" + p.position} href=${"#/drivers/" + A.slug(A.lastKey(p.driver))}>
            <span class="result-photo"><${A.Portrait} name=${p.driver} alt="" /></span>
            <span><small>${p.position === 1 ? "Winner" : "P" + p.position}</small><strong>${p.driver}</strong><em>${p.constructor}</em></span>
          </a>`)}</div>
      </section>` : null}
      <div class="home-shortcuts"><a href="#/drivers">Drivers <span>→</span></a><a href="#/teams">Teams <span>→</span></a>
        <a href="#/circuits">Circuits <span>→</span></a><a href="#/standings">Standings <span>→</span></a>
        ${report.data?.metrics ? html`<a href="#/forecast">Model report <span>→</span></a>` : null}</div>
    </main>`;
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
