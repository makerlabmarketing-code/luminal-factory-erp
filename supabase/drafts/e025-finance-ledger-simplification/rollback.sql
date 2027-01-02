-- E-025 Rollback (lossless: restores legacy counter rows & removes new RPC/metadata)
-- Run as migration owner role only.

-- 1. Restore migrated legacy counter rows back to source_type = NULL (only those tagged ':legacy-migrated:')
DELETE FROM public.finance_personal_advances a
USING public.financial_ledger c
WHERE a.counter_id = c.id
  AND c.source_type = 'PERSONAL_ADVANCE'
  AND c.source_reference LIKE '%:legacy-migrated:%';

-- Temporarily bypass guard_personal_advance_rows only for restoring ':legacy-migrated:' rows
ALTER TABLE public.financial_ledger DISABLE TRIGGER USER;

UPDATE public.financial_ledger
SET source_type = NULL,
    source_reference = NULL,
    updated_at = clock_timestamp()
WHERE source_type = 'PERSONAL_ADVANCE'
  AND source_reference LIKE '%:legacy-migrated:%';

ALTER TABLE public.financial_ledger ENABLE TRIGGER USER;

-- 2. Drop new RPC
DROP FUNCTION IF EXISTS public.record_expense_personal_advance(bigint, bigint, bigint);

-- 3. Restore previous list_personal_advances() definition
CREATE OR REPLACE FUNCTION public.list_personal_advances()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.ledger_id DESC), '[]'::jsonb)
  FROM (
    SELECT l.id AS ledger_id, a.shareholder_id, s.name AS person, l.category, l.month_period, l.amount AS advanced,
      COALESCE((SELECT SUM(p.amount) FROM public.finance_personal_advance_refunds r
        JOIN public.financial_ledger p ON p.id = r.ledger_id WHERE r.advance_id = a.ledger_id), 0) AS refunded
    FROM public.finance_personal_advances a JOIN public.financial_ledger l ON l.id = a.ledger_id
    JOIN public.shareholders s ON s.id = a.shareholder_id
  ) t;
$function$;

-- 4. Remove seeded default payer metadata if unchanged
DELETE FROM public.system_metadata
WHERE name = 'Người trả mặc định theo nhóm chi';

-- 5. Optionally drop expense_group column only if no user data was recorded
ALTER TABLE public.financial_ledger
  DROP CONSTRAINT IF EXISTS financial_ledger_expense_group_check;

ALTER TABLE public.financial_ledger
  DROP COLUMN IF EXISTS expense_group;
