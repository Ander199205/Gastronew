-- abWeb Gastro · migración 9: valoración al final de la visita (estrellas + comentario)
--
-- 1) Tabla visit_feedback: una por visita. El cliente da estrellas y, si quiere, un comentario
--    ("Was können wir besser machen?"). Si tiene perfil de habitual confirmado y lo marca,
--    se guarda con su perfil; si no, va sin nombre.
-- 2) guest_feedback: el cliente la manda desde la pantalla de gracias (hasta 6 h tras pagar,
--    igual que guest_state). Pone también visits.rating.
-- 3) staff_feedback_list: Inhaber y Leitung ven las valoraciones con los datos de la visita
--    (mesa, camarero, horas de cada pedido, media de cocina del día) para la justificación.
-- 4) staff_feedback_save: guardan su justificación (editable) y la marcan como erledigt.
-- Solo Inhaber y Leitung (is_manager_of) leen y escriben. Nadie escribe la tabla directamente.

create table if not exists public.visit_feedback (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  visit_id uuid not null unique references public.visits (id) on delete cascade,
  profile_id uuid references public.guest_profiles (id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 600),
  language text,
  created_at timestamptz not null default now(),
  status text not null default 'neu' check (status in ('neu', 'erledigt')),
  note text check (char_length(note) <= 3000),          -- justificación del jefe
  note_by uuid references public.staff (id) on delete set null,
  note_at timestamptz
);
create index if not exists visit_feedback_rid on public.visit_feedback (restaurant_id, created_at desc);

alter table public.visit_feedback enable row level security;
drop policy if exists "feedback manager read" on public.visit_feedback;
create policy "feedback manager read" on public.visit_feedback for select to authenticated
  using (public.is_manager_of(restaurant_id));

-- ---------------------------------------------------------------- cliente
create or replace function public.guest_feedback(p_token uuid, p_stars int, p_comment text default null, p_with_profile boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.visits; v_stars int := greatest(1, least(coalesce(p_stars, 0), 5)); v_profile uuid;
begin
  v := public._visit_by_token(p_token);
  if v.id is null then raise exception 'unknown_visit'; end if;
  if v.status = 'closed' and v.closed_at < now() - interval '6 hours' then raise exception 'too_late'; end if;
  if p_with_profile then
    select id into v_profile from public.guest_profiles where id = v.guest_profile_id and confirmed_at is not null;
  end if;
  update public.visits set rating = v_stars where id = v.id;
  insert into public.visit_feedback (restaurant_id, visit_id, profile_id, rating, comment, language)
  values (v.restaurant_id, v.id, v_profile, v_stars, nullif(left(trim(coalesce(p_comment, '')), 600), ''), v.language)
  on conflict (visit_id) do update
    set rating = excluded.rating,
        comment = coalesce(excluded.comment, public.visit_feedback.comment),
        profile_id = coalesce(excluded.profile_id, public.visit_feedback.profile_id),
        status = case when excluded.rating <= 3 then 'neu' else public.visit_feedback.status end;
end $$;
revoke execute on function public.guest_feedback(uuid, int, text, boolean) from public;
grant execute on function public.guest_feedback(uuid, int, text, boolean) to anon, authenticated;

-- las estrellas sueltas (sin comentario) también cuentan como valoración
create or replace function public.guest_rate(p_token uuid, p_stars int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.guest_feedback(p_token, p_stars, null, false);
end $$;

-- ---------------------------------------------------------------- Inhaber y Leitung
create or replace function public.staff_feedback_list(p_rid uuid, p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_manager_of(p_rid) then raise exception 'forbidden'; end if;
  return coalesce((
    select jsonb_agg(x order by (x ->> 'created_at') desc) from (
      select jsonb_build_object(
        'id', f.id, 'rating', f.rating, 'comment', f.comment, 'language', f.language,
        'created_at', f.created_at, 'status', f.status, 'note', f.note, 'note_at', f.note_at,
        'note_by', (select display_name from public.staff where id = f.note_by),
        'profile', (select jsonb_build_object('name', p.name, 'visits', p.visits) from public.guest_profiles p where p.id = f.profile_id),
        'visit', jsonb_build_object(
          'table', (select number from public.tables where id = v.table_id),
          'waiter', (select display_name from public.staff where id = v.waiter_id),
          'guests', v.guests, 'opened_by', v.opened_by, 'created_at', v.created_at,
          'bill_requested_at', v.bill_requested_at, 'closed_at', v.closed_at, 'tip_percent', v.tip_percent),
        'orders', coalesce((
          select jsonb_agg(jsonb_build_object('number', o.number, 'status', o.status, 'source', o.source,
                   'created_at', o.created_at, 'accepted_at', o.accepted_at, 'ready_at', o.ready_at, 'served_at', o.served_at,
                   'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty)), '[]'::jsonb)
                             from public.order_items i where i.order_id = o.id))
                 order by o.created_at)
          from public.orders o where o.visit_id = v.id), '[]'::jsonb),
        -- media del día (minutos de pedido a "fertig"), para comparar
        'day_avg_ready', (
          select round(avg(extract(epoch from (o2.ready_at - o2.created_at)) / 60))
          from public.orders o2
          where o2.restaurant_id = v.restaurant_id and o2.ready_at is not null
            and (o2.created_at at time zone 'Europe/Berlin')::date = (v.created_at at time zone 'Europe/Berlin')::date)
      ) as x
      from public.visit_feedback f join public.visits v on v.id = f.visit_id
      where f.restaurant_id = p_rid and f.created_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 366)))
    ) s
  ), '[]'::jsonb);
end $$;
revoke execute on function public.staff_feedback_list(uuid, int) from public, anon;
grant execute on function public.staff_feedback_list(uuid, int) to authenticated;

create or replace function public.staff_feedback_save(p_id uuid, p_note text, p_done boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare f public.visit_feedback;
begin
  select * into f from public.visit_feedback where id = p_id;
  if not found or not public.is_manager_of(f.restaurant_id) then raise exception 'forbidden'; end if;
  update public.visit_feedback
    set note = nullif(left(trim(coalesce(p_note, '')), 3000), ''),
        status = case when p_done then 'erledigt' else 'neu' end,
        note_at = now(),
        note_by = (select id from public.staff where restaurant_id = f.restaurant_id and user_id = auth.uid() limit 1)
    where id = p_id;
end $$;
revoke execute on function public.staff_feedback_save(uuid, text, boolean) from public, anon;
grant execute on function public.staff_feedback_save(uuid, text, boolean) to authenticated;
