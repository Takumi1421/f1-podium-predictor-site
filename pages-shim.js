// GitHub Pages serves the JSON snapshots generated at build time.
(() => {
  const originalFetch = window.fetch.bind(window);
  let corpusPromise;
  const words = text => new Set((text.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g) || [])
    .filter(w => w.length > 2 && !["the","and","who","was","has","how","for","does","what","are","this","with","did"].includes(w)));
  const json = data => new Response(JSON.stringify(data), {
    status: 200, headers: {"Content-Type": "application/json"}
  });
  async function ask(question) {
    corpusPromise ||= originalFetch("./api/corpus.json").then(r => {
      if (!r.ok) throw new Error("Snapshot unavailable");
      return r.json();
    });
    const docs = await corpusPromise;
    const query = words(question);
    const hits = docs.map(doc => {
      const title = words(doc.title), body = words(doc.text);
      let score = 0;
      for (const word of query) score += (title.has(word) ? 3 : 0) + (body.has(word) ? 1 : 0);
      return {...doc, score: query.size ? +(score / (query.size * 4)).toFixed(3) : 0};
    }).filter(doc => doc.score > 0).sort((a,b) => b.score - a.score).slice(0, 5);
    return {mode: hits.length ? "extractive" : "no_match",
      answer: hits.length ? hits.slice(0, 2).map(d => d.text).join("\n\n") : "No matching published data. Try a race, driver, team or standings question.",
      sources: hits};
  }
  window.fetch = async (input, options) => {
    if (typeof input === "string" && input.startsWith("/api/")) {
      if (input === "/api/ask" && options?.method === "POST") {
        try { return json(await ask(JSON.parse(options.body).question || "")); }
        catch (_) { return new Response("Snapshot unavailable", {status: 503}); }
      }
      if (options?.method && options.method !== "GET") return new Response(JSON.stringify({detail: "Grid recalculation requires the FastAPI server."}), {status: 503, headers: {"Content-Type": "application/json"}});
      return originalFetch("." + input + ".json", options);
    }
    return originalFetch(input, options);
  };
})();
