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

  function Home() {
    const next = A.useApi("/api/race/next"), pred = A.useApi("/api/predictions/next"), status = A.useApi("/api/status"), seasons = A.useApi("/api/seasons");
    const season = seasons.data && seasons.data[0], lr = status.data && status.data.last_race;
    const last = A.useApi(lr ? `/api/races/${lr.season}/${lr.round}` : null);
    const stand = A.useApi(season ? `/api/standings/${season}` : null);
    const rep = A.useApi("/api/predictions/last");
    const race = next.data && next.data.race, preds = (pred.data && pred.data.predictions) || [];
    const days = race ? A.daysUntil(race.date) : null;
    return html`<main id="main">
      <section class="container hero">
        <div>
          ${race ? html`
            <p class="soft">Next race, round ${race.round}</p>
            <h1 class="display" style=${{ marginTop: "10px" }} aria-label=${race.race_name}>${titleLines(race.race_name).map((l, i) => html`<span key=${i} aria-hidden="true"><b>${l}</b></span>`)}</h1>
            <div class="hero-meta">
              <div><small>Date</small><b>${A.fmtDate(race.date)}</b></div>
              <div><small>Circuit</small><b>${race.circuit_name}${race.locality ? ", " + race.locality : ""}</b></div>
              <${Weather} w=${next.data.weather} />
            </div>
            <div class="row"><div class="countdown num">${days > 0 ? days : days === 0 ? "Today" : "Done"}${days > 0 ? html`<small>${days === 1 ? "day to go" : "days to go"}</small>` : null}</div></div>
            <div class="row" style=${{ marginTop: "26px" }}><a class="btn primary" href="#/forecast">Open the full forecast</a><a class="btn" href="#/calendar">See the calendar</a></div>`
          : next.loading ? html`<${A.Loading}>Loading the next race…<//>`
          : html`<h1 class="display h-page">Between races</h1><p class="lead" style=${{ marginTop: "12px" }}>${next.error ? "The schedule service could not be reached. Check your internet connection and refresh." : "The season is over. The new calendar appears when it is published."}</p>`}
        </div>
        <div class="stack">${preds.length ? html`<${GridBoard} preds=${preds} qualifying=${pred.data.qualifying_available} />`
          : pred.loading || rep.loading ? html`<${A.Loading} />`
          : rep.data && rep.data.predictions && rep.data.predictions.length ? html`
            <div><p class="soft">Last race model forecast</p><h2 class="display h-sec">${rep.data.race.race_name}</h2><p class="note">${A.fmtDate(rep.data.race.date)} · Historical prediction</p></div>
            <${GridBoard} preds=${rep.data.predictions} historical=${true} />
            <a class="btn" href="#/forecast">Explore forecast and results</a>`
          : html`<${A.Empty} title="Forecast unavailable">A forecast will appear when race and model data are available.<//>`}</div>
      </section>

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
  function RaceCard({ r, tag, winner, next }) {
    return html`<div class=${"rcard " + (next ? "next" : "")}><span class="tag">${tag}</span><span class="rn num">${r.round}</span>
      <h3>${A.country(r.country)}</h3><p>${r.race_name}<br />${A.fmtRange(r.date)}${r.sprint ? ", sprint weekend" : ""}</p>${winner ? html`<p class="wn">Won by ${winner}</p>` : null}</div>`;
  }
  function Calendar() {
    const ss = A.useApi("/api/seasons"), season = (ss.data && ss.data[0]) || new Date().getFullYear();
    const sc = A.useApi(ss.loading ? null : `/api/schedule/${season}`), rc = A.useApi(ss.loading ? null : `/api/races/${season}`);
    let body;
    if (sc.error) body = html`<${A.Empty} title="The calendar needs one download" cmd="python -m src.data">This page lists every round of the season.<//>`;
    else if (!sc.data) body = html`<${A.Loading} />`;
    else {
      const races = sc.data, today = A.today(), win = Object.fromEntries(((rc.data) || []).map((x) => [x.round, x.winner]));
      const i = races.findIndex((r) => r.date >= today), n = i < 0 ? races.length : i;
      const cards = [[races[n - 1], "Previous race"], [races[n], "Next race"], [races[n + 1], "Upcoming"], [races[n + 2], "Upcoming"]].filter((x) => x[0]);
      body = html`<div class="stack" style=${{ "--gap": "36px" }}>
        <div class="grid cols-4">${cards.map(([r, t]) => html`<${RaceCard} key=${r.round} r=${r} tag=${t} next=${t === "Next race"} winner=${t === "Previous race" ? win[r.round] : null} />`)}</div>
        <div class="panel"><div class="panel-head"><span>${season} season, ${races.length} rounds</span></div>
          <div class="tr head cols-cal"><span>Round</span><span>Weekend</span><span>Grand Prix</span><span class="hide-sm">Circuit</span><span class="hide-sm">Winner</span></div>
          ${races.map((r) => html`<div class="tr cols-cal" key=${r.round} style=${{ opacity: r.date < today ? 0.85 : 1 }}><b class="pos num">${r.round}</b><span class="num">${A.fmtRange(r.date)}</span><span class="name">${r.race_name}</span><span class="hide-sm soft">${r.circuit_name}, ${r.locality}</span><span class="hide-sm">${win[r.round] || (r.sprint && r.date >= today ? "Sprint weekend" : "")}</span></div>`)}
        </div></div>`;
    }
    return html`<main id="main" class="container page"><${A.PageHead} title="Calendar" sub="Every round of the season, with the winners of the races already run." />${body}</main>`;
  }

  A.Home = Home; A.Forecast = Forecast; A.Calendar = Calendar;
})();
