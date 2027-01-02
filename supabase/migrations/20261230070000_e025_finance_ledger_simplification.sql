-- E-025: Simplify Finance Ledger (expense_group, unified shareholder self-paid advances, default payer metadata)
-- Safe, idempotent, zero physical deletes, fail-closed legacy counter migration.

-- 1. Add nullable expense_group column with constrained values
ALTER TABLE public.financial_ledger
  ADD COLUMN IF NOT EXISTS expense_group text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'financial_ledger_expense_group_check'
      AND conrelid = 'public.financial_ledger'::regclass
  ) THEN
    ALTER TABLE public.financial_ledger
      ADD CONSTRAINT financial_ledger_expense_group_check
      CHECK (expense_group IS NULL OR expense_group IN ('PAYROLL', 'MATERIAL', 'OTHER'));
  END IF;
END $$;

-- Backfill PAYROLL group strictly from linked payroll source_type (never guess from free-text category)
UPDATE public.financial_ledger
SET expense_group = 'PAYROLL'
WHERE expense_group IS NULL
  AND source_type IN ('PAYROLL', 'PAYROLL_SUPPLEMENT');

-- 2. Extend list_personal_advances() with expense_group and cancelled_at filter
CREATE OR REPLACE FUNCTION public.list_personal_advances()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.ledger_id DESC), '[]'::jsonb)
  FROM (
    SELECT
      l.id AS ledger_id,
      a.shareholder_id,
      s.name AS person,
      l.category,
      l.month_period,
      l.expense_group,
      l.amount AS advanced,
      COALESCE((
        SELECT SUM(p.amount)
        FROM public.finance_personal_advance_refunds r
        JOIN public.financial_ledger p ON p.id = r.ledger_id
        WHERE r.advance_id = a.ledger_id
          AND p.cancelled_at IS NULL
      ), 0) AS refunded
    FROM public.finance_personal_advances a
    JOIN public.financial_ledger l ON l.id = a.ledger_id
    JOIN public.shareholders s ON s.id = a.shareholder_id
    WHERE l.cancelled_at IS NULL
  ) t;
$function$;

-- 3. Service-role-only RPC for linking regular self-paid expenses (CHI_PHI / CHI_TIEU) by ID
CREATE OR REPLACE FUNCTION public.record_expense_personal_advance(
  p_ledger_id bigint,
  p_shareholder_id bigint,
  p_actor_id bigint
)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  original public.financial_ledger%rowtype;
  previous public.finance_personal_advances%rowtype;
  source_name text;
  counter bigint;
BEGIN
  SELECT * INTO original
  FROM public.financial_ledger
  WHERE id = p_ledger_id
  FOR UPDATE;

  IF NOT FOUND
     OR original.cancelled_at IS NOT NULL
     OR original.is_paid IS DISTINCT FROM true
     OR original.amount IS NULL
     OR original.amount <= 0
     OR original.type NOT IN ('CHI_PHI', 'CHI_TIEU')
  THEN
    RAISE EXCEPTION 'advance_expense_invalid' USING errcode = '22023';
  END IF;

  SELECT * INTO previous
  FROM public.finance_personal_advances
  WHERE ledger_id = original.id;

  IF previous.shareholder_id IS NOT DISTINCT FROM p_shareholder_id THEN
    RETURN previous.counter_id;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.finance_personal_advance_refunds
    WHERE advance_id = original.id
  ) THEN
    RAISE EXCEPTION 'advance_already_refunded' USING errcode = '22023';
  END IF;

  IF p_shareholder_id IS NOT NULL THEN
    SELECT name INTO source_name
    FROM public.shareholders
    WHERE id = p_shareholder_id AND status = 'ACTIVE';

    IF NULLIF(btrim(source_name), '') IS NULL THEN
      RAISE EXCEPTION 'advance_shareholder_invalid' USING errcode = '22023';
    END IF;
  END IF;

  PERFORM set_config('app.activity_actor', COALESCE(p_actor_id::text, ''), true);

  IF previous.counter_id IS NOT NULL THEN
    DELETE FROM public.finance_personal_advances WHERE ledger_id = original.id;
    UPDATE public.financial_ledger
    SET cancelled_at = clock_timestamp(), updated_at = clock_timestamp()
    WHERE id = previous.counter_id;
  END IF;

  IF p_shareholder_id IS NOT NULL THEN
    INSERT INTO public.financial_ledger (
      type, sub_type, category, amount, month_period, transaction_date,
      requested_by, is_paid, payment_status, creator_employee_id, source_type, source_reference
    )
    VALUES (
      'VON_GOP', 'HIEN_VAT', 'Tự chi cho xưởng', original.amount, original.month_period, original.transaction_date,
      source_name, true, 'PAID', p_actor_id, 'PERSONAL_ADVANCE', original.id::text || ':' || gen_random_uuid()::text
    )
    RETURNING id INTO counter;

    INSERT INTO public.finance_personal_advances (ledger_id, shareholder_id, counter_id, actor_id)
    VALUES (original.id, p_shareholder_id, counter, COALESCE(p_actor_id, p_shareholder_id));
  END IF;

  RETURN counter;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_expense_personal_advance(bigint, bigint, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_expense_personal_advance(bigint, bigint, bigint) TO service_role;

-- 4. Migrate legacy '[Đối ứng] Vốn hiện vật: ...' counter rows into finance_personal_advances (fail-closed 1-1)
DO $$
DECLARE
  v_total_legacy integer;
  v_matched_legacy integer;
  rec record;
BEGIN
  SELECT COUNT(*) INTO v_total_legacy
  FROM public.financial_ledger
  WHERE type = 'VON_GOP'
    AND sub_type = 'HIEN_VAT'
    AND source_type IS NULL
    AND cancelled_at IS NULL
    AND category ~ '^\[Đối ứng\] Vốn hiện vật:\s*';

  IF v_total_legacy = 0 THEN
    RETURN;
  END IF;

  WITH legacy_counters AS (
    SELECT
      id AS counter_id,
      amount AS counter_amount,
      requested_by AS counter_person,
      month_period AS counter_month,
      regexp_replace(category, '^\[Đối ứng\] Vốn hiện vật:\s*', '') AS target_category
    FROM public.financial_ledger
    WHERE type = 'VON_GOP'
      AND sub_type = 'HIEN_VAT'
      AND source_type IS NULL
      AND cancelled_at IS NULL
      AND category ~ '^\[Đối ứng\] Vốn hiện vật:\s*'
  ),
  matched AS (
    SELECT
      lc.counter_id,
      COUNT(e.id) AS match_count,
      MIN(e.id) AS expense_id,
      MIN(e.amount) AS expense_amount,
      MIN(s.id) AS shareholder_id
    FROM legacy_counters lc
    LEFT JOIN public.financial_ledger e
      ON e.type IN ('CHI_PHI', 'CHI_TIEU')
      AND e.category = lc.target_category
      AND e.month_period = lc.counter_month
      AND e.cancelled_at IS NULL
      AND e.requested_by IS NOT DISTINCT FROM lc.counter_person
    LEFT JOIN public.shareholders s
      ON s.name = lc.counter_person
      AND s.status = 'ACTIVE'
    GROUP BY lc.counter_id, lc.counter_amount
    HAVING COUNT(e.id) = 1
       AND MIN(e.amount) = lc.counter_amount
       AND MIN(s.id) IS NOT NULL
  )
  SELECT COUNT(*) INTO v_matched_legacy FROM matched;

  IF v_matched_legacy <> v_total_legacy THEN
    RAISE EXCEPTION 'legacy_counter_mismatch: matched % of % rows', v_matched_legacy, v_total_legacy;
  END IF;

  FOR rec IN
    WITH legacy_counters AS (
      SELECT
        id AS counter_id,
        amount AS counter_amount,
        requested_by AS counter_person,
        month_period AS counter_month,
        regexp_replace(category, '^\[Đối ứng\] Vốn hiện vật:\s*', '') AS target_category
      FROM public.financial_ledger
      WHERE type = 'VON_GOP'
        AND sub_type = 'HIEN_VAT'
        AND source_type IS NULL
        AND cancelled_at IS NULL
        AND category ~ '^\[Đối ứng\] Vốn hiện vật:\s*'
    )
    SELECT
      lc.counter_id,
      e.id AS expense_id,
      s.id AS shareholder_id,
      COALESCE(e.creator_employee_id, s.id) AS actor_id
    FROM legacy_counters lc
    JOIN public.financial_ledger e
      ON e.type IN ('CHI_PHI', 'CHI_TIEU')
      AND e.category = lc.target_category
      AND e.month_period = lc.counter_month
      AND e.cancelled_at IS NULL
      AND e.requested_by IS NOT DISTINCT FROM lc.counter_person
      AND e.amount = lc.counter_amount
    JOIN public.shareholders s
      ON s.name = lc.counter_person
      AND s.status = 'ACTIVE'
    ORDER BY lc.counter_id
  LOOP
    UPDATE public.financial_ledger
    SET source_type = 'PERSONAL_ADVANCE',
        source_reference = rec.expense_id::text || ':legacy-migrated:' || rec.counter_id::text,
        updated_at = clock_timestamp()
    WHERE id = rec.counter_id;

    INSERT INTO public.finance_personal_advances (ledger_id, shareholder_id, counter_id, actor_id)
    VALUES (rec.expense_id, rec.shareholder_id, rec.counter_id, rec.actor_id)
    ON CONFLICT (ledger_id) DO NOTHING;
  END LOOP;
END $$;

-- 5. Seed default payer mapping per expense group in system_metadata (idempotent, no hardcoded names in app code)
INSERT INTO public.system_metadata (name, data, is_active)
SELECT
  'Người trả mặc định theo nhóm chi',
  jsonb_build_array(
    jsonb_build_object(
      'code', 'PAYROLL',
      'label', 'Lương nhân sự',
      'shareholder_id', (SELECT id FROM public.shareholders WHERE status = 'ACTIVE' AND name = 'Nguyễn Sơn Hà' ORDER BY id LIMIT 1)
    ),
    jsonb_build_object(
      'code', 'MATERIAL',
      'label', 'Vật tư – nguyên liệu',
      'shareholder_id', (SELECT id FROM public.shareholders WHERE status = 'ACTIVE' AND name = 'Đào Tùng Duy' ORDER BY id LIMIT 1)
    ),
    jsonb_build_object(
      'code', 'OTHER',
      'label', 'Chi khác',
      'shareholder_id', NULL
    )
  ),
  true
WHERE NOT EXISTS (
  SELECT 1 FROM public.system_metadata WHERE name = 'Người trả mặc định theo nhóm chi'
);
