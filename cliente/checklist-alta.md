# Checklist de alta de un restaurante (para ander)

Marca cada punto. Lo que lleva ⚠️ no se puede saltar.

## Antes de la primera visita
- [ ] Solicitud recibida (formulario n8n o teléfono). Respondido en 24 h.
- [ ] Llevar: presentación, kit del piloto, demo en el móvil (https://abwebsolutions.cloud/demo/#restaurant), un QR de prueba de Casa Lucía.
- [ ] Decir claro lo que hay hoy: **Basic** = carta por QR. **Pro** = además pedir desde la mesa, chat con traducción, pedir la cuenta, app de camarero y cocina. Reservas, conexión con la caja y Chef-Portal son **«Demnächst»**: no prometerlos ni con fecha.

## Contrato (antes de montar nada)
- [ ] ⚠️ Acuerdo por escrito firmado: plan (Basic 50 € / Pro 120 € al mes; primer año −30 %), 2 h de trabajo al mes incluidas, hora extra 40 €, forma de pago, plazo de baja.
- [ ] ⚠️ Si es mes piloto: 150 €, se devuelven si no le gusta. Tiene que estar en el acuerdo, con fecha de inicio y fin y cómo pide la devolución.
- [ ] ⚠️ **AVV** (contrato de encargo de tratamiento, Art. 28 DSGVO) firmado. El restaurante es responsable de los datos de sus clientes; abWeb los trata por encargo (Supabase, Resend, Anthropic como subencargados).
- [ ] Factura con el aviso de Kleinunternehmer (§ 19 UStG, sin IVA).

## Datos que necesito del restaurante
- [ ] Nombre, dirección, ciudad, logo (si tiene) y colores.
- [ ] Datos para el pie de la carta: razón social, titular, dirección, enlace a su Datenschutzerklärung.
- [ ] Carta completa: platos, descripciones, precios, IVA (7 % comida, 19 % bebida), **alérgenos confirmados por el dueño** ⚠️, vegetariano/vegano.
- [ ] Idiomas de la carta (de los 6: DE, EN, ES, IT, FR, TR) e idioma principal.
- [ ] Fotos (mejor propias; si son de banco de imágenes, guardar la licencia).
- [ ] Número de mesas y plazas.
- [ ] Personal: nombre, e-mail y rol (Inhaber, Leitung, Service, Küche).
- [ ] Planes cercanos (opcional) para la pantalla de la cuenta.

## Montaje en el abWeb Portal (https://portal.abwebsolutions.cloud/portal)
- [ ] Dar de alta el restaurante: nombre, slug (sin espacios, p. ej. `casalucia`), ciudad, plan, mesas, e-mail del dueño. Copiar la contraseña provisional (solo se ve una vez).
- [ ] Cargar carta, fotos, alérgenos y traducciones. Revisar en el móvil cómo se ve en cada idioma.
- [ ] Diseño: logo, colores, pie con Impressum/Datenschutz.
- [ ] Mesas y QR: comprobar que cada QR abre la mesa correcta.
- [ ] Equipo: crear los accesos (o que lo haga el dueño).
- [ ] Prueba completa con el dueño delante (en Pro: pedido → servicio → cocina → cuenta; en Basic: solo la carta).
- [ ] Imprimir y colocar los QR (soportes: https://claude.ai/artifact/S9gsnh1UtR4SawvKdewrLS ). Usar los enlaces reales del panel, no los de ejemplo.

## Entrega
- [ ] ⚠️ Pulsar **Übergeben** en el portal. Desde ese momento abWeb no ve la carta ni los datos. Para ayudar después, el dueño da acceso de 24 h en «Zugriff von abWeb».
- [ ] Dar al dueño la **Kurzanleitung** (`cliente/Kurzanleitung.md`, en alemán) y su acceso en persona (nunca la contraseña por WhatsApp).
- [ ] Explicarle: la app no cobra ni da tickets; se cobra en su caja con TSE.
- [ ] Apuntar fecha de alta, plan y fin del piloto en tu hoja de clientes.

## Después
- [ ] Llamada a la semana: dudas, cambios de carta.
- [ ] Fin del piloto: ¿sigue? Si no le gusta, devolver los 150 € como dice el acuerdo y desactivar el restaurante en el portal.
- [ ] Contar las horas de trabajo del mes (2 h incluidas, extra a 40 €).
