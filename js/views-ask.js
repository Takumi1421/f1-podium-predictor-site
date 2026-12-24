/* Ask: questions answered from this site's own data (retrieval-augmented), always with sources. */
(function () {
  "use strict";
  const A = window.APEX, html = A.html, { useState } = A.R;
  const SUGGESTIONS = ["Who won the last race?", "How many races has Max Verstappen won this season?", "Which engine does Aston Martin use and who builds it?", "How accurate was the model on the last race?", "Who is the Ferrari team principal?", "When is the next race?"];
  function Ask() {
    const [q, setQ] = useState(""), [busy, setBusy] = useState(false), [res, setRes] = useState(null), [err, setErr] = useState(null);
    const go = async (text) => {
      const t = (text || q).trim();
      if (t.length < 3) return;
      setQ(t); setBusy(true); setErr(null);
      try { setRes(await A.post("/api/ask", { question: t })); }
      catch (e) { setRes(null); setErr(e.status === 503 ? "The knowledge base is empty. Run python -m src.data first." : e.status === 429 ? "Too many questions. Wait a minute." : e.message); }
      setBusy(false);
    };
    return html`<main id="main" class="container page"><${A.PageHead} title="Ask" sub="Ask about races, wins, standings, teams, engines or the forecast. Answers come only from the data on this site, and the passages used are shown." />
      <div class="stack" style=${{ maxWidth: "860px" }}>
        <form class="ask-form" onSubmit=${(e) => { e.preventDefault(); go(); }}><input class="input" value=${q} maxlength="300" onChange=${(e) => setQ(e.target.value)} placeholder="For example: who won the last race?" aria-label="Your question" /><button class="btn primary" type="submit" disabled=${busy}>${busy ? "Searching…" : "Ask"}</button></form>
        <div class="row">${SUGGESTIONS.map((s) => html`<button class="chip" key=${s} onClick=${() => go(s)}>${s}</button>`)}</div>
        ${err ? html`<p class="error" role="alert">${err}</p>` : null}
        ${res ? html`<div class="panel panel-pad stack fade" aria-live="polite">
          <span class="chip">${res.mode === "llm" ? "Written by " + (res.model || "a language model") + " from the sources below" : res.mode === "extractive" ? "Best matching passages (no language model key set)" : "No match"}</span>
          ${res.note ? html`<p class="note">${res.note}</p>` : null}
          <p class="answer">${res.answer}</p>
          ${res.sources.length ? html`<div class="sources"><h3 class="display" style=${{ fontSize: "1.4rem" }}>Sources</h3>${res.sources.map((s, i) => html`<details key=${s.id}><summary>[${i + 1}] ${s.title} <span class="muted">from ${s.source}, relevance ${s.score}</span></summary><p class="soft" style=${{ marginTop: "8px" }}>${s.text}</p></details>`)}</div>` : null}</div>` : null}
      </div></main>`;
  }
  A.Ask = Ask;
})();
