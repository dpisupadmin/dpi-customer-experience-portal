-- Stage 3G.8. Apply before merging/deploying the application changes.
-- Additive migration: existing surveys, scores, and dates are not modified.
begin;

alter table public.customer_surveys
  add column if not exists project_no text;

-- One transaction for the update and audit record; only the trusted backend
-- (service_role) can execute this RPC after checking the administrator's session.
create or replace function public.admin_update_survey_project_details(
  p_admin_id uuid,
  p_reference text,
  p_project_no text,
  p_crew_on_site text,
  p_equipment_on_site text,
  p_expected_project_no text,
  p_expected_crew_on_site text,
  p_expected_equipment_on_site text
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_admin_email text;
  v_row public.customer_surveys%rowtype;
  v_before jsonb;
  v_after jsonb;
begin
  select email into v_admin_email from public.admins
    where id = p_admin_id and is_active = true for share;
  if not found then
    raise exception 'Administrator access is not authorized.';
  end if;

  if p_project_no is null or p_crew_on_site is null or p_equipment_on_site is null
     or char_length(p_project_no) > 120 or char_length(p_crew_on_site) > 500
     or char_length(p_equipment_on_site) > 250 then
    raise exception 'Invalid project details or field length.';
  end if;

  select * into v_row from public.customer_surveys
    where reference_no = p_reference and deleted = false for update;
  if not found then
    raise exception 'Customer survey response not found or already deleted.';
  end if;

  if coalesce(v_row.project_no,'') is distinct from p_expected_project_no
     or coalesce(v_row.crew_on_site,'') is distinct from p_expected_crew_on_site
     or coalesce(v_row.equipment_on_site,'') is distinct from p_expected_equipment_on_site then
    raise exception 'Project details were changed by another administrator. Cancel and refresh the surveys before editing again.';
  end if;

  v_before := jsonb_build_object('project_no',v_row.project_no,
    'crew_on_site',v_row.crew_on_site,'equipment_on_site',v_row.equipment_on_site);
  v_after := jsonb_build_object('project_no',nullif(btrim(p_project_no),''),
    'crew_on_site',nullif(btrim(p_crew_on_site),''),
    'equipment_on_site',nullif(btrim(p_equipment_on_site),''));

  if v_before = v_after then
    return jsonb_build_object('reference',p_reference,'changed',false);
  end if;

  update public.customer_surveys
    set project_no = v_after->>'project_no',
        crew_on_site = v_after->>'crew_on_site',
        equipment_on_site = v_after->>'equipment_on_site'
    where reference_no = p_reference and deleted = false;

  insert into public.admin_audit_log(admin_id,admin_email,reference_no,action,details)
    values(p_admin_id,v_admin_email,p_reference,'UPDATE SURVEY PROJECT DETAILS',
      jsonb_build_object('before',v_before,'after',v_after)::text);

  return jsonb_build_object('reference',p_reference,'changed',true);
end;
$$;

revoke all on function public.admin_update_survey_project_details(uuid,text,text,text,text,text,text,text)
  from public, anon, authenticated;
grant execute on function public.admin_update_survey_project_details(uuid,text,text,text,text,text,text,text)
  to service_role;

notify pgrst, 'reload schema';
commit;
