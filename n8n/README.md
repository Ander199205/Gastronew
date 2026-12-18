# n8n · inventario único

Regla: **un flujo = un archivo aquí**. Antes de crear un flujo nuevo, mira esta tabla: si ya hay uno que hace lo mismo, se amplía ese.
Contrato de los subflujos del portal (todos pasan por `00 Entrada`):
entrada `{accion, cliente, usuario, datos}` → salida `{ok, status, codigo, respuesta}`.
Una acción nueva = una línea en la tabla `ACCIONES` del nodo «Validar sesión» de `00 Entrada`.

## Flujos en vivo (comprobado con el conector n8n el 18-12-2026)

| ID n8n | Nombre | Activo | Copia en el repo |
|---|---|---|---|
| EQ36T3f57CNWjr61 | Portal abweb · 00 Entrada (router, sesión, ACCIONES) | sí | falta (exportar) |
| OzU8vn7uUn5XAA8H | Portal abweb · 03 Acceso (login con código) | sí | falta |
| nsGOV8Un7VStsBVr | Portal abweb · 01 Angebot | sí | falta |
| ed7G1rad2iE4jxFe | Portal abweb · 04 Admin | sí | falta |
| eXQ0gUF7al0VpzhZ | Portal abweb · 31 Extra | sí | `portal/portal-31-extra.json` |
| ql6Xe8RaEv8Tx0U2 | Portal abweb · 49 Soporte | sí | `portal/portal-49-soporte.json` |
| oE9U4U6KX30rtqnM | Portal abweb · 50 Mail & Dokument (Marke) | sí | `portal/portal-50-mail-marke.json` |
| mkA85MxgBq1113QA | abweb-contacto · v2 (formulario web) | sí | falta |
| sMEuPoXHNIH8YELV | abweb · 02 Seguimiento de contactos | sí | falta |
| FYgDVyYcrthB3aWX | abweb · 03 Vigilancia de la web | sí | falta |
| IAtccqEAMtVI1yta | Be-keen Blog | sí | falta |
| — | gastro-anfrage (antigua web de venta) | ? | `gastro/gastro-anfrage.json` |

## Existen pero el conector no los ve (abrirlos en n8n › Settings › Available in MCP)
05 Preparar Angebot, 20 Termine, Belege v1, 24 Dienstplan v4, y los demás subflujos de `ACCIONES`.
Hasta verlos no se pueden auditar ni pasar a Supabase.

## Carpetas
- `portal/`: subflujos del abWeb Portal (instalación en `portal/LEEME.md`).
- `gastro/`: formulario de la antigua web de Gastro.
