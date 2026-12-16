// Configuración de la app de citas de Acicala'o Grooming.
// Mientras SUPABASE_URL esté vacío, la app corre en MODO DEMO (guarda en este navegador).
export const CONFIG = {
  SUPABASE_URL: "https://uodnppohjkballueljcs.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable__4jb691u_lfQq_F_od3Gog_liS3e3I-",   // llave publicable (es pública, no es secreta)
  VAPID_PUBLIC_KEY: "BOuW_KAtLcl71r1gznb3hWMkQQpDgO5iDczBCb15ymGhbO6sTAQQtsJqIuINFJZo2xaokT4eS8B-PNaBfE8NaTc",    // llave pública para notificaciones push (ver README)

  negocio: "Acicala'o Grooming",
  whatsappNegocio: "19394963330",     // número del negocio en formato 1787XXXXXXX, para el botón "Escríbenos"
  emailContacto: "",       // email donde los clientes pueden escribir (sale en la página de políticas)
  athMovilNombre: "Acicala'o Grooming (Isabel Negrón Rosado)",  // como sale en ATH Móvil
  athMovilTelefono: "7874328509",
  sumupLinkDeposito: "",   // enlace de pago de SumUp para depósitos con tarjeta (opcional)

  // Horario: 0 = domingo ... 6 = sábado. Domingo y lunes cerrado.
  diasAbiertos: [2, 3, 4, 5, 6],
  abre: "08:30",
  cierra: "17:00",
  intervaloMin: 30,
  anticipacionHoras: 3,    // no se puede reservar con menos de estas horas de aviso
  diasAdelante: 45,        // cuántos días hacia adelante se ven en el calendario
  metaSemanal: 15,
  // Fechas de grooming en la app (dic 2026): solo estos días extra y luego desde reservarDesde
  diasExtra: ["2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05"],
  reservarDesde: "2027-01-08",

  // Duración en minutos por servicio y tamaño. Grooming Completo según Isabel.
  servicios: {
    "Baño & Spa": {
      desc: "Baño, secado, uñas, oídos, perfume y bandana",
      duracion: { "Pequeño": 60, "Mediano": 75, "Grande": 90, "Gigante": 120 },
      deposito: 20,
    },
    "Grooming Completo": {
      desc: "Todo lo del Baño & Spa + corte y estilizado según la raza",
      duracion: { "Pequeño": 90, "Mediano": 120, "Grande": 180, "Gigante": 240 },
      deposito: 20,
    },
    "Grooming Creativo": {
      desc: "Colores y diseños. Solo para perros que ya tuvieron un grooming regular aquí",
      duracion: { "Pequeño": 240, "Mediano": 300, "Grande": 360, "Gigante": 420 },
      deposito: 50,
      soloRecurrentes: true,
    },
    "Uñas y oídos": {
      desc: "$25 · también aceptamos walk-in",
      duracion: { "Pequeño": 30, "Mediano": 30, "Grande": 30, "Gigante": 30 },
      deposito: 0,
    },
  },
  extras: ["Hidratante", "Limpieza dental", "Deslanado", "Desenredado", "Vaciado de glándulas"],
};
