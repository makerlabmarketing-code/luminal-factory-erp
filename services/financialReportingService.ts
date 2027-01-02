import {
  businessMonthFromDateInput,
  formatBusinessMonthInput,
  formatBusinessMonthPeriod,
} from '../lib/business-date';
import type { BusinessMonth } from '../lib/business-date';
import { isZeroPayrollObligation } from '../lib/payroll-ledger-link';
import type {
  FinancialLedgerEntry,
  MonthlyLedgerBreakdown,
  PersonalAdvance,
  ShareholderContributionSummary,
  ShareholderPaymentSourceRow,
} from '../lib/types/finance';

export interface FinancialLedgerSummary {
  capital: number;
  cashCapital: number;
  inKindCapital: number;
  revenue: number;
  expense: number;
  pending: number;
  balance: number;
}

export interface MonthlyCashflowSummary {
  name: string;
  thu: number;
  chi: number;
}

const REPORTING_PERIOD_PATTERN = /^(0[1-9]|1[0-2])\/\d{4}$/;

export function reportingPeriodFromMonthInput(monthInput: string): string {
  return formatBusinessMonthPeriod(businessMonthFromDateInput(monthInput));
}

export function monthInputFromReportingPeriod(period: string | null | undefined): string {
  if (!period || !REPORTING_PERIOD_PATTERN.test(period)) return '';

  const [month, year] = period.split('/');
  return formatBusinessMonthInput({ year: Number(year), month: Number(month) });
}

export function isValidReportingPeriod(period: string | null | undefined): boolean {
  if (!period || !REPORTING_PERIOD_PATTERN.test(period)) return false;

  try {
    monthInputFromReportingPeriod(period);
    return true;
  } catch {
    return false;
  }
}

export function compareReportingPeriods(a: string, b: string): number {
  const monthA = parseReportingPeriod(a);
  const monthB = parseReportingPeriod(b);

  return monthA.year === monthB.year ? monthA.month - monthB.month : monthA.year - monthB.year;
}

export function filterLedgerByReportingPeriod(
  ledger: FinancialLedgerEntry[],
  reportingPeriod: string,
): FinancialLedgerEntry[] {
  return ledger.filter((entry) => entry.month_period === reportingPeriod);
}

export function summarizeFinancialLedger(ledger: FinancialLedgerEntry[]): FinancialLedgerSummary {
  const initial: FinancialLedgerSummary = {
    capital: 0,
    cashCapital: 0,
    inKindCapital: 0,
    revenue: 0,
    expense: 0,
    pending: 0,
    balance: 0,
  };

  let advanceRefunds = 0;
  let personalFunding = 0;
  const summary = ledger.reduce<FinancialLedgerSummary>((result, entry) => {
    if (entry.cancelled_at) return result;
    const amount = ledgerAmount(entry);

    if (!entry.is_paid) {
      result.pending += amount;
      return result;
    }

    if (entry.source_type === 'PERSONAL_ADVANCE') {
      personalFunding += amount;
    } else if (entry.type === 'VON_GOP') {
      result.capital += amount;
      if (entry.sub_type === 'HIEN_VAT') result.inKindCapital += amount;
      else result.cashCapital += amount;
    } else if (entry.type === 'DOANH_THU') {
      result.revenue += amount;
    } else if (entry.source_type === 'PERSONAL_ADVANCE_REFUND') {
      advanceRefunds += amount;
    } else if (isExpenseType(entry.type)) {
      result.expense += amount;
    }

    return result;
  }, initial);

  summary.balance = summary.capital + summary.revenue - summary.expense + personalFunding - advanceRefunds;
  return summary;
}

export function personalAdvanceExpenseIds(ledger: FinancialLedgerEntry[]) {
  return new Set(ledger.filter(row => row.source_type === 'PERSONAL_ADVANCE' && row.is_paid && !row.cancelled_at)
    .map(row => row.source_reference?.split(':')[0]));
}

export function groupPaidLedgerCashflowByReportingPeriod(
  ledger: FinancialLedgerEntry[],
): MonthlyCashflowSummary[] {
  const groupedByPeriod: Record<string, MonthlyCashflowSummary> = {};

  const personalExpenses = personalAdvanceExpenseIds(ledger);
  ledger.forEach((entry) => {
    if (!entry.is_paid || !isValidReportingPeriod(entry.month_period)) return;

    const period = entry.month_period as string;
    if (entry.cancelled_at || entry.source_type === 'PERSONAL_ADVANCE' || personalExpenses.has(String(entry.id))) return;
    const amount = ledgerAmount(entry);

    if (!groupedByPeriod[period]) {
      groupedByPeriod[period] = { name: period, thu: 0, chi: 0 };
    }

    if (entry.type === 'VON_GOP' || entry.type === 'DOANH_THU') {
      groupedByPeriod[period].thu += amount;
    } else if (isExpenseType(entry.type)) {
      groupedByPeriod[period].chi += amount;
    }
  });

  return Object.values(groupedByPeriod).sort((a, b) => compareReportingPeriods(a.name, b.name));
}

function parseReportingPeriod(period: string): BusinessMonth {
  if (!isValidReportingPeriod(period)) {
    throw new Error(`Invalid reporting period: ${period}`);
  }

  const [month, year] = period.split('/');
  return { year: Number(year), month: Number(month) };
}

function ledgerAmount(entry: FinancialLedgerEntry): number {
  return Number(entry.amount) || 0;
}

function isExpenseType(type: string | null | undefined): boolean {
  return type === 'CHI_PHI' || type === 'CHI_TIEU' || type === 'HOAN_UNG';
}

function isLegacyCounterEntry(entry: FinancialLedgerEntry): boolean {
  return entry.type === 'VON_GOP'
    && entry.sub_type === 'HIEN_VAT'
    && entry.source_type !== 'PERSONAL_ADVANCE'
    && /^\[(Đối ứng|Hủy đối ứng)\]/.test(entry.category || '');
}

export function quarterFromMonthInput(monthInput: string): { year: number; quarter: 1 | 2 | 3 | 4 } {
  const { year, month } = businessMonthFromDateInput(monthInput);
  const quarter = (Math.floor((month - 1) / 3) + 1) as 1 | 2 | 3 | 4;
  return { year, quarter };
}

export function quarterMonths(year: number, quarter: 1 | 2 | 3 | 4): string[] {
  const startMonth = (quarter - 1) * 3 + 1;
  return [0, 1, 2].map((offset) => formatBusinessMonthPeriod({ year, month: startMonth + offset }));
}

export function previousMonthPeriod(period: string): string | null {
  if (!isValidReportingPeriod(period)) return null;
  const { year, month } = parseReportingPeriod(period);
  return month === 1
    ? formatBusinessMonthPeriod({ year: year - 1, month: 12 })
    : formatBusinessMonthPeriod({ year, month: month - 1 });
}

export interface PeriodLedgerSummary {
  cashCapital: number;
  revenue: number;
  income: number;
  fundExpense: number;
  selfPaidExpense: number;
  totalExpense: number;
  advanceRefunds: number;
  pending: number;
}

/**
 * Compute cumulative Tiền chung hiện có across all non-cancelled paid rows.
 * Tiền chung hiện có = Q_in + R_in - E_fund - A_refund.
 * Self-paid shareholder expenses (E_self) do not enter or leave Tiền chung.
 */
export function computeCommonFundBalance(allEntries: FinancialLedgerEntry[]): number {
  let cashCapital = 0;
  let revenue = 0;
  let paidExpenses = 0;
  let selfPaidOffsets = 0;
  let advanceRefunds = 0;

  for (const entry of allEntries) {
    if (entry.cancelled_at || !entry.is_paid) continue;
    const amount = ledgerAmount(entry);

    if (entry.source_type === 'PERSONAL_ADVANCE') {
      selfPaidOffsets += amount;
    } else if (entry.type === 'VON_GOP' && entry.sub_type === 'HIEN_VAT') {
      selfPaidOffsets += amount;
    } else if (entry.type === 'VON_GOP') {
      cashCapital += amount;
    } else if (entry.type === 'DOANH_THU') {
      revenue += amount;
    } else if (entry.source_type === 'PERSONAL_ADVANCE_REFUND') {
      advanceRefunds += amount;
    } else if (isExpenseType(entry.type)) {
      paidExpenses += amount;
    }
  }

  return cashCapital + revenue - (paidExpenses - selfPaidOffsets) - advanceRefunds;
}

export function summarizePeriodLedger(
  entries: FinancialLedgerEntry[],
  personalAdvances: PersonalAdvance[] | null = null,
): PeriodLedgerSummary {
  const advanceByLedgerId = new Map<string, PersonalAdvance>();
  for (const advance of personalAdvances || []) {
    advanceByLedgerId.set(String(advance.ledger_id), advance);
  }

  let cashCapital = 0;
  let revenue = 0;
  let totalExpense = 0;
  let selfPaidFromLinks = 0;
  let legacySelfPaidOffsets = 0;
  let advanceRefunds = 0;
  let pending = 0;

  for (const entry of entries) {
    if (entry.cancelled_at) continue;
    const amount = ledgerAmount(entry);

    if (!entry.is_paid) {
      if (!isZeroPayrollObligation(entry)) pending += amount;
      continue;
    }

    if (entry.source_type === 'PERSONAL_ADVANCE') {
      continue;
    }

    if (entry.type === 'VON_GOP') {
      if (entry.sub_type === 'HIEN_VAT') {
        legacySelfPaidOffsets += amount;
      } else {
        cashCapital += amount;
      }
    } else if (entry.type === 'DOANH_THU') {
      revenue += amount;
    } else if (entry.source_type === 'PERSONAL_ADVANCE_REFUND') {
      advanceRefunds += amount;
    } else if (isExpenseType(entry.type)) {
      totalExpense += amount;
      if (advanceByLedgerId.has(String(entry.id))) {
        selfPaidFromLinks += amount;
      }
    }
  }

  const selfPaidExpense = Math.min(totalExpense, selfPaidFromLinks + legacySelfPaidOffsets);
  const fundExpense = Math.max(0, totalExpense - selfPaidExpense);

  return {
    cashCapital,
    revenue,
    income: cashCapital + revenue,
    fundExpense,
    selfPaidExpense,
    totalExpense,
    advanceRefunds,
    pending,
  };
}

export function buildMonthlyBreakdowns(
  entries: FinancialLedgerEntry[],
  personalAdvances: PersonalAdvance[] | null,
  months: string[],
): MonthlyLedgerBreakdown[] {
  const advanceByLedgerId = new Map<string, PersonalAdvance>();
  for (const advance of personalAdvances || []) {
    advanceByLedgerId.set(String(advance.ledger_id), advance);
  }

  return months.map((monthPeriod) => {
    const monthEntries = entries.filter((entry) => entry.month_period === monthPeriod && !entry.cancelled_at);
    const summary = summarizePeriodLedger(monthEntries, personalAdvances);

    const selfByPerson = new Map<string, number>();
    for (const entry of monthEntries) {
      if (!entry.is_paid) continue;
      const amount = ledgerAmount(entry);
      if (isExpenseType(entry.type)) {
        const linked = advanceByLedgerId.get(String(entry.id));
        if (linked) {
          selfByPerson.set(linked.person, (selfByPerson.get(linked.person) || 0) + amount);
        }
      } else if (isLegacyCounterEntry(entry)) {
        const person = entry.requested_by?.trim() || 'Cổ đông';
        selfByPerson.set(person, (selfByPerson.get(person) || 0) + amount);
      }
    }

    const selfPaidByPerson = Array.from(selfByPerson.entries())
      .filter(([, amount]) => amount > 0)
      .map(([person, amount]) => ({ person, amount }))
      .sort((a, b) => b.amount - a.amount);

    return {
      monthPeriod,
      cashCapital: summary.cashCapital,
      revenue: summary.revenue,
      income: summary.income,
      fundExpense: summary.fundExpense,
      selfPaidByPerson,
      selfPaidTotal: summary.selfPaidExpense,
      totalExpense: summary.totalExpense,
      advanceRefunds: summary.advanceRefunds,
      netCashChange: summary.income - summary.fundExpense - summary.advanceRefunds,
      pending: summary.pending,
    };
  });
}

export function buildShareholderContributions(
  entries: FinancialLedgerEntry[],
  personalAdvances: PersonalAdvance[] | null,
  shareholders: ShareholderPaymentSourceRow[] | null,
  periodMonths: Set<string> | null,
): ShareholderContributionSummary[] {
  const byName = new Map<string, ShareholderContributionSummary>();
  const idByName = new Map<string, number | string>();

  for (const row of shareholders || []) {
    const name = row.name?.trim();
    if (!name || row.status !== 'ACTIVE') continue;
    idByName.set(name, row.id);
    byName.set(name, {
      shareholderId: row.id,
      name,
      cashCapital: 0,
      pendingCapital: 0,
      selfPaidTotal: 0,
      refundedTotal: 0,
      selfPaidOutstanding: 0,
      totalContribution: 0,
      byExpenseGroup: { PAYROLL: 0, MATERIAL: 0, OTHER: 0, UNCLASSIFIED: 0 },
      advances: [],
    });
  }

  const ensure = (name: string, explicitId?: number | string) => {
    const existing = byName.get(name);
    if (existing) return existing;
    const created: ShareholderContributionSummary = {
      shareholderId: explicitId ?? idByName.get(name) ?? name,
      name,
      cashCapital: 0,
      pendingCapital: 0,
      selfPaidTotal: 0,
      refundedTotal: 0,
      selfPaidOutstanding: 0,
      totalContribution: 0,
      byExpenseGroup: { PAYROLL: 0, MATERIAL: 0, OTHER: 0, UNCLASSIFIED: 0 },
      advances: [],
    };
    byName.set(name, created);
    return created;
  };

  for (const entry of entries) {
    if (entry.cancelled_at) continue;
    if (periodMonths && (!entry.month_period || !periodMonths.has(entry.month_period))) continue;
    if (entry.type !== 'VON_GOP' || entry.source_type === 'PERSONAL_ADVANCE') continue;

    const amount = ledgerAmount(entry);
    const name = entry.payer_name?.trim() || entry.requested_by?.trim() || 'Chưa xác định';
    const card = ensure(name);

    if (!entry.is_paid) {
      if (entry.source_type === 'MONTHLY_CAPITAL') card.pendingCapital += amount;
      continue;
    }

    if (entry.sub_type === 'HIEN_VAT') {
      // Unmigrated legacy counter fallback before Slice 2 SQL runs
      card.selfPaidTotal += amount;
      card.byExpenseGroup.UNCLASSIFIED += amount;
    } else {
      card.cashCapital += amount;
    }
  }

  for (const advance of personalAdvances || []) {
    if (periodMonths && !periodMonths.has(advance.month_period)) continue;
    const card = ensure(advance.person, advance.shareholder_id);
    const advanced = Number(advance.advanced) || 0;
    const refunded = Number(advance.refunded) || 0;
    card.selfPaidTotal += advanced;
    card.refundedTotal += refunded;
    const groupKey = advance.expense_group ?? 'UNCLASSIFIED';
    card.byExpenseGroup[groupKey] += advanced;
    card.advances.push(advance);
  }

  return Array.from(byName.values()).map((card) => {
    const selfPaidOutstanding = Math.max(0, card.selfPaidTotal - card.refundedTotal);
    return {
      ...card,
      selfPaidOutstanding,
      totalContribution: card.cashCapital + selfPaidOutstanding,
    };
  });
}
