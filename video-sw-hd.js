/* Serve the original 1080p MP4 from repository-sized parts, including byte ranges. */
const SIZE = 353127352;
const PART = 4800000;
const videoPath = new URL("media/highlights-hd-stream.mp4", self.registration.scope).pathname;
const parts = new Map();
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

function getPart(index) {
  if (!parts.has(index)) {
    const name = "media/highlights-hd/part-" + String(index).padStart(2, "0") + ".bin";
    const promise = fetch(new URL(name, self.registration.scope)).then(async response => {
      if (!response.ok) throw new Error("Video part unavailable");
      const data = await response.arrayBuffer();
      if (data.byteLength !== Math.min(PART, SIZE - index * PART)) throw new Error("Invalid video part");
      return data;
    }).catch(error => { parts.delete(index); throw error; });
    parts.set(index, promise);
    while (parts.size > 3) parts.delete(parts.keys().next().value);
  }
  return parts.get(index);
}

async function serveVideo(request) {
  let start = 0, end = SIZE - 1, partial = false;
  const range = request.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2])) return new Response(null, {status:416, headers:{"Content-Range":"bytes */" + SIZE}});
    if (!match[1]) start = Math.max(0, SIZE - Number(match[2]));
    else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
    if (start > end || start >= SIZE) return new Response(null, {status:416, headers:{"Content-Range":"bytes */" + SIZE}});
    partial = true;
  }
  const headers = new Headers({"Content-Type":"video/mp4", "Accept-Ranges":"bytes", "Content-Length":String(end - start + 1)});
  if (partial) headers.set("Content-Range", "bytes " + start + "-" + end + "/" + SIZE);
  if (request.method === "HEAD") return new Response(null, {status:partial ? 206 : 200, headers});
  let cursor = start;
  const stream = new ReadableStream({
    async pull(controller) {
      if (cursor > end) { controller.close(); return; }
      try {
        const index = Math.floor(cursor / PART), data = await getPart(index);
        const offset = cursor - index * PART, count = Math.min(data.byteLength - offset, end - cursor + 1);
        controller.enqueue(new Uint8Array(data, offset, count));
        cursor += count;
      } catch (error) { controller.error(error); }
    }
  });
  return new Response(stream, {status:partial ? 206 : 200, headers});
}
self.addEventListener("fetch", event => {
  if (new URL(event.request.url).pathname === videoPath && ["GET","HEAD"].includes(event.request.method)) {
    event.respondWith(serveVideo(event.request));
  }
});
