-- abWeb Portal · módulo comercial (fase 1 del ciclo comercial completo)
--
-- Captación → consulta → conversación → presupuesto → aceptación → contrato → proyecto →
-- automatización → factura → cobro → seguimiento. Diseño: https://claude.ai/artifact/My7s83M5vrGTzebFdthNcm
--
-- Se apoya en las migraciones 10 y 11 (clients = EMPRESA, has_perm, audit_log, files).
-- abWeb es una empresa más (una fila de clients) y el Super Admin trabaja en ella como miembro.
--
-- Reglas:
--   * Toda fila lleva client_id y RLS por has_perm(). NO hay política de platform admin:
--     abWeb administra la plataforma pero no ve clientes, presupuestos ni facturas de otra empresa.
--   * Lo que es prueba (aceptaciones, eventos, ejecuciones, webhooks, cobros) solo se añade.
--   * Una factura emitida no se cambia: se anula con otra (Storno). El número lo pone Lexware Office
--     (o la serie propia si la empresa no usa Lexware).
--   * «Pagada» solo por aviso del proveedor de pagos, conciliación o cobro manual CON motivo.
--   * n8n y Stripe/Lexware entran con la clave service_role (funciones *_srv); nunca desde el navegador.
-- Pegarla dos veces no rompe nada. Necesita la 10 y la 11. No toca Gastro, Dienstplan ni Equipo.

-- ---------------------------------------------------------------- permisos
insert into public.permissions (key, module, description) values
  ('crm.read',         'crm',         'Expedientes, Anfragen und Gespräche sehen'),
  ('crm.write',        'crm',         'Expedientes, Notizen, Anrufe und Aufgaben bearbeiten'),
  ('angebote.read',    'angebote',    'Katalog, Angebote und Verträge sehen'),
  ('angebote.write',   'angebote',    'Katalog, Angebote und Verträge bearbeiten'),
  ('angebote.send',    'angebote',    'Angebote und Verträge an Kunden senden'),
  ('projekte.read',    'projekte',    'Projekte und Automatisierungen sehen'),
  ('projekte.write',   'projekte',    'Projekte und Automatisierungen bearbeiten'),
  ('finanzen.read',    'finanzen',    'Rechnungen, Zahlungen und Abos sehen'),
  ('finanzen.write',   'finanzen',    'Rechnungen vorbereiten, Abos ändern'),
  ('finanzen.issue',   'finanzen',    'Rechnungen ausstellen und Zahlungen von Hand buchen'),
  ('lieferanten.read', 'lieferanten', 'Lieferanten und Ausgaben sehen'),
  ('lieferanten.write','lieferanten', 'Lieferanten und Ausgaben bearbeiten')
on conflict (key) do nothing;

-- Ayudante: ¿es la persona conectada el contacto (cliente final) de este expediente?
-- (definida más abajo, tras crear las tablas)

-- ---------------------------------------------------------------- 1. empresa: datos fiscales
create table if not exists public.empresas_fiscal (
  client_id uuid primary key references public.clients (id) on delete cascade,
  razon_social text not null check (length(razon_social) between 1 and 160),
  direccion text, cp text, ciudad text, pais text not null default 'DE',
  steuernummer text, ust_idnr text,
  kleinunternehmer boolean not null default false,          -- § 19 UStG: sin IVA
  iva_defecto numeric(5,2) not null default 19 check (iva_defecto between 0 and 100),
  dias_pago int not null default 14 check (dias_pago between 0 and 120),
  iban text, bic text, banco text,
  logo_file uuid references public.files (id) on delete set null,
  facturacion text not null default 'lexware' check (facturacion in ('lexware', 'propia')),
  pie_factura text,
  updated_at timestamptz not null default now()
);

create table if not exists public.series_factura (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  prefijo text not null check (prefijo ~ '^[A-Z0-9-]{1,12}$'),
  anio int not null check (anio between 2024 and 2100),
  siguiente int not null default 1 check (siguiente >= 1),
  activa boolean not null default true,
  unique (client_id, prefijo, anio)
);

create table if not exists public.metodos_cobro (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  tipo text not null check (tipo in ('transferencia', 'stripe', 'sepa', 'efectivo', 'otro')),
  nombre text not null check (length(nombre) between 1 and 60),
  conectado boolean not null default false,                 -- true solo cuando la cuenta está enlazada de verdad
  cuenta_externa text,                                       -- p. ej. acct_… de Stripe (nunca la clave secreta)
  activo boolean not null default true
);

-- ---------------------------------------------------------------- 2. expediente
create table if not exists public.contactos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  empresa text, nombre text, email text, telefono text, direccion text, sector text,
  user_id uuid references auth.users (id) on delete set null,   -- acceso al área privada
  created_at timestamptz not null default now(),
  check (coalesce(empresa, nombre, email, telefono) is not null)
);
create unique index if not exists contactos_email_uq on public.contactos (client_id, lower(email)) where email is not null;
create index if not exists contactos_tel on public.contactos (client_id, regexp_replace(telefono, '\D', '', 'g'));
create index if not exists contactos_user on public.contactos (user_id);

create table if not exists public.expedientes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  contacto_id uuid not null references public.contactos (id) on delete restrict,
  titulo text not null check (length(titulo) between 1 and 160),
  estado text not null default 'lead' check (estado in
    ('lead', 'oportunidad', 'presupuesto_enviado', 'pendiente_aceptacion', 'activo', 'finalizado', 'recurrente', 'perdido')),
  servicio_buscado text,
  necesidad text,
  canal text,
  responsable uuid references auth.users (id) on delete set null,
  ultimo_entrante timestamptz,          -- último mensaje del cliente
  ultima_respuesta timestamptz,         -- última respuesta nuestra
  portal_client_id uuid references public.clients (id) on delete set null,  -- si el cliente pasa a usar el portal
  origen_hoja text,                     -- id de la fila importada de la hoja «Portal abweb»
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists expedientes_client_estado on public.expedientes (client_id, estado);
create index if not exists expedientes_contacto on public.expedientes (contacto_id);
create unique index if not exists expedientes_origen_uq on public.expedientes (client_id, origen_hoja) where origen_hoja is not null;

create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  etapa text not null check (etapa in ('recibido', 'conversacion', 'necesidad', 'presupuesto_creado', 'presupuesto_enviado',
    'presupuesto_aceptado', 'presupuesto_rechazado', 'contrato_generado', 'contrato_firmado', 'proyecto_creado', 'en_ejecucion',
    'entregado', 'factura_emitida', 'pago_recibido', 'pago_fallido', 'servicio_activo', 'cerrado', 'nota', 'automatizacion')),
  texto text not null default '',
  objeto text, objeto_id text,
  actor uuid default auth.uid(),
  at timestamptz not null default now()
);
create index if not exists eventos_expediente on public.eventos (expediente_id, at);

-- ---------------------------------------------------------------- 3. entrada
create table if not exists public.canales (
  client_id uuid not null references public.clients (id) on delete cascade,
  key text not null check (key in ('web', 'email', 'portal', 'manual', 'whatsapp', 'telefono', 'otro')),
  nombre text not null,
  conectado boolean not null default false,
  primary key (client_id, key)
);

create table if not exists public.entradas (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  canal text not null,
  datos jsonb not null default '{}',
  expediente_id uuid references public.expedientes (id) on delete set null,
  duplicado_posible boolean not null default false,
  externo_id text,                       -- id del email, del formulario…: evita guardar lo mismo dos veces
  recibido_at timestamptz not null default now(),
  foreign key (client_id, canal) references public.canales (client_id, key)
);
create unique index if not exists entradas_externo_uq on public.entradas (client_id, canal, externo_id) where externo_id is not null;

-- ---------------------------------------------------------------- 4. conversación
create table if not exists public.mensajes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  direccion text not null check (direccion in ('entrante', 'saliente', 'interno')),
  canal text not null default 'portal',
  asunto text, cuerpo text not null default '',
  adjuntos uuid[] not null default '{}',
  autor uuid default auth.uid(),
  externo_id text,
  at timestamptz not null default now()
);
create index if not exists mensajes_expediente on public.mensajes (expediente_id, at);

create table if not exists public.llamadas (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  direccion text not null check (direccion in ('entrante', 'saliente')),
  duracion_min int check (duracion_min between 0 and 600),
  resumen text not null default '',
  autor uuid default auth.uid(),
  at timestamptz not null default now()
);

create table if not exists public.tareas (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid references public.expedientes (id) on delete cascade,
  proyecto_id uuid,                                           -- FK abajo
  titulo text not null check (length(titulo) between 1 and 200),
  responsable uuid references auth.users (id) on delete set null,
  vence date,
  hecha boolean not null default false,
  origen text not null default 'manual' check (origen in ('manual', 'automatica')),
  created_at timestamptz not null default now()
);
create index if not exists tareas_client_vence on public.tareas (client_id, hecha, vence);

-- ---------------------------------------------------------------- 5. catálogo
create table if not exists public.impuestos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  nombre text not null,
  tipo numeric(5,2) not null check (tipo between 0 and 100),
  unique (client_id, nombre)
);

create table if not exists public.workflows (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  nombre text not null,
  n8n_workflow_id text,                 -- id real en n8n; null = no conectado
  webhook_path text,
  activo boolean not null default true
);

create table if not exists public.servicios (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  codigo text not null check (codigo ~ '^[A-Z0-9_-]{1,24}$'),
  nombre text not null check (length(nombre) between 1 and 160),
  descripcion text,
  categoria text,
  tipo_precio text not null default 'fijo' check (tipo_precio in ('fijo', 'hora', 'a_medida')),
  precio numeric(12,2) not null default 0 check (precio >= 0),         -- fijo o por hora
  alta numeric(12,2) not null default 0 check (alta >= 0),             -- coste inicial de implementación
  cuota numeric(12,2) not null default 0 check (cuota >= 0),           -- cuota recurrente
  periodicidad text check (periodicidad in ('mensual', 'anual')),
  impuesto_id uuid references public.impuestos (id) on delete set null,
  coste_proveedor numeric(12,2) not null default 0 check (coste_proveedor >= 0),
  margen_objetivo numeric(5,2),
  workflow_id uuid references public.workflows (id) on delete set null,
  plantillas_contrato uuid[] not null default '{}',
  activo boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (client_id, codigo),
  check ((cuota = 0) = (periodicidad is null))
);

create table if not exists public.servicio_opciones (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  servicio_id uuid not null references public.servicios (id) on delete cascade,
  nombre text not null,
  tipo text not null default 'caracteristica' check (tipo in ('caracteristica', 'extra')),
  precio numeric(12,2) not null default 0 check (precio >= 0),
  cuota numeric(12,2) not null default 0 check (cuota >= 0),
  activo boolean not null default true
);

-- ---------------------------------------------------------------- 6. presupuesto
create table if not exists public.presupuestos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  numero text,
  version int not null default 1,
  copia_de uuid references public.presupuestos (id) on delete set null,
  estado text not null default 'borrador' check (estado in ('borrador', 'enviado', 'aceptado', 'rechazado', 'caducado', 'sustituido')),
  valido_hasta date,
  condiciones text,
  descuento_pct numeric(5,2) not null default 0 check (descuento_pct between 0 and 100),
  neto_unico numeric(12,2) not null default 0,
  neto_recurrente_mes numeric(12,2) not null default 0,
  iva numeric(12,2) not null default 0,
  total_unico numeric(12,2) not null default 0,
  huella text,                                   -- sha256 del contenido enviado (lo que se acepta)
  pdf_file uuid references public.files (id) on delete set null,
  enviado_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists presupuestos_expediente on public.presupuestos (expediente_id);

create table if not exists public.presupuesto_lineas (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  presupuesto_id uuid not null references public.presupuestos (id) on delete cascade,
  servicio_id uuid references public.servicios (id) on delete set null,
  opcion_id uuid references public.servicio_opciones (id) on delete set null,
  concepto text not null,
  cantidad numeric(10,2) not null default 1 check (cantidad > 0),
  tipo_cobro text not null default 'unico' check (tipo_cobro in ('unico', 'mensual', 'anual')),
  precio_catalogo numeric(12,2),                 -- lo que dice el catálogo hoy
  precio numeric(12,2) not null check (precio >= 0),   -- lo que se aplica a este cliente
  descuento_pct numeric(5,2) not null default 0 check (descuento_pct between 0 and 100),
  iva_pct numeric(5,2) not null default 19 check (iva_pct between 0 and 100),
  coste numeric(12,2) not null default 0,
  importe numeric(12,2) generated always as (round(cantidad * precio * (1 - descuento_pct / 100), 2)) stored,
  orden int not null default 0
);

create table if not exists public.plan_cobros (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  presupuesto_id uuid not null references public.presupuestos (id) on delete cascade,
  concepto text not null,
  porcentaje numeric(5,2) check (porcentaje between 0 and 100),   -- del total único
  importe numeric(12,2) check (importe >= 0),                     -- o importe fijo
  momento text not null default 'aceptacion' check (momento in ('aceptacion', 'inicio', 'entrega', 'fecha')),
  fecha date,
  emitir_auto boolean not null default false,
  orden int not null default 0,
  check (porcentaje is not null or importe is not null)
);

create table if not exists public.aceptaciones (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  presupuesto_id uuid not null unique references public.presupuestos (id) on delete restrict,
  decision text not null check (decision in ('aceptado', 'rechazado')),
  user_id uuid default auth.uid(),
  nombre text, ip text, user_agent text,
  huella text not null,
  motivo text,
  at timestamptz not null default now()
);

-- ---------------------------------------------------------------- 7. contratos
create table if not exists public.plantillas_contrato (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  tipo text not null check (tipo in ('servicio', 'mantenimiento', 'hosting', 'automatizacion', 'recurrente', 'nda', 'avv', 'renovacion', 'modificacion', 'otro')),
  nombre text not null,
  version int not null default 1,
  cuerpo text not null,                          -- con {{empresa.razon_social}}, {{cliente.nombre}}, {{precio}}…
  activa boolean not null default true,
  created_at timestamptz not null default now(),
  unique (client_id, nombre, version)
);

create table if not exists public.contratos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  presupuesto_id uuid references public.presupuestos (id) on delete set null,
  plantilla_id uuid references public.plantillas_contrato (id) on delete set null,
  plantilla_version int,
  estado text not null default 'borrador' check (estado in ('borrador', 'enviado', 'firmado', 'rechazado', 'caducado', 'anulado')),
  inicio date, duracion_meses int, permanencia_meses int, renovacion text, cancelacion text,
  pdf_file uuid references public.files (id) on delete set null,
  firma_proveedor text, firma_id text,
  enviado_at timestamptz, firmado_at timestamptz,
  created_at timestamptz not null default now(),
  unique (presupuesto_id, plantilla_id)
);

-- ---------------------------------------------------------------- 8. proyectos
create table if not exists public.proyectos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  presupuesto_id uuid unique references public.presupuestos (id) on delete set null,   -- un proyecto por presupuesto
  nombre text not null,
  estado text not null default 'creado' check (estado in ('creado', 'en_ejecucion', 'entregado', 'cerrado', 'pausado')),
  responsable uuid references auth.users (id) on delete set null,
  inicio date, fin_previsto date,
  repo text, carpeta text, drive_url text,
  brief jsonb not null default '{}',              -- paquete para Claude: objetivos, funciones, límites
  created_at timestamptz not null default now()
);
alter table public.tareas drop constraint if exists tareas_proyecto_fk;
alter table public.tareas add constraint tareas_proyecto_fk foreign key (proyecto_id) references public.proyectos (id) on delete cascade;

create table if not exists public.proyecto_servicios (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  proyecto_id uuid not null references public.proyectos (id) on delete cascade,
  servicio_id uuid references public.servicios (id) on delete set null,
  linea_id uuid references public.presupuesto_lineas (id) on delete set null,
  concepto text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'en_curso', 'hecho', 'activo', 'cancelado')),
  unique (proyecto_id, linea_id)
);

create table if not exists public.proyecto_costes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  proyecto_id uuid not null references public.proyectos (id) on delete cascade,
  concepto text not null,
  importe numeric(12,2) not null check (importe >= 0),
  periodicidad text not null default 'unico' check (periodicidad in ('unico', 'mensual', 'anual')),
  proveedor_id uuid,                               -- FK abajo
  gasto_id uuid,
  fecha date not null default current_date
);

create table if not exists public.ejecuciones (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  workflow_id uuid references public.workflows (id) on delete set null,
  proyecto_id uuid references public.proyectos (id) on delete cascade,
  servicio_id uuid references public.servicios (id) on delete set null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'sin_automatizacion', 'enviada', 'correcta', 'error')),
  entrada jsonb not null default '{}',
  resultado jsonb,
  error text,
  n8n_execution_id text,
  created_at timestamptz not null default now(),
  terminado_at timestamptz
);
create index if not exists ejecuciones_estado on public.ejecuciones (client_id, estado);

-- ---------------------------------------------------------------- 9. facturas
create table if not exists public.suscripciones (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  proyecto_id uuid references public.proyectos (id) on delete set null,
  linea_id uuid unique references public.presupuesto_lineas (id) on delete set null,
  concepto text not null,
  importe numeric(12,2) not null check (importe >= 0),
  iva_pct numeric(5,2) not null default 19,
  periodicidad text not null check (periodicidad in ('mensual', 'anual')),
  estado text not null default 'activa' check (estado in ('activa', 'pausada', 'cancelada', 'impago')),
  inicio date not null default current_date,
  proximo_cobro date not null default current_date,
  fin date,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.facturas (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  expediente_id uuid not null references public.expedientes (id) on delete restrict,
  presupuesto_id uuid references public.presupuestos (id) on delete set null,
  plan_id uuid unique references public.plan_cobros (id) on delete set null,
  suscripcion_id uuid references public.suscripciones (id) on delete set null,
  periodo date,                                 -- para cuotas: el mes o año que cubre
  estado text not null default 'borrador' check (estado in ('borrador', 'por_emitir', 'emitida', 'pagada', 'vencida', 'anulada')),
  numero text,
  serie_id uuid references public.series_factura (id) on delete restrict,
  fecha date, vence date,
  neto numeric(12,2) not null default 0,
  iva numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  pagado numeric(12,2) not null default 0,
  anula_a uuid references public.facturas (id) on delete restrict,   -- Storno
  lexware_id text, lexware_estado text,
  pdf_file uuid references public.files (id) on delete set null,
  aprobada_por uuid, aprobada_at timestamptz,
  created_at timestamptz not null default now(),
  unique (suscripcion_id, periodo)
);
create unique index if not exists facturas_numero_uq on public.facturas (client_id, numero) where numero is not null;
create index if not exists facturas_estado on public.facturas (client_id, estado, vence);

create table if not exists public.factura_lineas (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  factura_id uuid not null references public.facturas (id) on delete cascade,
  concepto text not null,
  cantidad numeric(10,2) not null default 1,
  precio numeric(12,2) not null,
  iva_pct numeric(5,2) not null default 19,
  importe numeric(12,2) generated always as (round(cantidad * precio, 2)) stored
);

create table if not exists public.cobros (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  factura_id uuid not null references public.facturas (id) on delete restrict,
  importe numeric(12,2) not null check (importe <> 0),
  origen text not null check (origen in ('stripe', 'banco', 'lexware', 'manual')),
  referencia text,
  motivo text,                                   -- obligatorio si es manual
  actor uuid default auth.uid(),
  at timestamptz not null default now(),
  check (origen <> 'manual' or length(coalesce(motivo, '')) >= 5)
);

create table if not exists public.webhook_eventos (
  id bigint generated always as identity primary key,
  client_id uuid references public.clients (id) on delete cascade,
  proveedor text not null check (proveedor in ('stripe', 'lexware', 'firma', 'n8n', 'banco')),
  evento_id text not null,
  tipo text not null,
  payload jsonb not null,
  procesado boolean not null default false,
  error text,
  recibido_at timestamptz not null default now(),
  unique (proveedor, evento_id)
);

-- ---------------------------------------------------------------- 10. proveedores y gastos
create table if not exists public.proveedores (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  nombre text not null,
  servicio text, contacto text, email text, web text,
  coste numeric(12,2) not null default 0,
  periodicidad text not null default 'mensual' check (periodicidad in ('unico', 'mensual', 'anual')),
  renovacion date,
  contrato_file uuid references public.files (id) on delete set null,
  activo boolean not null default true
);

create table if not exists public.gastos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  proveedor_id uuid references public.proveedores (id) on delete set null,
  proyecto_id uuid references public.proyectos (id) on delete set null,
  concepto text not null,
  neto numeric(12,2) not null, iva numeric(12,2) not null default 0,
  fecha date not null default current_date, vence date,
  pagado boolean not null default false,
  factura_file uuid references public.files (id) on delete set null
);
alter table public.proyecto_costes drop constraint if exists proyecto_costes_prov_fk;
alter table public.proyecto_costes add constraint proyecto_costes_prov_fk foreign key (proveedor_id) references public.proveedores (id) on delete set null;
alter table public.proyecto_costes drop constraint if exists proyecto_costes_gasto_fk;
alter table public.proyecto_costes add constraint proyecto_costes_gasto_fk foreign key (gasto_id) references public.gastos (id) on delete set null;

-- ---------------------------------------------------------------- misma empresa en cada referencia
-- Una fila no puede apuntar a un expediente, presupuesto o proyecto de OTRA empresa.
create or replace function public._misma_empresa() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb := to_jsonb(new); col text; tbl text; otro uuid;
begin
  foreach col in array array['expediente_id', 'presupuesto_id', 'proyecto_id', 'factura_id', 'servicio_id', 'contacto_id', 'suscripcion_id', 'proveedor_id'] loop
    if r ? col and r ->> col is not null then
      tbl := case col when 'expediente_id' then 'expedientes' when 'presupuesto_id' then 'presupuestos'
        when 'proyecto_id' then 'proyectos' when 'factura_id' then 'facturas' when 'servicio_id' then 'servicios'
        when 'contacto_id' then 'contactos' when 'suscripcion_id' then 'suscripciones' else 'proveedores' end;
      execute format('select client_id from public.%I where id = $1', tbl) into otro using (r ->> col)::uuid;
      if otro is distinct from new.client_id then raise exception 'otra_empresa: % no es de esta empresa', col; end if;
    end if;
  end loop;
  return new;
end $$;

-- ---------------------------------------------------------------- RLS
-- Ayudante: ¿es la persona conectada el cliente final de este expediente?
create or replace function public.es_contacto_de(p_expediente uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.expedientes e join public.contactos c on c.id = e.contacto_id
                  where e.id = p_expediente and c.user_id = (select auth.uid()));
$$;

do $$
declare t text; m text; spec text[];
begin
  -- tabla : módulo
  foreach spec slice 1 in array array[
    ['empresas_fiscal', 'core'], ['series_factura', 'finanzen'], ['metodos_cobro', 'finanzen'],
    ['contactos', 'crm'], ['expedientes', 'crm'], ['eventos', 'crm'], ['canales', 'crm'], ['entradas', 'crm'],
    ['mensajes', 'crm'], ['llamadas', 'crm'], ['tareas', 'crm'],
    ['impuestos', 'angebote'], ['workflows', 'projekte'], ['servicios', 'angebote'], ['servicio_opciones', 'angebote'],
    ['presupuestos', 'angebote'], ['presupuesto_lineas', 'angebote'], ['plan_cobros', 'angebote'], ['aceptaciones', 'angebote'],
    ['plantillas_contrato', 'angebote'], ['contratos', 'angebote'],
    ['proyectos', 'projekte'], ['proyecto_servicios', 'projekte'], ['proyecto_costes', 'projekte'], ['ejecuciones', 'projekte'],
    ['suscripciones', 'finanzen'], ['facturas', 'finanzen'], ['factura_lineas', 'finanzen'], ['cobros', 'finanzen'],
    ['webhook_eventos', 'finanzen'], ['proveedores', 'lieferanten'], ['gastos', 'lieferanten']] loop
    t := spec[1]; m := spec[2];
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_write', t);
    if m = 'core' then
      execute format('create policy %I on public.%I for select to authenticated using ((select public.is_client_member(client_id)))', t || '_read', t);
      execute format('create policy %I on public.%I for all to authenticated using ((select public.has_perm(client_id, ''core.settings''))) with check ((select public.has_perm(client_id, ''core.settings'')))', t || '_write', t);
    else
      execute format('create policy %I on public.%I for select to authenticated using ((select public.has_perm(client_id, %L)))', t || '_read', t, m || '.read');
      -- Prueba y dinero: solo por funciones (security definer). Lo demás: permiso .write.
      if t not in ('eventos', 'aceptaciones', 'ejecuciones', 'webhook_eventos', 'cobros', 'facturas', 'factura_lineas', 'suscripciones', 'entradas') then
        execute format('create policy %I on public.%I for all to authenticated using ((select public.has_perm(client_id, %L))) with check ((select public.has_perm(client_id, %L)))', t || '_write', t, m || '.write', m || '.write');
      end if;
    end if;
    if t not in ('empresas_fiscal', 'canales', 'webhook_eventos') then
      execute format('drop trigger if exists %I on public.%I', t || '_misma', t);
      execute format('create trigger %I before insert or update on public.%I for each row execute function public._misma_empresa()', t || '_misma', t);
    end if;
  end loop;
end $$;

-- El cliente final ve SUS presupuestos enviados, sus facturas y sus suscripciones en su área privada.
drop policy if exists presupuestos_contacto on public.presupuestos;
create policy presupuestos_contacto on public.presupuestos for select to authenticated
  using (estado <> 'borrador' and (select public.es_contacto_de(expediente_id)));
drop policy if exists presupuesto_lineas_contacto on public.presupuesto_lineas;
create policy presupuesto_lineas_contacto on public.presupuesto_lineas for select to authenticated
  using (exists (select 1 from public.presupuestos p where p.id = presupuesto_id and p.estado <> 'borrador' and public.es_contacto_de(p.expediente_id)));
drop policy if exists facturas_contacto on public.facturas;
create policy facturas_contacto on public.facturas for select to authenticated
  using (estado in ('emitida', 'pagada', 'vencida', 'anulada') and (select public.es_contacto_de(expediente_id)));
drop policy if exists suscripciones_contacto on public.suscripciones;
create policy suscripciones_contacto on public.suscripciones for select to authenticated
  using ((select public.es_contacto_de(expediente_id)));

-- Registro de auditoría para lo sensible.
do $$ declare t text; begin
  foreach t in array array['empresas_fiscal', 'servicios', 'presupuestos', 'contratos', 'facturas', 'cobros', 'suscripciones', 'metodos_cobro'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_audit', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public._audit_row()', t || '_audit', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- reglas que no se pueden saltar
-- Lo que es prueba solo se añade.
create or replace function public._solo_anadir() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception 'solo_anadir: % no se cambia ni se borra', tg_table_name; end $$;
do $$ declare t text; begin
  foreach t in array array['eventos', 'aceptaciones', 'cobros'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_fijo', t);
    execute format('create trigger %I before update or delete on public.%I for each row execute function public._solo_anadir()', t || '_fijo', t);
  end loop;
end $$;

-- Un presupuesto enviado ya no cambia (sus líneas y su plan de cobros tampoco).
create or replace function public._presupuesto_congelado() returns trigger
language plpgsql set search_path = '' as $$
declare pid uuid; est text;
begin
  pid := case when tg_table_name = 'presupuestos' then coalesce(old.id, new.id) else coalesce((to_jsonb(new) ->> 'presupuesto_id')::uuid, (to_jsonb(old) ->> 'presupuesto_id')::uuid) end;
  if tg_table_name = 'presupuestos' then
    if tg_op = 'DELETE' and old.estado <> 'borrador' then raise exception 'congelado: presupuesto enviado'; end if;
    if tg_op = 'UPDATE' and old.estado <> 'borrador' and current_setting('abweb.flujo', true) is distinct from 'on' then
      raise exception 'congelado: presupuesto enviado (usa duplicar)'; end if;
    return coalesce(new, old);
  end if;
  select estado into est from public.presupuestos where id = pid;
  if est is not null and est <> 'borrador' then raise exception 'congelado: presupuesto enviado'; end if;
  return coalesce(new, old);
end $$;
drop trigger if exists presupuestos_congelado on public.presupuestos;
create trigger presupuestos_congelado before update or delete on public.presupuestos for each row execute function public._presupuesto_congelado();
drop trigger if exists presupuesto_lineas_congelado on public.presupuesto_lineas;
create trigger presupuesto_lineas_congelado before insert or update or delete on public.presupuesto_lineas for each row execute function public._presupuesto_congelado();
drop trigger if exists plan_cobros_congelado on public.plan_cobros;
create trigger plan_cobros_congelado before insert or update or delete on public.plan_cobros for each row execute function public._presupuesto_congelado();

-- Una factura emitida no cambia; solo su estado de cobro (pagada/vencida/anulada) y los datos de Lexware.
create or replace function public._factura_fija() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'factura_lineas' then
    if exists (select 1 from public.facturas f where f.id = coalesce(new.factura_id, old.factura_id) and f.estado not in ('borrador', 'por_emitir')) then
      raise exception 'factura_fija: factura emitida'; end if;
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' then
    if old.estado not in ('borrador', 'por_emitir') then raise exception 'factura_fija: no se borra una factura emitida'; end if;
    return old;
  end if;
  if old.estado in ('emitida', 'pagada', 'vencida', 'anulada') and (
       new.numero is distinct from old.numero or new.fecha is distinct from old.fecha or new.neto is distinct from old.neto
    or new.iva is distinct from old.iva or new.total is distinct from old.total or new.expediente_id is distinct from old.expediente_id
    or new.estado in ('borrador', 'por_emitir')) then
    raise exception 'factura_fija: factura emitida (anúlala con una rectificativa)';
  end if;
  return new;
end $$;
drop trigger if exists facturas_fija on public.facturas;
create trigger facturas_fija before update or delete on public.facturas for each row execute function public._factura_fija();
drop trigger if exists factura_lineas_fija on public.factura_lineas;
create trigger factura_lineas_fija before insert or update or delete on public.factura_lineas for each row execute function public._factura_fija();

-- ---------------------------------------------------------------- funciones del ciclo
create or replace function public._evento(p_cid uuid, p_exp uuid, p_etapa text, p_texto text, p_obj text default null, p_obj_id text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.eventos (client_id, expediente_id, etapa, texto, objeto, objeto_id) values (p_cid, p_exp, p_etapa, coalesce(p_texto, ''), p_obj, p_obj_id);
$$;

-- ¿Llama el servidor (n8n/webhooks con service_role) o un administrador de la base en el SQL Editor?
-- Ojo: dentro de una función security definer current_user es el dueño; se mira el rol de la sesión.
create or replace function public._es_servidor() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
      or coalesce(current_setting('role', true), 'none') = 'service_role'
      or (coalesce(current_setting('role', true), 'none') = 'none' and session_user = 'postgres'
          and coalesce(current_setting('request.jwt.claim.sub', true), '') = '');
$$;

create or replace function public._exige(p_cid uuid, p_perm text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  -- service_role (n8n, webhooks) pasa; una persona necesita el permiso.
  if public._es_servidor() then return; end if;
  if not public.has_perm(p_cid, p_perm) then raise exception 'sin_permiso: %', p_perm; end if;
end $$;

-- 1. Entrada de un cliente por cualquier canal. Une con el contacto existente (email o teléfono).
create or replace function public.entrada_registrar(p_cid uuid, p_canal text, p_datos jsonb, p_externo_id text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_email text := nullif(lower(trim(p_datos ->> 'email')), ''); v_tel text := nullif(regexp_replace(coalesce(p_datos ->> 'telefono', ''), '\D', '', 'g'), '');
        v_con uuid; v_exp uuid; v_dup boolean := false; v_ent uuid;
begin
  perform public._exige(p_cid, 'crm.write');
  if p_externo_id is not null then
    select expediente_id into v_exp from public.entradas where client_id = p_cid and canal = p_canal and externo_id = p_externo_id;
    if found then return v_exp; end if;      -- misma entrada otra vez: no se duplica
  end if;
  insert into public.canales (client_id, key, nombre, conectado) values (p_cid, p_canal, p_canal, p_canal in ('web', 'portal', 'manual', 'email'))
    on conflict do nothing;
  if v_email is not null then select id into v_con from public.contactos where client_id = p_cid and lower(email) = v_email; end if;
  if v_con is null and v_tel is not null and length(v_tel) >= 6 then
    select id into v_con from public.contactos where client_id = p_cid and regexp_replace(telefono, '\D', '', 'g') = v_tel limit 1;
    v_dup := v_con is not null;              -- mismo teléfono, otro email: avisar
  end if;
  if v_con is null then
    insert into public.contactos (client_id, empresa, nombre, email, telefono, direccion, sector)
    values (p_cid, p_datos ->> 'empresa', p_datos ->> 'nombre', v_email, p_datos ->> 'telefono', p_datos ->> 'direccion', p_datos ->> 'sector')
    returning id into v_con;
  end if;
  select id into v_exp from public.expedientes where contacto_id = v_con and estado not in ('finalizado', 'perdido') order by created_at desc limit 1;
  if v_exp is null then
    insert into public.expedientes (client_id, contacto_id, titulo, servicio_buscado, necesidad, canal, ultimo_entrante)
    values (p_cid, v_con, coalesce(nullif(p_datos ->> 'empresa', ''), nullif(p_datos ->> 'nombre', ''), v_email, 'Anfrage'),
            p_datos ->> 'servicio', p_datos ->> 'mensaje', p_canal, now())
    returning id into v_exp;
    perform public._evento(p_cid, v_exp, 'recibido', 'Anfrage über ' || p_canal);
  else
    update public.expedientes set ultimo_entrante = now(), updated_at = now() where id = v_exp;
  end if;
  insert into public.entradas (client_id, canal, datos, expediente_id, duplicado_posible, externo_id)
  values (p_cid, p_canal, p_datos, v_exp, v_dup, p_externo_id) returning id into v_ent;
  if coalesce(p_datos ->> 'mensaje', '') <> '' then
    insert into public.mensajes (client_id, expediente_id, direccion, canal, asunto, cuerpo, externo_id)
    values (p_cid, v_exp, 'entrante', p_canal, p_datos ->> 'asunto', p_datos ->> 'mensaje', p_externo_id);
  end if;
  return v_exp;
end $$;

-- 2. Cambiar la fase comercial (con registro).
create or replace function public.expediente_estado(p_exp uuid, p_estado text, p_texto text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_cid uuid;
begin
  select client_id into v_cid from public.expedientes where id = p_exp;
  if v_cid is null then raise exception 'no_existe'; end if;
  perform public._exige(v_cid, 'crm.write');
  update public.expedientes set estado = p_estado, updated_at = now() where id = p_exp;
  perform public._evento(v_cid, p_exp, case p_estado when 'oportunidad' then 'necesidad' when 'finalizado' then 'cerrado' when 'perdido' then 'cerrado' else 'nota' end,
                         coalesce(p_texto, 'Phase: ' || p_estado));
end $$;

-- 3. Recalcular totales del presupuesto (solo borrador).
create or replace function public.presupuesto_recalcular(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_cid uuid; v_desc numeric; u numeric; rec numeric; iv numeric;
begin
  select client_id, descuento_pct into v_cid, v_desc from public.presupuestos where id = p_id and estado = 'borrador';
  if v_cid is null then return; end if;
  perform public._exige(v_cid, 'angebote.write');
  select coalesce(sum(importe) filter (where tipo_cobro = 'unico'), 0),
         coalesce(sum(case tipo_cobro when 'mensual' then importe when 'anual' then round(importe / 12, 2) else 0 end), 0),
         coalesce(sum(round(importe * iva_pct / 100, 2)) filter (where tipo_cobro = 'unico'), 0)
    into u, rec, iv from public.presupuesto_lineas where presupuesto_id = p_id;
  u := round(u * (1 - v_desc / 100), 2); iv := round(iv * (1 - v_desc / 100), 2);
  update public.presupuestos set neto_unico = u, neto_recurrente_mes = rec, iva = iv, total_unico = u + iv where id = p_id;
end $$;

-- 4. Enviar: congela el presupuesto y guarda su huella. El PDF lo genera n8n después.
create or replace function public.presupuesto_enviar(p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare p public.presupuestos; v_h text;
begin
  select * into p from public.presupuestos where id = p_id;
  if p.id is null then raise exception 'no_existe'; end if;
  perform public._exige(p.client_id, 'angebote.send');
  if p.estado <> 'borrador' then raise exception 'estado: ya enviado'; end if;
  if not exists (select 1 from public.presupuesto_lineas where presupuesto_id = p_id) then raise exception 'vacio: sin líneas'; end if;
  perform public.presupuesto_recalcular(p_id);
  select encode(sha256(convert_to(jsonb_build_object(
           'p', (select to_jsonb(x) - 'estado' - 'huella' - 'enviado_at' - 'pdf_file' from public.presupuestos x where x.id = p_id),
           'l', (select jsonb_agg(to_jsonb(l) order by l.orden, l.id) from public.presupuesto_lineas l where l.presupuesto_id = p_id),
           'c', (select jsonb_agg(to_jsonb(c) order by c.orden, c.id) from public.plan_cobros c where c.presupuesto_id = p_id))::text, 'UTF8')), 'hex')
    into v_h;
  perform set_config('abweb.flujo', 'on', true);
  update public.presupuestos set estado = 'enviado', huella = v_h, enviado_at = now(),
         numero = coalesce(numero, 'ANG-' || to_char(now(), 'YYYY') || '-' || upper(substr(p_id::text, 1, 6)))
   where id = p_id;
  perform set_config('abweb.flujo', 'off', true);
  update public.expedientes set estado = 'pendiente_aceptacion', ultima_respuesta = now(), updated_at = now() where id = p.expediente_id;
  perform public._evento(p.client_id, p.expediente_id, 'presupuesto_enviado', 'Angebot gesendet', 'presupuesto', p_id::text);
  return v_h;
end $$;

-- 5. Duplicar (borrador nuevo; el enviado se marca sustituido si sigue abierto).
create or replace function public.presupuesto_duplicar(p_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare p public.presupuestos; v_new uuid;
begin
  select * into p from public.presupuestos where id = p_id;
  perform public._exige(p.client_id, 'angebote.write');
  insert into public.presupuestos (client_id, expediente_id, version, copia_de, valido_hasta, condiciones, descuento_pct)
  values (p.client_id, p.expediente_id, p.version + 1, p_id, p.valido_hasta, p.condiciones, p.descuento_pct) returning id into v_new;
  insert into public.presupuesto_lineas (client_id, presupuesto_id, servicio_id, opcion_id, concepto, cantidad, tipo_cobro, precio_catalogo, precio, descuento_pct, iva_pct, coste, orden)
    select client_id, v_new, servicio_id, opcion_id, concepto, cantidad, tipo_cobro, precio_catalogo, precio, descuento_pct, iva_pct, coste, orden
      from public.presupuesto_lineas where presupuesto_id = p_id;
  insert into public.plan_cobros (client_id, presupuesto_id, concepto, porcentaje, importe, momento, fecha, emitir_auto, orden)
    select client_id, v_new, concepto, porcentaje, importe, momento, fecha, emitir_auto, orden from public.plan_cobros where presupuesto_id = p_id;
  if p.estado = 'enviado' then
    perform set_config('abweb.flujo', 'on', true);
    update public.presupuestos set estado = 'sustituido' where id = p_id;
    perform set_config('abweb.flujo', 'off', true);
  end if;
  perform public.presupuesto_recalcular(v_new);
  perform public._evento(p.client_id, p.expediente_id, 'presupuesto_creado', 'Angebot v' || (p.version + 1), 'presupuesto', v_new::text);
  return v_new;
end $$;

-- 6. El cliente final acepta o rechaza en su área privada. Al aceptar se crea TODO en una sola operación:
--    proyecto, servicios, tareas iniciales, contratos en borrador, automatizaciones pendientes,
--    facturas en borrador según el plan de cobros y suscripciones de las cuotas.
create or replace function public.presupuesto_decidir(p_id uuid, p_decision text, p_huella text, p_nombre text default null,
                                                       p_ip text default null, p_ua text default null, p_motivo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare p public.presupuestos; v_proy uuid; l record; c record; v_fac uuid; v_imp numeric; v_iva numeric; v_dias int; v_sus uuid;
begin
  select * into p from public.presupuestos where id = p_id for update;
  if p.id is null then raise exception 'no_existe'; end if;
  if not public.es_contacto_de(p.expediente_id) then raise exception 'sin_permiso: solo el cliente decide'; end if;
  if p.estado <> 'enviado' then raise exception 'estado: no está pendiente'; end if;
  if p.valido_hasta is not null and p.valido_hasta < current_date then raise exception 'caducado'; end if;
  if p_huella is distinct from p.huella then raise exception 'huella: el presupuesto ha cambiado'; end if;
  if p_decision not in ('aceptado', 'rechazado') then raise exception 'decision'; end if;

  insert into public.aceptaciones (client_id, presupuesto_id, decision, nombre, ip, user_agent, huella, motivo)
  values (p.client_id, p_id, p_decision, p_nombre, p_ip, p_ua, p.huella, p_motivo);
  perform set_config('abweb.flujo', 'on', true);
  update public.presupuestos set estado = p_decision where id = p_id;
  perform set_config('abweb.flujo', 'off', true);

  if p_decision = 'rechazado' then
    update public.expedientes set estado = 'perdido', updated_at = now() where id = p.expediente_id;
    perform public._evento(p.client_id, p.expediente_id, 'presupuesto_rechazado', coalesce(p_motivo, 'Angebot abgelehnt'), 'presupuesto', p_id::text);
    return null;
  end if;

  perform public._evento(p.client_id, p.expediente_id, 'presupuesto_aceptado', 'Angebot angenommen', 'presupuesto', p_id::text);
  update public.expedientes set estado = 'activo', updated_at = now() where id = p.expediente_id;

  insert into public.proyectos (client_id, expediente_id, presupuesto_id, nombre, inicio, responsable)
  select p.client_id, p.expediente_id, p_id, e.titulo || ' · ' || coalesce(p.numero, 'Projekt'), current_date, e.responsable
    from public.expedientes e where e.id = p.expediente_id
  returning id into v_proy;
  perform public._evento(p.client_id, p.expediente_id, 'proyecto_creado', 'Projekt angelegt', 'proyecto', v_proy::text);

  for l in select pl.*, s.workflow_id, s.plantillas_contrato, w.n8n_workflow_id, w.activo as wf_activo
             from public.presupuesto_lineas pl
             left join public.servicios s on s.id = pl.servicio_id
             left join public.workflows w on w.id = s.workflow_id
            where pl.presupuesto_id = p_id order by pl.orden loop
    insert into public.proyecto_servicios (client_id, proyecto_id, servicio_id, linea_id, concepto)
    values (p.client_id, v_proy, l.servicio_id, l.id, l.concepto);
    if l.coste > 0 then
      insert into public.proyecto_costes (client_id, proyecto_id, concepto, importe, periodicidad)
      values (p.client_id, v_proy, l.concepto, round(l.coste * l.cantidad, 2), l.tipo_cobro);
    end if;
    -- Automatización propia del servicio, o «sin automatización» a la vista.
    if l.servicio_id is not null then
      insert into public.ejecuciones (client_id, workflow_id, proyecto_id, servicio_id, estado, entrada)
      values (p.client_id, l.workflow_id, v_proy, l.servicio_id,
              case when l.workflow_id is not null and l.n8n_workflow_id is not null and l.wf_activo then 'pendiente' else 'sin_automatizacion' end,
              jsonb_build_object('proyecto_id', v_proy, 'expediente_id', p.expediente_id, 'servicio_id', l.servicio_id,
                                 'linea_id', l.id, 'concepto', l.concepto, 'cantidad', l.cantidad));
    end if;
    -- Contratos que pide el servicio (borrador: ander los revisa y envía).
    if l.plantillas_contrato is not null then
      insert into public.contratos (client_id, expediente_id, presupuesto_id, plantilla_id, plantilla_version, inicio)
      select p.client_id, p.expediente_id, p_id, t.id, t.version, current_date
        from public.plantillas_contrato t where t.id = any (l.plantillas_contrato) and t.client_id = p.client_id and t.activa
      on conflict (presupuesto_id, plantilla_id) do nothing;
    end if;
    -- Cuotas → suscripción (empieza a facturar cuando se active el servicio; queda «activa» con primer cobro hoy).
    if l.tipo_cobro in ('mensual', 'anual') then
      insert into public.suscripciones (client_id, expediente_id, proyecto_id, linea_id, concepto, importe, iva_pct, periodicidad)
      values (p.client_id, p.expediente_id, v_proy, l.id, l.concepto, l.importe, l.iva_pct, l.tipo_cobro) returning id into v_sus;
    end if;
  end loop;

  insert into public.tareas (client_id, expediente_id, proyecto_id, titulo, responsable, vence, origen)
  select p.client_id, p.expediente_id, v_proy, x.t, e.responsable, current_date + x.d, 'automatica'
    from (values ('Vertrag prüfen und zur Unterschrift senden', 1), ('Kick-off mit dem Kunden planen', 3), ('Projektordner und Zugänge vorbereiten', 3)) x(t, d),
         public.expedientes e where e.id = p.expediente_id;

  -- Plan de cobros → facturas en borrador (el número lo pone Lexware al emitir).
  select dias_pago into v_dias from public.empresas_fiscal where client_id = p.client_id;
  for c in select * from public.plan_cobros where presupuesto_id = p_id order by orden loop
    v_imp := coalesce(c.importe, round(p.neto_unico * c.porcentaje / 100, 2));
    v_iva := case when p.neto_unico = 0 then 0 else round(p.iva * v_imp / p.neto_unico, 2) end;
    insert into public.facturas (client_id, expediente_id, presupuesto_id, plan_id, estado, fecha, vence, neto, iva, total)
    values (p.client_id, p.expediente_id, p_id, c.id, case when c.emitir_auto then 'por_emitir' else 'borrador' end,
            case when c.momento = 'fecha' then c.fecha when c.momento = 'aceptacion' then current_date else null end,
            null, v_imp, v_iva, v_imp + v_iva)
    returning id into v_fac;
    insert into public.factura_lineas (client_id, factura_id, concepto, cantidad, precio, iva_pct)
    values (p.client_id, v_fac, c.concepto, 1, v_imp, case when v_imp = 0 then 0 else round(v_iva / v_imp * 100, 2) end);
  end loop;
  return v_proy;
end $$;

-- 7. Aprobar la emisión (persona con finanzen.issue). Lexware la emite después vía n8n.
create or replace function public.factura_aprobar(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare f public.facturas;
begin
  select * into f from public.facturas where id = p_id for update;
  if f.id is null then raise exception 'no_existe'; end if;
  perform public._exige(f.client_id, 'finanzen.issue');
  if f.estado <> 'borrador' then raise exception 'estado: %', f.estado; end if;
  if f.total <= 0 and f.anula_a is null then raise exception 'importe: cero'; end if;
  update public.facturas set estado = 'por_emitir', aprobada_por = auth.uid(), aprobada_at = now() where id = p_id;
end $$;

-- 8. Emisión real. Modo Lexware: n8n la devuelve con número y id (service_role).
--    Modo «propia»: número siguiente de la serie, sin huecos (bloqueo de fila).
create or replace function public.factura_emitida_srv(p_id uuid, p_numero text default null, p_lexware_id text default null, p_fecha date default current_date)
returns text language plpgsql security definer set search_path = '' as $$
declare f public.facturas; s public.series_factura; v_num text; v_dias int; v_modo text;
begin
  select * into f from public.facturas where id = p_id for update;
  if f.id is null then raise exception 'no_existe'; end if;
  if f.estado <> 'por_emitir' then raise exception 'estado: %', f.estado; end if;
  select facturacion, dias_pago into v_modo, v_dias from public.empresas_fiscal where client_id = f.client_id;
  if coalesce(v_modo, 'lexware') = 'lexware' then
    perform public._exige(f.client_id, 'service_role_only');  -- solo n8n
    if p_numero is null then raise exception 'numero: Lexware no devolvió número'; end if;
    v_num := p_numero;
  else
    perform public._exige(f.client_id, 'finanzen.issue');
    select * into s from public.series_factura where client_id = f.client_id and activa and anio = extract(year from p_fecha)::int
      order by prefijo limit 1 for update;
    if s.id is null then raise exception 'serie: no hay serie para %', extract(year from p_fecha); end if;
    v_num := s.prefijo || '-' || s.anio || '-' || lpad(s.siguiente::text, 4, '0');
    update public.series_factura set siguiente = siguiente + 1 where id = s.id;
  end if;
  update public.facturas set estado = 'emitida', numero = v_num, fecha = p_fecha, vence = p_fecha + coalesce(v_dias, 14),
         lexware_id = p_lexware_id, serie_id = s.id where id = p_id;
  perform public._evento(f.client_id, f.expediente_id, 'factura_emitida', 'Rechnung ' || v_num, 'factura', p_id::text);
  return v_num;
end $$;

-- 9. Aviso del proveedor de pagos (Stripe…). Mismo aviso dos veces = nada cambia.
create or replace function public.webhook_registrar_srv(p_proveedor text, p_evento_id text, p_tipo text, p_payload jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_fac uuid; v_imp numeric; f public.facturas;
begin
  if not public._es_servidor() then
    raise exception 'sin_permiso: solo el servidor'; end if;
  insert into public.webhook_eventos (proveedor, evento_id, tipo, payload) values (p_proveedor, p_evento_id, p_tipo, p_payload)
    on conflict (proveedor, evento_id) do nothing returning id into v_id;
  if v_id is null then return false; end if;
  v_fac := nullif(p_payload ->> 'factura_id', '')::uuid;
  if v_fac is null then update public.webhook_eventos set procesado = true, error = 'sin factura_id' where id = v_id; return true; end if;
  select * into f from public.facturas where id = v_fac for update;
  update public.webhook_eventos set client_id = f.client_id where id = v_id;
  if p_tipo in ('payment_succeeded', 'invoice.paid', 'payment_intent.succeeded') then
    v_imp := coalesce((p_payload ->> 'importe')::numeric, f.total - f.pagado);
    insert into public.cobros (client_id, factura_id, importe, origen, referencia) values (f.client_id, v_fac, v_imp, p_proveedor::text, p_evento_id);
    update public.facturas set pagado = pagado + v_imp, estado = case when pagado + v_imp >= total then 'pagada' else estado end where id = v_fac;
    if f.pagado + v_imp >= f.total then perform public._evento(f.client_id, f.expediente_id, 'pago_recibido', 'Zahlung ' || f.numero, 'factura', v_fac::text); end if;
  elsif p_tipo in ('payment_failed', 'invoice.payment_failed') then
    perform public._evento(f.client_id, f.expediente_id, 'pago_fallido', 'Zahlung fehlgeschlagen ' || coalesce(f.numero, ''), 'factura', v_fac::text);
    if f.suscripcion_id is not null then update public.suscripciones set estado = 'impago' where id = f.suscripcion_id; end if;
  end if;
  update public.webhook_eventos set procesado = true where id = v_id;
  return true;
end $$;

-- 10. Cobro a mano: solo con permiso y con motivo.
create or replace function public.cobro_manual(p_factura uuid, p_importe numeric, p_motivo text)
returns void language plpgsql security definer set search_path = '' as $$
declare f public.facturas;
begin
  select * into f from public.facturas where id = p_factura for update;
  if f.id is null then raise exception 'no_existe'; end if;
  perform public._exige(f.client_id, 'finanzen.issue');
  if f.estado not in ('emitida', 'vencida') then raise exception 'estado: %', f.estado; end if;
  insert into public.cobros (client_id, factura_id, importe, origen, motivo) values (f.client_id, p_factura, p_importe, 'manual', p_motivo);
  update public.facturas set pagado = pagado + p_importe, estado = case when pagado + p_importe >= total then 'pagada' else estado end where id = p_factura;
  if f.pagado + p_importe >= f.total then perform public._evento(f.client_id, f.expediente_id, 'pago_recibido', 'Zahlung (manuell): ' || p_motivo, 'factura', p_factura::text); end if;
end $$;

-- 11. n8n informa del resultado de una automatización.
create or replace function public.ejecucion_resultado_srv(p_id uuid, p_ok boolean, p_resultado jsonb default null, p_error text default null, p_exec text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare e public.ejecuciones; v_exp uuid;
begin
  if not public._es_servidor() then
    raise exception 'sin_permiso: solo el servidor'; end if;
  update public.ejecuciones set estado = case when p_ok then 'correcta' else 'error' end, resultado = p_resultado, error = p_error,
         n8n_execution_id = coalesce(p_exec, n8n_execution_id), terminado_at = now()
   where id = p_id returning * into e;
  select expediente_id into v_exp from public.proyectos where id = e.proyecto_id;
  if v_exp is not null then
    perform public._evento(e.client_id, v_exp, 'automatizacion', case when p_ok then 'Automatisierung erledigt' else 'Automatisierung mit Fehler: ' || coalesce(p_error, '') end, 'ejecucion', p_id::text);
  end if;
end $$;

-- 12. Suscripciones: pausar, reanudar, cancelar, cambiar cuota (siempre una persona).
create or replace function public.suscripcion_cambiar(p_id uuid, p_estado text default null, p_importe numeric default null, p_periodicidad text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.suscripciones;
begin
  select * into s from public.suscripciones where id = p_id for update;
  if s.id is null then raise exception 'no_existe'; end if;
  perform public._exige(s.client_id, 'finanzen.write');
  if s.estado = 'cancelada' then raise exception 'estado: cancelada'; end if;
  update public.suscripciones set estado = coalesce(p_estado, estado), importe = coalesce(p_importe, importe),
         periodicidad = coalesce(p_periodicidad, periodicidad), fin = case when p_estado = 'cancelada' then current_date else fin end
   where id = p_id;
  perform public._evento(s.client_id, s.expediente_id, case when p_estado = 'cancelada' then 'cerrado' else 'servicio_activo' end,
                         'Abo ' || coalesce(p_estado, 'geändert'), 'suscripcion', p_id::text);
end $$;

-- 13. Cuotas del periodo: crea la factura en borrador de cada suscripción activa que toca (una por periodo).
create or replace function public.suscripciones_facturar_srv(p_hoy date default current_date)
returns int language plpgsql security definer set search_path = '' as $$
declare s record; v_fac uuid; n int := 0; v_iva numeric;
begin
  if not public._es_servidor() then
    raise exception 'sin_permiso: solo el servidor'; end if;
  for s in select * from public.suscripciones where estado = 'activa' and proximo_cobro <= p_hoy for update loop
    v_iva := round(s.importe * s.iva_pct / 100, 2);
    insert into public.facturas (client_id, expediente_id, suscripcion_id, periodo, estado, neto, iva, total)
    values (s.client_id, s.expediente_id, s.id, s.proximo_cobro, 'borrador', s.importe, v_iva, s.importe + v_iva)
    on conflict (suscripcion_id, periodo) do nothing returning id into v_fac;
    if v_fac is not null then
      insert into public.factura_lineas (client_id, factura_id, concepto, precio, iva_pct)
      values (s.client_id, v_fac, s.concepto || ' (' || to_char(s.proximo_cobro, 'MM/YYYY') || ')', s.importe, s.iva_pct);
      n := n + 1;
    end if;
    update public.suscripciones set proximo_cobro = proximo_cobro + case s.periodicidad when 'mensual' then interval '1 month' else interval '1 year' end
     where id = s.id;
  end loop;
  -- Vencidas: emitida y pasada la fecha.
  update public.facturas set estado = 'vencida' where estado = 'emitida' and vence < p_hoy;
  return n;
end $$;

-- ---------------------------------------------------------------- vistas para el panel
-- Semáforo de la bandeja: rojo = 48 h sin respuesta, naranja = 24 h, verde = respondido.
create or replace view public.v_bandeja with (security_invoker = true) as
  select e.id, e.client_id, e.titulo, e.estado, e.canal, e.servicio_buscado, e.responsable, e.ultimo_entrante, e.ultima_respuesta, e.created_at,
         c.nombre, c.email, c.telefono,
         case when e.ultimo_entrante is null or (e.ultima_respuesta is not null and e.ultima_respuesta >= e.ultimo_entrante) then 'verde'
              when e.ultimo_entrante < now() - interval '48 hours' then 'rojo'
              when e.ultimo_entrante < now() - interval '24 hours' then 'naranja' else 'verde' end as semaforo
    from public.expedientes e join public.contactos c on c.id = e.contacto_id
   where e.estado not in ('finalizado', 'perdido');

create or replace view public.v_rentabilidad with (security_invoker = true) as
  select pr.id as proyecto_id, pr.client_id, pr.nombre,
         coalesce((select sum(f.neto) from public.facturas f where f.presupuesto_id = pr.presupuesto_id and f.estado in ('emitida', 'pagada', 'vencida')), 0) as facturado,
         coalesce((select sum(co.importe) from public.cobros co join public.facturas f on f.id = co.factura_id where f.presupuesto_id = pr.presupuesto_id), 0) as cobrado,
         coalesce((select sum(pc.importe) from public.proyecto_costes pc where pc.proyecto_id = pr.id), 0) as costes
    from public.proyectos pr;

-- ---------------------------------------------------------------- permisos de ejecución
do $$ declare f text; begin
  foreach f in array array[
    'entrada_registrar(uuid, text, jsonb, text)', 'expediente_estado(uuid, text, text)', 'presupuesto_recalcular(uuid)',
    'presupuesto_enviar(uuid)', 'presupuesto_duplicar(uuid)', 'presupuesto_decidir(uuid, text, text, text, text, text, text)',
    'factura_aprobar(uuid)', 'factura_emitida_srv(uuid, text, text, date)', 'cobro_manual(uuid, numeric, text)',
    'suscripcion_cambiar(uuid, text, numeric, text)', 'es_contacto_de(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['webhook_registrar_srv(text, text, text, jsonb)', 'ejecucion_resultado_srv(uuid, boolean, jsonb, text, text)',
                           'suscripciones_facturar_srv(date)', '_evento(uuid, uuid, text, text, text, text)', '_exige(uuid, text)', '_es_servidor()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
grant select on public.v_bandeja, public.v_rentabilidad to authenticated;
revoke all on public.v_bandeja, public.v_rentabilidad from anon;
