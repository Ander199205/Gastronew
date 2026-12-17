-- abWeb Portal · un solo login para todos (fase 3, paso 1)
--
-- Hasta ahora el portal solo conocía a abWeb (platform_admins) y al personal de cada restaurante (staff).
-- Ahora también conoce a los CLIENTES de abWeb (Be-keen, Elli Care, Salon Lea…), que antes vivían
-- en una hoja de cálculo. Cada cliente tiene módulos (web, gastro, whatsapp, seo…) que abWeb activa.
-- Un restaurante de Gastro es un cliente con el módulo «gastro» y su restaurant_id.
--
-- Quién ve qué (RLS):
--   * abWeb (platform_admins): todos los clientes y módulos.
--   * Un miembro del cliente: solo su cliente y sus módulos (lectura). No los cambia.
--   * Nadie más ve nada.
-- La regla del traspaso (migración 7) sigue igual: abWeb no ve los datos del restaurante entregado.
-- Pegarla dos veces no rompe nada.

-- ---------------------------------------------------------------- tablas
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  contact_name text,
  contact_email text,
  package text not null default 'start' check (package in ('start', 'service', 'komplett', 'pilot', 'individuell')),
  status text not null default 'aktiv' check (status in ('angebot', 'aktiv', 'pausiert', 'beendet')),
  restaurant_id uuid unique references public.restaurants (id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.client_members (
  client_id uuid not null references public.clients (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (client_id, user_id)
);
create index if not exists client_members_user on public.client_members (user_id);

-- Módulos que se pueden activar por cliente. «demnaechst» = se ve como «Demnächst», no se puede usar.
create table if not exists public.portal_modules (
  key text primary key,
  name text not null,
  description text not null default '',
  state text not null default 'live' check (state in ('live', 'demnaechst')),
  sort int not null default 0
);
insert into public.portal_modules (key, name, description, state, sort) values
  ('web',      'Website',                 'Deine Website: Inhalte, Anfragen und Status.',                'live',       10),
  ('gastro',   'abWeb Gastro',            'QR-Speisekarte, Bestellung am Tisch, Kellner- und Küchen-App.', 'live',     20),
  ('anfragen', 'Anfragen',                'Anfragen aus deinem Website-Formular.',                       'demnaechst', 30),
  ('whatsapp', 'WhatsApp',                'Nachrichten an deine Kundschaft.',                            'demnaechst', 40),
  ('seo',      'Sichtbarkeit',            'Monatlicher SEO-Bericht.',                                    'demnaechst', 50),
  ('belege',   'Belege',                  'Belege für die Steuerberatung.',                              'demnaechst', 60),
  ('telefon',  'Telefon-Assistent',       'KI-Assistent am Telefon.',                                    'demnaechst', 70)
on conflict (key) do nothing;

create table if not exists public.client_modules (
  client_id uuid not null references public.clients (id) on delete cascade,
  module text not null references public.portal_modules (key) on delete cascade,
  active boolean not null default true,
  since timestamptz not null default now(),
  primary key (client_id, module)
);
create index if not exists client_modules_module on public.client_modules (module);

-- ---------------------------------------------------------------- ayudantes
create or replace function public.is_client_member(cid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.client_members where client_id = cid and user_id = (select auth.uid()));
$$;

-- Adónde va cada persona al entrar en el portal (un solo login).
-- Devuelve: admin | client | owner | manager | waiter | kitchen | none, y el cliente o restaurante.
create or replace function public.portal_whoami()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case
    when public.is_platform_admin() then jsonb_build_object('kind', 'admin')
    when exists (select 1 from public.client_members m where m.user_id = (select auth.uid())) then
      (select jsonb_build_object('kind', 'client', 'client_id', m.client_id)
         from public.client_members m where m.user_id = (select auth.uid()) order by m.created_at limit 1)
    when exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active) then
      (select jsonb_build_object('kind', s.role::text, 'restaurant_id', s.restaurant_id)
         from public.staff s where s.user_id = (select auth.uid()) and s.active
         order by array_position(array['owner','manager','waiter','kitchen']::public.staff_role[], s.role) limit 1)
    else jsonb_build_object('kind', 'none')
  end;
$$;
revoke execute on function public.portal_whoami() from public, anon;
grant execute on function public.portal_whoami() to authenticated;
revoke execute on function public.is_client_member(uuid) from public, anon;
grant execute on function public.is_client_member(uuid) to authenticated;

-- ---------------------------------------------------------------- RLS
alter table public.clients enable row level security;
alter table public.client_members enable row level security;
alter table public.portal_modules enable row level security;
alter table public.client_modules enable row level security;

drop policy if exists clients_admin on public.clients;
create policy clients_admin on public.clients for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
drop policy if exists clients_member_read on public.clients;
create policy clients_member_read on public.clients for select to authenticated
  using ((select public.is_client_member(id)));

drop policy if exists client_members_admin on public.client_members;
create policy client_members_admin on public.client_members for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
drop policy if exists client_members_self on public.client_members;
create policy client_members_self on public.client_members for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists portal_modules_read on public.portal_modules;
create policy portal_modules_read on public.portal_modules for select to authenticated using (true);
drop policy if exists portal_modules_admin on public.portal_modules;
create policy portal_modules_admin on public.portal_modules for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));

drop policy if exists client_modules_admin on public.client_modules;
create policy client_modules_admin on public.client_modules for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
drop policy if exists client_modules_member_read on public.client_modules;
create policy client_modules_member_read on public.client_modules for select to authenticated
  using ((select public.is_client_member(client_id)));
