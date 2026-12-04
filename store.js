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
    const nueva = { id: uid(), creada_en: new Date().toISOString(), ...row };
    todas.push(nueva); guardar(K.citas, todas);
    const l = leer(K.leads); l.forEach(x => { if (x.telefono === row.telefono) x.convertido = true; }); guardar(K.leads, l);
    return nueva;
  }
  const { data, error } = await c.rpc("crear_cita", { p: row });
  if (error) throw new Error(error.message.includes("ocupad") ? "Esa hora se acaba de ocupar. Escoge otra." : "No se pudo guardar la cita. Intenta otra vez.");
  return data;
}

// ---------- admin ----------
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
