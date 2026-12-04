// Tipos de pelaje (categorías de grooming) con íconos y razas comunes en PR.
const cabeza = (extra, orejas) => `<svg viewBox="0 0 64 64" aria-hidden="true" width="52" height="52">${orejas}<ellipse cx="32" cy="35" rx="17" ry="16" fill="#E9D8FF" stroke="#4D337B" stroke-width="2.2"/>${extra}<circle cx="25.5" cy="32" r="2.2" fill="#241A35"/><circle cx="38.5" cy="32" r="2.2" fill="#241A35"/><ellipse cx="32" cy="40" rx="3.6" ry="2.6" fill="#241A35"/><path d="M28.5 44.5q3.5 3 7 0" fill="none" stroke="#241A35" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const orejaCaida = `<path d="M15 24q-7 4-6 17 5 3 9-2z" fill="#C9B2F0" stroke="#4D337B" stroke-width="2.2"/><path d="M49 24q7 4 6 17-5 3-9-2z" fill="#C9B2F0" stroke="#4D337B" stroke-width="2.2"/>`;
const orejaParada = `<path d="M17 26l2-16 11 10z" fill="#C9B2F0" stroke="#4D337B" stroke-width="2.2" stroke-linejoin="round"/><path d="M47 26l-2-16-11 10z" fill="#C9B2F0" stroke="#4D337B" stroke-width="2.2" stroke-linejoin="round"/>`;

export const PELAJES = [
  { id: "Corto", nombre: "Corto / liso", desc: "Pelo corto pegado al cuerpo",
    ejemplos: "Chihuahua, Pitbull, Beagle, Boxer, Salchicha, Sato",
    icono: cabeza("", orejaCaida) },
  { id: "Doble capa", nombre: "Doble capa", desc: "Bota mucho pelo, tiene sub-pelo",
    ejemplos: "Husky, Golden, Labrador, Pastor Alemán, Pomerania, Corgi",
    icono: cabeza(`<path d="M13 37q-4-6 1-11M51 37q4-6-1-11M16 46q-5 2-7-2M48 46q5 2 7-2M20 50l-2 5M44 50l2 5M32 52v5" fill="none" stroke="#4D337B" stroke-width="2.2" stroke-linecap="round"/>`, orejaParada) },
  { id: "Rizado", nombre: "Rizado", desc: "Rizos que crecen y se enredan",
    ejemplos: "Poodle, Bichón, Maltipoo, Goldendoodle, Cockapoo",
    icono: cabeza(`<g fill="#C9B2F0" stroke="#4D337B" stroke-width="2"><circle cx="22" cy="20" r="5"/><circle cx="32" cy="17" r="5.5"/><circle cx="42" cy="20" r="5"/><circle cx="13" cy="33" r="5"/><circle cx="51" cy="33" r="5"/><circle cx="14" cy="43" r="4.5"/><circle cx="50" cy="43" r="4.5"/></g>`, "") },
  { id: "Largo y sedoso", nombre: "Largo y sedoso", desc: "Pelo largo y fino, se anuda",
    ejemplos: "Shih Tzu, Maltés, Yorkie, Lhasa Apso, Cocker",
    icono: cabeza(`<path d="M24 22q8-6 16 0" fill="none" stroke="#E12E90" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="18" r="2.6" fill="#E12E90"/>`, `<path d="M16 24q-9 10-6 34 6 2 10-4l-2-30z" fill="#C9B2F0" stroke="#4D337B" stroke-width="2.2"/><path d="M48 24q9 10 6 34-6 2-10-4l2-30z" fill="#C9B2F0" stroke="#4D337B" stroke-width="2.2"/>`) },
  { id: "Duro (alambre)", nombre: "Duro / alambre", desc: "Pelo áspero, con barba y cejas",
    ejemplos: "Schnauzer, Westie, Scottie, Airedale",
    icono: cabeza(`<path d="M21 28l3-3 2 3 2-3M36 28l2-3 2 3 3-3" fill="none" stroke="#4D337B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 45l2 9 3-5 4 7 4-7 3 5 2-9" fill="#C9B2F0" stroke="#4D337B" stroke-width="2" stroke-linejoin="round"/>`, orejaParada) },
  { id: "No sé", nombre: "No estoy seguro", desc: "Isabel lo evalúa en la cita",
    ejemplos: "Mezclas o si tienes dudas",
    icono: `<svg viewBox="0 0 64 64" aria-hidden="true" width="52" height="52"><circle cx="32" cy="32" r="22" fill="#E9D8FF" stroke="#4D337B" stroke-width="2.2"/><path d="M25 26q1-8 8-8t7 7q0 5-6 7-2 1-2 5" fill="none" stroke="#4D337B" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="45" r="2.4" fill="#4D337B"/></svg>` },
];

// Razas comunes → pelaje y tamaño sugeridos.
export const RAZAS = {
  "Sato (mezcla boricua)": ["Corto", "Mediano"], "Chihuahua": ["Corto", "Pequeño"], "Chihuahua de pelo largo": ["Largo y sedoso", "Pequeño"],
  "Salchicha (Dachshund)": ["Corto", "Pequeño"], "Pug": ["Corto", "Pequeño"], "Bulldog Francés": ["Corto", "Pequeño"], "Boston Terrier": ["Corto", "Pequeño"],
  "Jack Russell": ["Corto", "Pequeño"], "Beagle": ["Corto", "Mediano"], "Pitbull": ["Corto", "Mediano"], "American Bully": ["Corto", "Mediano"],
  "Bulldog Inglés": ["Corto", "Mediano"], "Boxer": ["Corto", "Grande"], "Doberman": ["Corto", "Grande"], "Rottweiler": ["Corto", "Grande"],
  "Gran Danés": ["Corto", "Gigante"], "Mastín": ["Corto", "Gigante"],
  "Pomerania": ["Doble capa", "Pequeño"], "Pomsky": ["Doble capa", "Pequeño"], "Corgi": ["Doble capa", "Mediano"], "Shiba Inu": ["Doble capa", "Mediano"],
  "Border Collie": ["Doble capa", "Mediano"], "Pastor Australiano": ["Doble capa", "Mediano"], "Labrador": ["Doble capa", "Grande"],
  "Golden Retriever": ["Doble capa", "Grande"], "Pastor Alemán": ["Doble capa", "Grande"], "Husky Siberiano": ["Doble capa", "Grande"],
  "Akita": ["Doble capa", "Grande"], "Samoyedo": ["Doble capa", "Grande"], "Chow Chow": ["Doble capa", "Grande"],
  "Boyero de Berna": ["Doble capa", "Gigante"], "San Bernardo": ["Doble capa", "Gigante"], "Terranova": ["Doble capa", "Gigante"], "Malamute de Alaska": ["Doble capa", "Gigante"],
  "Poodle toy / mini": ["Rizado", "Pequeño"], "Bichón Frisé": ["Rizado", "Pequeño"], "Maltipoo": ["Rizado", "Pequeño"], "Yorkiepoo": ["Rizado", "Pequeño"],
  "Cockapoo": ["Rizado", "Mediano"], "Poodle estándar": ["Rizado", "Grande"], "Goldendoodle": ["Rizado", "Grande"], "Labradoodle": ["Rizado", "Grande"], "Bernedoodle": ["Rizado", "Gigante"],
  "Shih Tzu": ["Largo y sedoso", "Pequeño"], "Maltés": ["Largo y sedoso", "Pequeño"], "Yorkshire (Yorkie)": ["Largo y sedoso", "Pequeño"],
  "Lhasa Apso": ["Largo y sedoso", "Pequeño"], "Pekinés": ["Largo y sedoso", "Pequeño"], "Papillón": ["Largo y sedoso", "Pequeño"],
  "Cavalier King Charles": ["Largo y sedoso", "Pequeño"], "Cocker Spaniel": ["Largo y sedoso", "Mediano"],
  "Schnauzer miniatura": ["Duro (alambre)", "Pequeño"], "Westie": ["Duro (alambre)", "Pequeño"], "Scottish Terrier": ["Duro (alambre)", "Pequeño"],
  "Schnauzer estándar": ["Duro (alambre)", "Mediano"], "Airedale Terrier": ["Duro (alambre)", "Grande"],
};
export function sugerirPorRaza(texto) {
  const t = (texto || "").trim().toLowerCase();
  if (!t) return null;
  const k = Object.keys(RAZAS).find(r => r.toLowerCase() === t) || Object.keys(RAZAS).find(r => r.toLowerCase().startsWith(t) && t.length >= 4);
  return k ? { raza: k, pelaje: RAZAS[k][0], tamano: RAZAS[k][1] } : null;
}
