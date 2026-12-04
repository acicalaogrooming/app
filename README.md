# App de citas · Acicala'o Grooming

Es la parte del pipeline que convierte un lead en cita:

**anuncio o post → `index.html` (el cliente saca la cita) → base de datos → WhatsApp a ustedes + push en `admin.html`**

| Archivo | Para qué |
|---|---|
| `index.html` + `app.js` | Reservas para clientes: servicio, tamaño, día y hora libres, perro, vacunas, depósito |
| `admin.html` + `admin.js` | Panel para Isabel e Israel: agenda, depósitos, meta semanal, de dónde vienen las citas, notificaciones push |
| `config.js` | Horario, duraciones, depósitos y las llaves de conexión |
| `supabase/schema.sql` | Tablas, seguridad y reglas (no deja coger dos citas a la misma hora) |
| `supabase/functions/notificar-cita` | Manda el WhatsApp y el push cuando entra una cita |

Mientras `config.js` no tenga las llaves de Supabase, todo corre en **modo demo** (guarda en el navegador).

---

## 1. Base de datos (Supabase, plan gratis)
1. Crear la cuenta en supabase.com con el email del negocio. Crear un proyecto nuevo, `acicalao`, en la región US East.
2. Ir a **SQL Editor**, pegar todo `supabase/schema.sql` y darle a **Run**.
3. En **Authentication → Users → Add user**, crear las cuentas de Isabel y de Israel (email y contraseña). En **Authentication → Providers → Email**, apagar "Allow new users to sign up".
4. En **Project Settings → API**, copiar el *Project URL* y la *anon public key* a `config.js`.

## 2. Notificaciones push (app admin)
1. Correr `node herramientas/generar-vapid.mjs`.
2. Copiar la `VAPID_PUBLIC_KEY` a `config.js`. Las dos llaves van a los secretos de Supabase (paso 4).
3. **En iPhone:** abrir `admin.html` en Safari → Compartir → *Añadir a pantalla de inicio* → abrir la app desde el ícono → **Activar notificaciones**. En Android, Chrome lo permite directo.

## 3. WhatsApp Business (API de Meta)
1. En **Meta Business Suite** (cuenta de Acicalao) → **WhatsApp Manager**, añadir el número.
   - **Mismo número del celular del negocio:** usar la opción de seguir usando la app de WhatsApp Business junto con la API ("coexistencia"), si la cuenta califica.
   - **Número nuevo solo para el sistema:** es lo más fácil; ese número es el que manda los avisos al celular del negocio.
2. Crear un **System User** con permiso `whatsapp_business_messaging` y sacar un token permanente (`WA_TOKEN`). Copiar el **Phone number ID** (`WA_PHONE_NUMBER_ID`).
3. Crear y mandar a aprobar la plantilla **`cita_nueva`** (categoría *Utility*, idioma español):
   > 🐾 Nueva cita en Acicala'o: {{1}}
   > Servicio: {{2}}
   > Cuándo: {{3}}
   > Cliente: {{4}}
   > {{5}}
4. (Opcional) Plantilla **`cita_recibida`** para confirmarle al cliente:
   > Hola {{1}}, recibimos la cita de {{2}} para el {{3}}. Te escribimos para confirmar el depósito. ¡Gracias por escoger Acicala'o! 🐶

## 4. La función que avisa
```bash
supabase login
supabase link --project-ref <ID-del-proyecto>
supabase secrets set WA_TOKEN=... WA_PHONE_NUMBER_ID=... WA_AVISO_A=1787XXXXXXX,1787YYYYYYY \
  VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:tu-email \
  WEBHOOK_SECRET=<una-clave-larga-inventada>
# opcional: WA_TEMPLATE_CLIENTE=cita_recibida
supabase functions deploy notificar-cita --no-verify-jwt
```
Después, en **Database → Webhooks → Create**: tabla `citas`, evento **Insert**, tipo **Supabase Edge Function** → `notificar-cita`, y añadir el header `x-webhook-secret` con el mismo `WEBHOOK_SECRET`.

## 5. Publicar en app.acicalaogrooming.com
1. Subir esta carpeta a un repo en la cuenta de GitHub de Acicalao y activar **Settings → Pages** (branch `main`).
2. En **Custom domain**, poner `app.acicalaogrooming.com`.
3. En **Wix → Dominios → DNS**, añadir un registro **CNAME**: `app` → `<usuario>.github.io`.
4. En la web de Wix, el botón "Saca tu cita" lleva a `https://app.acicalaogrooming.com`.

## 6. Enlaces para los anuncios (así se sabe de dónde vino cada cita)
- Instagram, reel de Canela: `https://app.acicalaogrooming.com/?utm_source=instagram&utm_campaign=apertura&utm_content=reel-canela`
- Google Ads: `?utm_source=google&utm_campaign=busqueda-grooming`
- Google Business, botón de citas: `?utm_source=google-business`
- Bio de TikTok: `?utm_source=tiktok&utm_campaign=bio`

Esos datos salen en el panel admin, en "¿De dónde vienen las citas?".

## Pendiente de confirmar con Isabel
- Horario real: en `config.js` está puesto de 8:30 a. m. a 5:00 p. m., de martes a sábado.
- Duración del **Baño & Spa** y del **Creativo** por tamaño: las de Grooming Completo son las de Isabel; las otras son estimadas.
- Usuario de ATH Móvil Business y enlace de pago de SumUp para el depósito.
