(() => {
  const base = new URL(".", document.currentScript.src);
  const retryKey = "agg-coi:" + base.pathname;
  function showError(error) {
    const el = document.querySelector("#pages-error");
    el.textContent = "Aggretsuko couldn't start: " + error.message;
    el.hidden = false;
  }
  window.addEventListener("pages-load-error", e => showError(e.detail));
  (async () => {
    if (!crossOriginIsolated || typeof SharedArrayBuffer !== "function") {
      if (!isSecureContext || !navigator.serviceWorker)
        throw new Error("Open the published HTTPS link in its own tab.");
      if (sessionStorage.getItem(retryKey)) {
        sessionStorage.removeItem(retryKey);
        throw new Error("This browser didn't enable WebAssembly threads. Open the game directly in a regular tab, then reload.");
      }
      await navigator.serviceWorker.register(new URL("pages-coi-sw.js", base), {scope: base.pathname});
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((resolve, reject) => {
          const t = setTimeout(() => reject(new Error("The service worker didn't take control. Reload to retry.")), 8000);
          const go = () => { clearTimeout(t); resolve(); };
          navigator.serviceWorker.addEventListener("controllerchange", go, {once: true});
          if (navigator.serviceWorker.controller) go();
        });
      }
      sessionStorage.setItem(retryKey, "1");
      location.reload();
      return;
    }
    sessionStorage.removeItem(retryKey);
    Module.offlinePages = true;
    const script = document.createElement("script");
    script.src = new URL("aggretsuko-runtime-wallet-1.js", base);
    script.onerror = () => showError(new Error("Couldn't load the game runtime."));
    document.body.append(script);
  })().catch(showError);
})();