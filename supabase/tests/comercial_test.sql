-- Pruebas de la migración 13 (módulo comercial). Base de PRUEBA, nunca en vivo.
-- Recorre el ciclo entero y comprueba aislamiento entre empresas, permisos y reglas de dinero.
-- Si algo falla, se para con «FALLO: …». Al final imprime «comercial: todo ok».
set client_min_messages = warning;

create or replace function pg_temp.como(u uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false);
  if u is null then execute 'reset role'; else execute 'set role authenticated'; end if;
end $$;
create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(cond, false) then raise exception 'FALLO: %', msg; end if; end $$;
-- Espera un error que contenga «patron».
create or replace function pg_temp.falla(sql text, patron text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if sqlerrm like '%' || patron || '%' then return; end if;
    raise exception 'FALLO: % (error distinto: %)', msg, sqlerrm;
  end;
  raise exception 'FALLO: % (no dio error)', msg;
end $$;

-- No cambia ninguna fila (RLS la esconde o no deja).
create or replace function pg_temp.cero(sql text, msg text) returns void language plpgsql as $$
declare n int;
begin
  begin execute sql; get diagnostics n = row_count; exception when others then return; end;
  if n <> 0 then raise exception 'FALLO: % (% filas cambiadas)', msg, n; end if;
end $$;

-- ---------------------------------------------------------------- datos
select pg_temp.como(null);
insert into auth.users (id, email) values
  ('10000000-0000-0000-0000-00000000000a', 'superadmin@example.com'),
  ('10000000-0000-0000-0000-0000000000a1', 'ander@example.com'),
  ('10000000-0000-0000-0000-0000000000a2', 'lesen@example.com'),
  ('10000000-0000-0000-0000-0000000000b1', 'chef-b@example.com'),
  ('10000000-0000-0000-0000-0000000000c1', 'kunde@example.com'),
  ('10000000-0000-0000-0000-0000000000c2', 'fremd@example.com')
on conflict do nothing;
insert into public.platform_admins (user_id) values ('10000000-0000-0000-0000-00000000000a') on conflict do nothing;

create temp table e (k text primary key, id uuid);
grant select on e to authenticated;
insert into public.clients (name, industry) values ('abWeb solutions (Test)', 'business'), ('Empresa B (Test)', 'business');
insert into e select 'a', id from public.clients where name = 'abWeb solutions (Test)';
insert into e select 'b', id from public.clients where name = 'Empresa B (Test)';
insert into public.client_modules (client_id, module)
  select c.id, m from public.clients c, unnest(array['crm', 'angebote', 'projekte', 'finanzen', 'lieferanten']) m
   where c.id in (select id from e) on conflict do nothing;
insert into public.client_members (client_id, user_id, role_key) values
  ((select id from e where k = 'a'), '10000000-0000-0000-0000-0000000000a1', 'owner'),
  ((select id from e where k = 'a'), '10000000-0000-0000-0000-0000000000a2', 'viewer'),
  ((select id from e where k = 'b'), '10000000-0000-0000-0000-0000000000b1', 'owner');
update public.client_roles set permissions = array['crm.read', 'angebote.read', 'finanzen.read'] where client_id = (select id from e where k = 'a') and key = 'viewer';

-- ---------------------------------------------------------------- empresa A (abWeb) se configura
select pg_temp.como('10000000-0000-0000-0000-0000000000a1');
insert into public.empresas_fiscal (client_id, razon_social, facturacion, dias_pago) values ((select id from e where k = 'a'), 'abWeb solutions', 'propia', 14);
insert into public.series_factura (client_id, prefijo, anio) values ((select id from e where k = 'a'), 'AB', extract(year from current_date)::int);
insert into public.workflows (client_id, nombre, n8n_workflow_id) values ((select id from e where k = 'a'), 'Web anlegen', 'wf_web_123');
insert into public.plantillas_contrato (client_id, tipo, nombre, cuerpo) values ((select id from e where k = 'a'), 'servicio', 'Dienstleistungsvertrag', 'Zwischen {{empresa.razon_social}} und {{cliente.nombre}} …');
insert into public.servicios (client_id, codigo, nombre, precio, cuota, periodicidad, coste_proveedor, workflow_id, plantillas_contrato) values
  ((select id from e where k = 'a'), 'WEB', 'Website', 1200, 0, null, 100,
   (select id from public.workflows where nombre = 'Web anlegen'), array[(select id from public.plantillas_contrato where nombre = 'Dienstleistungsvertrag')]),
  ((select id from e where k = 'a'), 'WARTUNG', 'Wartung', 0, 49, 'mensual', 10, null, '{}');

-- Entrada por la web; la misma entrada otra vez no duplica; mismo email por email une.
select pg_temp.como(null);
create temp table x (k text primary key, id uuid);
grant select, insert, update on x to authenticated;
insert into x values ('exp', public.entrada_registrar((select id from e where k = 'a'), 'web',
  '{"empresa": "Bäckerei Test", "nombre": "Kunde", "email": "Kunde@Example.com", "telefono": "0170 111222", "servicio": "Website", "mensaje": "Wir brauchen eine Website"}', 'form-1'));
select pg_temp.ok(public.entrada_registrar((select id from e where k = 'a'), 'web', '{"email": "kunde@example.com"}', 'form-1') = (select id from x where k = 'exp'), 'misma entrada = mismo expediente');
select pg_temp.ok(public.entrada_registrar((select id from e where k = 'a'), 'email', '{"email": "kunde@example.com", "mensaje": "Noch eine Frage"}', 'mail-9') = (select id from x where k = 'exp'), 'email une al expediente');
select pg_temp.ok((select count(*) from public.contactos where client_id = (select id from e where k = 'a')) = 1, 'un solo contacto');
select pg_temp.ok((select count(*) from public.mensajes where expediente_id = (select id from x where k = 'exp')) = 2, 'dos mensajes entrantes');
update public.contactos set user_id = '10000000-0000-0000-0000-0000000000c1' where email = 'kunde@example.com';
update public.expedientes set ultimo_entrante = now() - interval '50 hours' where id = (select id from x where k = 'exp');

-- ---------------------------------------------------------------- aislamiento
select pg_temp.como('10000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.expedientes) = 0, 'B no ve expedientes de A');
select pg_temp.ok((select count(*) from public.servicios) = 0, 'B no ve el catálogo de A');
select pg_temp.falla($q$insert into public.presupuestos (client_id, expediente_id) values ((select id from e where k = 'b'), (select id from x where k = 'exp'))$q$,
                     'otra_empresa', 'B no puede colgar un presupuesto del expediente de A');
select pg_temp.falla($q$select public.expediente_estado((select id from x where k = 'exp'), 'perdido')$q$, 'sin_permiso', 'B no cambia expedientes de A');
select pg_temp.como('10000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.expedientes) = 0, 'Super Admin NO ve expedientes de las empresas');
select pg_temp.ok((select count(*) from public.facturas) = 0, 'Super Admin NO ve facturas de las empresas');
select pg_temp.como('10000000-0000-0000-0000-0000000000c2');
select pg_temp.ok((select count(*) from public.presupuestos) = 0, 'un extraño no ve nada');

-- ---------------------------------------------------------------- bandeja y fases
select pg_temp.como('10000000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select semaforo from public.v_bandeja where id = (select id from x where k = 'exp')) = 'rojo', 'semáforo rojo tras 48 h');
select public.expediente_estado((select id from x where k = 'exp'), 'oportunidad');
select pg_temp.como('10000000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from public.expedientes) = 1, 'lector ve');
select pg_temp.falla($q$select public.expediente_estado((select id from x where k = 'exp'), 'perdido')$q$, 'sin_permiso', 'lector no cambia fase');
select pg_temp.cero($q$update public.servicios set precio = 1 where codigo = 'WEB'$q$, 'lector no cambia precios');

-- ---------------------------------------------------------------- presupuesto
select pg_temp.como('10000000-0000-0000-0000-0000000000a1');
with r as (insert into public.presupuestos (client_id, expediente_id, condiciones)
  values ((select id from e where k = 'a'), (select id from x where k = 'exp'), '50 % bei Start, 50 % bei Übergabe') returning id) insert into x select 'pre', id from r;
insert into public.presupuesto_lineas (client_id, presupuesto_id, servicio_id, concepto, tipo_cobro, precio_catalogo, precio, coste, orden) values
  ((select id from e where k = 'a'), (select id from x where k = 'pre'), (select id from public.servicios where codigo = 'WEB'), 'Website', 'unico', 1200, 1000, 100, 1),
  ((select id from e where k = 'a'), (select id from x where k = 'pre'), (select id from public.servicios where codigo = 'WARTUNG'), 'Wartung', 'mensual', 49, 49, 10, 2);
insert into public.plan_cobros (client_id, presupuesto_id, concepto, porcentaje, momento, orden) values
  ((select id from e where k = 'a'), (select id from x where k = 'pre'), 'Anzahlung 50 %', 50, 'aceptacion', 1),
  ((select id from e where k = 'a'), (select id from x where k = 'pre'), 'Schlussrechnung 50 %', 50, 'entrega', 2);
select public.presupuesto_recalcular((select id from x where k = 'pre'));
select pg_temp.ok((select neto_unico = 1000 and iva = 190 and total_unico = 1190 and neto_recurrente_mes = 49 from public.presupuestos where id = (select id from x where k = 'pre')), 'importes: 1000 + 19 % y 49 €/mes');
select pg_temp.ok((select precio_catalogo = 1200 and precio = 1000 from public.presupuesto_lineas where concepto = 'Website'), 'precio especial guardado junto al de catálogo');

-- El cliente no ve el borrador.
select pg_temp.como('10000000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from public.presupuestos) = 0, 'cliente no ve borradores');

select pg_temp.como('10000000-0000-0000-0000-0000000000a1');
insert into x values ('huella', null);
select pg_temp.ok(length(public.presupuesto_enviar((select id from x where k = 'pre'))) = 64, 'enviar devuelve huella');
select pg_temp.falla($q$update public.presupuesto_lineas set precio = 1 where concepto = 'Website'$q$, 'congelado', 'enviado = congelado');
select pg_temp.falla($q$select public.presupuesto_enviar((select id from x where k = 'pre'))$q$, 'estado', 'no se envía dos veces');

-- ---------------------------------------------------------------- aceptación
select pg_temp.como('10000000-0000-0000-0000-0000000000c2');
select pg_temp.falla($q$select public.presupuesto_decidir((select id from x where k = 'pre'), 'aceptado', 'x')$q$, '', 'un extraño no acepta');
select pg_temp.como('10000000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from public.presupuestos) = 1, 'cliente ve su presupuesto enviado');
select pg_temp.falla($q$select public.presupuesto_decidir((select id from x where k = 'pre'), 'aceptado', 'huella-falsa')$q$, 'huella', 'huella distinta = rechazado');
select public.presupuesto_decidir(p.id, 'aceptado', p.huella, 'Kunde', '203.0.113.5', 'Test') from public.presupuestos p where p.id = (select id from x where k = 'pre');
select pg_temp.falla($q$select public.presupuesto_decidir(p.id, 'aceptado', p.huella) from public.presupuestos p$q$, 'estado', 'no se acepta dos veces');

select pg_temp.como(null);
select pg_temp.ok((select count(*) from public.aceptaciones where presupuesto_id = (select id from x where k = 'pre') and ip = '203.0.113.5' and user_id = '10000000-0000-0000-0000-0000000000c1') = 1, 'aceptación con fecha, usuario e IP');
select pg_temp.ok((select count(*) from public.proyectos where presupuesto_id = (select id from x where k = 'pre')) = 1, 'un solo proyecto');
select pg_temp.ok((select count(*) from public.proyecto_servicios ps join public.proyectos p on p.id = ps.proyecto_id where p.presupuesto_id = (select id from x where k = 'pre')) = 2, 'dos servicios en el proyecto');
select pg_temp.ok((select count(*) from public.tareas where origen = 'automatica') = 3, 'tres tareas iniciales');
select pg_temp.ok((select count(*) from public.contratos where presupuesto_id = (select id from x where k = 'pre') and estado = 'borrador') = 1, 'contrato en borrador según el servicio');
select pg_temp.ok((select count(*) from public.ejecuciones where estado = 'pendiente') = 1 and (select count(*) from public.ejecuciones where estado = 'sin_automatizacion') = 1, 'Web lanza su workflow; Wartung dice «sin automatización»');
select pg_temp.ok((select count(*) from public.suscripciones where importe = 49 and periodicidad = 'mensual') = 1, 'suscripción de 49 €/mes');
select pg_temp.ok((select count(*) from public.facturas where presupuesto_id = (select id from x where k = 'pre') and estado = 'borrador' and total = 595) = 2, 'dos facturas en borrador de 595 € (50/50)');
select pg_temp.ok((select estado from public.expedientes where id = (select id from x where k = 'exp')) = 'activo', 'expediente activo');
select pg_temp.falla($q$delete from public.aceptaciones$q$, 'solo_anadir', 'la aceptación no se borra');
select pg_temp.falla($q$update public.eventos set texto = 'x'$q$, 'solo_anadir', 'la cronología no se cambia');

-- ---------------------------------------------------------------- facturas
select pg_temp.como('10000000-0000-0000-0000-0000000000a2');
select pg_temp.falla($q$select public.factura_aprobar((select id from public.facturas where total = 595 order by created_at limit 1))$q$, 'sin_permiso', 'lector no emite');
select pg_temp.cero($q$update public.facturas set total = 1$q$, 'lector no toca facturas');
select pg_temp.como('10000000-0000-0000-0000-0000000000a1');
insert into x select 'f1', id from public.facturas where total = 595 and plan_id = (select id from public.plan_cobros where orden = 1 and presupuesto_id = (select id from x where k = 'pre'));
select pg_temp.cero($q$update public.facturas set total = 1 where id = (select id from x where k = 'f1')$q$, 'ni el dueño cambia una factura a mano (solo funciones)');
select public.factura_aprobar((select id from x where k = 'f1'));
select pg_temp.ok(public.factura_emitida_srv((select id from x where k = 'f1')) like 'AB-%-0001', 'número propio sin huecos: 0001');
select pg_temp.como(null);
select pg_temp.falla($q$update public.facturas set total = 1 where id = (select id from x where k = 'f1')$q$, 'factura_fija', 'factura emitida no cambia');
select pg_temp.falla($q$delete from public.facturas where id = (select id from x where k = 'f1')$q$, 'factura_fija', 'factura emitida no se borra');

select pg_temp.como('10000000-0000-0000-0000-0000000000c1');
select pg_temp.ok((select count(*) from public.facturas) = 1, 'el cliente ve su factura emitida (no los borradores)');

-- Cobro: emitida ≠ pagada. Manual sin motivo = no.
select pg_temp.como('10000000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select estado from public.facturas where id = (select id from x where k = 'f1')) = 'emitida', 'emitida no es pagada');
select pg_temp.falla($q$select public.cobro_manual((select id from x where k = 'f1'), 595, '')$q$, 'check', 'cobro manual sin motivo = no');
select pg_temp.falla($q$select public.webhook_registrar_srv('stripe', 'evt_1', 'invoice.paid', '{}')$q$, '', 'un usuario no puede fingir un webhook');

-- Webhook de Stripe: el mismo aviso dos veces solo cuenta una.
select pg_temp.como(null);
select pg_temp.ok(public.webhook_registrar_srv('stripe', 'evt_1', 'invoice.paid', jsonb_build_object('factura_id', (select id from x where k = 'f1'), 'importe', 595)), 'webhook procesado');
select pg_temp.ok(not public.webhook_registrar_srv('stripe', 'evt_1', 'invoice.paid', jsonb_build_object('factura_id', (select id from x where k = 'f1'), 'importe', 595)), 'webhook repetido ignorado');
select pg_temp.ok((select estado = 'pagada' and pagado = 595 from public.facturas where id = (select id from x where k = 'f1')), 'pagada una sola vez');
select pg_temp.ok((select count(*) from public.cobros where factura_id = (select id from x where k = 'f1')) = 1, 'un solo cobro');

-- Modo Lexware (empresa B): una persona no puede ponerse el número; solo n8n con el de Lexware.
select pg_temp.como('10000000-0000-0000-0000-0000000000b1');
insert into public.empresas_fiscal (client_id, razon_social) values ((select id from e where k = 'b'), 'Empresa B');
select pg_temp.como(null);
insert into x values ('expb', public.entrada_registrar((select id from e where k = 'b'), 'manual', '{"nombre": "Kunde B", "email": "kunde@example.com"}'));
with r as (insert into public.facturas (client_id, expediente_id, estado, neto, iva, total)
  values ((select id from e where k = 'b'), (select id from x where k = 'expb'), 'por_emitir', 100, 19, 119) returning id) insert into x select 'fb', id from r;
select pg_temp.como('10000000-0000-0000-0000-0000000000b1');
select pg_temp.falla($q$select public.factura_emitida_srv((select id from x where k = 'fb'), 'B-1')$q$, 'sin_permiso', 'en modo Lexware una persona no numera');
select pg_temp.como(null);
select pg_temp.ok(public.factura_emitida_srv((select id from x where k = 'fb'), 'RE-2026-0042', 'lx-uuid') = 'RE-2026-0042', 'número de Lexware');
select pg_temp.ok((select count(*) from public.contactos where email = 'kunde@example.com') = 2, 'mismo email en dos empresas = dos contactos separados');

-- ---------------------------------------------------------------- automatización y suscripciones
select public.ejecucion_resultado_srv((select id from public.ejecuciones where estado = 'pendiente'), true, '{"carpeta": "Drive/Bäckerei"}');
select pg_temp.ok((select count(*) from public.eventos where etapa = 'automatizacion') = 1, 'resultado de n8n en la cronología');
select pg_temp.ok(public.suscripciones_facturar_srv(current_date) = 1, 'cuota del mes en borrador');
select pg_temp.ok(public.suscripciones_facturar_srv(current_date) = 0, 'la cuota no se repite');
select pg_temp.como('10000000-0000-0000-0000-0000000000a1');
select public.suscripcion_cambiar((select id from public.suscripciones where importe = 49), 'pausada');
select pg_temp.ok((select estado from public.suscripciones where importe = 49) = 'pausada', 'suscripción pausada');
select pg_temp.ok((select facturado = 500 and cobrado = 595 and costes = 110 from public.v_rentabilidad), 'rentabilidad: facturado neto, cobrado y costes');
select pg_temp.ok((select count(*) from public.eventos where expediente_id = (select id from x where k = 'exp')) >= 7, 'cronología completa');

select pg_temp.como(null);
select 'comercial: todo ok';
