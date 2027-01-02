-- E-025 Post-migration Read-Only Validation

-- 1. Confirm expense_group column & constraint exist
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'financial_ledger'
  AND column_name = 'expense_group';

-- 2. Confirm 0 active legacy '[Đối ứng] Vốn hiện vật:' rows remain unmigrated
SELECT COUNT(*) AS remaining_legacy_counters
FROM public.financial_ledger
WHERE type = 'VON_GOP'
  AND sub_type = 'HIEN_VAT'
  AND source_type IS NULL
  AND cancelled_at IS NULL
  AND category ~ '^\[Đối ứng\] Vốn hiện vật:\s*';

-- 3. Confirm all migrated rows exist in finance_personal_advances
SELECT COUNT(*) AS total_personal_advances
FROM public.finance_personal_advances;

-- 4. Confirm totals invariance (must match baseline with 0đ drift)
SELECT
  COALESCE(SUM(CASE WHEN cancelled_at IS NULL AND is_paid AND type = 'VON_GOP' AND COALESCE(sub_type, '') <> 'HIEN_VAT' AND COALESCE(source_type, '') <> 'PERSONAL_ADVANCE' THEN amount ELSE 0 END), 0) AS total_cash_capital,
  COALESCE(SUM(CASE WHEN cancelled_at IS NULL AND is_paid AND type = 'DOANH_THU' THEN amount ELSE 0 END), 0) AS total_revenue,
  COALESCE(SUM(CASE WHEN cancelled_at IS NULL AND is_paid AND type IN ('CHI_PHI', 'CHI_TIEU', 'HOAN_UNG') THEN amount ELSE 0 END), 0) AS total_paid_expenses,
  COALESCE(SUM(CASE WHEN cancelled_at IS NULL AND is_paid AND source_type = 'PERSONAL_ADVANCE' THEN amount ELSE 0 END), 0) AS total_self_paid,
  COALESCE(SUM(CASE WHEN cancelled_at IS NULL AND is_paid AND source_type = 'PERSONAL_ADVANCE_REFUND' THEN amount ELSE 0 END), 0) AS total_advance_refund
FROM public.financial_ledger;

-- 5. Confirm RPC execute privileges (service_role only; anon/authenticated must be false)
SELECT
  has_function_privilege('anon', 'public.record_expense_personal_advance(bigint,bigint,bigint)', 'EXECUTE') AS anon_can_exec,
  has_function_privilege('authenticated', 'public.record_expense_personal_advance(bigint,bigint,bigint)', 'EXECUTE') AS auth_can_exec,
  has_function_privilege('service_role', 'public.record_expense_personal_advance(bigint,bigint,bigint)', 'EXECUTE') AS service_can_exec;

-- 6. Confirm default payer metadata exists
SELECT id, name, data, is_active
FROM public.system_metadata
WHERE name = 'Người trả mặc định theo nhóm chi';
