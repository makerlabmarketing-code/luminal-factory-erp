export type ExpenseGroup = 'PAYROLL' | 'MATERIAL' | 'OTHER';

export type LedgerPeriodMode = 'quarter' | 'month' | 'all';

export interface ExpenseGroupDefaultPayer {
  code: ExpenseGroup;
  label: string;
  shareholderId: number | null;
}

export interface MonthlyLedgerBreakdown {
  monthPeriod: string;
  cashCapital: number;
  revenue: number;
  income: number;
  fundExpense: number;
  selfPaidByPerson: Array<{ person: string; amount: number }>;
  selfPaidTotal: number;
  totalExpense: number;
  advanceRefunds: number;
  netCashChange: number;
  pending: number;
}

export interface ShareholderContributionSummary {
  shareholderId: number | string;
  name: string;
  cashCapital: number;
  pendingCapital: number;
  selfPaidTotal: number;
  refundedTotal: number;
  selfPaidOutstanding: number;
  totalContribution: number;
  byExpenseGroup: {
    PAYROLL: number;
    MATERIAL: number;
    OTHER: number;
    UNCLASSIFIED: number;
  };
  advances: PersonalAdvance[];
}

export interface FinancialLedgerEntry {
  cancelled_at?: string | null;
  id: number | string;
  type?: string | null;
  sub_type?: string | null;
  category?: string | null;
  amount?: number | string | null;
  bill_url?: string | null;
  requested_by?: string | null;
  is_paid?: boolean | null;
  month_period?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  transaction_date?: string | null;
  description?: string | null;
  project_id?: number | string | null;
  beneficiary_employee_id?: number | string | null;
  beneficiary_name?: string | null;
  beneficiary_external_name?: string | null;
  payer_employee_id?: number | string | null;
  payer_name?: string | null;
  creator_employee_id?: number | string | null;
  payroll_settler_name?: string | null;
  approver_employee_id?: number | string | null;
  approver_name?: string | null;
  payment_confirmer_employee_id?: number | string | null;
  payment_confirmer_name?: string | null;
  reimbursement_requester_employee_id?: number | string | null;
  reimbursement_status?: import('../financeExpenseWorkflow').ReimbursementRequestStatus | null;
  rejection_reason?: string | null;
  source_type?: string | null;
  source_reference?: string | null;
  expense_group?: ExpenseGroup | null;
  idempotency_key?: string | null;
  attachments?: FinanceAttachment[];
  salaryEmailStatus?: import('../salary-payment').SalaryEmailStatus | null;
}

export interface PersonalAdvance {
  ledger_id: number | string;
  shareholder_id: number | string;
  person: string;
  category: string;
  month_period: string;
  expense_group?: ExpenseGroup | null;
  advanced: number | string;
  refunded: number | string;
}

export interface FinanceAttachment {
  id: number | string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  signedUrl?: string | null;
  legacyUrl?: string | null;
  verificationState?: string | null;
}

export interface AdminLedgerMutationInput {
  correctionReason?: string;
  type: string;
  subType?: string | null;
  category: string;
  amount: number;
  monthPeriod: string;
  transactionDate?: string | null;
  description?: string | null;
  projectId?: number | string | null;
  beneficiaryEmployeeId?: number | string | null;
  beneficiaryExternalName?: string | null;
  payerEmployeeId?: number | string | null;
  requestedBy?: string | null;
  isPaid: boolean;
  expenseSourceId?: string | null;
  expenseGroup?: ExpenseGroup | null;
  idempotencyKey?: string | null;
}

export type ExpensePaymentSourceKind = 'COMMON_FUND' | 'SHAREHOLDER';

export interface ExpensePaymentSourceOption {
  id: string;
  label: string;
  kind: ExpensePaymentSourceKind;
  reporterName: string | null;
  isActive: boolean;
}

export interface ShareholderPaymentSourceRow {
  id: number | string;
  name: string | null;
  status: string | null;
}
