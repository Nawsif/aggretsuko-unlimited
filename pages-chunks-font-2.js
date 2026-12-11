(() => {
  const get = window.fetch.bind(window);
  const base = new URL(".", document.currentScript.src);
  let manifest;
  function streamed(entry, signal) {
    let index = 0, reader, partRead = 0, loaded = 0;
    function report(bytes) { window.__ubProg.done += bytes; }
    const body = new ReadableStream({
      async pull(controller) {
        try {
          while (index < entry.parts.length) {
            if (!reader) {
              const part = entry.parts[index];
              const response = await get(new URL(part, base), {signal});
              if (!response.ok || !response.body) throw new Error(part + ": HTTP " + response.status);
              reader = response.body.getReader();
              partRead = 0;
            }
            const {value, done} = await reader.read();
            const expected = Math.min(20000000, entry.size - index * 20000000);
            if (done) {
              reader.releaseLock();
              reader = null;
              if (partRead !== expected) throw new Error(entry.parts[index] + ": wrong file size");
              index++;
              continue;
            }
            partRead += value.byteLength;
            loaded += value.byteLength;
            if (partRead > expected || loaded > entry.size) throw new Error(entry.parts[index] + ": wrong file size");
            report(value.byteLength);
            controller.enqueue(value);
            return;
          }
          if (loaded !== entry.size) throw new Error("Incomplete game download");
          controller.close();
        } catch (e) {
          if (reader) await reader.cancel().catch(() => {});
          controller.error(e);
          window.dispatchEvent(new CustomEvent("pages-load-error", {detail: e}));
        }
      },
      cancel(reason) { return reader?.cancel(reason); }
    });
    return new Response(body, {headers: {"Content-Type": entry.type, "Content-Length": String(entry.size)}});
  }
  window.fetch = async function(input, options) {
    const url = new URL(input instanceof Request ? input.url : input, document.baseURI);
    if (url.origin !== base.origin) throw new TypeError("Offline build: cross-origin request disabled");
    if (url.pathname !== new URL("index.data", base).pathname &&
        url.pathname !== new URL("aggretsuko-runtime-font-2.wasm", base).pathname) return get(input, options);
    manifest ||= get(new URL("chunks-font-2.json", base)).then(async r => {
      if (!r.ok) throw new Error("chunks.json: HTTP " + r.status);
      const m = (await r.json()).files;
      window.__ubProg = {done: 0, total: Object.values(m).reduce((n, f) => n + f.size, 0)};
      return m;
    });
    try {
      const entry = (await manifest)[url.pathname.split("/").pop()];
      if (!entry || !entry.parts.length) throw new Error("Missing chunk manifest entry for " + url.pathname);
      return streamed(entry, options?.signal || (input instanceof Request ? input.signal : undefined));
    } catch (e) {
      window.dispatchEvent(new CustomEvent("pages-load-error", {detail: e}));
      throw e;
    }
  };
})();