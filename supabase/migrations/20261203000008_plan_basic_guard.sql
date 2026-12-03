-- abWeb Gastro · migración 8: plan Basic sin pedidos y cierre de un trigger
-- Se puede aplicar antes o después de la 7 (no depende de ella).
--
-- 1) _guard_staff_change es una función de trigger: nadie debe poder llamarla directamente.
--    Postgres da EXECUTE a PUBLIC por defecto; aquí se quita a public, anon y authenticated.
--    El trigger sigue funcionando igual (los triggers no necesitan ese permiso).
-- 2) Plan Basic ('carta') = solo carta. guest_open ya lo bloqueaba para el cliente, pero el
--    camarero podía abrir mesa y apuntar pedidos, y una mesa abierta antes de bajar de plan
--    seguía pidiendo. Ahora el bloqueo está en _insert_order (todos los pedidos pasan por ahí)
--    y en staff_open_visit.
-- Las funciones guest_* siguen siendo públicas a propósito; no se tocan sus permisos.

revoke execute on function public._guard_staff_change() from public, anon, authenticated;

create or replace function public._insert_order(
  p_visit public.visits, p_items jsonb, p_note text, p_source public.order_source, p_staff uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_order uuid;
  v_num int;
  v_line jsonb;
  v_item public.menu_items;
  v_qty int;
  v_count int := 0;
begin
  -- plan Basic ('carta'): solo carta, sin pedidos (ni del cliente ni del camarero)
  if (select plan from public.restaurants where id = p_visit.restaurant_id) <> 'mesa' then
    raise exception 'ordering_disabled';
  end if;
  if p_visit.status = 'closed' then raise exception 'visit_closed'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'empty_order'; end if;
  if jsonb_array_length(p_items) > 40 then raise exception 'too_many_lines'; end if;

  perform pg_advisory_xact_lock(hashtext('order-number-' || p_visit.restaurant_id::text));
  select coalesce(max(number), 0) + 1 into v_num from public.orders
  where restaurant_id = p_visit.restaurant_id
    and (created_at at time zone 'Europe/Berlin')::date = (now() at time zone 'Europe/Berlin')::date;

  insert into public.orders (restaurant_id, visit_id, table_id, number, source, created_by, note)
  values (p_visit.restaurant_id, p_visit.id, p_visit.table_id, v_num, p_source, p_staff,
          nullif(left(trim(coalesce(p_note, '')), 300), ''))
  returning id into v_order;

  for v_line in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_line ->> 'qty')::int, 1);
    if v_qty < 1 or v_qty > 50 then raise exception 'bad_qty'; end if;
    select * into v_item from public.menu_items
      where id = (v_line ->> 'item_id')::uuid and restaurant_id = p_visit.restaurant_id and active;
    if not found then raise exception 'unknown_item'; end if;
    if v_item.sold_out then raise exception 'sold_out:%', v_item.id; end if;
    insert into public.order_items (order_id, restaurant_id, menu_item_id, name, unit_price_cents, vat_rate, qty, station, note)
    values (v_order, p_visit.restaurant_id, v_item.id, coalesce(v_item.name ->> 'de', v_item.name ->> 'en'),
            v_item.price_cents, v_item.vat_rate, v_qty, v_item.station,
            nullif(left(trim(coalesce(v_line ->> 'note', '')), 200), ''));
    v_count := v_count + 1;
  end loop;

  -- si el cliente pide más después de pedir la cuenta, la visita vuelve a abierta
  if p_visit.status = 'bill_requested' then
    update public.visits set status = 'open', bill_requested_at = null where id = p_visit.id;
  end if;
  return v_order;
end $$;
revoke execute on function public._insert_order(public.visits, jsonb, text, public.order_source, uuid) from public, anon, authenticated;

create or replace function public.staff_open_visit(p_table uuid, p_guests int default 2)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t public.tables; v_id uuid;
begin
  select * into t from public.tables where id = p_table;
  if not found or not public.is_staff_of(t.restaurant_id) then raise exception 'forbidden'; end if;
  if (select plan from public.restaurants where id = t.restaurant_id) <> 'mesa' then raise exception 'ordering_disabled'; end if;
  select id into v_id from public.visits where table_id = t.id and status <> 'closed';
  if v_id is null then
    insert into public.visits (restaurant_id, table_id, waiter_id, guests, opened_by)
    values (t.restaurant_id, t.id, coalesce(public._my_staff_id(t.restaurant_id), t.waiter_id),
            greatest(1, least(coalesce(p_guests, 2), 30)), 'waiter')
    returning id into v_id;
  end if;
  return v_id;
end $$;
