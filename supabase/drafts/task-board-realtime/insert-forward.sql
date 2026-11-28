begin;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_trigger
    where tgrelid = 'public.tasks'::regclass
      and tgname = 'erp_task_board_status_changed'
      and not tgisinternal
  ) or not exists (
    select 1
    from pg_catalog.pg_policies
    where schemaname = 'realtime'
      and tablename = 'messages'
      and policyname = 'erp_task_board_receive'
  ) then
    raise exception 'Install the reviewed task board realtime baseline first';
  end if;
end
$$;

create function erp_task_board_private.broadcast_task_inserts() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send('{}'::jsonb, 'tasks-changed', 'erp:task-board:' || project_id, true)
  from (
    select distinct project_id from inserted_tasks where project_id is not null
  ) as projects;
  return null;
end
$$;

revoke all on function erp_task_board_private.broadcast_task_inserts() from public, anon, authenticated;

create trigger erp_task_board_tasks_inserted
after insert on public.tasks
referencing new table as inserted_tasks
for each statement
execute function erp_task_board_private.broadcast_task_inserts();

commit;
