import type {
  AdminLedgerMutationInput,
  ExpenseGroupDefaultPayer,
  FinancialLedgerEntry,
  LedgerPeriodMode,
  MonthlyLedgerBreakdown,
  PersonalAdvance,
  ShareholderContributionSummary,
  ShareholderPaymentSourceRow,
} from '@/lib/types/finance';

export interface LedgerResponse {
  mode?: LedgerPeriodMode;
  commonFundBalance: number;
  monthlyBreakdowns: MonthlyLedgerBreakdown[];
  shareholderContributionsPeriod: ShareholderContributionSummary[];
  shareholderContributionsAllTime: ShareholderContributionSummary[];
  expenseGroupDefaults: ExpenseGroupDefaultPayer[];
  canManageTestRecords: boolean;
  personalAdvances: PersonalAdvance[] | null;
  paymentSourceRows: ShareholderPaymentSourceRow[] | null;
  salaryPaymentEmailEnabled: boolean;
  activityHistoryEnabled: boolean;
  canUpdate: boolean;
  ledger: FinancialLedgerEntry[];
  companyBankCode: string;
  companyBankAccount: string;
  transactionTypes: Array<{ code: string; label: string }>;
  contributionTypes: Array<{ code: string; label: string }>;
  extendedSchemaEnabled: boolean;
  attachmentsEnabled: boolean;
  projects: Array<{ id: number | string; name: string }>;
  reimbursementCapabilities: {
    currentEmployeeId: string;
    canApprove: boolean;
    canPay: boolean;
  };
  message?: string;
}

export type LoadLedgerParams =
  | string
  | { mode: 'month'; month: string }
  | { mode: 'quarter'; year: number; quarter: 1 | 2 | 3 | 4 }
  | { mode: 'all' };

export async function transitionAdminReimbursement(
  ledgerId: number | string,
  status: 'APPROVED' | 'REJECTED' | 'PAID',
  reason: string | null = null,
) {
  await payload(await fetch('/api/admin/finance/reimbursements', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ledgerId, status, reason, idempotencyKey: crypto.randomUUID() }),
  }));
}

async function payload(response: Response) {
  const body = await response.json() as { message?: string; [key: string]: unknown };
  if (!response.ok) throw new Error(body.message || 'Không thể xử lý sổ thu chi.');
  return body;
}

export async function loadAdminFinancialLedger(params: LoadLedgerParams): Promise<LedgerResponse> {
  const query = typeof params === 'string'
    ? `month=${encodeURIComponent(params)}`
    : params.mode === 'quarter'
      ? `mode=quarter&year=${encodeURIComponent(String(params.year))}&quarter=${encodeURIComponent(String(params.quarter))}`
      : params.mode === 'all'
        ? 'mode=all'
        : `mode=month&month=${encodeURIComponent(params.month)}`;
  const response = await fetch(`/api/admin/finance/ledger?${query}`, { credentials: 'include', cache: 'no-store' });
  return await payload(response) as unknown as LedgerResponse;
}

export async function createAdminFinancialLedger(input: AdminLedgerMutationInput): Promise<number | string> {
  const response = await fetch('/api/admin/finance/ledger', {
    method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  });
  const body = await payload(response) as { ledgerId?: number | string };
  if (body.ledgerId == null) throw new Error('Không nhận được mã giao dịch vừa tạo.');
  return body.ledgerId;
}

export async function updateAdminFinancialLedger(ledgerId: number | string, input: AdminLedgerMutationInput) {
  const response = await fetch(`/api/admin/finance/ledger/${ledgerId}`, {
    method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  });
  await payload(response);
}

export async function setAdminFinancialLedgerPaid(ledgerId: number | string, isPaid: boolean, salaryMonth?: string, expenseSource?: string) {
  const response = await fetch(`/api/admin/finance/ledger/${ledgerId}`, {
    method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isPaid, salaryMonth, expenseSource }),
  });
  return await payload(response) as { success: boolean; notification?: { status: import('@/lib/salary-payment').SalaryEmailStatus; message: string } };
}

export async function mutatePersonalAdvance(ledgerId: number | string, input:
  { action: 'refundPersonalAdvance'; amount: number; requestId: string }
  | { action: 'changePersonalAdvanceSource'; expenseSource: string },
) {
  await payload(await fetch(`/api/admin/finance/ledger/${ledgerId}`, {
    method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }));
}

export async function retrySalaryLedgerEmail(ledgerId: number | string) {
  return await payload(await fetch(`/api/admin/finance/ledger/${ledgerId}`, { method: 'POST', credentials: 'include' })) as { notification: { status: import('@/lib/salary-payment').SalaryEmailStatus; message: string } };
}

export async function uploadAdminLedgerAttachment(ledgerId: number | string, file: File) {
  const form = new FormData();
  form.set('file', file);
  await payload(await fetch(`/api/admin/finance/ledger/${ledgerId}/attachments`, { method: 'POST', credentials: 'include', body: form }));
}

export async function replaceAdminLedgerAttachment(ledgerId: number | string, attachmentId: number | string, file: File) {
  const form = new FormData();
  form.set('file', file);
  return await payload(await fetch(`/api/admin/finance/ledger/${ledgerId}/attachments/${attachmentId}`, { method: 'PUT', credentials: 'include', body: form })) as { success: boolean; cleanupPending: boolean };
}

export async function removeAdminLedgerAttachment(ledgerId: number | string, attachmentId: number | string) {
  return await payload(await fetch(`/api/admin/finance/ledger/${ledgerId}/attachments/${attachmentId}`, { method: 'DELETE', credentials: 'include' })) as { success: boolean; cleanupPending: boolean };
}
