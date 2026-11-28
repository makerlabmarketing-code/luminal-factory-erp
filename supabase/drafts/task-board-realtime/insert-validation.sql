select
  exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.tasks'::regclass
      and tgname = 'erp_task_board_tasks_inserted'
      and tgenabled = 'O'
      and tgnewtable = 'inserted_tasks'
      and pg_get_triggerdef(oid) like '%AFTER INSERT%FOR EACH STATEMENT%'
  ) as insert_trigger_active,
  exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.tasks'::regclass
      and tgname = 'erp_task_board_status_changed'
      and tgenabled = 'O'
  ) as status_trigger_preserved,
  has_function_privilege('anon', 'erp_task_board_private.broadcast_task_inserts()', 'EXECUTE')
    as anon_can_execute,
  has_function_privilege('authenticated', 'erp_task_board_private.broadcast_task_inserts()', 'EXECUTE')
    as authenticated_can_execute;
