-- Seguridad (auditoría abWeb Advanced, 17-12): dos funciones internas se podían llamar sin login.
--   * _guard_staff_change(): es de un trigger; los triggers no necesitan este permiso.
--   * admin_overview(): solo para abWeb; anon nunca es admin.
-- is_staff_of / is_manager_of / is_platform_admin / staff_role_in NO se tocan: las usan
-- reglas RLS que también se evalúan para anon (carta pública), y quitarlas rompería la carta.
-- Pegarla dos veces no rompe nada.
revoke execute on function public._guard_staff_change() from public, anon, authenticated;
revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;
