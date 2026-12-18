-- abWeb Advanced · núcleo (fase 3, paso 1)
--
-- Se apoya en la migración 10: una EMPRESA es una fila de public.clients.
-- Añade, sin tocar nada de Gastro ni del portal n8n:
--   1. Sector, marca y límite de almacenamiento por empresa.
--   2. Roles y permisos por empresa (rol → lista de permisos «modulo.accion»).
--   3. Sedes (client_locations).
--   4. Registro de auditoría que no se puede editar ni borrar.
--   5. Motor de configuración: versiones (borrador → publicada → archivada), validación
--      estricta en la base de datos y vuelta atrás. Solo datos JSON: nunca se ejecuta código.
--   6. Plantillas por sector (Gastro, Eventos/Be Keen, Cleaning, Business).
--   7. Documentos propios: metadatos en Postgres + bucket privado «tenant-files»
--      (Supabase Storage, compatible con S3), con cuota por empresa.
--
-- Reglas:
--   * Todo registro de una empresa lleva client_id y RLS.
--   * Los permisos se comprueban en la base de datos (has_perm), no en la pantalla.
--   * abWeb (platform_admins) configura empresas, pero NO ve sus documentos ni su auditoría
--     de negocio por defecto (misma idea que el traspaso de la migración 7).
--   * Un permiso de un módulo no activo no sirve.
-- Pegarla dos veces no rompe nada. Necesita la migración 10.

-- ---------------------------------------------------------------- 1. empresa
alter table public.clients add column if not exists industry text not null default 'business';
alter table public.clients drop constraint if exists clients_industry_check;
alter table public.clients add constraint clients_industry_check
  check (industry in ('gastro', 'events', 'cleaning', 'business'));
alter table public.clients add column if not exists storage_limit_mb int not null default 1024;
alter table public.clients drop constraint if exists clients_storage_limit_check;
alter table public.clients add constraint clients_storage_limit_check check (storage_limit_mb between 0 and 1048576);

-- Dónde vive hoy cada módulo: 'n8n' = portal actual (Sheets), 'supabase' = núcleo nuevo.
alter table public.portal_modules add column if not exists runs_on text not null default 'supabase';
alter table public.portal_modules drop constraint if exists portal_modules_runs_on_check;
alter table public.portal_modules add constraint portal_modules_runs_on_check check (runs_on in ('n8n', 'supabase'));

insert into public.portal_modules (key, name, description, state, sort, runs_on) values
  ('dienstplan', 'Dienstplan',          'Wer arbeitet wann. Läuft im bestehenden Portal (n8n).',       'live',       80, 'n8n'),
  ('termine',    'Termine',             'Termine mit Bestätigung und Erinnerung (n8n).',               'live',       90, 'n8n'),
  ('angebote',   'Angebote',            'Angebote und Rechnungen (n8n).',                              'live',      100, 'n8n'),
  ('crm',        'Kunden (CRM)',        'Kunden, Kontakte, Notizen und Wiedervorlagen.',               'demnaechst', 110, 'supabase'),
  ('dokumente',  'Dokumente',           'Eigene Ablage für Dateien, ohne Google Drive.',               'demnaechst', 120, 'supabase'),
  ('projekte',   'Projekte & Aufgaben', 'Projekte, Aufgaben, Fristen und Zuständige.',                 'demnaechst', 130, 'supabase'),
  ('lieferanten','Lieferanten',         'Lieferanten, Preise, Verträge und Bestellungen.',             'demnaechst', 140, 'supabase'),
  ('finanzen',   'Finanzen',            'Einnahmen, Ausgaben, Budgets. Keine Steuerberatung.',         'demnaechst', 150, 'supabase'),
  ('events',     'Events',              'Hochzeiten und Feiern als komplettes Projekt.',               'demnaechst', 160, 'supabase'),
  ('berichte',   'Berichte',            'Kennzahlen und eigene Auswertungen.',                         'demnaechst', 170, 'supabase')
on conflict (key) do nothing;

-- ---------------------------------------------------------------- 2. roles y permisos
create table if not exists public.permissions (
  key text primary key check (key ~ '^[a-z]+\.[a-z_]+$'),
  module text references public.portal_modules (key) on delete cascade,  -- null = núcleo
  description text not null default ''
);
insert into public.permissions (key, module, description) values
  ('core.members',  null,        'Personen und Rollen verwalten'),
  ('core.settings', null,        'Firmendaten, Standorte und Marke ändern'),
  ('core.audit',    null,        'Protokoll lesen'),
  ('config.read',   null,        'Konfiguration lesen'),
  ('docs.read',     'dokumente', 'Dokumente sehen und herunterladen'),
  ('docs.write',    'dokumente', 'Dokumente hochladen und archivieren'),
  ('docs.delete',   'dokumente', 'Dokumente endgültig löschen')
on conflict (key) do nothing;

create table if not exists public.client_roles (
  client_id uuid not null references public.clients (id) on delete cascade,
  key text not null check (key ~ '^[a-z][a-z0-9_]{1,30}$'),
  name text not null check (length(name) between 1 and 60),
  permissions text[] not null default '{}',   -- 'docs.read', 'docs.*' o '*'
  is_system boolean not null default false,
  primary key (client_id, key)
);

create or replace function public.ensure_system_roles(cid uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.client_roles (client_id, key, name, permissions, is_system) values
    (cid, 'owner',  'Inhaber',     array['*'], true),
    (cid, 'staff',  'Mitarbeiter', array['config.read', 'docs.read'], true),
    (cid, 'viewer', 'Nur lesen',   array['config.read'], true)
  on conflict (client_id, key) do nothing;
$$;
select public.ensure_system_roles(id) from public.clients;

create or replace function public._clients_system_roles() returns trigger
language plpgsql security definer set search_path = '' as $$
begin perform public.ensure_system_roles(new.id); return new; end $$;
drop trigger if exists clients_system_roles on public.clients;
create trigger clients_system_roles after insert on public.clients
  for each row execute function public._clients_system_roles();

alter table public.client_members add column if not exists role_key text not null default 'owner';
alter table public.client_members drop constraint if exists client_members_role_fk;
alter table public.client_members add constraint client_members_role_fk
  foreign key (client_id, role_key) references public.client_roles (client_id, key) on update cascade;

-- ¿Tiene la persona conectada este permiso en esta empresa? (y el módulo está activo)
create or replace function public.has_perm(cid uuid, perm text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.client_members m
      join public.client_roles r on r.client_id = m.client_id and r.key = m.role_key
      join public.clients c on c.id = m.client_id and c.status in ('aktiv', 'angebot')
     where m.client_id = cid
       and m.user_id = (select auth.uid())
       and (perm = any (r.permissions) or '*' = any (r.permissions)
            or split_part(perm, '.', 1) || '.*' = any (r.permissions))
  ) and coalesce((
    select p.module is null
        or exists (select 1 from public.client_modules cm
                    where cm.client_id = cid and cm.module = p.module and cm.active)
      from public.permissions p where p.key = perm
  ), false);
$$;

-- ---------------------------------------------------------------- 3. sedes
create table if not exists public.client_locations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  address text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists client_locations_client on public.client_locations (client_id);

-- ---------------------------------------------------------------- 4. auditoría
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  client_id uuid references public.clients (id) on delete set null,
  actor uuid default auth.uid(),
  action text not null check (length(action) <= 80),
  entity text not null check (length(entity) <= 60),
  entity_id text,
  detail jsonb not null default '{}',
  at timestamptz not null default now()
);
create index if not exists audit_log_client_at on public.audit_log (client_id, at desc);

create or replace function public.log_event(cid uuid, p_action text, p_entity text, p_entity_id text, p_detail jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (client_id, action, entity, entity_id, detail)
  values (cid, p_action, p_entity, p_entity_id, coalesce(p_detail, '{}'));
$$;

-- Apunta cada cambio de miembros, roles, módulos y sedes.
create or replace function public._audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.audit_log (client_id, action, entity, entity_id, detail)
  values ((r ->> 'client_id')::uuid, lower(tg_op), tg_table_name,
          coalesce(r ->> 'id', r ->> 'key', r ->> 'user_id', r ->> 'module'),
          case when tg_op = 'UPDATE' then jsonb_build_object('before', to_jsonb(old), 'after', to_jsonb(new)) else r end);
  return coalesce(new, old);
end $$;
do $$ declare t text; begin
  foreach t in array array['client_members', 'client_roles', 'client_modules', 'client_locations'] loop
    execute format('drop trigger if exists %I_audit on public.%I', t, t);
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public._audit_row()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------- 5. motor de configuración
-- Valida la configuración. Devuelve la lista de errores (vacía = válida). Nunca ejecuta nada.
create or replace function public.config_errors(cfg jsonb)
returns text[] language plpgsql immutable set search_path = '' as $$
declare
  e text[] := '{}';
  k text; f jsonb; x jsonb; s jsonb; seen text[] := '{}'; stages text[];
  key_re constant text := '^[a-z][a-z0-9_]{0,40}$';
  types constant text[] := array['text','number','currency','date','select','multiselect','checkbox','file','relation','calculated'];
begin
  if cfg is null or jsonb_typeof(cfg) <> 'object' then return array['config: debe ser un objeto']; end if;
  if octet_length(cfg::text) > 262144 then e := e || 'config: más de 256 KB'; end if;
  for k in select jsonb_object_keys(cfg) loop
    if k <> all (array['fields','forms','workflows','dashboards','rules','branding','navigation','notifications']) then
      e := e || ('config: clave no permitida ' || k);
    end if;
  end loop;

  -- campos personalizados
  for f in select * from jsonb_array_elements(coalesce(cfg -> 'fields', '[]')) loop
    if coalesce(f ->> 'entity', '') !~ key_re or coalesce(f ->> 'key', '') !~ key_re then
      e := e || ('fields: entity/key no válidos ' || coalesce(f ->> 'key', '?')); continue;
    end if;
    if (f ->> 'entity') || '.' || (f ->> 'key') = any (seen) then e := e || ('fields: repetido ' || (f ->> 'key')); end if;
    seen := seen || ((f ->> 'entity') || '.' || (f ->> 'key'));
    if coalesce(f ->> 'type', '') <> all (types) then e := e || ('fields: tipo no permitido en ' || (f ->> 'key')); end if;
    if coalesce(length(f ->> 'label'), 0) not between 1 and 80 then e := e || ('fields: falta label en ' || (f ->> 'key')); end if;
    if f ->> 'type' in ('select','multiselect') and jsonb_typeof(f -> 'options') is distinct from 'array' then
      e := e || ('fields: faltan options en ' || (f ->> 'key')); end if;
    if f ->> 'type' = 'relation' and coalesce(f ->> 'target', '') !~ key_re then
      e := e || ('fields: falta target en ' || (f ->> 'key')); end if;
    if f ->> 'type' = 'calculated' then
      -- solo {op, args}: op de una lista cerrada, args = claves de campo o números. Sin texto libre.
      if jsonb_typeof(f -> 'formula') is distinct from 'object'
         or coalesce(f -> 'formula' ->> 'op', '') <> all (array['sum','sub','mul','div','min','max'])
         or jsonb_typeof(f -> 'formula' -> 'args') is distinct from 'array'
         or exists (select 1 from jsonb_array_elements(f -> 'formula' -> 'args') a
                     where not (jsonb_typeof(a) = 'number' or (jsonb_typeof(a) = 'string' and a #>> '{}' ~ key_re))) then
        e := e || ('fields: fórmula no válida en ' || (f ->> 'key'));
      end if;
    end if;
  end loop;

  -- formularios: solo campos que existen; visibilidad condicional simple
  for f in select * from jsonb_array_elements(coalesce(cfg -> 'forms', '[]')) loop
    if coalesce(f ->> 'key', '') !~ key_re or coalesce(f ->> 'entity', '') !~ key_re then e := e || 'forms: key/entity no válidos'; continue; end if;
    for x in select * from jsonb_array_elements(coalesce(f -> 'fields', '[]')) loop
      if (f ->> 'entity') || '.' || (x ->> 'field') <> all (seen) then
        e := e || ('forms: ' || (f ->> 'key') || ' usa un campo que no existe: ' || coalesce(x ->> 'field', '?')); end if;
      if x ? 'visible_if' and (jsonb_typeof(x -> 'visible_if') <> 'object' or (f ->> 'entity') || '.' || (x -> 'visible_if' ->> 'field') <> all (seen)) then
        e := e || ('forms: visible_if no válido en ' || (f ->> 'key')); end if;
    end loop;
  end loop;

  -- flujos: etapas y pasos entre etapas que existen
  for f in select * from jsonb_array_elements(coalesce(cfg -> 'workflows', '[]')) loop
    if coalesce(f ->> 'key', '') !~ key_re or coalesce(f ->> 'entity', '') !~ key_re then e := e || 'workflows: key/entity no válidos'; continue; end if;
    select coalesce(array_agg(st ->> 'key'), '{}') into stages from jsonb_array_elements(coalesce(f -> 'stages', '[]')) st;
    if cardinality(stages) = 0 then e := e || ('workflows: sin etapas en ' || (f ->> 'key')); end if;
    if exists (select 1 from unnest(stages) s2 where s2 is null or s2 !~ key_re) then e := e || ('workflows: etapa no válida en ' || (f ->> 'key')); end if;
    for s in select * from jsonb_array_elements(coalesce(f -> 'transitions', '[]')) loop
      if (s ->> 'from') <> all (stages) or (s ->> 'to') <> all (stages) then
        e := e || ('workflows: paso a una etapa que no existe en ' || (f ->> 'key')); end if;
    end loop;
  end loop;

  -- paneles
  for f in select * from jsonb_array_elements(coalesce(cfg -> 'dashboards', '[]')) loop
    for x in select * from jsonb_array_elements(coalesce(f -> 'widgets', '[]')) loop
      if coalesce(x ->> 'type', '') <> all (array['kpi','list','chart','shortcut','calendar']) then
        e := e || ('dashboards: widget no permitido ' || coalesce(x ->> 'type', '?')); end if;
    end loop;
  end loop;

  -- reglas: «si campo op valor → acción» con listas cerradas
  for f in select * from jsonb_array_elements(coalesce(cfg -> 'rules', '[]')) loop
    if coalesce(f -> 'when' ->> 'op', '') <> all (array['eq','neq','gt','lt','empty','not_empty'])
       or coalesce(f -> 'then' ->> 'action', '') <> all (array['set_stage','notify','require_field','assign_role']) then
      e := e || ('rules: regla no válida ' || coalesce(f ->> 'key', '?')); end if;
  end loop;

  -- marca
  if cfg ? 'branding' then
    if coalesce(cfg -> 'branding' ->> 'logo_url', 'https://x') !~ '^https://' then e := e || 'branding: logo_url debe ser https'; end if;
    for k in select v from jsonb_each_text(coalesce(cfg -> 'branding' -> 'colors', '{}')) t(n, v) loop
      if k !~ '^#[0-9A-Fa-f]{6}$' then e := e || ('branding: color no válido ' || k); end if;
    end loop;
  end if;
  return e;
end $$;

create table if not exists public.config_versions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  version int not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  config jsonb not null default '{}',
  note text check (length(note) <= 300),
  based_on int,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  published_by uuid,
  unique (client_id, version),
  constraint config_versions_valid check (cardinality(public.config_errors(config)) = 0)
);
create unique index if not exists config_one_published on public.config_versions (client_id) where status = 'published';
create unique index if not exists config_one_draft on public.config_versions (client_id) where status = 'draft';

-- Las versiones publicadas o archivadas no se cambian nunca (solo su estado).
create or replace function public._config_frozen() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status <> 'draft' and (new.config is distinct from old.config or new.version <> old.version or new.client_id <> old.client_id) then
    raise exception 'config_frozen' using hint = 'Una versión publicada no se cambia: crea un borrador nuevo.';
  end if;
  return new;
end $$;
drop trigger if exists config_frozen on public.config_versions;
create trigger config_frozen before update on public.config_versions for each row execute function public._config_frozen();

-- Guardar borrador (solo abWeb: Configuration Studio).
create or replace function public.config_save_draft(cid uuid, cfg jsonb, p_note text default null)
returns int language plpgsql security definer set search_path = '' as $$
declare v int; errs text[];
begin
  if not public.is_platform_admin() then raise exception 'solo_admin'; end if;
  errs := public.config_errors(cfg);
  if cardinality(errs) > 0 then raise exception 'config_no_valida: %', array_to_string(errs, '; '); end if;
  update public.config_versions set config = cfg, note = p_note where client_id = cid and status = 'draft' returning version into v;
  if v is null then
    select coalesce(max(version), 0) + 1 into v from public.config_versions where client_id = cid;
    insert into public.config_versions (client_id, version, status, config, note, based_on)
    values (cid, v, 'draft', cfg, p_note,
            (select version from public.config_versions where client_id = cid and status = 'published'));
  end if;
  perform public.log_event(cid, 'config.draft', 'config_versions', v::text, '{}');
  return v;
end $$;

-- Publicar el borrador.
create or replace function public.config_publish(cid uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  if not public.is_platform_admin() then raise exception 'solo_admin'; end if;
  select version into v from public.config_versions where client_id = cid and status = 'draft' for update;
  if v is null then raise exception 'sin_borrador'; end if;
  update public.config_versions set status = 'archived' where client_id = cid and status = 'published';
  update public.config_versions set status = 'published', published_at = now(), published_by = auth.uid()
   where client_id = cid and version = v;
  perform public.log_event(cid, 'config.publish', 'config_versions', v::text, '{}');
  return v;
end $$;

-- Volver a una versión anterior: se crea una versión NUEVA con aquella configuración (el historial no se reescribe).
create or replace function public.config_rollback(cid uuid, p_version int)
returns int language plpgsql security definer set search_path = '' as $$
declare old_cfg jsonb; v int;
begin
  if not public.is_platform_admin() then raise exception 'solo_admin'; end if;
  select config into old_cfg from public.config_versions where client_id = cid and version = p_version;
  if old_cfg is null then raise exception 'version_desconocida'; end if;
  delete from public.config_versions where client_id = cid and status = 'draft';
  select coalesce(max(version), 0) + 1 into v from public.config_versions where client_id = cid;
  update public.config_versions set status = 'archived' where client_id = cid and status = 'published';
  insert into public.config_versions (client_id, version, status, config, note, based_on, published_at, published_by)
  values (cid, v, 'published', old_cfg, 'Rollback auf Version ' || p_version, p_version, now(), auth.uid());
  perform public.log_event(cid, 'config.rollback', 'config_versions', v::text, jsonb_build_object('from', p_version));
  return v;
end $$;

-- La configuración vigente (lo que ve la pantalla).
create or replace function public.config_current(cid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select config from public.config_versions
   where client_id = cid and status = 'published'
     and (public.is_platform_admin() or public.has_perm(cid, 'config.read'));
$$;

-- ---------------------------------------------------------------- 6. plantillas por sector
create table if not exists public.industry_templates (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,30}$'),
  name text not null,
  industry text not null check (industry in ('gastro', 'events', 'cleaning', 'business')),
  modules text[] not null default '{}',
  config jsonb not null default '{}' check (cardinality(public.config_errors(config)) = 0),
  updated_at timestamptz not null default now()
);

insert into public.industry_templates (key, name, industry, modules, config) values
('gastro', 'abWeb Gastro', 'gastro', array['gastro', 'web', 'dienstplan'], '{
  "dashboards": [{"key": "home", "widgets": [{"type": "kpi", "source": "gastro.umsatz_heute"}, {"type": "list", "source": "gastro.tische_offen"}, {"type": "shortcut", "target": "gastro.speisekarte"}]}],
  "navigation": {"order": ["gastro", "dienstplan", "web"]}
}'),
('events', 'Events & Hochzeiten (Be Keen)', 'events', array['events', 'crm', 'lieferanten', 'dokumente', 'projekte', 'finanzen', 'angebote', 'termine'], '{
  "fields": [
    {"entity": "event", "key": "art", "type": "select", "label": "Art", "options": ["hochzeit", "firmenfeier", "geburtstag", "sonstiges"]},
    {"entity": "event", "key": "datum", "type": "date", "label": "Datum"},
    {"entity": "event", "key": "gaeste", "type": "number", "label": "Gäste"},
    {"entity": "event", "key": "budget", "type": "currency", "label": "Budget"},
    {"entity": "event", "key": "ausgaben", "type": "currency", "label": "Ausgaben"},
    {"entity": "event", "key": "rest_budget", "type": "calculated", "label": "Restbudget", "formula": {"op": "sub", "args": ["budget", "ausgaben"]}},
    {"entity": "event", "key": "location", "type": "relation", "label": "Location", "target": "lieferant"},
    {"entity": "event", "key": "trauung_frei", "type": "checkbox", "label": "Freie Trauung"},
    {"entity": "event", "key": "trauredner", "type": "text", "label": "Trauredner/in"},
    {"entity": "lieferant", "key": "kategorie", "type": "select", "label": "Kategorie", "options": ["location", "dj", "catering", "foto", "video", "floristik", "deko", "transport", "unterkunft"]}
  ],
  "forms": [{"key": "event_neu", "entity": "event", "fields": [{"field": "art"}, {"field": "datum"}, {"field": "gaeste"}, {"field": "budget"}, {"field": "trauung_frei"}, {"field": "trauredner", "visible_if": {"field": "trauung_frei", "equals": true}}]}],
  "workflows": [{"key": "event", "entity": "event", "stages": [{"key": "anfrage", "label": "Anfrage"}, {"key": "angebot", "label": "Angebot"}, {"key": "gebucht", "label": "Gebucht"}, {"key": "planung", "label": "Planung"}, {"key": "durchfuehrung", "label": "Durchführung"}, {"key": "abgeschlossen", "label": "Abgeschlossen"}],
    "transitions": [{"from": "anfrage", "to": "angebot"}, {"from": "angebot", "to": "gebucht"}, {"from": "gebucht", "to": "planung"}, {"from": "planung", "to": "durchfuehrung"}, {"from": "durchfuehrung", "to": "abgeschlossen"}]}],
  "rules": [{"key": "budget_warnung", "when": {"field": "rest_budget", "op": "lt", "value": 0}, "then": {"action": "notify", "role": "owner"}}],
  "dashboards": [{"key": "home", "widgets": [{"type": "calendar", "source": "events.naechste"}, {"type": "list", "source": "projekte.offene_aufgaben"}, {"type": "kpi", "source": "finanzen.offene_zahlungen"}]}]
}'),
('cleaning', 'Reinigung', 'cleaning', array['dienstplan', 'crm', 'projekte', 'dokumente'], '{
  "fields": [{"entity": "objekt", "key": "flaeche_m2", "type": "number", "label": "Fläche (m²)"}, {"entity": "objekt", "key": "intervall", "type": "select", "label": "Intervall", "options": ["taeglich", "woechentlich", "monatlich"]}],
  "dashboards": [{"key": "home", "widgets": [{"type": "list", "source": "dienstplan.heute"}, {"type": "list", "source": "projekte.offene_aufgaben"}]}]
}'),
('business', 'Business (KMU)', 'business', array['crm', 'angebote', 'dokumente', 'projekte'], '{
  "dashboards": [{"key": "home", "widgets": [{"type": "list", "source": "crm.wiedervorlagen"}, {"type": "kpi", "source": "angebote.offen"}]}]
}')
on conflict (key) do nothing;

-- Crear una empresa desde una plantilla (Configuration Studio). La plantilla es solo el punto de partida.
create or replace function public.create_client_from_template(p_name text, p_template text, p_contact_email text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t public.industry_templates; cid uuid; m text;
begin
  if not public.is_platform_admin() then raise exception 'solo_admin'; end if;
  select * into t from public.industry_templates where key = p_template;
  if t.key is null then raise exception 'plantilla_desconocida'; end if;
  insert into public.clients (name, contact_email, industry, status)
  values (p_name, p_contact_email, t.industry, 'angebot') returning id into cid;
  foreach m in array t.modules loop
    if exists (select 1 from public.portal_modules where key = m) then
      insert into public.client_modules (client_id, module) values (cid, m) on conflict do nothing;
    end if;
  end loop;
  insert into public.config_versions (client_id, version, status, config, note)
  values (cid, 1, 'draft', t.config, 'Vorlage ' || t.key);
  perform public.log_event(cid, 'client.create', 'clients', cid::text, jsonb_build_object('template', t.key));
  return cid;
end $$;

-- ---------------------------------------------------------------- 7. documentos propios
create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  bucket text not null default 'tenant-files' check (bucket = 'tenant-files'),
  path text not null unique,
  name text not null check (length(name) between 1 and 200),
  mime text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  module text references public.portal_modules (key),
  entity text check (entity ~ '^[a-z][a-z0-9_]{0,40}$'),
  entity_id text,
  category text check (length(category) <= 60),
  tags text[] not null default '{}',
  version int not null default 1,
  replaces uuid references public.files (id),
  uploaded_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint files_path_tenant check (path like client_id::text || '/%'),
  constraint files_mime check (mime in ('application/pdf', 'text/plain', 'text/csv',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    or mime like 'image/%' or mime like 'video/%')
);
create index if not exists files_client on public.files (client_id, created_at desc);
create index if not exists files_entity on public.files (client_id, entity, entity_id);
create index if not exists files_tags on public.files using gin (tags);

-- Cuota por empresa.
create or replace function public._files_quota() returns trigger
language plpgsql security definer set search_path = '' as $$
declare used bigint; lim bigint;
begin
  select coalesce(sum(size_bytes), 0) into used from public.files where client_id = new.client_id;
  select storage_limit_mb::bigint * 1048576 into lim from public.clients where id = new.client_id;
  if used + new.size_bytes > lim then raise exception 'cuota_superada'; end if;
  return new;
end $$;
drop trigger if exists files_quota on public.files;
create trigger files_quota before insert on public.files for each row execute function public._files_quota();

-- Cada descarga se apunta (la pantalla llama a esto y luego pide la URL firmada a Storage).
create or replace function public.file_access(p_file uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare f public.files;
begin
  select * into f from public.files where id = p_file;
  if f.id is null or not public.has_perm(f.client_id, 'docs.read') then raise exception 'sin_permiso'; end if;
  perform public.log_event(f.client_id, 'file.access', 'files', f.id::text, '{}');
  return f.path;
end $$;

-- Bucket privado. Ruta: <client_id>/<carpeta>/<archivo>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tenant-files', 'tenant-files', false, 104857600, array['application/pdf', 'text/plain', 'text/csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'image/*', 'video/*'])
on conflict (id) do nothing;

create or replace function public.path_client(p text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin return split_part(p, '/', 1)::uuid; exception when others then return null; end $$;

drop policy if exists tenant_files_read on storage.objects;
create policy tenant_files_read on storage.objects for select to authenticated
  using (bucket_id = 'tenant-files' and (select public.has_perm(public.path_client(name), 'docs.read')));
drop policy if exists tenant_files_insert on storage.objects;
create policy tenant_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'tenant-files' and (select public.has_perm(public.path_client(name), 'docs.write')));
drop policy if exists tenant_files_delete on storage.objects;
create policy tenant_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'tenant-files' and (select public.has_perm(public.path_client(name), 'docs.delete')));

-- ---------------------------------------------------------------- permisos de ejecución
do $$ declare fn text; begin
  foreach fn in array array[
    'public.ensure_system_roles(uuid)', 'public._clients_system_roles()', 'public._audit_row()',
    'public._files_quota()', 'public.log_event(uuid,text,text,text,jsonb)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
  end loop;
  foreach fn in array array[
    'public.has_perm(uuid,text)', 'public.config_save_draft(uuid,jsonb,text)', 'public.config_publish(uuid)',
    'public.config_rollback(uuid,int)', 'public.config_current(uuid)', 'public.create_client_from_template(text,text,text)',
    'public.file_access(uuid)', 'public.path_client(text)', 'public.config_errors(jsonb)'] loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end $$;

-- ---------------------------------------------------------------- RLS
alter table public.permissions enable row level security;
alter table public.client_roles enable row level security;
alter table public.client_locations enable row level security;
alter table public.audit_log enable row level security;
alter table public.config_versions enable row level security;
alter table public.industry_templates enable row level security;
alter table public.files enable row level security;

drop policy if exists permissions_read on public.permissions;
create policy permissions_read on public.permissions for select to authenticated using (true);

drop policy if exists client_roles_admin on public.client_roles;
create policy client_roles_admin on public.client_roles for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
drop policy if exists client_roles_member_read on public.client_roles;
create policy client_roles_member_read on public.client_roles for select to authenticated
  using ((select public.is_client_member(client_id)));
drop policy if exists client_roles_manage on public.client_roles;
create policy client_roles_manage on public.client_roles for all to authenticated
  using ((select public.has_perm(client_id, 'core.members')) and not is_system)
  with check ((select public.has_perm(client_id, 'core.members')) and not is_system);

drop policy if exists client_members_manage on public.client_members;
create policy client_members_manage on public.client_members for all to authenticated
  using ((select public.has_perm(client_id, 'core.members')))
  with check ((select public.has_perm(client_id, 'core.members')));

drop policy if exists client_locations_admin on public.client_locations;
create policy client_locations_admin on public.client_locations for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
drop policy if exists client_locations_read on public.client_locations;
create policy client_locations_read on public.client_locations for select to authenticated
  using ((select public.is_client_member(client_id)));
drop policy if exists client_locations_manage on public.client_locations;
create policy client_locations_manage on public.client_locations for all to authenticated
  using ((select public.has_perm(client_id, 'core.settings')))
  with check ((select public.has_perm(client_id, 'core.settings')));

-- Auditoría: solo lectura. abWeb ve lo de configuración y altas; la empresa ve lo suyo con core.audit.
drop policy if exists audit_admin_read on public.audit_log;
create policy audit_admin_read on public.audit_log for select to authenticated
  using ((select public.is_platform_admin()) and entity in ('clients', 'config_versions', 'client_modules'));
drop policy if exists audit_member_read on public.audit_log;
create policy audit_member_read on public.audit_log for select to authenticated
  using ((select public.has_perm(client_id, 'core.audit')));
revoke insert, update, delete, truncate on public.audit_log from anon, authenticated;

drop policy if exists config_admin on public.config_versions;
create policy config_admin on public.config_versions for select to authenticated
  using ((select public.is_platform_admin()));
drop policy if exists config_member_read on public.config_versions;
create policy config_member_read on public.config_versions for select to authenticated
  using (status = 'published' and (select public.has_perm(client_id, 'config.read')));
revoke insert, update, delete, truncate on public.config_versions from anon, authenticated;

drop policy if exists templates_read on public.industry_templates;
create policy templates_read on public.industry_templates for select to authenticated
  using ((select public.is_platform_admin()));
drop policy if exists templates_admin on public.industry_templates;
create policy templates_admin on public.industry_templates for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));

drop policy if exists files_read on public.files;
create policy files_read on public.files for select to authenticated
  using ((select public.has_perm(client_id, 'docs.read')));
drop policy if exists files_insert on public.files;
create policy files_insert on public.files for insert to authenticated
  with check ((select public.has_perm(client_id, 'docs.write')) and uploaded_by = (select auth.uid()));
drop policy if exists files_update on public.files;
create policy files_update on public.files for update to authenticated
  using ((select public.has_perm(client_id, 'docs.write')))
  with check ((select public.has_perm(client_id, 'docs.write')));
drop policy if exists files_delete on public.files;
create policy files_delete on public.files for delete to authenticated
  using ((select public.has_perm(client_id, 'docs.delete')));
