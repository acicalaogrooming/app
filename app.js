import { CONFIG } from "./config.js";
import { DEMO, horasOcupadas, guardarLead, crearCita, aMin, aHora, hora12, fechaISO, soloDigitos } from "./store.js";

const $ = (id) => document.getElementById(id);
const TAMANOS = ["Pequeño", "Mediano", "Grande", "Gigante"];
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const st = { servicio: null, tamano: null, extras: [], recurrente: null, fecha: null, hora: null, metodo: "ATH Móvil", paso: 1 };
if (DEMO) $("demo").classList.remove("oculto");

// ---------- origen del lead (UTM) ----------
const origen = (() => {
  const guardado = sessionStorage.getItem("acicalao_origen");
  const q = new URLSearchParams(location.search);
  if (q.get("utm_source") || q.get("origen")) {
    const o = {
      origen: q.get("utm_source") || q.get("origen"),
      campana: q.get("utm_campaign") || "",
      anuncio: q.get("utm_content") || "",
    };
    try { sessionStorage.setItem("acicalao_origen", JSON.stringify(o)); } catch {}
    return o;
  }
  if (guardado) return JSON.parse(guardado);
  const r = document.referrer;
  const o = r.includes("instagram") ? "instagram" : r.includes("facebook") ? "facebook" : r.includes("google") ? "google"
    : r.includes("tiktok") ? "tiktok" : r.includes("youtube") ? "youtube" : r ? "web" : "directo";
  return { origen: o, campana: "", anuncio: "" };
})();

// ---------- paso 1 ----------
function pintarServicios() {
  $("servicios").innerHTML = "";
  for (const [nombre, s] of Object.entries(CONFIG.servicios)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "card" + (st.servicio === nombre ? " on" : "");
    b.innerHTML = `<div class="fila"><h3></h3><span class="dep"></span></div><small></small>`;
    b.querySelector("h3").textContent = nombre;
    b.querySelector("small").textContent = s.desc;
    b.querySelector(".dep").textContent = s.deposito ? `Depósito $${s.deposito}` : "Sin depósito";
    b.querySelector(".dep").style.cssText = "font-size:12px;color:var(--suave)";
    b.onclick = () => { st.servicio = nombre; st.recurrente = null; st.hora = null; pintarServicios(); };
    $("servicios").appendChild(b);
  }
  const creativo = st.servicio && CONFIG.servicios[st.servicio].soloRecurrentes;
  $("creativoPregunta").classList.toggle("oculto", !creativo);
  document.querySelectorAll("[data-rec]").forEach(b => b.classList.toggle("on", b.dataset.rec === st.recurrente));
  $("creativoNo").classList.toggle("oculto", st.recurrente !== "no");
  $("extrasBox").classList.toggle("oculto", st.servicio === "Uñas y oídos");
  $("e1").textContent = "";
}
document.querySelectorAll("[data-rec]").forEach(b => b.onclick = () => { st.recurrente = b.dataset.rec; pintarServicios(); });

function pintarChips(cont, lista, esOn, alClic) {
  cont.innerHTML = "";
  for (const v of lista) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip" + (esOn(v) ? " on" : ""); b.textContent = v;
    b.onclick = () => alClic(v);
    cont.appendChild(b);
  }
}
function pintarTamanos() {
  pintarChips($("tamanos"), TAMANOS, v => st.tamano === v, v => { st.tamano = v; st.hora = null; pintarTamanos(); });
  pintarChips($("extras"), CONFIG.extras, v => st.extras.includes(v), v => {
    st.extras = st.extras.includes(v) ? st.extras.filter(x => x !== v) : [...st.extras, v]; pintarTamanos();
  });
}

$("a1").onclick = () => {
  if (!st.servicio) return $("e1").textContent = "Escoge un servicio.";
  if (CONFIG.servicios[st.servicio].soloRecurrentes && st.recurrente !== "si")
    return $("e1").textContent = st.recurrente === "no" ? "El Grooming Creativo es solo para perros que ya tuvieron un grooming regular aquí." : "Dinos si tu perro ya tuvo un grooming regular con nosotros.";
  if (!st.tamano) return $("e1").textContent = "Escoge el tamaño de tu perro.";
  ir(2); pintarDias();
};

// ---------- paso 2 ----------
const duracion = () => CONFIG.servicios[st.servicio].duracion[st.tamano];

function pintarDias() {
  const cont = $("dias"); cont.innerHTML = "";
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  for (let i = 0; i <= CONFIG.diasAdelante; i++) {
    const d = new Date(hoy); d.setDate(hoy.getDate() + i);
    if (!CONFIG.diasAbiertos.includes(d.getDay())) continue;
    const iso = fechaISO(d);
    const b = document.createElement("button");
    b.type = "button"; b.className = "dia" + (st.fecha === iso ? " on" : "");
    b.innerHTML = `<small>${DIAS[d.getDay()]}</small><strong>${d.getDate()}</strong><small>${MESES[d.getMonth()]}</small>`;
    b.onclick = () => { st.fecha = iso; st.hora = null; pintarDias(); pintarHoras(); };
    cont.appendChild(b);
  }
}

async function pintarHoras() {
  const cont = $("horas");
  cont.innerHTML = `<p class="vacio">Buscando horas…</p>`;
  let ocupadas = [];
  try { ocupadas = await horasOcupadas(st.fecha); }
  catch { cont.innerHTML = `<p class="error">No pudimos cargar las horas. Revisa tu conexión.</p>`; return; }
  const dur = duracion();
  const abre = aMin(CONFIG.abre), cierra = aMin(CONFIG.cierra);
  const ahora = new Date();
  const limite = new Date(ahora.getTime() + CONFIG.anticipacionHoras * 3600e3);
  const opciones = [];
  for (let m = abre; m + dur <= cierra; m += CONFIG.intervaloMin) {
    const [y, mo, d] = st.fecha.split("-").map(Number);
    const inicio = new Date(y, mo - 1, d, Math.floor(m / 60), m % 60);
    if (inicio < limite) continue;
    const choca = ocupadas.some(o => m < aMin(o.hora_inicio) + o.duracion_min && aMin(o.hora_inicio) < m + dur);
    if (!choca) opciones.push(aHora(m));
  }
  cont.innerHTML = "";
  if (!opciones.length) { cont.innerHTML = `<p class="vacio" style="grid-column:1/-1">No quedan horas ese día para este servicio. Prueba otro día.</p>`; return; }
  for (const h of opciones) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip" + (st.hora === h ? " on" : ""); b.textContent = hora12(h);
    b.onclick = () => { st.hora = h; pintarHoras(); };
    cont.appendChild(b);
  }
}

$("a2").onclick = () => {
  if (!st.fecha) return $("e2").textContent = "Escoge un día.";
  if (!st.hora) return $("e2").textContent = "Escoge una hora.";
  $("e2").textContent = ""; ir(3);
};

// ---------- paso 3 ----------
$("a3").onclick = async () => {
  const v = (id) => $(id).value.trim();
  if (!v("mascota")) return $("e3").textContent = "Escribe el nombre de tu perro.";
  if (!v("nombre")) return $("e3").textContent = "Escribe tu nombre.";
  if (soloDigitos(v("telefono")).length < 11) return $("e3").textContent = "Escribe un teléfono válido (10 dígitos).";
  if (!$("vacunas").checked) return $("e3").textContent = "Para atender a tu perro, necesita las vacunas al día.";
  $("e3").textContent = "";
  guardarLead({ nombre: v("nombre"), telefono: v("telefono"), ...origen }).catch(() => {});
  pintarResumen(); ir(4);
};

// ---------- paso 4 ----------
function pintarResumen() {
  const s = CONFIG.servicios[st.servicio];
  const [y, mo, d] = st.fecha.split("-").map(Number);
  const f = new Date(y, mo - 1, d);
  const filas = [
    ["Servicio", st.servicio + (st.extras.length ? " + " + st.extras.join(", ") : "")],
    ["Perro", `${$("mascota").value.trim()} · ${st.tamano}`],
    ["Día", `${DIAS[f.getDay()]} ${f.getDate()} ${MESES[f.getMonth()]}`],
    ["Llegada", hora12(st.hora)],
    ["Depósito", s.deposito ? `$${s.deposito}` : "No hace falta"],
  ];
  const dl = $("resumen"); dl.innerHTML = "";
  for (const [k, val] of filas) {
    const dt = document.createElement("dt"); dt.textContent = k;
    const dd = document.createElement("dd"); dd.textContent = val;
    dl.append(dt, dd);
  }
  $("depositoBox").classList.toggle("oculto", !s.deposito);
}
document.querySelectorAll("[data-metodo]").forEach(b => b.onclick = () => {
  st.metodo = b.dataset.metodo;
  document.querySelectorAll("[data-metodo]").forEach(x => x.classList.toggle("on", x === b));
});

$("a4").onclick = async () => {
  if (!$("acepto").checked) return $("e4").textContent = "Acepta las políticas para reservar.";
  const s = CONFIG.servicios[st.servicio];
  const btn = $("a4"); btn.disabled = true; btn.textContent = "Reservando…"; $("e4").textContent = "";
  try {
    await crearCita({
      fecha: st.fecha, hora_inicio: st.hora, duracion_min: duracion(),
      servicio: st.servicio, tamano: st.tamano, extras: st.extras,
      mascota_nombre: $("mascota").value.trim(), raza: $("raza").value.trim(),
      dueno_nombre: $("nombre").value.trim(), telefono: $("telefono").value.trim(), email: $("email").value.trim(),
      primera_vez: $("primera").checked, vacunas_ok: true, notas: $("notas").value.trim(),
      deposito_monto: s.deposito, deposito_metodo: s.deposito ? st.metodo : null,
      estado: s.deposito ? "pendiente_deposito" : "confirmada",
      origen: origen.origen, campana: origen.campana, anuncio: origen.anuncio,
    });
    listo(s);
  } catch (e) {
    $("e4").textContent = e.message || "No se pudo reservar. Intenta otra vez.";
    if (/ocup/.test(e.message || "")) { st.hora = null; setTimeout(() => { ir(2); pintarHoras(); }, 1200); }
  } finally { btn.disabled = false; btn.textContent = "Reservar cita"; }
};

function listo(s) {
  const perro = $("mascota").value.trim();
  $("listoTexto").textContent = `¡Gracias! Separamos el espacio de ${perro} para ${pintarFechaCorta()} a las ${fin(hora12(st.hora))} Te escribimos por WhatsApp para confirmar.`;
  const pago = $("pagoBox"); pago.innerHTML = "";
  if (s.deposito) {
    const p = document.createElement("p"); p.style.margin = "0";
    if (st.metodo === "ATH Móvil") {
      p.textContent = CONFIG.athMovilPath
        ? `Envía el depósito de $${s.deposito} por ATH Móvil a ${CONFIG.athMovilPath}, con el nombre de ${perro} en el mensaje.`
        : `Te enviamos por WhatsApp cómo pagar el depósito de $${s.deposito} por ATH Móvil.`;
      pago.appendChild(p);
    } else {
      p.textContent = `Paga el depósito de $${s.deposito} con tarjeta:`;
      pago.appendChild(p);
      if (CONFIG.sumupLinkDeposito) {
        const a = document.createElement("a"); a.className = "btn sec"; a.style.marginTop = "8px";
        a.href = CONFIG.sumupLinkDeposito; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Pagar depósito";
        pago.appendChild(a);
      } else p.textContent += " te enviamos el enlace por WhatsApp.";
    }
  } else pago.classList.add("oculto");
  const msg = encodeURIComponent(`Hola, acabo de sacar cita para ${perro} el ${pintarFechaCorta()} a las ${fin(hora12(st.hora))}`);
  const wa = $("waBtn");
  if (CONFIG.whatsappNegocio) wa.href = `https://wa.me/${CONFIG.whatsappNegocio}?text=${msg}`; else wa.classList.add("oculto");
  ir(5);
}
const fin = (t) => t.endsWith(".") ? t : t + ".";
function pintarFechaCorta() {
  const [y, mo, d] = st.fecha.split("-").map(Number); const f = new Date(y, mo - 1, d);
  return `${DIAS[f.getDay()].toLowerCase()} ${f.getDate()} de ${MESES[f.getMonth()]}`;
}
$("otra").onclick = () => location.reload();

// ---------- navegación ----------
function ir(n) {
  st.paso = n;
  for (let i = 1; i <= 5; i++) $("p" + i).classList.toggle("oculto", i !== n);
  document.querySelectorAll(".pasos span").forEach((s, i) => s.classList.toggle("on", i < n));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-atras]").forEach(b => b.onclick = () => ir(Number(b.dataset.atras)));

pintarServicios(); pintarTamanos(); ir(1);
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
