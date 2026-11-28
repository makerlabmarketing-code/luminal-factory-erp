begin;
drop trigger if exists erp_task_board_tasks_inserted on public.tasks;
drop function if exists erp_task_board_private.broadcast_task_inserts();
commit;
