import { CONFIG } from "./config.js";
import { PELAJES, RAZAS, sugerirPorRaza } from "./pelajes.js";
import { crearCamara } from "./camara.js";
import { DEMO, horasOcupadas, guardarLead, crearCita, aMin, aHora, hora12, fechaISO, soloDigitos,
  subirFoto, usuarioActual, telBonito, registrarse, entrarCliente, salirCliente, miPerfil, guardarPerfil, misMascotas, guardarMascota, borrarMascota, pedirCambioClave, cambiarClave } from "./store.js";

const $ = (id) => document.getElementById(id);
// ¿Viene del email de "olvidé mi contraseña"? Se lee antes de que Supabase limpie la URL.
const RECUPERAR = /type=recovery/.test(location.hash) || new URLSearchParams(location.search).has("recuperar");
const ERROR_ENLACE = /error_description=/.test(location.hash) ? decodeURIComponent((location.hash.match(/error_description=([^&]*)/) || [])[1] || "").replace(/\+/g, " ") : "";
const TAMANOS = ["Pequeño", "Mediano", "Grande", "Gigante"];
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const st = { foto: null, fotoPath: null, pelaje: null, servicio: null, tamano: null, extras: [], recurrente: null, fecha: null, hora: null, metodo: "ATH Móvil", paso: 1,
  usuario: null, perfil: null, mascotas: [], perro: null, editando: null };
const ALERTAS = ["Nervioso", "Muerde", "Usa bozal", "Miedo al secador", "Piel sensible", "Senior", "Condición de salud"];
const VACUNAS = [["vac_rabia", "Rabia"], ["vac_dhpp", "DHPP"], ["vac_bordetella", "Bordetella"], ["vac_lepto", "Leptospirosis"]];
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
  if (creativo && st.perro && st.perro.grooming_previo) st.recurrente = "si";
  $("creativoPregunta").classList.toggle("oculto", !creativo || !!(st.perro && st.perro.grooming_previo));
  document.querySelectorAll("[data-rec]").forEach(b => b.classList.toggle("on", b.dataset.rec === st.recurrente));
  $("creativoNo").classList.toggle("oculto", st.recurrente !== "no");
  $("extrasBox").classList.toggle("oculto", st.servicio === "Uñas y oídos");
  $("e1").textContent = "";
}
document.querySelectorAll("[data-rec]").forEach(b => b.onclick = () => { st.recurrente = b.dataset.rec; pintarServicios(); });

const FRECUENCIAS = ["Cada 3–4 semanas", "Cada 6–8 semanas", "Cada 3 meses o más", "Nunca lo han acicalado", "No me acuerdo"];
const ESTILOS = ["Va a la playa o al río", "Corre en patio, monte o yerba", "Casero: sofá o cama", "Sale a caminar a diario", "Se ensucia mucho"];
const intake = { frecuencia: null, estilos: [] };
function pintarIntake() {
  pintarChips($("frecuencias"), FRECUENCIAS, v => intake.frecuencia === v, v => { intake.frecuencia = v; pintarIntake(); });
  pintarChips($("estilos"), ESTILOS, v => intake.estilos.includes(v), v => {
    intake.estilos = intake.estilos.includes(v) ? intake.estilos.filter(x => x !== v) : [...intake.estilos, v]; pintarIntake();
  });
  const nuevo = !st.perro;                        // perro sin historial en la app: preguntas completas
  $("qFrecuencia").classList.toggle("oculto", !nuevo);
  $("qEstilo").classList.toggle("oculto", !nuevo);
  const nom = $("mascota").value.trim();
  $("intakeTitulo").textContent = nom ? `Conozcamos a ${nom}` : "Conozcamos a tu perro";
}
// Hora aproximada para recoger = llegada + duración del servicio
function horaRecoger() {
  const [h, m] = st.hora.split(":").map(Number); const t = h * 60 + m + duracion();
  return hora12(String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"));
}
function enPalabras(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return [h ? `${h} hora${h > 1 ? "s" : ""}` : "", m ? `${m} minutos` : ""].filter(Boolean).join(" y ");
}
function notasConIntake() {
  const no = $("nadaEspecial").checked ? "" : $("noHacer").value.trim();
  return [
    no ? "🚫 NO hacer: " + no : "",
    !st.perro && intake.frecuencia ? "📅 Grooming: " + intake.frecuencia.toLowerCase() : "",
    !st.perro && intake.estilos.length ? "🏡 Día a día: " + intake.estilos.join(", ").toLowerCase() : "",
    $("notas").value.trim(),
  ].filter(Boolean).join("\n");
}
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

// ---------- raza y pelaje ----------
$("listaRazas").innerHTML = Object.keys(RAZAS).sort((a, b) => a.localeCompare(b, "es")).map(r => `<option value="${r}"></option>`).join("");
function pintarPelajes() {
  const cont = $("pelajes"); cont.innerHTML = "";
  for (const p of PELAJES) {
    const b = document.createElement("button"); b.type = "button";
    b.className = "pelaje" + (st.pelaje === p.id ? " on" : "");
    b.innerHTML = p.icono + `<span><b></b><small class="d"></small><small class="e"></small></span>`;
    b.querySelector("b").textContent = p.nombre;
    b.querySelector(".d").textContent = p.desc;
    b.querySelector(".e").textContent = "Ej.: " + p.ejemplos;
    b.onclick = () => { st.pelaje = p.id; pintarPelajes(); $("e1").textContent = ""; };
    cont.appendChild(b);
  }
}
$("razaBusca").addEventListener("input", () => {
  const s = sugerirPorRaza($("razaBusca").value);
  if (s) {
    st.pelaje = s.pelaje; if (!st.tamano) { st.tamano = s.tamano; st.hora = null; pintarTamanos(); }
    $("razaSugerida").textContent = `${s.raza}: pelaje ${s.pelaje.toLowerCase()}, normalmente ${s.tamano.toLowerCase()}. Puedes cambiarlo si tu perro es distinto.`;
    pintarPelajes();
  } else $("razaSugerida").textContent = "";
});

$("a1").onclick = () => {
  if (!st.servicio) return $("e1").textContent = "Escoge un servicio.";
  if (CONFIG.servicios[st.servicio].soloRecurrentes && st.recurrente !== "si")
    return $("e1").textContent = st.recurrente === "no" ? "El Grooming Creativo es solo para perros que ya tuvieron un grooming regular aquí." : "Dinos si tu perro ya tuvo un grooming regular con nosotros.";
  if (!st.tamano) return $("e1").textContent = "Escoge el tamaño de tu perro.";
  if (!st.pelaje) return $("e1").textContent = "Escoge el tipo de pelaje (o \"No estoy seguro\").";
  if (!st.perro && $("razaBusca").value.trim() && !$("raza").value) $("raza").value = $("razaBusca").value.trim();
  ir(2); pintarDias();
};

// ---------- paso 2 ----------
const duracion = () => CONFIG.servicios[st.servicio].duracion[st.tamano];

function pintarDias() {
  const cont = $("dias"); cont.innerHTML = "";
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  for (let i = 0; i <= CONFIG.diasAdelante; i++) {
    const d = new Date(hoy); d.setDate(hoy.getDate() + i);
    const iso = fechaISO(d);
    const extra = (CONFIG.diasExtra || []).includes(iso);
    if (!extra && !CONFIG.diasAbiertos.includes(d.getDay())) continue;
    if (!extra && CONFIG.reservarDesde && iso < CONFIG.reservarDesde) continue;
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
  $("e2").textContent = ""; prepararPaso3(); ir(3);
};

// ---------- paso 3 ----------
$("a3").onclick = async () => {
  const v = (id) => $(id).value.trim();
  if (!v("mascota")) return $("e3").textContent = "Escribe el nombre de tu perro.";
  if (!v("nombre")) return $("e3").textContent = "Escribe tu nombre.";
  if (soloDigitos(v("telefono")).length < 11) return $("e3").textContent = "Escribe un teléfono válido (10 dígitos).";
  if (st.perro) { const ev = estadoVacunas(st.perro, st.fecha); if (ev.vencidas.length) return $("e3").textContent = `A ${st.perro.nombre} se le vence(n) ${ev.vencidas.join(", ")} antes de la cita. Actualiza la fecha en Mi cuenta → Mis perros cuando lo vacunes.`; }
  if (!$("vacunas").checked) return $("e3").textContent = "Para atender a tu perro, necesita las vacunas al día.";
  if (!st.perro && !intake.frecuencia) return $("e3").textContent = "Dinos cada cuánto lo llevas al grooming.";
  if (!st.perro && !intake.estilos.length) return $("e3").textContent = "Dinos cómo es el día a día de tu perro.";
  if (!$("nadaEspecial").checked && !v("noHacer")) return $("e3").textContent = "Dinos qué es lo único que NO quieres que le hagamos, o marca «Nada en especial».";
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
    ["Pelaje", st.pelaje],
    ["Día", `${DIAS[f.getDay()]} ${f.getDate()} ${MESES[f.getMonth()]}`],
    ["Llegada", hora12(st.hora)],
    ["Recoger aprox.", `${horaRecoger()} (unas ${enPalabras(duracion())} después)`],
    ["Depósito", s.deposito ? `$${s.deposito}` : "No hace falta"],
  ];
  const dl = $("resumen"); dl.innerHTML = "";
  for (const [k, val] of filas) {
    const dt = document.createElement("dt"); dt.textContent = k;
    const dd = document.createElement("dd"); dd.textContent = val;
    dl.append(dt, dd);
  }
  $("depositoBox").classList.toggle("oculto", !s.deposito);
  $("athInfo").textContent = s.deposito
    ? `La cita se separa con el depósito. Envía ahora $${s.deposito} por ATH Móvil a ${CONFIG.athMovilNombre} · ${telBonito(CONFIG.athMovilTelefono)}, con el nombre de tu perro en el mensaje. Al terminar, ATH Móvil te da un número de referencia: escríbelo aquí abajo.` : "";
}
if (!CONFIG.sumupLinkDeposito) { const t = document.querySelector('[data-metodo="Tarjeta"]'); if (t) t.remove(); }
document.querySelectorAll("[data-metodo]").forEach(b => b.onclick = () => {
  st.metodo = b.dataset.metodo;
  document.querySelectorAll("[data-metodo]").forEach(x => x.classList.toggle("on", x === b));
});

crearCamara({ video: $("video"), img: $("fotoPrev"), btnAbrir: $("abrirCam"), btnTomar: $("tomarFoto"), btnRepetir: $("repetirFoto"),
  aviso: $("avisoCam"), alCapturar: (blob) => { st.foto = blob; st.fotoPath = null; if (blob) $("e4").textContent = ""; } });
$("copiarAth").onclick = async () => {
  const b = $("copiarAth");
  try { await navigator.clipboard.writeText(CONFIG.athMovilTelefono); b.textContent = "Número copiado ✓"; }
  catch { b.textContent = telBonito(CONFIG.athMovilTelefono); }
};

$("a4").onclick = async () => {
  const s = CONFIG.servicios[st.servicio];
  const ref = $("depRef").value.trim();
  if (s.deposito && ref.replace(/\s/g, "").length < 4) return $("e4").textContent = "Envía el depósito por ATH Móvil y escribe el número de referencia.";
  if (!$("acepto").checked) return $("e4").textContent = "Acepta las políticas para reservar.";
  const btn = $("a4"); btn.disabled = true; btn.textContent = st.foto ? "Subiendo foto…" : "Reservando…"; $("e4").textContent = "";
  try {
    if (st.foto && !st.fotoPath) { try { st.fotoPath = await subirFoto(st.foto); } catch { st.fotoPath = null; } }
    btn.textContent = "Reservando…";
    await crearCita({
      foto_path: st.fotoPath || null, deposito_ref: s.deposito ? ref : null,
      fecha: st.fecha, hora_inicio: st.hora, duracion_min: duracion(),
      servicio: st.servicio, tamano: st.tamano, extras: st.extras,
      mascota_nombre: $("mascota").value.trim(), raza: $("raza").value.trim(),
      dueno_nombre: $("nombre").value.trim(), telefono: $("telefono").value.trim(), email: $("email").value.trim(),
      primera_vez: $("primera").checked, vacunas_ok: true, notas: notasConIntake(),
      deposito_monto: s.deposito, deposito_metodo: s.deposito ? st.metodo : null,
      estado: s.deposito ? "pendiente_deposito" : "confirmada",
      origen: origen.origen, campana: origen.campana, anuncio: origen.anuncio,
      mascota_id: st.perro ? st.perro.id : null, pelaje: st.pelaje,
    });
    listo(s);
  } catch (e) {
    $("e4").textContent = e.message || "No se pudo reservar. Intenta otra vez.";
    if (/ocup/.test(e.message || "")) { st.hora = null; setTimeout(() => { ir(2); pintarHoras(); }, 1200); }
  } finally { btn.disabled = false; btn.textContent = "Reservar cita"; }
};

function listo(s) {
  const perro = $("mascota").value.trim();
  $("listoTexto").textContent = `¡Gracias! Separamos el espacio de ${perro} para ${pintarFechaCorta()}: déjalo a las ${hora12(st.hora)} y recógelo a las ${horaRecoger()} (unas ${enPalabras(duracion())} después). Te escribimos por WhatsApp para confirmar.`;
  const pago = $("pagoBox"); pago.innerHTML = "";
  if (s.deposito) {
    const p = document.createElement("p"); p.style.margin = "0";
    p.textContent = `Recibimos tu depósito de $${s.deposito} por ATH Móvil (referencia ${$("depRef").value.trim()}). Isabel lo verifica, te envía la cotización por WhatsApp y confirma tu cita.`;
    pago.appendChild(p);
  } else pago.classList.add("oculto");
  const msg = encodeURIComponent(`🐾 Nueva cita desde la app\nPerro: ${perro} (${$("raza").value.trim() || "sin raza"}, ${st.tamano})\nServicio: ${st.servicio}\nCuándo: ${pintarFechaCorta()} a las ${fin(hora12(st.hora))}\nRecoger: ${horaRecoger()} (unas ${enPalabras(duracion())} después)${notasConIntake() ? "\n" + notasConIntake() : ""}\nCliente: ${$("nombre").value.trim()} · ${$("telefono").value.trim()}${st.fotoPath ? "" : "\n📸 Les envío aquí una foto de mi perro para la cotización."}`);
  const wa = $("waBtn");
  if (CONFIG.whatsappNegocio) wa.href = `https://wa.me/${CONFIG.whatsappNegocio}?text=${msg}`; else wa.classList.add("oculto");
  $("invitaCuenta").classList.toggle("oculto", !!st.usuario);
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

pintarServicios(); pintarTamanos(); pintarPelajes(); ir(1); cargarCuenta().then(() => {
  if (RECUPERAR || ERROR_ENLACE) {
    history.replaceState(null, "", location.pathname);
    vista("cuenta"); pintarCuenta();
    if (st.usuario && !ERROR_ENLACE) { $("perfil").classList.add("oculto"); $("nuevaClave").classList.remove("oculto"); $("nClave").focus(); }
    else { $("eAcceso").textContent = "Ese enlace ya venció o ya se usó. Escribe tu email y toca «¿Olvidaste tu contraseña?» para pedir otro."; }
  } else if (location.hash === "#cuenta") { vista("cuenta"); pintarCuenta(); }
});
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

// ================= Cuenta y mis perros =================
function vista(n) {
  $("cuenta").classList.toggle("oculto", n !== "cuenta");
  $("reserva").classList.toggle("oculto", n !== "reserva");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => vista(b.dataset.ir));
$("btnCuenta").onclick = () => { vista("cuenta"); pintarCuenta(); };

function estadoVacunas(m, fecha) {
  const r = { vencidas: [], faltan: [] };
  for (const [k, nom] of VACUNAS) {
    if (!m[k]) r.faltan.push(nom);
    else if (m[k] < fecha) r.vencidas.push(nom);
  }
  return r;
}

async function cargarCuenta() {
  try {
    st.usuario = await usuarioActual();
    if (st.usuario) { st.perfil = await miPerfil(); st.mascotas = await misMascotas(); refrescarPerro(); }
    else { st.perfil = null; st.mascotas = []; }
  } catch { st.usuario = null; st.mascotas = []; }
  $("btnCuenta").textContent = st.usuario ? "Mi cuenta" : "Entrar";
  $("saludo").textContent = st.perfil ? `¡Hola, ${st.perfil.nombre.split(" ")[0]}! Saca tu cita en segundos` : "Grooming para perros · Saca tu cita en 2 minutos";
  pintarParaQuien(); pintarCuenta();
}

function pintarParaQuien() {
  const box = $("paraQuienBox"), cont = $("paraQuien");
  box.classList.toggle("oculto", !st.mascotas.length);
  cont.innerHTML = "";
  for (const m of [...st.mascotas, null]) {
    const b = document.createElement("button"); b.type = "button";
    b.className = "chip" + (st.perro === m && (m || st.perroOtro) ? " on" : "");
    b.textContent = m ? m.nombre : "Otro perro";
    b.onclick = () => {
      st.perro = m; st.perroOtro = !m; st.hora = null;
      if (!m) { $("mascota").value = ""; $("raza").value = ""; $("notas").value = ""; }
      if (m) { st.tamano = m.tamano; if (m.pelaje) st.pelaje = m.pelaje; $("razaBusca").value = m.raza || ""; }
      pintarPelajes();
      st.recurrente = null; pintarParaQuien(); pintarServicios(); pintarTamanos();
    };
    cont.appendChild(b);
  }
}

function prepararPaso3() {
  pintarIntake();
  const p = st.perro;
  $("camposPerro").classList.toggle("oculto", !!p);
  $("perroGuardado").classList.toggle("oculto", !p);
  if (p) {
    $("mascota").value = p.nombre; $("raza").value = p.raza || "";
    $("perroGuardado").textContent = `Cita para ${p.nombre}${p.raza ? " (" + p.raza + ")" : ""} · ${p.tamano}`;
    const alertas = (p.alertas || []).join(", ");
    $("notas").value = [alertas, p.notas].filter(Boolean).join(". ");
  }
  if (st.perfil) {
    if (!$("nombre").value) $("nombre").value = st.perfil.nombre;
    if (!$("telefono").value) $("telefono").value = telBonito(st.perfil.telefono);
    if (!$("email").value) $("email").value = st.perfil.email || "";
    $("primeraBox").classList.add("oculto"); $("primera").checked = false;
  }
  const okBox = $("vacunasOk"), manual = $("vacunasBox");
  if (p) {
    const ev = estadoVacunas(p, st.fecha);
    if (!ev.vencidas.length && !ev.faltan.length) {
      okBox.innerHTML = ""; okBox.append(Object.assign(document.createElement("strong"), { textContent: "Vacunas al día ✓ " }),
        document.createTextNode("Trae la evidencia el día de la cita."));
      okBox.classList.remove("oculto"); manual.classList.add("oculto"); $("vacunas").checked = true; return;
    }
    if (ev.vencidas.length) {
      okBox.textContent = `Ojo: ${ev.vencidas.join(", ")} vence(n) antes de la cita. Actualízalas en Mi cuenta para poder reservar.`;
      okBox.classList.remove("oculto"); manual.classList.add("oculto"); $("vacunas").checked = false; return;
    }
  }
  okBox.classList.add("oculto"); manual.classList.remove("oculto");
}

// ---- acceso ----
let modo = "entrar";
document.querySelectorAll("[data-modo]").forEach(b => b.onclick = () => {
  modo = b.dataset.modo;
  document.querySelectorAll("[data-modo]").forEach(x => x.classList.toggle("on", x === b));
  $("camposCrear").classList.toggle("oculto", modo !== "crear");
  $("aAcceso").textContent = modo === "crear" ? "Crear mi cuenta" : "Entrar";
  $("cClave").autocomplete = modo === "crear" ? "new-password" : "current-password";
  $("eAcceso").textContent = "";
});
$("aAcceso").onclick = async () => {
  const email = $("cEmail").value.trim(), clave = $("cClave").value;
  const e = $("eAcceso"); e.textContent = ""; e.classList.remove("ok-msg");
  if (!/^\S+@\S+\.\S+$/.test(email)) return e.textContent = "Escribe un email válido.";
  if (clave.length < 8) return e.textContent = "La contraseña debe tener por lo menos 8 caracteres.";
  const btn = $("aAcceso"); btn.disabled = true;
  try {
    if (modo === "crear") {
      const nombre = $("cNombre").value.trim(), telefono = $("cTelefono").value.trim();
      if (!nombre) throw new Error("Escribe tu nombre.");
      if (soloDigitos(telefono).length < 11) throw new Error("Escribe un teléfono válido (10 dígitos).");
      await registrarse({ email, clave, nombre, telefono });
    } else await entrarCliente(email, clave);
    $("cClave").value = "";
    await cargarCuenta();
    if (!st.mascotas.length) abrirFormMascota(null);
  } catch (err) { e.classList.toggle("ok-msg", /^¡Listo!/.test(err.message)); e.textContent = err.message; }
  finally { btn.disabled = false; }
};
$("mascota").addEventListener("input", pintarIntake);
$("nadaEspecial").onchange = () => { $("noHacer").disabled = $("nadaEspecial").checked; };
$("olvide").onclick = async () => {
  const email = $("cEmail").value.trim(), e = $("eAcceso");
  e.classList.remove("ok-msg");
  if (!/^\S+@\S+\.\S+$/.test(email)) { e.textContent = "Escribe tu email arriba y toca otra vez «¿Olvidaste tu contraseña?»."; $("cEmail").focus(); return; }
  const b = $("olvide"); b.disabled = true;
  try {
    await pedirCambioClave(email);
    e.classList.add("ok-msg");
    e.textContent = `Si ${email} tiene cuenta, te llegó un email para crear una contraseña nueva. Ábrelo desde este mismo teléfono.`;
  } catch (err) { e.textContent = err.message; }
  finally { b.disabled = false; }
};
$("aNueva").onclick = async () => {
  const c1 = $("nClave").value, c2 = $("nClave2").value, e = $("eNueva");
  e.classList.remove("ok-msg"); e.textContent = "";
  if (c1.length < 8) return e.textContent = "La contraseña debe tener por lo menos 8 caracteres.";
  if (c1 !== c2) return e.textContent = "Las dos contraseñas no son iguales.";
  const b = $("aNueva"); b.disabled = true;
  try {
    await cambiarClave(c1);
    $("nClave").value = $("nClave2").value = "";
    $("nuevaClave").classList.add("oculto");
    await cargarCuenta();
    $("ePerfil").classList.add("ok-msg"); $("ePerfil").textContent = "¡Listo! Tu contraseña nueva ya está guardada.";
  } catch (err) { e.textContent = err.message; }
  finally { b.disabled = false; }
};
$("crearDesdeListo").onclick = () => {
  $("cNombre").value = $("nombre").value; $("cTelefono").value = $("telefono").value; $("cEmail").value = $("email").value;
  document.querySelector('[data-modo="crear"]').click(); vista("cuenta"); pintarCuenta();
};
$("salirCuenta").onclick = async () => { await salirCliente(); st.perro = null; await cargarCuenta(); vista("reserva"); };

function pintarCuenta() {
  const dentro = !!st.usuario;
  $("acceso").classList.toggle("oculto", dentro);
  $("perfil").classList.toggle("oculto", !dentro);
  if (!dentro) return;
  if (st.perfil) { $("pNombre").value = st.perfil.nombre; $("pTelefono").value = telBonito(st.perfil.telefono); }
  const cont = $("listaMascotas"); cont.innerHTML = "";
  if (!st.mascotas.length) cont.innerHTML = `<p class="vacio">Todavía no has añadido a tu perro.</p>`;
  const hoy = fechaISO(new Date());
  for (const m of st.mascotas) {
    const b = document.createElement("button"); b.type = "button"; b.className = "card";
    b.innerHTML = `<div class="fila"><h3></h3><small class="t"></small></div><div class="vacs"></div><small class="al"></small>`;
    b.querySelector("h3").textContent = m.nombre;
    b.querySelector(".t").textContent = [m.raza, m.tamano, m.pelaje].filter(Boolean).join(" · ");
    const vacs = b.querySelector(".vacs");
    for (const [k, nom] of VACUNAS) {
      const s = document.createElement("span");
      s.className = "vac " + (!m[k] ? "falta" : m[k] < hoy ? "mal" : "ok");
      s.textContent = nom + (!m[k] ? ": falta" : m[k] < hoy ? ": vencida" : " ✓");
      vacs.appendChild(s);
    }
    b.querySelector(".al").textContent = (m.alertas || []).join(" · ");
    b.onclick = () => abrirFormMascota(m);
    cont.appendChild(b);
  }
}
$("aPerfil").onclick = async () => {
  const e = $("ePerfil"); e.textContent = ""; e.classList.remove("ok-msg");
  if (!$("pNombre").value.trim()) return e.textContent = "Escribe tu nombre.";
  if (soloDigitos($("pTelefono").value).length < 11) return e.textContent = "Escribe un teléfono válido (10 dígitos).";
  try { st.perfil = await guardarPerfil({ nombre: $("pNombre").value.trim(), telefono: $("pTelefono").value.trim(), email: st.perfil?.email }); e.style.color = "var(--ok)"; e.textContent = "Guardado."; }
  catch (err) { e.style.color = ""; e.textContent = err.message; }
};

// ---- formulario de mascota ----
const mf = { tamano: null, alertas: [], pelaje: null };
function pintarChipsMascota() {
  pintarChips($("mPelajes"), PELAJES.map(p => p.id), v => mf.pelaje === v, v => { mf.pelaje = v; pintarChipsMascota(); });
  pintarChips($("mTamanos"), TAMANOS, v => mf.tamano === v, v => { mf.tamano = v; pintarChipsMascota(); });
  pintarChips($("mAlertas"), ALERTAS, v => mf.alertas.includes(v), v => {
    mf.alertas = mf.alertas.includes(v) ? mf.alertas.filter(x => x !== v) : [...mf.alertas, v]; pintarChipsMascota();
  });
}
function abrirFormMascota(m) {
  st.editando = m;
  $("tituloMascota").textContent = m ? `Editar a ${m.nombre}` : "Nuevo perro";
  $("mNombre").value = m?.nombre || ""; $("mRaza").value = m?.raza || ""; $("mNotas").value = m?.notas || "";
  $("mVacRabia").value = m?.vac_rabia || ""; $("mVacDhpp").value = m?.vac_dhpp || "";
  $("mVacBord").value = m?.vac_bordetella || ""; $("mVacLepto").value = m?.vac_lepto || "";
  mf.tamano = m?.tamano || null; mf.alertas = [...(m?.alertas || [])]; mf.pelaje = m?.pelaje || null;
  $("borrarMascota").classList.toggle("oculto", !m); $("borrarMascota").textContent = "Quitar este perro"; delete $("borrarMascota").dataset.seguro;
  $("eMascota").textContent = ""; pintarChipsMascota();
  $("formMascota").classList.remove("oculto"); $("formMascota").scrollIntoView({ behavior: "smooth" });
}
$("nuevaMascota").onclick = () => abrirFormMascota(null);
$("mRaza").addEventListener("input", () => {
  const s = sugerirPorRaza($("mRaza").value);
  if (s) { mf.pelaje = s.pelaje; if (!mf.tamano) mf.tamano = s.tamano; pintarChipsMascota(); }
});
$("cancelarMascota").onclick = () => $("formMascota").classList.add("oculto");
$("aMascota").onclick = async () => {
  const e = $("eMascota"); e.textContent = "";
  if (!$("mNombre").value.trim()) return e.textContent = "Escribe el nombre de tu perro.";
  if (!mf.tamano) return e.textContent = "Escoge el tamaño.";
  try {
    await guardarMascota({ id: st.editando?.id, nombre: $("mNombre").value.trim(), raza: $("mRaza").value.trim(), tamano: mf.tamano, pelaje: mf.pelaje,
      vac_rabia: $("mVacRabia").value, vac_dhpp: $("mVacDhpp").value, vac_bordetella: $("mVacBord").value, vac_lepto: $("mVacLepto").value,
      alertas: mf.alertas, notas: $("mNotas").value.trim() });
    $("formMascota").classList.add("oculto");
    st.mascotas = await misMascotas(); refrescarPerro(); pintarCuenta(); pintarParaQuien();
  } catch (err) { e.textContent = err.message; }
};
$("borrarMascota").onclick = async () => {
  const b = $("borrarMascota");
  if (!b.dataset.seguro) { b.dataset.seguro = "1"; b.textContent = "Toca otra vez para quitarlo"; return; }
  try { await borrarMascota(st.editando.id); if (st.perro && st.perro.id === st.editando.id) st.perro = null;
    $("formMascota").classList.add("oculto"); st.mascotas = await misMascotas(); pintarCuenta(); pintarParaQuien(); }
  catch (err) { $("eMascota").textContent = err.message; }
};

function refrescarPerro() {
  if (st.perro) st.perro = st.mascotas.find(m => m.id === st.perro.id) || null;
  if (st.paso === 3) prepararPaso3();
}
