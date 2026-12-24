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
    return html`<footer class="footer"><div class="container stack" style=${{ "--gap": "10px" }}>
      <p>APEX F1 is an unofficial fan project. It is not affiliated with Formula 1, the FIA or any team. Team and driver names are used to identify them.</p>
      <p>Results and standings: Jolpica (Ergast-compatible) API. Weather: Open-Meteo. Circuit outlines: © OpenStreetMap contributors (ODbL). Portraits: Wikimedia Commons, credited in <a href="./img/credits.json">the photo list</a>. 3D models: Sketchfab, credited on each model. Forecasts are statistical estimates, not facts.</p>
    </div></footer>`;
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
