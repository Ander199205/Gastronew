-- abWeb Gastro · auditoría 2026-12-01
-- 1) Clientes habituales: la llave del móvil solo vale tras confirmar el enlace del e-mail (antes se podía suplantar a otro cliente).
-- 4) Límites contra abusos: pedidos por minuto y e-mails por visita.
-- 8) Aviso en tiempo real para el móvil del cliente (broadcast por visita) en lugar de consultar cada 4 s.
-- 9) Índices de las claves ajenas y políticas separadas por acción (el revisor de Supabase las marcaba).

-- ---------------------------------------------------------------- 1. llaves de cliente habitual
alter table public.guest_profile_keys add column if not exists active boolean not null default false;
alter table public.guest_profile_keys add column if not exists confirm_token uuid not null default gen_random_uuid();
alter table public.guest_profile_keys add column if not exists visit_id uuid references public.visits (id) on delete set null;
alter table public.guest_profile_keys add column if not exists confirmed_at timestamptz;
create unique index if not exists guest_profile_keys_confirm on public.guest_profile_keys (confirm_token);
create index if not exists guest_profile_keys_profile on public.guest_profile_keys (profile_id);
create index if not exists guest_profile_keys_visit on public.guest_profile_keys (visit_id);
-- intentos de dejar e-mail por visita (contador aparte: borrar una llave pendiente no lo reinicia)
alter table public.visits add column if not exists email_requests int not null default 0;
-- las llaves que ya existían de perfiles confirmados siguen valiendo
update public.guest_profile_keys k set active = true, confirmed_at = coalesce(k.confirmed_at, now())
  from public.guest_profiles p where p.id = k.profile_id and p.confirmed_at is not null and not k.active;

-- Dejar el e-mail: crea (o reutiliza) el perfil y una llave INACTIVA para este móvil.
-- Se envía un enlace al e-mail; solo al pulsarlo se activa la llave y se une la visita.
-- Así nadie puede hacerse pasar por otro cliente escribiendo su e-mail.
create or replace function public.guest_save_profile(p_token uuid, p_email text, p_name text default null, p_consent boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v public.visits; v_p public.guest_profiles; v_email text := lower(trim(coalesce(p_email, ''))); v_key public.guest_profile_keys;
begin
  if not coalesce(p_consent, false) then raise exception 'consent_required'; end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or char_length(v_email) > 120 then raise exception 'bad_email'; end if;
  v := public._visit_by_token(p_token);
  if v.id is null or (v.status = 'closed' and v.closed_at < now() - interval '6 hours') then raise exception 'unknown_visit'; end if;
  -- como mucho 3 intentos de e-mail por visita (evita usar la carta para mandar correos a cualquiera)
  if v.email_requests >= 3 then raise exception 'too_many'; end if;
  update public.visits set email_requests = email_requests + 1 where id = v.id;

  select * into v_p from public.guest_profiles where restaurant_id = v.restaurant_id and lower(email) = v_email;
  if not found then
    insert into public.guest_profiles (restaurant_id, email, name, language)
    values (v.restaurant_id, v_email, nullif(left(trim(coalesce(p_name, v.guest_name, '')), 40), ''), v.language)
    returning * into v_p;
  end if;
  -- el nombre y el consentimiento de un perfil ya existente NO se tocan hasta que se confirme el enlace

  insert into public.guest_profile_keys (profile_id, visit_id) values (v_p.id, v.id) returning * into v_key;
  -- un correo como mucho cada 10 minutos por dirección
  if v_p.confirm_sent_at is null or v_p.confirm_sent_at < now() - interval '10 minutes' then
    update public.guest_profiles set confirm_sent_at = now() where id = v_p.id;
    perform public._call_function('send-confirmation', jsonb_build_object('profile_id', v_p.id, 'key_token', v_key.confirm_token));
  end if;
  return v_key.key;   -- llave pendiente: no reconoce a nadie hasta confirmar
end $$;

-- Enlace del e-mail: activa la llave de ese móvil, confirma el perfil y une la visita si sigue abierta.
-- Devuelve también la llave para guardarla en el navegador donde se abre el enlace.
drop function if exists public.guest_confirm(uuid);
create or replace function public.guest_confirm(p_token uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_k public.guest_profile_keys; v_p public.guest_profiles; v_r public.restaurants;
begin
  select * into v_k from public.guest_profile_keys where confirm_token = p_token;
  if v_k.key is null then return null; end if;
  if not v_k.active and v_k.created_at < now() - interval '48 hours' then return null; end if;
  update public.guest_profile_keys set active = true, confirmed_at = coalesce(confirmed_at, now()) where key = v_k.key;
  update public.guest_profiles set confirmed_at = coalesce(confirmed_at, now()), consent_at = now()
    where id = v_k.profile_id returning * into v_p;
  if v_k.visit_id is not null then
    update public.visits set guest_profile_id = v_p.id
      where id = v_k.visit_id and guest_profile_id is null and status <> 'closed';
  end if;
  select * into v_r from public.restaurants where id = v_p.restaurant_id;
  return jsonb_build_object('restaurant', v_r.name, 'slug', v_r.slug, 'name', v_p.name, 'language', v_p.language,
                            'key', v_k.key);
end $$;

-- Olvidarme: con una llave activa se borra el perfil; con una pendiente solo esa llave.
create or replace function public.guest_forget(p_profile_key uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_k public.guest_profile_keys;
begin
  select * into v_k from public.guest_profile_keys where key = p_profile_key;
  if v_k.key is null then return; end if;
  if not v_k.active then delete from public.guest_profile_keys where key = v_k.key; return; end if;
  update public.visits set guest_profile_id = null, guest_name = null where guest_profile_id = v_k.profile_id;
  delete from public.guest_profiles where id = v_k.profile_id;
end $$;

-- Entrar a la mesa: solo una llave ACTIVA reconoce al cliente habitual.
create or replace function public.guest_open(
  p_slug text, p_table int, p_key text, p_name text default null, p_guests int default 2, p_lang text default 'de',
  p_accept boolean default false, p_profile_key uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_r public.restaurants;
  v_t public.tables;
  v_v public.visits;
  v_p public.guest_profiles;
  v_joined boolean := false;
begin
  if not coalesce(p_accept, false) then raise exception 'terms_required'; end if;
  select * into v_r from public.restaurants where slug = lower(p_slug) and active;
  if not found then raise exception 'unknown_restaurant'; end if;
  if v_r.plan <> 'mesa' then raise exception 'ordering_disabled'; end if;
  select * into v_t from public.tables
    where restaurant_id = v_r.id and number = p_table and qr_key = p_key and active;
  if not found then raise exception 'invalid_table'; end if;

  if p_profile_key is not null then
    select p.* into v_p from public.guest_profile_keys k join public.guest_profiles p on p.id = k.profile_id
      where k.key = p_profile_key and k.active and p.restaurant_id = v_r.id and p.confirmed_at is not null;
  end if;

  select * into v_v from public.visits where table_id = v_t.id and status <> 'closed';
  if found then
    v_joined := true;
  else
    -- freno: como mucho 30 mesas abiertas por hora en un mismo número de mesa
    if (select count(*) from public.visits where table_id = v_t.id and created_at > now() - interval '1 hour') >= 30 then
      raise exception 'slow_down';
    end if;
    insert into public.visits (restaurant_id, table_id, waiter_id, guest_name, guests, language, opened_by,
                               terms_accepted_at, guest_profile_id)
    values (v_r.id, v_t.id, v_t.waiter_id,
            coalesce(nullif(left(trim(coalesce(p_name, '')), 40), ''), v_p.name),
            greatest(1, least(coalesce(p_guests, 2), 30)),
            case when p_lang = any (v_r.languages) then p_lang else v_r.default_language end, 'guest',
            now(), v_p.id)
    returning * into v_v;
    if v_p.id is not null then
      update public.guest_profiles set visits = visits + 1, last_visit_at = now(), language = v_v.language where id = v_p.id;
    end if;
    insert into public.messages (restaurant_id, visit_id, sender, phrase_key, phrase_args)
    values (v_r.id, v_v.id, 'system', 'sys_checkin',
            jsonb_build_object('name', coalesce(v_v.guest_name, ''), 'guests', v_v.guests, 'regular', v_p.id is not null));
  end if;
  return jsonb_build_object('token', v_v.guest_token, 'joined', v_joined,
                            'regular_name', case when v_p.id is not null and not v_joined then v_p.name end);
end $$;

-- e-mails nunca confirmados y llaves pendientes: fuera a las 48 h (se añade a la limpieza horaria)
create or replace function public.purge_stale_visits()
returns int language plpgsql security definer set search_path = '' as $$
declare n int := 0; v record;
begin
  for v in select id from public.visits where status <> 'closed' and created_at < now() - interval '12 hours' loop
    update public.visits set status = 'closed', closed_at = now() where id = v.id;
    perform public._purge_visit(v.id);
    n := n + 1;
  end loop;
  delete from public.messages m using public.visits x
    where m.visit_id = x.id and x.status = 'closed' and x.closed_at < now() - interval '1 hour';
  update public.visits set guest_name = null
    where status = 'closed' and closed_at < now() - interval '1 hour' and guest_name is not null;
  delete from public.guest_profile_keys where not active and created_at < now() - interval '48 hours';
  delete from public.guest_profiles where confirmed_at is null and created_at < now() - interval '48 hours';
  return n;
end $$;
revoke execute on function public.purge_stale_visits() from public, anon, authenticated;

-- ---------------------------------------------------------------- 4. límites de pedidos
create or replace function public.guest_place_order(p_token uuid, p_items jsonb, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v public.visits;
begin
  v := public._visit_by_token(p_token);
  if v.id is null then raise exception 'unknown_visit'; end if;
  -- como mucho 5 pedidos por minuto y 15 pedidos sin aceptar a la vez en una mesa
  if (select count(*) from public.orders where visit_id = v.id and created_at > now() - interval '1 minute') >= 5
     or (select count(*) from public.orders where visit_id = v.id and status = 'new') >= 15 then
    raise exception 'slow_down';
  end if;
  return public._insert_order(v, p_items, p_note, 'guest', null);
end $$;

-- ---------------------------------------------------------------- 8. aviso en tiempo real al móvil del cliente
-- Canal por visita: 'g-' || sha256(guest_token) en hex. Solo quien tiene el token sabe el nombre del canal.
-- El aviso no lleva datos: el móvil vuelve a pedir su estado con guest_state.
create or replace function public._guest_ping()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_vid uuid; v_tok uuid;
begin
  v_vid := case when tg_table_name = 'visits' then new.id else new.visit_id end;
  select guest_token into v_tok from public.visits where id = v_vid;
  if v_tok is not null then
    perform realtime.send('{}'::jsonb, 'ping', 'g-' || encode(sha256(convert_to(v_tok::text, 'UTF8')), 'hex'), false);
  end if;
  return null;
exception when others then
  return null;  -- el aviso nunca debe romper un pedido o un mensaje
end $$;
revoke execute on function public._guest_ping() from public, anon, authenticated;

drop trigger if exists guest_ping_orders on public.orders;
create trigger guest_ping_orders after insert or update on public.orders
  for each row execute function public._guest_ping();
drop trigger if exists guest_ping_messages on public.messages;
create trigger guest_ping_messages after insert or update on public.messages
  for each row execute function public._guest_ping();
drop trigger if exists guest_ping_visits on public.visits;
create trigger guest_ping_visits after update on public.visits
  for each row execute function public._guest_ping();

-- ---------------------------------------------------------------- 9. índices de claves ajenas
create index if not exists menu_items_category on public.menu_items (category_id);
create index if not exists messages_restaurant on public.messages (restaurant_id);
create index if not exists messages_staff on public.messages (staff_id);
create index if not exists nearby_places_restaurant on public.nearby_places (restaurant_id);
create index if not exists order_items_menu_item on public.order_items (menu_item_id);
create index if not exists order_items_restaurant on public.order_items (restaurant_id);
create index if not exists orders_created_by on public.orders (created_by);
create index if not exists orders_table on public.orders (table_id);
create index if not exists tables_waiter on public.tables (waiter_id);
create index if not exists visits_waiter on public.visits (waiter_id);
create index if not exists guest_profiles_restaurant on public.guest_profiles (restaurant_id);

-- ---------------------------------------------------------------- 9. políticas separadas por acción
-- Antes: "manage" FOR ALL + "read" FOR SELECT = dos políticas de lectura evaluadas en cada consulta.
drop policy if exists "staff manage" on public.staff;
create policy "staff insert" on public.staff for insert to authenticated with check (public.is_manager_of(restaurant_id));
create policy "staff update" on public.staff for update to authenticated
  using (public.is_manager_of(restaurant_id)) with check (public.is_manager_of(restaurant_id));
create policy "staff delete" on public.staff for delete to authenticated using (public.is_manager_of(restaurant_id));

drop policy if exists "tables manage" on public.tables;
create policy "tables insert" on public.tables for insert to authenticated with check (public.is_manager_of(restaurant_id));
create policy "tables update" on public.tables for update to authenticated
  using (public.is_manager_of(restaurant_id)) with check (public.is_manager_of(restaurant_id));
create policy "tables delete" on public.tables for delete to authenticated using (public.is_manager_of(restaurant_id));

drop policy if exists "categories manage" on public.menu_categories;
create policy "categories insert" on public.menu_categories for insert to authenticated with check (public.is_manager_of(restaurant_id));
create policy "categories update" on public.menu_categories for update to authenticated
  using (public.is_manager_of(restaurant_id)) with check (public.is_manager_of(restaurant_id));
create policy "categories delete" on public.menu_categories for delete to authenticated using (public.is_manager_of(restaurant_id));

drop policy if exists "items manage" on public.menu_items;
create policy "items insert" on public.menu_items for insert to authenticated with check (public.is_manager_of(restaurant_id));
create policy "items update" on public.menu_items for update to authenticated
  using (public.is_manager_of(restaurant_id)) with check (public.is_manager_of(restaurant_id));
create policy "items delete" on public.menu_items for delete to authenticated using (public.is_manager_of(restaurant_id));

drop policy if exists "nearby manage" on public.nearby_places;
create policy "nearby insert" on public.nearby_places for insert to authenticated with check (public.is_manager_of(restaurant_id));
create policy "nearby update" on public.nearby_places for update to authenticated
  using (public.is_manager_of(restaurant_id)) with check (public.is_manager_of(restaurant_id));
create policy "nearby delete" on public.nearby_places for delete to authenticated using (public.is_manager_of(restaurant_id));

-- ---------------------------------------------------------------- permisos
revoke execute on function public.guest_save_profile(uuid, text, text, boolean) from public;
revoke execute on function public.guest_confirm(uuid) from public;
revoke execute on function public.guest_forget(uuid) from public;
revoke execute on function public.guest_open(text, int, text, text, int, text, boolean, uuid) from public;
revoke execute on function public.guest_place_order(uuid, jsonb, text) from public;
grant execute on function public.guest_save_profile(uuid, text, text, boolean) to anon, authenticated;
grant execute on function public.guest_confirm(uuid) to anon, authenticated;
grant execute on function public.guest_forget(uuid) to anon, authenticated;
grant execute on function public.guest_open(text, int, text, text, int, text, boolean, uuid) to anon, authenticated;
grant execute on function public.guest_place_order(uuid, jsonb, text) to anon, authenticated;
