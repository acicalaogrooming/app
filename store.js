// Capa de datos: Supabase si está configurado; si no, modo demo en localStorage.
import { CONFIG } from "./config.js";

export const DEMO = !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY;
let sb = null;

async function cliente() {
  if (DEMO) return null;
  if (!sb) {
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  }
  return sb;
}

// ---------- modo demo ----------
const K = { citas: "acicalao_demo_citas", leads: "acicalao_demo_leads" };
function leer(k) { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } }
function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function uid() { return (crypto.randomUUID && crypto.randomUUID()) || String(Date.now() + Math.random()); }

// ---------- utilidades ----------
export function soloDigitos(tel) {
  let d = String(tel || "").replace(/\D/g, "");
  if (d.length === 10) d = "1" + d;      // números de PR/EE. UU. sin el 1
  return d;
}
export function telBonito(t) {
  const d = soloDigitos(t); const n = d.length === 11 && d[0] === "1" ? d.slice(1) : d;
  return n.length === 10 ? `(${n.slice(0,3)}) ${n.slice(3,6)}-${n.slice(6)}` : t;
}
export function aMin(hhmm) { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; }
export function aHora(min) { return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0"); }
export function hora12(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const s = h >= 12 ? "p. m." : "a. m.";
  return ((h % 12) || 12) + ":" + String(m).padStart(2, "0") + " " + s;
}
export function fechaISO(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// ---------- público (cliente) ----------
export async function horasOcupadas(fecha) {
  const c = await cliente();
  if (!c) return leer(K.citas).filter(x => x.fecha === fecha && x.estado !== "cancelada")
    .map(x => ({ hora_inicio: x.hora_inicio, duracion_min: x.duracion_min }));
  const { data, error } = await c.rpc("horas_ocupadas", { dia: fecha });
  if (error) throw error;
  return data || [];
}

// ---------- foto de la cita (privada) ----------
function uuidV4() { return crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)); }
export async function subirFoto(blob) {
  const path = uuidV4() + ".jpg";
  const c = await cliente();
  if (!c) {
    const url = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    try { localStorage.setItem("acicalao_demo_foto_" + path, url); } catch {}
    return path;
  }
  const { error } = await c.storage.from("fotos-citas").upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error("No se pudo subir la foto. Revisa tu conexión e intenta otra vez.");
  return path;
}
export async function urlFoto(path) {
  if (!path) return null;
  const c = await cliente();
  if (!c) return localStorage.getItem("acicalao_demo_foto_" + path);
  const { data } = await c.storage.from("fotos-citas").createSignedUrl(path, 3600);
  return data ? data.signedUrl : null;
}

export async function guardarLead(lead) {
  const row = { ...lead, telefono: soloDigitos(lead.telefono) };
  const c = await cliente();
  if (!c) {
    const l = leer(K.leads);
    if (!l.find(x => x.telefono === row.telefono)) l.push({ id: uid(), creado_en: new Date().toISOString(), convertido: false, ...row });
    guardar(K.leads, l);
    return;
  }
  const { error } = await c.rpc("registrar_lead", {
    p_nombre: row.nombre, p_telefono: row.telefono, p_origen: row.origen,
    p_campana: row.campana, p_anuncio: row.anuncio,
  });
  if (error) console.warn("lead", error);
}

export async function crearCita(cita) {
  const row = { ...cita, telefono: soloDigitos(cita.telefono) };
  const c = await cliente();
  if (!c) {
    const todas = leer(K.citas);
    const choca = todas.some(x => x.fecha === row.fecha && x.estado !== "cancelada" &&
      aMin(row.hora_inicio) < aMin(x.hora_inicio) + x.duracion_min &&
      aMin(x.hora_inicio) < aMin(row.hora_inicio) + row.duracion_min);
    if (choca) throw new Error("Esa hora se acaba de ocupar. Escoge otra.");
    if (!row.foto_path) throw new Error("Falta la foto de tu perro.");
    const nueva = { id: uid(), creada_en: new Date().toISOString(), ...row };
    todas.push(nueva); guardar(K.citas, todas);
    const l = leer(K.leads); l.forEach(x => { if (x.telefono === row.telefono) x.convertido = true; }); guardar(K.leads, l);
    return nueva;
  }
  const { data, error } = await c.rpc("crear_cita", { p: row });
  if (error) throw new Error(error.message.includes("ocupad") ? "Esa hora se acaba de ocupar. Escoge otra."
    : error.message.includes("Foto") ? "Falta la foto de tu perro. Tómala otra vez."
    : error.message.includes("Depósito") ? "Escribe el número de referencia de tu depósito de ATH Móvil."
    : "No se pudo guardar la cita. Intenta otra vez.");
  return data;
}

// ---------- cuentas de clientes ----------
const KD = { usuario: "acicalao_demo_usuario", clientes: "acicalao_demo_clientes", mascotas: "acicalao_demo_mascotas" };

export async function usuarioActual() {
  const c = await cliente();
  if (!c) { try { return JSON.parse(localStorage.getItem(KD.usuario) || "null"); } catch { return null; } }
  const { data } = await c.auth.getSession();
  return data.session ? { id: data.session.user.id, email: data.session.user.email } : null;
}
export async function registrarse({ email, clave, nombre, telefono }) {
  const c = await cliente();
  if (!c) {
    const u = { id: uid(), email }; localStorage.setItem(KD.usuario, JSON.stringify(u));
    await guardarPerfil({ nombre, telefono, email }); return u;
  }
  const { data, error } = await c.auth.signUp({ email, password: clave,
    options: { emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html#cuenta" } });
  if (error) throw new Error(/registered|exists/i.test(error.message) ? "Ya existe una cuenta con ese email. Entra con tu contraseña."
    : /password/i.test(error.message) ? "La contraseña debe tener por lo menos 8 caracteres." : "No se pudo crear la cuenta: " + error.message);
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
    throw new Error("Ya existe una cuenta con ese email. Entra con tu contraseña o toca «¿Olvidaste tu contraseña?».");
  if (!data.session) {
    try { localStorage.setItem("acicalao_perfil_pendiente", JSON.stringify({ nombre, telefono, email })); } catch {}
    throw new Error("¡Listo! Te enviamos un email para confirmar tu cuenta. Ábrelo, confirma y después entra aquí con tu contraseña.");
  }
  await guardarPerfil({ nombre, telefono, email });
  return { id: data.user.id, email };
}
export async function entrarCliente(email, clave) {
  const c = await cliente();
  if (!c) { const u = { id: "demo", email }; localStorage.setItem(KD.usuario, JSON.stringify(u)); return u; }
  const { data, error } = await c.auth.signInWithPassword({ email, password: clave });
  if (error) throw new Error(/confirm/i.test(error.message) ? "Primero confirma tu cuenta con el email que te enviamos." : "Email o contraseña incorrectos.");
  try {
    const pend = JSON.parse(localStorage.getItem("acicalao_perfil_pendiente") || "null");
    if (pend && pend.email === email && !(await miPerfil())) { await guardarPerfil(pend); localStorage.removeItem("acicalao_perfil_pendiente"); }
  } catch {}
  return { id: data.user.id, email: data.user.email };
}
export async function pedirCambioClave(email) {
  const c = await cliente();
  if (!c) return;
  const { error } = await c.auth.resetPasswordForEmail(email,
    { redirectTo: location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html?recuperar=1" });
  if (error) throw new Error(/rate|seconds|security/i.test(error.message)
    ? "Ya te enviamos un email hace poco. Espera un minuto y vuelve a intentarlo."
    : "No se pudo enviar el email. Intenta otra vez.");
}
export async function cambiarClave(clave) {
  const c = await cliente();
  if (!c) return;
  const { error } = await c.auth.updateUser({ password: clave });
  if (error) throw new Error(/different|same/i.test(error.message)
    ? "La contraseña nueva tiene que ser distinta a la anterior."
    : /password/i.test(error.message) ? "La contraseña debe tener por lo menos 8 caracteres."
    : "No se pudo cambiar la contraseña. Pide otro email e intenta otra vez.");
}
export async function salirCliente() {
  const c = await cliente();
  if (!c) { localStorage.removeItem(KD.usuario); return; }
  await c.auth.signOut();
}
export async function miPerfil() {
  const u = await usuarioActual(); if (!u) return null;
  const c = await cliente();
  if (!c) return leer(KD.clientes).find(x => x.id === u.id) || null;
  const { data } = await c.from("clientes").select("*").eq("id", u.id).maybeSingle();
  return data;
}
export async function guardarPerfil({ nombre, telefono, email }) {
  const u = await usuarioActual(); if (!u) throw new Error("Entra a tu cuenta primero.");
  const row = { id: u.id, nombre, telefono: soloDigitos(telefono), email: email || u.email };
  const c = await cliente();
  if (!c) { const t = leer(KD.clientes).filter(x => x.id !== u.id); t.push(row); guardar(KD.clientes, t); return row; }
  const { error } = await c.from("clientes").upsert(row);
  if (error) throw new Error("No se pudo guardar tu perfil.");
  return row;
}
export async function misMascotas() {
  const u = await usuarioActual(); if (!u) return [];
  const c = await cliente();
  if (!c) return leer(KD.mascotas).filter(m => m.cliente_id === u.id);
  const { data, error } = await c.from("mascotas").select("*").eq("cliente_id", u.id).order("creada_en");
  if (error) throw error;
  return data;
}
export async function guardarMascota(m) {
  const u = await usuarioActual(); if (!u) throw new Error("Entra a tu cuenta primero.");
  const campos = ["nombre", "raza", "tamano", "pelaje", "vac_rabia", "vac_dhpp", "vac_bordetella", "vac_lepto", "alertas", "notas"];
  const row = { cliente_id: u.id };
  for (const k of campos) row[k] = m[k] === "" ? null : m[k];
  const c = await cliente();
  if (!c) {
    const t = leer(KD.mascotas);
    if (m.id) { const i = t.findIndex(x => x.id === m.id); t[i] = { ...t[i], ...row }; }
    else t.push({ id: uid(), creada_en: new Date().toISOString(), grooming_previo: false, ...row });
    guardar(KD.mascotas, t); return;
  }
  const q = m.id ? c.from("mascotas").update(row).eq("id", m.id) : c.from("mascotas").insert(row);
  const { error } = await q;
  if (error) throw new Error("No se pudo guardar la mascota.");
}
export async function borrarMascota(id) {
  const c = await cliente();
  if (!c) { guardar(KD.mascotas, leer(KD.mascotas).filter(x => x.id !== id)); return; }
  const { error } = await c.from("mascotas").delete().eq("id", id);
  if (error) throw new Error("No se pudo quitar la mascota.");
}
export async function mascotasPorId(ids) {
  if (!ids.length) return [];
  const c = await cliente();
  if (!c) return leer(KD.mascotas).filter(m => ids.includes(m.id));
  const { data } = await c.from("mascotas").select("*").in("id", ids);
  return data || [];
}

// ---------- admin ----------
export async function esAdmin() {
  const c = await cliente();
  if (!c) return true;
  const { data } = await c.rpc("es_admin");
  return data === true;
}
export async function sesion() {
  const c = await cliente();
  if (!c) return { demo: true };
  const { data } = await c.auth.getSession();
  return data.session;
}
export async function entrar(email, clave) {
  const c = await cliente();
  const { error } = await c.auth.signInWithPassword({ email, password: clave });
  if (error) throw new Error("Email o contraseña incorrectos.");
}
export async function salir() { const c = await cliente(); if (c) await c.auth.signOut(); }

export async function listarCitas(desde, hasta) {
  const c = await cliente();
  if (!c) return leer(K.citas).filter(x => x.fecha >= desde && x.fecha <= hasta)
    .sort((a, b) => (a.fecha + a.hora_inicio).localeCompare(b.fecha + b.hora_inicio));
  const { data, error } = await c.from("citas").select("*").gte("fecha", desde).lte("fecha", hasta)
    .order("fecha").order("hora_inicio");
  if (error) throw error;
  return data;
}
export async function listarLeads(desdeISO) {
  const c = await cliente();
  if (!c) return leer(K.leads).filter(x => x.creado_en >= desdeISO);
  const { data, error } = await c.from("leads").select("*").gte("creado_en", desdeISO).order("creado_en", { ascending: false });
  if (error) throw error;
  return data;
}
export async function cambiarEstado(id, estado) {
  const c = await cliente();
  if (!c) { const t = leer(K.citas); const x = t.find(y => y.id === id); if (x) x.estado = estado; guardar(K.citas, t); return; }
  const { error } = await c.from("citas").update({ estado }).eq("id", id);
  if (error) throw error;
}
export async function alCambiarCitas(fn) {
  const c = await cliente();
  if (!c) { window.addEventListener("storage", e => { if (e.key === K.citas) fn({ demo: true }); }); return; }
  c.channel("citas").on("postgres_changes", { event: "INSERT", schema: "public", table: "citas" },
    p => fn(p.new)).subscribe();
}
export async function guardarSuscripcionPush(sub) {
  const c = await cliente();
  if (!c) return;
  const j = sub.toJSON();
  const { error } = await c.from("push_suscripciones").upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: "endpoint" });
  if (error) throw error;
}
