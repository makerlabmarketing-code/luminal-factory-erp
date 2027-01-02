import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  buildMonthlyBreakdowns,
  buildShareholderContributions,
  computeCommonFundBalance,
  quarterFromMonthInput,
  quarterMonths,
  summarizePeriodLedger,
} from '../services/financialReportingService';
import { validateAdminLedgerMutation } from '../lib/adminFinancialLedger';
import { normalizeExpenseGroupDefaults } from '../lib/system-metadata-defaults';
import type { FinancialLedgerEntry, PersonalAdvance, ShareholderPaymentSourceRow } from '../lib/types/finance';

const source = (path: string) => readFileSync(path, 'utf8');

describe('E-025 finance ledger simplification', () => {
  const shareholders: ShareholderPaymentSourceRow[] = [
    { id: 3, name: 'Nguyễn Sơn Hà', status: 'ACTIVE' },
    { id: 4, name: 'Đào Tùng Duy', status: 'ACTIVE' },
  ];

  const sampleEntries: FinancialLedgerEntry[] = [
    // Cash capital into Tiền chung: 25M Duy + 25M Hà = 50M
    { id: 1, type: 'VON_GOP', sub_type: 'TIEN_MAT', category: 'Góp vốn T10', amount: 25_000_000, requested_by: 'Đào Tùng Duy', month_period: '10/2026', is_paid: true },
    { id: 2, type: 'VON_GOP', sub_type: 'TIEN_MAT', category: 'Góp vốn T10', amount: 25_000_000, requested_by: 'Nguyễn Sơn Hà', month_period: '10/2026', is_paid: true },
    // Common fund expense: 25.799M
    { id: 3, type: 'CHI_PHI', category: 'Thuê xưởng & vận hành', amount: 25_799_000, month_period: '10/2026', is_paid: true, expense_group: 'OTHER' },
    // Duy self-paid material: 16.183M (unified PERSONAL_ADVANCE)
    { id: 4, type: 'CHI_PHI', category: 'Vật tư nhựa & máy', amount: 16_183_000, requested_by: 'Đào Tùng Duy', month_period: '11/2026', is_paid: true, expense_group: 'MATERIAL' },
    { id: 5, type: 'VON_GOP', sub_type: 'HIEN_VAT', source_type: 'PERSONAL_ADVANCE', source_reference: '4:legacy-migrated:5', category: 'Tự chi cho xưởng', amount: 16_183_000, requested_by: 'Đào Tùng Duy', month_period: '11/2026', is_paid: true },
    // Hà self-paid payroll: 6.480M (unified PERSONAL_ADVANCE)
    { id: 6, type: 'CHI_PHI', source_type: 'PAYROLL', category: 'Lương nhân sự', amount: 6_480_000, requested_by: 'Nguyễn Sơn Hà', month_period: '11/2026', is_paid: true, expense_group: 'PAYROLL' },
    { id: 7, type: 'VON_GOP', sub_type: 'HIEN_VAT', source_type: 'PERSONAL_ADVANCE', source_reference: '6:abc', category: 'Ứng tiền cá nhân', amount: 6_480_000, requested_by: 'Nguyễn Sơn Hà', month_period: '11/2026', is_paid: true },
    // Unpaid expense: 2.030M
    { id: 8, type: 'CHI_TIEU', category: 'Chờ thanh toán T12', amount: 2_030_000, month_period: '12/2026', is_paid: false },
  ];

  const sampleAdvances: PersonalAdvance[] = [
    { ledger_id: 4, shareholder_id: 4, person: 'Đào Tùng Duy', category: 'Vật tư nhựa & máy', month_period: '11/2026', expense_group: 'MATERIAL', advanced: 16_183_000, refunded: 0 },
    { ledger_id: 6, shareholder_id: 3, person: 'Nguyễn Sơn Hà', category: 'Lương nhân sự', month_period: '11/2026', expense_group: 'PAYROLL', advanced: 6_480_000, refunded: 0 },
  ];

  it('computes exact Tiền chung hiện có and Q4 totals matching baseline with 0đ drift', () => {
    expect(computeCommonFundBalance(sampleEntries)).toBe(24_201_000);

    const q4 = summarizePeriodLedger(sampleEntries, sampleAdvances);
    expect(q4.cashCapital).toBe(50_000_000);
    expect(q4.revenue).toBe(0);
    expect(q4.fundExpense).toBe(25_799_000);
    expect(q4.selfPaidExpense).toBe(22_663_000);
    expect(q4.totalExpense).toBe(48_462_000);
    expect(q4.pending).toBe(2_030_000);
  });

  it('builds quarter months and monthly breakdowns with per-person self-paid lines', () => {
    expect(quarterFromMonthInput('2026-12')).toEqual({ year: 2026, quarter: 4 });
    expect(quarterMonths(2026, 4)).toEqual(['10/2026', '11/2026', '12/2026']);

    const breakdowns = buildMonthlyBreakdowns(sampleEntries, sampleAdvances, ['10/2026', '11/2026', '12/2026']);
    expect(breakdowns).toHaveLength(3);
    expect(breakdowns[0]).toMatchObject({ monthPeriod: '10/2026', income: 50_000_000, fundExpense: 25_799_000, selfPaidTotal: 0, netCashChange: 24_201_000 });
    expect(breakdowns[1]).toMatchObject({ monthPeriod: '11/2026', income: 0, fundExpense: 0, selfPaidTotal: 22_663_000, netCashChange: 0 });
    expect(breakdowns[1].selfPaidByPerson).toEqual([
      { person: 'Đào Tùng Duy', amount: 16_183_000 },
      { person: 'Nguyễn Sơn Hà', amount: 6_480_000 },
    ]);
    expect(breakdowns[2]).toMatchObject({ monthPeriod: '12/2026', pending: 2_030_000 });
  });

  it('merges cash capital and self-paid expenses into unified shareholder contribution cards', () => {
    const cards = buildShareholderContributions(sampleEntries, sampleAdvances, shareholders, null);
    const ha = cards.find((c) => c.shareholderId === 3)!;
    const duy = cards.find((c) => c.shareholderId === 4)!;

    expect(ha).toMatchObject({
      cashCapital: 25_000_000,
      selfPaidTotal: 6_480_000,
      refundedTotal: 0,
      selfPaidOutstanding: 6_480_000,
      totalContribution: 31_480_000,
      byExpenseGroup: { PAYROLL: 6_480_000, MATERIAL: 0, OTHER: 0, UNCLASSIFIED: 0 },
    });
    expect(duy).toMatchObject({
      cashCapital: 25_000_000,
      selfPaidTotal: 16_183_000,
      refundedTotal: 0,
      selfPaidOutstanding: 16_183_000,
      totalContribution: 41_183_000,
      byExpenseGroup: { PAYROLL: 0, MATERIAL: 16_183_000, OTHER: 0, UNCLASSIFIED: 0 },
    });
  });

  it('allows factory expense without beneficiary and validates expenseGroup', () => {
    const valid = validateAdminLedgerMutation({
      type: 'CHI_PHI',
      category: 'Mua resin đúc',
      amount: 500_000,
      monthPeriod: '12/2026',
      isPaid: true,
      expenseSourceId: 'SHAREHOLDER:4',
      expenseGroup: 'MATERIAL',
    });
    expect(valid.beneficiaryEmployeeId).toBeNull();
    expect(valid.beneficiaryExternalName).toBeNull();
    expect(valid.expenseGroup).toBe('MATERIAL');
  });

  it('normalizes expense group default payer config from system_metadata', () => {
    const defaults = normalizeExpenseGroupDefaults([
      { code: 'PAYROLL', label: 'Lương nhân sự', shareholder_id: 3 },
      { code: 'MATERIAL', label: 'Vật tư – nguyên liệu', shareholder_id: 4 },
      { code: 'OTHER', label: 'Chi khác', shareholder_id: null },
    ]);
    expect(defaults).toEqual([
      { code: 'PAYROLL', label: 'Lương nhân sự', shareholderId: 3 },
      { code: 'MATERIAL', label: 'Vật tư – nguyên liệu', shareholderId: 4 },
      { code: 'OTHER', label: 'Chi khác', shareholderId: null },
    ]);
  });

  it('enforces Tiền chung terminology, server sufficiency check, and safe SQL package', () => {
    const page = source('app/admin/capital/page.tsx');
    const server = source('services/server/adminFinancialLedger.ts');
    const migration = source('supabase/migrations/20261230070000_e025_finance_ledger_simplification.sql');
    const validation = source('supabase/drafts/e025-finance-ledger-simplification/validation.sql');
    const rollback = source('supabase/drafts/e025-finance-ledger-simplification/rollback.sql');

    expect(page).not.toContain('DEFAULT_COMPANY_PAYER_NAME');
    expect(page).toContain('Tiền chung');
    expect(server).toContain('assertCommonFundSufficient');
    expect(server).toContain('record_expense_personal_advance');

    expect(migration).toContain('ADD COLUMN IF NOT EXISTS expense_group text');
    expect(migration).toContain('legacy_counter_mismatch');
    expect(migration).toContain('REVOKE ALL ON FUNCTION public.record_expense_personal_advance(bigint, bigint, bigint) FROM PUBLIC, anon, authenticated');
    expect(migration).toContain('GRANT EXECUTE ON FUNCTION public.record_expense_personal_advance(bigint, bigint, bigint) TO service_role');
    expect(validation).toContain('remaining_legacy_counters');
    expect(rollback).toContain(':legacy-migrated:');
  });
});
