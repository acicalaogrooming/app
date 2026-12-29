import { CONFIG } from "./config.js";
import { DEMO, sesion, entrar, salir, listarCitas, listarLeads, cambiarEstado, alCambiarCitas, guardarSuscripcionPush, hora12, fechaISO, esAdmin, mascotasPorId, telBonito, urlFoto } from "./store.js";

const $ = (id) => document.getElementById(id);
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const ESTADOS = { pendiente_deposito: "Depósito por verificar", confirmada: "Confirmada", completada: "Completada", cancelada: "Cancelada" };
let vista = "hoy";
if (DEMO) $("demo").classList.remove("oculto");

function sumarDias(n) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; }
function inicioSemana() { const d = sumarDias(0); const dow = d.getDay(); d.setDate(d.getDate() - ((dow + 6) % 7)); return d; } // lunes

async function arrancar() {
  const s = await sesion();
  if (!s) { $("login").classList.remove("oculto"); return; }
  if (!(await esAdmin())) {
    $("login").classList.remove("oculto");
    $("lerror").textContent = "Esta cuenta es de cliente y no tiene acceso al panel.";
    await salir(); return;
  }
  $("login").classList.add("oculto"); $("panel").classList.remove("oculto");
  $("kMeta").textContent = `de ${CONFIG.metaSemanal} citas`;
  await refrescar();
  alCambiarCitas((nueva) => {
    if (nueva && nueva.mascota_nombre) avisar(`Cita nueva: ${nueva.mascota_nombre}, ${nueva.servicio}, ${nueva.fecha} ${hora12(nueva.hora_inicio)}`);
    else avisar("Entró una cita nueva");
    refrescar();
  });
  prepararPush();
}

$("lbtn").onclick = async () => {
  $("lerror").textContent = "";
  try { await entrar($("lemail").value.trim(), $("lclave").value); arrancar(); }
  catch (e) { $("lerror").textContent = e.message; }
};
$("salir").onclick = async () => { await salir(); location.reload(); };

document.querySelectorAll("#vista .chip").forEach(b => b.onclick = () => {
  vista = b.dataset.v;
  document.querySelectorAll("#vista .chip").forEach(x => x.classList.toggle("on", x === b));
  pintarAgenda();
});

let cache = { citas: [], leads: [] };
async function refrescar() {
  const desde = fechaISO(sumarDias(-30)), hasta = fechaISO(sumarDias(60));
  const [citas, leads] = await Promise.all([
    listarCitas(desde, hasta),
    listarLeads(sumarDias(-30).toISOString()),
  ]);
  const ids = [...new Set(citas.map(c => c.mascota_id).filter(Boolean))];
  const mascotas = await mascotasPorId(ids).catch(() => []);
  cache = { citas, leads, mascotas: Object.fromEntries(mascotas.map(m => [m.id, m])) };
  pintarKpis(); pintarAgenda(); pintarOrigenes();
}

function pintarKpis() {
  const lunes = inicioSemana(), domingo = new Date(lunes); domingo.setDate(lunes.getDate() + 6);
  const ini = fechaISO(lunes), fin = fechaISO(domingo);
  const citas = cache.citas.filter(c => c.fecha >= ini && c.fecha <= fin && c.estado !== "cancelada");
  const leads = cache.leads.filter(l => l.creado_en >= lunes.toISOString());
  $("kCitas").textContent = citas.length;
  $("kBarra").style.width = Math.min(100, Math.round(citas.length / CONFIG.metaSemanal * 100)) + "%";
  $("kLeads").textContent = leads.length;
  $("kConv").textContent = leads.length ? Math.round(leads.filter(l => l.convertido).length / leads.length * 100) + "%" : "—";
}

function pintarAgenda() {
  const hoy = fechaISO(sumarDias(0)), manana = fechaISO(sumarDias(1)), sem = fechaISO(sumarDias(7));
  let lista = cache.citas.filter(c => c.estado !== "cancelada" || vista !== "pend");
  if (vista === "hoy") lista = lista.filter(c => c.fecha === hoy);
  if (vista === "manana") lista = lista.filter(c => c.fecha === manana);
  if (vista === "semana") lista = lista.filter(c => c.fecha >= hoy && c.fecha <= sem);
  if (vista === "pend") lista = lista.filter(c => c.estado === "pendiente_deposito" && c.fecha >= hoy);
  const cont = $("agenda"); cont.innerHTML = "";
  if (!lista.length) { cont.innerHTML = `<p class="vacio">No hay citas aquí.</p>`; return; }
  for (const c of lista) cont.appendChild(tarjeta(c));
}

function tarjeta(c) {
  const el = document.createElement("article"); el.className = "cita";
  const [y, mo, d] = c.fecha.split("-").map(Number); const f = new Date(y, mo - 1, d);
  const fin = (() => { const [h, m] = c.hora_inicio.split(":").map(Number); const t = h * 60 + m + c.duracion_min; return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"); })();
  el.innerHTML = `
    <div class="top"><span class="hora"></span><span class="estado"></span></div>
    <div style="font-weight:700;margin-top:4px" class="perro"></div>
    <small class="serv"></small><small class="dueno"></small><small class="notas"></small><small class="org"></small>
    <div class="btns"></div>`;
  el.querySelector(".hora").textContent = `${DIAS[f.getDay()]} ${f.getDate()} · ${hora12(c.hora_inicio)} – ${hora12(fin)}`;
  const e = el.querySelector(".estado"); e.textContent = ESTADOS[c.estado] || c.estado; e.classList.add("e-" + c.estado);
  el.querySelector(".perro").textContent = `${c.mascota_nombre}${c.raza ? " (" + c.raza + ")" : ""} · ${c.tamano}${c.pelaje ? " · Pelaje " + c.pelaje.toLowerCase() : ""}${c.primera_vez ? " · Primera vez" : ""}`;
  el.querySelector(".serv").textContent = c.servicio + (c.extras && c.extras.length ? " + " + c.extras.join(", ") : "") + (c.deposito_monto ? ` · Depósito $${c.deposito_monto} (${c.deposito_metodo}${c.deposito_ref ? ", ref. " + c.deposito_ref : ""})` : "");
  if (c.foto_path) {
    const im = document.createElement("img"); im.className = "foto-cita"; im.alt = "Foto de " + c.mascota_nombre; im.loading = "lazy";
    urlFoto(c.foto_path).then(u => { if (u) im.src = u; else im.remove(); });
    im.onclick = () => { if (im.src) window.open(im.src, "_blank"); };
    el.querySelector(".org").after(im);
  }
  el.querySelector(".dueno").textContent = `${c.dueno_nombre} · ${telBonito(c.telefono)}`;
  const nEl = el.querySelector(".notas");
  for (const linea of String(c.notas || "").split("\n").filter(Boolean)) {
    const s = document.createElement("span"); s.style.display = "block";
    s.textContent = linea;
    if (linea.startsWith("🚫")) s.className = "no-hacer";
    nEl.appendChild(s);
  }
  const m = c.mascota_id && cache.mascotas[c.mascota_id];
  if (m) {
    const info = document.createElement("small");
    const vac = [["vac_rabia","Rabia"],["vac_dhpp","DHPP"],["vac_bordetella","Bordetella"],["vac_lepto","Lepto"]]
      .map(([k, n]) => !m[k] ? n + " ?" : m[k] < c.fecha ? n + " vencida" : null).filter(Boolean);
    info.textContent = "Cliente con cuenta · Vacunas: " + (vac.length ? vac.join(", ") : "al día") + ((m.alertas || []).length ? " · Alertas: " + m.alertas.join(", ") : "");
    if (vac.length || (m.alertas || []).length) info.style.color = "var(--error)";
    el.querySelector(".org").before(info);
  }
  el.querySelector(".org").textContent = "Vino de: " + [c.origen, c.campana, c.anuncio].filter(Boolean).join(" / ");
  const btns = el.querySelector(".btns");
  const wa = document.createElement("a"); wa.className = "chip"; wa.textContent = "WhatsApp"; wa.target = "_blank"; wa.rel = "noopener";
  wa.style.cssText = "display:inline-flex;align-items:center;text-decoration:none";
  wa.href = `https://wa.me/${c.telefono}?text=${encodeURIComponent(`Hola ${c.dueno_nombre}, te escribimos de Acicala'o sobre la cita de ${c.mascota_nombre}.`)}`;
  btns.appendChild(wa);
  const acciones = c.estado === "pendiente_deposito" ? [["confirmada", "Depósito verificado"], ["cancelada", "Cancelar"]]
    : c.estado === "confirmada" ? [["completada", "Completada"], ["cancelada", "Cancelar"]] : [];
  for (const [nuevo, txt] of acciones) {
    const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = txt;
    b.onclick = async () => {
      if (nuevo === "cancelada" && !confirmarInline(b)) return;
      b.disabled = true;
      try { await cambiarEstado(c.id, nuevo); await refrescar(); } catch { b.disabled = false; avisar("No se pudo cambiar. Revisa la conexión."); }
    };
    btns.appendChild(b);
  }
  return el;
}
// Confirmación sin diálogos del navegador: el primer toque pide confirmar, el segundo ejecuta.
function confirmarInline(b) {
  if (b.dataset.seguro) return true;
  b.dataset.seguro = "1"; b.textContent = "Toca otra vez para cancelar";
  setTimeout(() => { delete b.dataset.seguro; b.textContent = "Cancelar"; }, 4000);
  return false;
}

function pintarOrigenes() {
  const m = {};
  for (const l of cache.leads) { const k = l.origen || "directo"; (m[k] ||= { leads: 0, citas: 0 }).leads++; }
  const desde = fechaISO(sumarDias(-30));
  for (const c of cache.citas) if ((c.creada_en || "").slice(0, 10) >= desde) { const k = c.origen || "directo"; (m[k] ||= { leads: 0, citas: 0 }).citas++; }
  const tb = $("origenes"); tb.innerHTML = "";
  const filas = Object.entries(m).sort((a, b) => b[1].citas - a[1].citas);
  if (!filas.length) { tb.innerHTML = `<tr><td colspan="3" class="vacio">Todavía no hay datos.</td></tr>`; return; }
  for (const [k, v] of filas) {
    const tr = document.createElement("tr");
    for (const t of [k, v.leads, v.citas]) { const td = document.createElement("td"); td.textContent = t; tr.appendChild(td); }
    tb.appendChild(tr);
  }
}

function avisar(texto) {
  const t = $("toast"); t.textContent = texto; t.classList.remove("oculto");
  clearTimeout(avisar._t); avisar._t = setTimeout(() => t.classList.add("oculto"), 6000);
}

// ---------- push ----------
function b64aBytes(b64) {
  const p = "=".repeat((4 - b64.length % 4) % 4); const s = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, ch => ch.charCodeAt(0));
}
async function prepararPush() {
  const btn = $("pushBtn"), txt = $("pushTexto");
  const soporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!soporta) {
    txt.textContent = /iPhone|iPad/.test(navigator.userAgent)
      ? "En iPhone: abre esta página en Safari, toca Compartir → \"Añadir a pantalla de inicio\", y abre la app desde el ícono para activar las notificaciones."
      : "Este navegador no permite notificaciones push.";
    btn.classList.add("oculto"); return;
  }
  if (DEMO || !CONFIG.VAPID_PUBLIC_KEY) {
    txt.textContent = "Las notificaciones push se activan cuando la app esté conectada a la base de datos (ver README).";
    btn.classList.add("oculto"); return;
  }
  const reg = await navigator.serviceWorker.register("sw.js");
  const ya = await reg.pushManager.getSubscription();
  if (ya && Notification.permission === "granted") { txt.textContent = "Activadas en este celular."; btn.classList.add("oculto"); return; }
  btn.onclick = async () => {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { txt.textContent = "Permiso denegado. Actívalo en los ajustes del navegador."; return; }
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aBytes(CONFIG.VAPID_PUBLIC_KEY) });
      await guardarSuscripcionPush(sub);
      txt.textContent = "Activadas en este celular."; btn.classList.add("oculto");
    } catch (e) { txt.textContent = "No se pudieron activar: " + (e.message || e); }
  };
}

arrancar();
