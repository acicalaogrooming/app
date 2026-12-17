// Botón / guía para instalar la app en la pantalla de inicio.
// Android (Chrome): un toque en "Instalar". iPhone: guía de 2 pasos en Safari.
// Si se abre dentro de Instagram/Facebook/TikTok, pide abrirla en el navegador.
(() => {
  const ua = navigator.userAgent || "";
  const yaInstalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (yaInstalada) return;
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

  const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const enApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Line\/|Snapchat|Twitter/i.test(ua);
  const iosSafari = iOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) && !enApp;
  const pedida = /[?&]instalar\b/.test(location.search);
  const nombre = document.querySelector('meta[name="app-nombre"]')?.content || "la app";
  const KEY = "acicalao_instalar_cerrado_" + location.pathname;
  let cerrado = false;
  try { cerrado = localStorage.getItem(KEY) === "1"; } catch {}

  const css = `
  .ins-bar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;background:#4D337B;color:#fff;border-radius:18px;padding:14px 14px 14px 16px;box-shadow:0 10px 30px rgba(36,26,53,.35);font:600 15px/1.35 Manrope,system-ui,sans-serif;display:flex;gap:12px;align-items:center;animation:insUp .35s ease-out}
  .ins-bar img{width:44px;height:44px;border-radius:11px;flex:none;background:#fff}
  .ins-bar .t{flex:1;min-width:0}.ins-bar .t small{display:block;font-weight:500;opacity:.85;font-size:13px}
  .ins-bar button{font:800 15px Manrope,system-ui,sans-serif;border:0;border-radius:99px;padding:10px 16px;cursor:pointer}
  .ins-go{background:#FFBB10;color:#4D337B}.ins-x{background:transparent;color:#fff;opacity:.7;padding:6px 8px!important;font-size:20px!important}
  .ins-sheet{position:fixed;inset:0;z-index:10000;background:rgba(36,26,53,.55);display:flex;align-items:flex-end;justify-content:center;animation:insFade .25s}
  .ins-card{background:#FBF7FF;color:#241A35;width:100%;max-width:520px;border-radius:24px 24px 0 0;padding:22px 22px calc(26px + env(safe-area-inset-bottom));font:500 16px/1.45 Manrope,system-ui,sans-serif;position:relative}
  .ins-card h3{margin:0 0 4px;font:800 20px Manrope,system-ui,sans-serif;color:#4D337B}
  .ins-card ol{margin:14px 0 0;padding:0;list-style:none;display:grid;gap:12px}
  .ins-card li{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid #E9DFF5;border-radius:14px;padding:12px}
  .ins-card li b.n{flex:none;width:30px;height:30px;border-radius:50%;background:#E12E90;color:#fff;display:grid;place-items:center;font-weight:800}
  .ins-card .ico{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:7px;background:#EEF2FF;vertical-align:middle;margin:0 2px}
  .ins-card .cerrar{position:absolute;top:12px;right:14px;border:0;background:none;font-size:26px;color:#7a6a90;cursor:pointer}
  .ins-card .ok{margin-top:16px;width:100%;border:0;border-radius:99px;padding:14px;background:#E12E90;color:#fff;font:800 16px Manrope,system-ui,sans-serif;cursor:pointer}
  .ins-card .ok2{margin-top:16px;width:100%;border:0;border-radius:99px;padding:14px;background:#4D337B;color:#fff;font:800 16px Manrope,system-ui,sans-serif;cursor:pointer}
  .ins-flecha{position:fixed;left:50%;bottom:calc(6px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10001;font-size:38px;color:#FFBB10;text-shadow:0 2px 8px rgba(0,0,0,.4);animation:insBob 1s ease-in-out infinite}
  @keyframes insUp{from{transform:translateY(30px);opacity:0}}@keyframes insFade{from{opacity:0}}
  @keyframes insBob{50%{transform:translate(-50%,8px)}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const icono = document.querySelector('link[rel="apple-touch-icon"]')?.href || "cliente-192.png";
  const compartir = `<span class="ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2F6BFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></span>`;
  const anadir = `<span class="ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#241A35" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg></span>`;

  function barra(texto, sub, boton, alTocar) {
    if (document.querySelector(".ins-bar")) return;
    const b = document.createElement("div"); b.className = "ins-bar";
    b.innerHTML = `<img src="${icono}" alt=""><div class="t">${texto}<small>${sub}</small></div><button class="ins-go" type="button">${boton}</button><button class="ins-x" type="button" aria-label="Cerrar">×</button>`;
    b.querySelector(".ins-go").onclick = alTocar;
    b.querySelector(".ins-x").onclick = () => { b.remove(); try { localStorage.setItem(KEY, "1"); } catch {} };
    document.body.appendChild(b);
  }
  function hoja(html) {
    const s = document.createElement("div"); s.className = "ins-sheet";
    s.innerHTML = `<div class="ins-card"><button class="cerrar" aria-label="Cerrar">×</button>${html}<button class="ok" type="button">Entendido</button></div>`;
    const fl = document.createElement("div"); fl.className = "ins-flecha"; fl.textContent = "⬇";
    const cerrar = () => { s.remove(); fl.remove(); };
    s.querySelector(".cerrar").onclick = cerrar; s.querySelector(".ok").onclick = cerrar;
    s.onclick = (e) => { if (e.target === s) cerrar(); };
    document.body.appendChild(s);
    if (iosSafari) document.body.appendChild(fl);
  }
  const guiaIOS = () => hoja(`<h3>Instala ${nombre}</h3><div>Son 2 toques y queda en tu pantalla como cualquier app.</div>
    <ol><li><b class="n">1</b><div>Toca ${compartir} <b>Compartir</b> en la barra de Safari (abajo).</div></li>
    <li><b class="n">2</b><div>Baja y toca ${anadir} <b>Añadir a pantalla de inicio</b>, luego <b>Añadir</b>.</div></li></ol>`);
  const guiaApp = () => {
    const url = location.href.replace(/[?&]instalar\b/, "");
    hoja(`<h3>Ábrela en tu navegador</h3><div>Estás dentro de otra app. Para instalar ${nombre}:</div>
      <ol><li><b class="n">1</b><div>Toca <b>⋯</b> o <b>⋮</b> arriba a la derecha.</div></li>
      <li><b class="n">2</b><div>Escoge <b>Abrir en el navegador</b> (${iOS ? "Safari" : "Chrome"}).</div></li></ol>
      <button class="ok2" type="button" id="insCopiar">Copiar enlace</button>`);
    document.getElementById("insCopiar").onclick = (e) => { navigator.clipboard?.writeText(url); e.target.textContent = "¡Copiado! Pégalo en " + (iOS ? "Safari" : "Chrome"); };
  };

  let promptAndroid = null;
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); promptAndroid = e;
    if (cerrado && !pedida) return;
    barra(`Instala ${nombre}`, "Un toque y queda en tu pantalla", "Instalar", async () => {
      promptAndroid.prompt(); const r = await promptAndroid.userChoice;
      if (r.outcome === "accepted") document.querySelector(".ins-bar")?.remove();
    });
  });
  addEventListener("appinstalled", () => document.querySelector(".ins-bar")?.remove());

  addEventListener("load", () => setTimeout(() => {
    if (enApp) { if (!cerrado || pedida) barra(`Instala ${nombre}`, "Ábrela en tu navegador para instalarla", "Cómo", guiaApp); if (pedida) guiaApp(); return; }
    if (iOS) {
      if (!iosSafari) { barra(`Instala ${nombre}`, "Ábrela en Safari para instalarla", "Cómo", guiaApp); return; }
      if (pedida) guiaIOS(); else if (!cerrado) barra(`Instala ${nombre}`, "Tenla en tu pantalla de inicio", "Cómo", guiaIOS);
    } else if (android && !promptAndroid && pedida) {
      hoja(`<h3>Instala ${nombre}</h3><ol><li><b class="n">1</b><div>Toca <b>⋮</b> arriba a la derecha de Chrome.</div></li><li><b class="n">2</b><div>Toca <b>Instalar app</b> o <b>Añadir a pantalla de inicio</b>.</div></li></ol>`);
    }
  }, 1200));
})();
