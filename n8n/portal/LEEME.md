# Flujos n8n nuevos del abWeb Portal (17-12-2026)

## Qué hay en esta carpeta
| Archivo | Flujo | Qué hace |
|---|---|---|
| portal-31-extra.json | Portal abweb · 31 Extra | Firma online del Angebot, Sicherheit (últimas entradas reales de la pestaña Accesos), AVV, Änderungswünsche y horas por cliente |
| portal-49-soporte.json | Portal abweb · 49 Soporte | El cliente da (1/24/72 h) y quita el acceso de soporte a abWeb; abWeb marca un servicio como «entregado» |
| portal-50-mail-marke.json | Portal abweb · 50 Mail & Dokument (Marke) | Emails con la marca de cada empresa (ya preparado antes) |

Probados con datos de ejemplo (lógica igual que la del portal de prueba). Se importan **apagados**.
Ya hecho: pestaña **Extra** (clave | json | actualizado) creada en la hoja «Portal abweb».

## Instalar (5 min)
1. n8n › Workflows › ⋯ › Import from file › los 3 JSON.
2. En cada nodo de Google Sheets: credencial de Google de los otros flujos. En «Enviar email»: la de Gmail. En el 50: la SMTP.
3. Copia los 3 IDs nuevos (están en la URL del flujo).
4. **00 Entrada › Validar sesión** (está en vivo, haz antes Download como copia): en la tabla `ACCIONES` añade:
```js
  'angebote.firmar':     { servicio: 'angebote', flujo: 'ID_31' },
  'sicherheit.ver':      { servicio: null, flujo: 'ID_31' },
  'sicherheit.2fa':      { servicio: null, flujo: 'ID_31' },
  'sicherheit.abmelden': { servicio: null, flujo: 'ID_31' },
  'avv.annehmen':        { servicio: null, flujo: 'ID_31' },
  'wuensche.listar':     { servicio: null, flujo: 'ID_31' },
  'wuensche.crear':      { servicio: null, flujo: 'ID_31' },
  'admin.wuensche':      { servicio: null, admin: true, flujo: 'ID_31' },
  'admin.wunsch':        { servicio: null, admin: true, flujo: 'ID_31' },
  'admin.stunden':       { servicio: null, admin: true, flujo: 'ID_31' },
  'soporte.ver':         { servicio: null, flujo: 'ID_49' },
  'soporte.dar':         { servicio: null, flujo: 'ID_49' },
  'soporte.quitar':      { servicio: null, flujo: 'ID_49' },
  'admin.entregado':     { servicio: null, admin: true, flujo: 'ID_49' },
  'marca.enviar':        { servicio: null, flujo: 'ID_50' },
```
   y justo después de `if (def.admin && !esAdmin) return mal(403, 'solo_admin');`:
```js
if (/^soporte\./.test(accion) && esAdmin) return mal(403, 'solo_cliente');   // el soporte solo lo da el cliente
```
5. Cambios de rangos 2, 3 y 4 de `../rangos/n8n-cambios-rangos.md` (mismo nodo).
6. Activa 31, 49 y 50. Prueba: en el portal, «Änderungswünsche» › nuevo wunsch → debe llegar el email a info@.

## Lo que el portal llama y n8n aún no sabe hacer (necesito ver esos flujos)
- `termine.editar`, `termine.mover` → hay que añadirlas al flujo **20 Termine**.
- `belege.listar`, `belege.subir`, `belege.config`, `belege.enviar_mes`, `belege.quitar` → 00 solo conoce las de Belege v2 (`belege.foto`…). Falta la ruta o el flujo de Belege v1.
- Para eso: en n8n, cada flujo «Portal abweb ·» › ⋯ › Settings › **Available in MCP**. Hoy solo veo 8 de unos 45.

## Todo lo que falta para ponerlo en marcha
**n8n (portal actual)**
1. Que entres a n8n en el navegador de Claude (o importes tú los 3 JSON).
2. Tu OK para tocar 00 Entrada (está en vivo).
3. Abrir los demás flujos al MCP (20 Termine, Belege, 24 Dienstplan, 07 Verwaltung…).
4. Cambiar la clave de sesión (ver `../arreglos-graves/LEEME.md`).
5. Para que yo edite n8n sin ti: una clave API de n8n (Settings › n8n API). Opcional.

**Ciclo comercial (PR 16)**
6. OK para fusionar los PR 11 → 12 → 14/15 → 16 y aplicar en Supabase las migraciones 11, 12 y 13.
7. Cuentas y claves: Lexware Office (plan con API + clave), Stripe (clave secreta + secreto del webhook), Yousign (clave API), y un SMTP para mail@portal.abwebsolutions.cloud con SPF/DKIM/DMARC.
8. Gotenberg (contenedor Docker en tu VPS de Hostinger) para los PDF de presupuestos y facturas.

**Gastro (app de restaurantes)**
9. Pegar en Supabase `hostinger-2026-12-03/20261203000008_plan_basic_guard.sql` y `arreglos-graves/supabase-cerrar-funciones.sql`; activar «Leaked password protection».
10. Secretos de las funciones de Supabase: ANTHROPIC_API_KEY (traducir chat), RESEND_API_KEY + MAIL_FROM + PUBLIC_APP_URL (emails).
11. Subir portal.zip y gastro.zip a Hostinger (ver `hostinger-2026-12-03/PUBLICAR.md`).
12. Poner el repositorio Gastronew en privado.
