/* Page frame: header, navigation, theme switch, data badge, footer, automatic refresh. */
(function () {
  "use strict";
  var A = window.APEX, html = A.html, useEffect = A.R.useEffect, useState = A.R.useState, useRef = A.R.useRef;

  A.ROUTES = [["/", "Home"], ["/forecast", "Forecast"], ["/calendar", "Calendar"], ["/standings", "Standings"], ["/drivers", "Drivers"], ["/teams", "Teams"], ["/circuits", "Circuits"], ["/ask", "Ask"]];

  function ThemeButton() {
    var tt = A.useTheme(), t = tt[0], toggle = tt[1], light = t === "light";
    return html`<button class="iconbtn" onClick=${toggle} aria-label=${"Switch to " + (light ? "dark" : "light") + " theme"} title="Switch theme"><${A.Icon} n=${light ? "moon" : "sun"} /></button>`;
  }
  function Status() {
    var st = A.useApi("/api/status"), lr = st.data && st.data.last_race;
    return lr ? html`<span class="status" title="The site refreshes itself when new data arrives">Data up to <b>round ${lr.round}, ${lr.race_name.replace(" Grand Prix", " GP")}</b></span>` : null;
  }
  A.Header = function (p) {
    return html`<header class="top"><div class="container top-in">
      <a class="brand" href="#/" aria-label="APEX F1 home"><i></i>APEX<span>F1</span></a>
      <nav class="nav" aria-label="Main">${A.ROUTES.map(function (r) {
        return html`<a key=${r[0]} href=${"#" + r[0]} aria-current=${p.route === r[0] ? "page" : null}>${r[1]}</a>`;
      })}</nav>
      <div class="tools"><${Status} /><${ThemeButton} /></div></div></header>`;
  };
  A.Footer = function () {
    var groups = [
      ["Race centre", [["Home", "/"], ["Forecast", "/forecast"], ["Calendar", "/calendar"], ["Standings", "/standings"]]],
      ["Grid", [["Drivers", "/drivers"], ["Teams", "/teams"], ["Circuits", "/circuits"], ["Ask", "/ask"]]]
    ];
    return html`<footer class="footer race-footer">
      <div class="container">
        <div class="footer-main">
          <div class="footer-brand-panel">
            <a class="footer-brand" href="#/" aria-label="APEX F1 home"><i aria-hidden="true"></i>APEX<span>F1</span></a>
            <p class="footer-title">Your race centre</p>
            <p>Podium forecasts, driver profiles and the latest results from the grid.</p>
            <a class="footer-cta" href="#/forecast">Explore forecasts <span aria-hidden="true">↗</span></a>
          </div>
          ${groups.map(function (g) { return html`<nav key=${g[0]} class="footer-group" aria-label=${g[0]}>
            <h2>${g[0]}</h2>${g[1].map(function (l) { return html`<a key=${l[1]} href=${"#" + l[1]}>${l[0]} <span aria-hidden="true">›</span></a>`; })}
          </nav>`; })}
          <div class="footer-group">
            <h2>Project &amp; credits</h2>
            <a href="https://github.com/Takumi1421/f1-podium-predictor-site" target="_blank" rel="noopener noreferrer">GitHub repository <span aria-hidden="true">↗</span></a>
            <a href="./img/credits.json" target="_blank" rel="noopener noreferrer">Photo credits <span aria-hidden="true">↗</span></a>
            <a href="#/forecast">Model forecast <span aria-hidden="true">›</span></a>
            <p class="footer-sources">Results and standings from Jolpica. Weather from Open-Meteo. Circuit outlines © OpenStreetMap contributors.</p>
          </div>
        </div>
        <div class="footer-stripe" aria-hidden="true"><span></span><b>APEX F1</b></div>
        <div class="footer-bottom">
          <p>APEX F1 · Unofficial fan project. Not affiliated with Formula 1, the FIA or any team. Forecasts are statistical estimates.</p>
          <button class="footer-top" type="button" onClick=${function () { window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }}>Back to top ↑</button>
        </div>
      </div>
    </footer>`;
  };

  /* reload the page when the server reports new data (the server's data version changes) */
  A.useAutoRefresh = function () {
    var st = useState(null), note = st[0], setNote = st[1], base = useRef(null);
    useEffect(function () {
      var off = false;
      function poll() {
        fetch("/api/status").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          if (off || !j) return;
          if (base.current === null) { base.current = j.version; return; }
          if (j.version !== base.current) { base.current = j.version; setNote("New race data is available. Refreshing…"); setTimeout(function () { location.reload(); }, 2500); }
        }).catch(function () { /* offline: try again next time */ });
      }
      poll();
      var id = setInterval(poll, 60000);
      return function () { off = true; clearInterval(id); };
    }, []);
    return note;
  };
})();
