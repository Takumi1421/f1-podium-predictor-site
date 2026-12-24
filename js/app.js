/* Router + mount. Routes use the URL hash, so the page never needs server-side routing. */
(function () {
  "use strict";
  const A = window.APEX, html = A.html, { useState, useEffect } = A.R;
  const VIEWS = { "/": "Home", "/forecast": "Forecast", "/calendar": "Calendar", "/standings": "Standings", "/drivers": "Drivers", "/teams": "Teams", "/circuits": "Circuits", "/ask": "Ask" };
  const LEGACY = { live: "/", schedule: "/calendar", predictor: "/forecast", garage: "/teams" };
  const read = () => { let h = (location.hash || "").replace(/^#/, ""); if (LEGACY[h]) h = LEGACY[h]; if (h && h[0] !== "/") h = "/" + h; if (h.startsWith("/drivers/")) return "/drivers"; return VIEWS[h] ? h : "/"; };

  function App() {
    const [route, setRoute] = useState(read), note = A.useAutoRefresh();
    useEffect(() => { const f = () => { setRoute(read()); window.scrollTo(0, 0); }; window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, []);
    useEffect(() => { document.title = (route === "/" ? "" : VIEWS[route] + " · ") + "APEX F1"; }, [route]);
    const View = A[VIEWS[route]];
    return html`<${A.Header} route=${route} /><${View} key=${route} />${note ? html`<div class="toast" role="status">${note}</div>` : null}<${A.Footer} />`;
  }
  ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
})();
