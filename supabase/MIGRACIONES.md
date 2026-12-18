# Migraciones · estado y orden

Comprobado en vivo el 18-12-2026 (proyecto `abweb-gastro`, Frankfurt). **Nada de este archivo se ha ejecutado**: cada paso necesita el OK de ander.

## Estado

| Nº | Archivo | En vivo | Depende de |
|---|---|---|---|
| 1 | 20261126000001_schema | sí (como `20261126223952`) | — |
| 2 | 20261126000002_security_and_rpc | sí (como `20261126224047`) | 1 |
| 3 | 20261126000003_storage | sí (como `20261126225654`) | 1 |
| 4 | 20261127000004_team_admin_translate | sí | 1-3 |
| 5 | 20261127000005_consent_privacy_regulars | sí | 4 |
| 6 | 20261201000006_audit_hardening | sí | 5 |
| — | `20261204085258_portal_schema_v1` | sí, **no está en el repo** (esquema `portal`, 8 tablas vacías, sin políticas) | — |
| 7 | 20261202000007_handover_support | **no** | restaurants |
| 8 | 20261203000008_plan_basic_guard | **no** | 2 |
| 9 | 20261208000009_visit_feedback | **no** | visits, staff, guest_profiles |
| 10 | 20261216000010_portal_clientes | **no** | restaurants |
| 11 | 20261217000011_advanced_core | **no** | 10 |
| 12 | 20261217000012_revoke_anon_internal | **no** | 11 |
| 13 | 20261217000013_comercial | **no** | 10, 11 |

## Desfase de versiones (arreglar antes de usar `supabase db push`)
Las tres primeras se aplicaron con otra versión. Si no se corrige, la CLI intentaría aplicarlas otra vez.
Arreglo con la CLI de Supabase (solo cambia el historial, no las tablas):

```bash
supabase migration repair --status reverted 20261126223952 20261126224047 20261126225654
supabase migration repair --status applied  20261126000001 20261126000002 20261126000003
```

El esquema `portal` (portal_schema_v1) duplica lo que hacen 10, 11 y 13 con otro diseño. Está vacío. Propuesta: no usarlo y retirarlo con una migración cuando se aplique la 10 (`drop schema portal cascade`), después de confirmar que nada lo lee.

## Orden para aplicar
1. **7** y justo después redesplegar la función `staff-admin` (al revés, las altas de personal fallan).
2. **8** (bloquea pedidos en plan Basic).
3. **9** (valoraciones del Chef-Portal).
4. **12** solo después de 11. Mientras tanto, los avisos de seguridad de funciones internas siguen abiertos.
5. **10 → 11 → 12 → 13** cuando el portal pase a Supabase (ver el plan de consolidación).

Cada una se prueba antes en Postgres local: `bash supabase/tests/run-local.sh` (también lo hace la CI).
