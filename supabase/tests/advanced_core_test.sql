-- Pruebas de la migración 11 (núcleo abWeb Advanced): aislamiento entre empresas, permisos,
-- configuración con versiones y documentos. Se ejecuta en una base de PRUEBA, nunca en vivo:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/advanced_core_test.sql
-- Si algo falla, se para con «FALLO: …». Al final imprime «advanced_core: todo ok».
set client_min_messages = warning;

create or replace function pg_temp.como(u uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false);
  if u is null then execute 'reset role'; else execute 'set role authenticated'; end if;
end $$;
create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(cond, false) then raise exception 'FALLO: %', msg; end if; end $$;

-- ---------------------------------------------------------------- datos
reset role;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@example.com'),
  ('00000000-0000-0000-0000-0000000000a1', 'inhaber-a@example.com'),
  ('00000000-0000-0000-0000-0000000000a2', 'lesen-a@example.com'),
  ('00000000-0000-0000-0000-0000000000b1', 'inhaber-b@example.com')
on conflict do nothing;
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;

-- abWeb crea dos empresas desde plantillas (Configuration Studio).
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
create temp table ids as
  select public.create_client_from_template('Be Keen (Test)', 'events', 'info@example.com') as a,
         public.create_client_from_template('Putz GmbH (Test)', 'cleaning', 'b@example.com') as b;
grant select on ids to authenticated;
reset role;
insert into public.client_members (client_id, user_id, role_key)
  select a, '00000000-0000-0000-0000-0000000000a1'::uuid, 'owner' from ids union all
  select a, '00000000-0000-0000-0000-0000000000a2'::uuid, 'viewer' from ids union all
  select b, '00000000-0000-0000-0000-0000000000b1'::uuid, 'owner' from ids;

-- ---------------------------------------------------------------- plantillas
select pg_temp.ok((select count(*) from public.client_roles where client_id = (select a from ids)) = 3, 'roles del sistema creados');
select pg_temp.ok((select count(*) from public.client_modules where client_id = (select a from ids)) >= 5, 'módulos de la plantilla events');
select pg_temp.ok((select status from public.config_versions where client_id = (select a from ids) and version = 1) = 'draft', 'plantilla = borrador v1');

-- Un cliente no puede crear empresas.
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
do $$ begin perform public.create_client_from_template('X', 'business'); raise exception 'FALLO: cliente creó empresa';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;

-- ---------------------------------------------------------------- configuración con versiones
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(public.config_publish((select a from ids)) = 1, 'publicar v1');
select pg_temp.ok(public.config_save_draft((select a from ids), '{"branding": {"colors": {"primary": "#C7F36B"}}}', 'Farbe') = 2, 'borrador v2');
select pg_temp.ok(public.config_publish((select a from ids)) = 2, 'publicar v2');
select pg_temp.ok(public.config_rollback((select a from ids), 1) = 3, 'rollback crea v3');
select pg_temp.ok((select count(*) from public.config_versions where client_id = (select a from ids) and status = 'published') = 1, 'solo una publicada');
select pg_temp.ok((select config from public.config_versions where client_id = (select a from ids) and version = 3)
                = (select config from public.config_versions where client_id = (select a from ids) and version = 1), 'v3 = v1');

-- Configuraciones peligrosas o mal hechas se rechazan.
do $$ declare bad jsonb; begin
  foreach bad in array array[
    '{"script": "alert(1)"}',
    '{"fields": [{"entity": "event", "key": "x", "type": "javascript", "label": "X"}]}',
    '{"fields": [{"entity": "event", "key": "x", "type": "calculated", "label": "X", "formula": "budget * 2"}]}',
    '{"fields": [{"entity": "event", "key": "x", "type": "calculated", "label": "X", "formula": {"op": "eval", "args": ["a"]}}]}',
    '{"fields": [{"entity": "event", "key": "x", "type": "select", "label": "X"}]}',
    '{"forms": [{"key": "f", "entity": "event", "fields": [{"field": "gibtsnicht"}]}]}',
    '{"workflows": [{"key": "w", "entity": "event", "stages": [{"key": "a"}], "transitions": [{"from": "a", "to": "z"}]}]}',
    '{"branding": {"logo_url": "javascript:alert(1)"}}',
    '{"branding": {"colors": {"primary": "red;background:url(x)"}}}',
    '{"rules": [{"key": "r", "when": {"field": "a", "op": "sql"}, "then": {"action": "notify"}}]}'
  ]::jsonb[] loop
    begin
      perform public.config_save_draft((select a from ids), bad);
      raise exception 'FALLO: aceptó %', bad;
    exception when others then if sqlerrm like 'FALLO%' then raise; end if; end;
  end loop;
end $$;

-- Una versión publicada no se puede cambiar.
reset role;
do $$ begin
  update public.config_versions set config = '{}' where client_id = (select a from ids) and version = 1;
  raise exception 'FALLO: versión archivada cambiada';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;

-- ---------------------------------------------------------------- aislamiento entre empresas
select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.clients where id = (select a from ids)) = 0, 'B no ve la empresa A');
select pg_temp.ok((select count(*) from public.client_roles where client_id = (select a from ids)) = 0, 'B no ve roles de A');
select pg_temp.ok((select count(*) from public.config_versions where client_id = (select a from ids)) = 0, 'B no ve config de A');
select pg_temp.ok(public.config_current((select a from ids)) is null, 'B no lee config vigente de A');
select pg_temp.ok((select count(*) from public.audit_log where client_id = (select a from ids)) = 0, 'B no ve auditoría de A');
select pg_temp.ok(not public.has_perm((select a from ids), 'docs.read'), 'B sin permisos en A');
do $$ begin
  insert into public.client_members (client_id, user_id, role_key) values ((select a from ids), '00000000-0000-0000-0000-0000000000b1', 'owner');
  raise exception 'FALLO: B se coló en A';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;

-- ---------------------------------------------------------------- documentos
reset role;
update public.client_modules set active = true where client_id = (select a from ids) and module = 'dokumente';
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select pg_temp.ok(public.config_current((select a from ids)) is not null, 'A lee su config vigente');
insert into public.files (client_id, path, name, mime, size_bytes, module, entity, category, tags)
  select a, a::text || '/vertraege/vertrag.pdf', 'vertrag.pdf', 'application/pdf', 1000, 'dokumente', 'event', 'vertrag', array['hochzeit'] from ids;
select pg_temp.ok((select count(*) from public.files) = 1, 'A ve su archivo');
select pg_temp.ok(public.file_access((select id from public.files limit 1)) like '%/vertraege/vertrag.pdf', 'descarga apuntada');
-- Ruta de otra empresa: rechazada.
do $$ begin
  insert into public.files (client_id, path, name, mime, size_bytes) select a, b::text || '/x.pdf', 'x.pdf', 'application/pdf', 10 from ids;
  raise exception 'FALLO: ruta de otra empresa';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;
-- Tipo no permitido: rechazado.
do $$ begin
  insert into public.files (client_id, path, name, mime, size_bytes) select a, a::text || '/x.exe', 'x.exe', 'application/x-msdownload', 10 from ids;
  raise exception 'FALLO: aceptó un .exe';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;
-- Cuota.
reset role; update public.clients set storage_limit_mb = 0 where id = (select a from ids);
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  insert into public.files (client_id, path, name, mime, size_bytes) select a, a::text || '/y.pdf', 'y.pdf', 'application/pdf', 10 from ids;
  raise exception 'FALLO: cuota no aplicada';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;

-- Solo lectura: ve, pero no sube.
select pg_temp.como('00000000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from public.files) = 0, 'viewer sin docs.read no ve archivos');
do $$ begin
  insert into public.files (client_id, path, name, mime, size_bytes) select a, a::text || '/z.pdf', 'z.pdf', 'application/pdf', 10 from ids;
  raise exception 'FALLO: viewer subió';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;

-- B no ve archivos de A; abWeb tampoco (traspaso).
select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.files) = 0, 'B no ve archivos de A');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.files) = 0, 'abWeb no ve archivos de clientes');

-- Módulo desactivado = permiso sin efecto.
reset role; update public.client_modules set active = false where client_id = (select a from ids) and module = 'dokumente';
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from public.files) = 0, 'módulo apagado: no ve archivos');

-- ---------------------------------------------------------------- auditoría intocable
select pg_temp.ok((select count(*) from public.audit_log where client_id = (select a from ids)) > 0, 'A ve su auditoría');
do $$ begin
  delete from public.audit_log;
  raise exception 'FALLO: auditoría borrada';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;
do $$ begin
  update public.audit_log set action = 'x';
  raise exception 'FALLO: auditoría cambiada';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;

-- anon no puede llamar a nada nuevo.
reset role; set role anon;
do $$ begin
  perform public.has_perm('00000000-0000-0000-0000-000000000000', 'docs.read');
  raise exception 'FALLO: anon llamó a has_perm';
exception when others then if sqlerrm like 'FALLO%' then raise; end if; end $$;

reset role;
select 'advanced_core: todo ok' as resultado;
