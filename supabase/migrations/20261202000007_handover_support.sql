-- abWeb Gastro · traspaso del restaurante y acceso de soporte
--
-- Antes: la cuenta de abWeb (platform_admins) contaba como dueña de TODOS los restaurantes.
-- Ahora:
--   * En montaje  (handed_over_at es null): abWeb lo prepara todo, como hasta ahora.
--   * Entregado   (handed_over_at con fecha): abWeb pierde el acceso a la carta, mesas, diseño,
--     equipo, pedidos, chat y clientes. Solo ve nombre, plan, activo y fecha de alta.
--   * Soporte     (support_until > now()): el dueño o la Leitung da acceso a abWeb durante unas horas.
--     Solo a carta, diseño, mesas y planes cercanos; nunca a pedidos, chat, equipo ni clientes.
--     Cada traspaso, permiso y cambio de abWeb queda en access_log, que el restaurante puede leer.
-- Los restaurantes que ya existen quedan "en montaje": nada cambia hasta pulsar «Übergeben».

-- ---------------------------------------------------------------- tablas
create table if not exists public.restaurant_access (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  handed_over_at timestamptz,
  handed_over_by uuid references auth.users (id) on delete set null,
  support_until timestamptz,
  support_granted_by uuid references auth.users (id) on delete set null
);
create index if not exists restaurant_access_handed_over_by on public.restaurant_access (handed_over_by);
create index if not exists restaurant_access_support_granted_by on public.restaurant_access (support_granted_by);
insert into public.restaurant_access (restaurant_id) select id from public.restaurants on conflict do nothing;

create table if not exists public.access_log (
  id bigint generated always as identity primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  at timestamptz not null default now(),
  actor uuid references auth.users (id) on delete set null,
  action text not null check (action in ('handed_over', 'support_granted', 'support_revoked', 'support_change')),
  detail text
);
create index if not exists access_log_restaurant on public.access_log (restaurant_id, at desc);
create index if not exists access_log_actor on public.access_log (actor);

-- cada restaurante nuevo nace "en montaje"
create or replace function public._restaurant_access_row()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.restaurant_access (restaurant_id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists restaurant_access_row on public.restaurants;
create trigger restaurant_access_row after insert on public.restaurants
  for each row execute function public._restaurant_access_row();

-- ---------------------------------------------------------------- ayudantes
-- abWeb y el restaurante aún en montaje
create or replace function public.abweb_setup(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin() and exists (
    select 1 from public.restaurant_access a where a.restaurant_id = rid and a.handed_over_at is null);
$$;

-- abWeb con acceso de soporte vigente (solo carta, diseño, mesas y planes cercanos)
create or replace function public.abweb_support(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin() and exists (
    select 1 from public.restaurant_access a
    where a.restaurant_id = rid and a.handed_over_at is not null and a.support_until > now());
$$;

-- personal del restaurante, o abWeb mientras está en montaje (ya no "abWeb siempre")
create or replace function public.is_staff_of(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.staff_role_in(rid) is not null or public.abweb_setup(rid);
$$;

create or replace function public.is_manager_of(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.staff_role_in(rid) in ('owner', 'manager'), false) or public.abweb_setup(rid);
$$;

-- carta, diseño, mesas y planes cercanos: también abWeb con soporte
create or replace function public.can_see_menu(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_staff_of(rid) or public.abweb_support(rid);
$$;

create or replace function public.can_edit_menu(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_manager_of(rid) or public.abweb_support(rid);
$$;

-- ---------------------------------------------------------------- políticas
drop policy if exists "restaurants public read" on public.restaurants;
create policy "restaurants public read" on public.restaurants for select
  using (active or public.can_see_menu(id));
drop policy if exists "restaurants manager update" on public.restaurants;
create policy "restaurants manager update" on public.restaurants for update to authenticated
  using (public.can_edit_menu(id)) with check (public.can_edit_menu(id));

drop policy if exists "tables staff read" on public.tables;
create policy "tables staff read" on public.tables for select to authenticated
  using (public.can_see_menu(restaurant_id));
drop policy if exists "tables insert" on public.tables;
drop policy if exists "tables update" on public.tables;
drop policy if exists "tables delete" on public.tables;
create policy "tables insert" on public.tables for insert to authenticated with check (public.can_edit_menu(restaurant_id));
create policy "tables update" on public.tables for update to authenticated
  using (public.can_edit_menu(restaurant_id)) with check (public.can_edit_menu(restaurant_id));
create policy "tables delete" on public.tables for delete to authenticated using (public.can_edit_menu(restaurant_id));

drop policy if exists "categories public read" on public.menu_categories;
create policy "categories public read" on public.menu_categories for select
  using ((active and exists (select 1 from public.restaurants r where r.id = restaurant_id and r.active))
         or public.can_see_menu(restaurant_id));
drop policy if exists "categories insert" on public.menu_categories;
drop policy if exists "categories update" on public.menu_categories;
drop policy if exists "categories delete" on public.menu_categories;
create policy "categories insert" on public.menu_categories for insert to authenticated with check (public.can_edit_menu(restaurant_id));
create policy "categories update" on public.menu_categories for update to authenticated
  using (public.can_edit_menu(restaurant_id)) with check (public.can_edit_menu(restaurant_id));
create policy "categories delete" on public.menu_categories for delete to authenticated using (public.can_edit_menu(restaurant_id));

drop policy if exists "items public read" on public.menu_items;
create policy "items public read" on public.menu_items for select
  using ((active and exists (select 1 from public.restaurants r where r.id = restaurant_id and r.active))
         or public.can_see_menu(restaurant_id));
drop policy if exists "items insert" on public.menu_items;
drop policy if exists "items update" on public.menu_items;
drop policy if exists "items delete" on public.menu_items;
create policy "items insert" on public.menu_items for insert to authenticated with check (public.can_edit_menu(restaurant_id));
create policy "items update" on public.menu_items for update to authenticated
  using (public.can_edit_menu(restaurant_id)) with check (public.can_edit_menu(restaurant_id));
create policy "items delete" on public.menu_items for delete to authenticated using (public.can_edit_menu(restaurant_id));

drop policy if exists "nearby public read" on public.nearby_places;
create policy "nearby public read" on public.nearby_places for select
  using ((active and exists (select 1 from public.restaurants r where r.id = restaurant_id and r.active))
         or public.can_see_menu(restaurant_id));
drop policy if exists "nearby insert" on public.nearby_places;
drop policy if exists "nearby update" on public.nearby_places;
drop policy if exists "nearby delete" on public.nearby_places;
create policy "nearby insert" on public.nearby_places for insert to authenticated with check (public.can_edit_menu(restaurant_id));
create policy "nearby update" on public.nearby_places for update to authenticated
  using (public.can_edit_menu(restaurant_id)) with check (public.can_edit_menu(restaurant_id));
create policy "nearby delete" on public.nearby_places for delete to authenticated using (public.can_edit_menu(restaurant_id));

-- fotos y logos
create or replace function public.can_manage_media(p_name text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  return public.can_edit_menu((split_part(p_name, '/', 1))::uuid);
exception when others then
  return false;
end $$;

alter table public.restaurant_access enable row level security;
alter table public.access_log enable row level security;
-- el restaurante ve su estado y su registro; abWeb ve el estado de todos (para la lista del portal)
create policy "access read" on public.restaurant_access for select to authenticated
  using (public.staff_role_in(restaurant_id) is not null or public.is_platform_admin());
create policy "access log read" on public.access_log for select to authenticated
  using (coalesce(public.staff_role_in(restaurant_id) in ('owner', 'manager'), false) or public.abweb_setup(restaurant_id));
-- sin políticas de escritura: solo las funciones de abajo cambian estas tablas

-- ---------------------------------------------------------------- guardas
-- El equipo: abWeb solo puede tocarlo mientras el restaurante está en montaje
create or replace function public._guard_staff_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.abweb_setup(coalesce(new.restaurant_id, old.restaurant_id)) then return coalesce(new, old); end if;
  if public.staff_role_in(coalesce(new.restaurant_id, old.restaurant_id)) = 'owner' then return coalesce(new, old); end if;
  if (tg_op <> 'INSERT' and old.role = 'owner') or (tg_op <> 'DELETE' and new.role = 'owner') then
    raise exception 'only_owner';
  end if;
  return coalesce(new, old);
end $$;

-- Plan y estado activo los decide abWeb (facturación), no el restaurante
create or replace function public._guard_restaurant_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_platform_admin() then return new; end if;
  if new.plan is distinct from old.plan or new.active is distinct from old.active then
    raise exception 'forbidden';
  end if;
  return new;
end $$;
drop trigger if exists restaurant_guard on public.restaurants;
create trigger restaurant_guard before update on public.restaurants
  for each row execute function public._guard_restaurant_change();

-- Cada cambio de abWeb durante el soporte queda anotado (uno por tabla cada 10 minutos)
create or replace function public._log_support_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  j jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  rid uuid := (case when tg_table_name = 'restaurants' then j->>'id' else j->>'restaurant_id' end)::uuid;
begin
  if public.staff_role_in(rid) is null and public.abweb_support(rid) and not exists (
    select 1 from public.access_log l
    where l.restaurant_id = rid and l.action = 'support_change' and l.actor = auth.uid()
      and l.detail = tg_table_name and l.at > now() - interval '10 minutes'
  ) then
    insert into public.access_log (restaurant_id, actor, action, detail) values (rid, auth.uid(), 'support_change', tg_table_name);
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists log_support_restaurants on public.restaurants;
create trigger log_support_restaurants after update on public.restaurants
  for each row execute function public._log_support_change();
drop trigger if exists log_support_tables on public.tables;
create trigger log_support_tables after insert or update or delete on public.tables
  for each row execute function public._log_support_change();
drop trigger if exists log_support_categories on public.menu_categories;
create trigger log_support_categories after insert or update or delete on public.menu_categories
  for each row execute function public._log_support_change();
drop trigger if exists log_support_items on public.menu_items;
create trigger log_support_items after insert or update or delete on public.menu_items
  for each row execute function public._log_support_change();
drop trigger if exists log_support_nearby on public.nearby_places;
create trigger log_support_nearby after insert or update or delete on public.nearby_places
  for each row execute function public._log_support_change();

-- ---------------------------------------------------------------- funciones
-- abWeb entrega el restaurante: desde ese momento deja de tener acceso. No se puede deshacer desde abWeb.
create or replace function public.admin_hand_over(p_restaurant uuid)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  if not public.is_platform_admin() then raise exception 'forbidden'; end if;
  if not exists (select 1 from public.staff s where s.restaurant_id = p_restaurant and s.role = 'owner' and s.active and s.user_id is not null) then
    raise exception 'no_owner';
  end if;
  update public.restaurant_access set handed_over_at = now(), handed_over_by = auth.uid(), support_until = null
  where restaurant_id = p_restaurant and handed_over_at is null
  returning handed_over_at into t;
  if t is null then raise exception 'already_handed_over'; end if;
  insert into public.access_log (restaurant_id, actor, action) values (p_restaurant, auth.uid(), 'handed_over');
  return t;
end $$;

-- abWeb cambia plan o activo (facturación) también después del traspaso
create or replace function public.admin_set_restaurant(p_restaurant uuid, p_plan text default null, p_active boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'forbidden'; end if;
  if p_plan is not null and p_plan not in ('carta', 'mesa') then raise exception 'invalid'; end if;
  update public.restaurants set plan = coalesce(p_plan, plan), active = coalesce(p_active, active) where id = p_restaurant;
end $$;

-- El dueño o la Leitung da acceso de soporte a abWeb (1 a 72 horas; por defecto 24)
create or replace function public.owner_grant_support(p_restaurant uuid, p_hours int default 24)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  if coalesce(public.staff_role_in(p_restaurant) in ('owner', 'manager'), false) is not true then raise exception 'forbidden'; end if;
  update public.restaurant_access
  set support_until = now() + make_interval(hours => greatest(1, least(72, coalesce(p_hours, 24)))), support_granted_by = auth.uid()
  where restaurant_id = p_restaurant and handed_over_at is not null
  returning support_until into t;
  if t is null then raise exception 'not_handed_over'; end if;
  insert into public.access_log (restaurant_id, actor, action, detail)
  values (p_restaurant, auth.uid(), 'support_granted', to_char(t at time zone 'Europe/Berlin', 'YYYY-MM-DD HH24:MI'));
  return t;
end $$;

create or replace function public.owner_revoke_support(p_restaurant uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.staff_role_in(p_restaurant) in ('owner', 'manager'), false) is not true then raise exception 'forbidden'; end if;
  update public.restaurant_access set support_until = null where restaurant_id = p_restaurant;
  insert into public.access_log (restaurant_id, actor, action) values (p_restaurant, auth.uid(), 'support_revoked');
end $$;

-- Lista del portal: de los entregados solo nombre, plan, activo y alta (las cifras, solo en montaje)
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'forbidden'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'slug', r.slug, 'name', r.name, 'city', r.city, 'plan', r.plan, 'active', r.active,
      'created_at', r.created_at, 'handed_over_at', a.handed_over_at,
      'support_until', case when a.support_until > now() then a.support_until end,
      'staff', case when a.handed_over_at is null then (select count(*) from public.staff s where s.restaurant_id = r.id and s.active) end,
      'tables', case when a.handed_over_at is null then (select count(*) from public.tables t where t.restaurant_id = r.id and t.active) end,
      'items', case when a.handed_over_at is null then (select count(*) from public.menu_items i where i.restaurant_id = r.id and i.active) end
    ) order by r.created_at desc)
    from public.restaurants r left join public.restaurant_access a on a.restaurant_id = r.id), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------- permisos
revoke execute on function public._restaurant_access_row() from public, anon, authenticated;
revoke execute on function public._guard_restaurant_change() from public, anon, authenticated;
revoke execute on function public._log_support_change() from public, anon, authenticated;
revoke execute on function public.admin_hand_over(uuid) from public, anon;
revoke execute on function public.admin_set_restaurant(uuid, text, boolean) from public, anon;
revoke execute on function public.owner_grant_support(uuid, int) from public, anon;
revoke execute on function public.owner_revoke_support(uuid) from public, anon;
grant execute on function public.abweb_setup(uuid) to anon, authenticated;
grant execute on function public.abweb_support(uuid) to anon, authenticated;
grant execute on function public.can_see_menu(uuid) to anon, authenticated;
grant execute on function public.can_edit_menu(uuid) to authenticated;
grant execute on function public.admin_hand_over(uuid) to authenticated;
grant execute on function public.admin_set_restaurant(uuid, text, boolean) to authenticated;
grant execute on function public.owner_grant_support(uuid, int) to authenticated;
grant execute on function public.owner_revoke_support(uuid) to authenticated;
