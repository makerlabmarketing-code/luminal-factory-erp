// app/admin/capital/page.tsx
'use client';

import { CommonTable, TableLoadingRows } from '@/component/data-table/CommonTable';
import { isSalaryLedger, normalizeSalaryMonth } from '@/lib/salary-payment';
import { payrollMonthFromLedgerPeriod, isLinkedPayrollLedger } from '@/lib/payroll-ledger-link';
import { retrySalaryLedgerEmail } from '@/services/adminFinancialLedgerService';
import { useId, useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import AdminSidePanel from '@/component/AdminSidePanel';
import ActivityHistoryDialog from '@/component/ActivityHistoryDialog';
import { validateCorrectionReason } from '@/lib/activity-history';
import { supabase } from '@/utils/supabase/client';
import { useNotification } from '@/component/NotificationContext';
import { useGlobalLoading } from '@/component/GlobalLoading';
import MonthPicker from '@/component/MonthPicker';
import LedgerMetrics from './components/LedgerMetrics';
import MonthlyBreakdownSection from './components/MonthlyBreakdownSection';
import LedgerTable, { LedgerTableHeader } from './components/LedgerTable';
import { TestLedgerDialog } from './TestLedgerDialog';
import CapitalShareCard from './components/CapitalShareCard';
import MonthlyCapitalSettings from './components/MonthlyCapitalSettings';
import type {
  AdminLedgerMutationInput,
  ExpenseGroup,
  ExpenseGroupDefaultPayer,
  ExpensePaymentSourceOption,
  FinanceAttachment,
  FinancialLedgerEntry,
  LedgerPeriodMode,
  MonthlyLedgerBreakdown,
  PersonalAdvance,
  ShareholderContributionSummary,
  ShareholderPaymentSourceRow,
} from '@/lib/types/finance';
import {
  CONFIRM_PAID_LABEL,
  FINANCE_ATTACHMENT_POLICY,
  MISSING_EMPLOYEE_PAYMENT_INFO_MESSAGE,
  buildBeneficiaryVietQrUrl,
  validateFinanceAttachment,
} from '@/lib/financeExpenseWorkflow';
import {
  DEFAULT_CAPITAL_CONTRIBUTION_TYPES,
  DEFAULT_EXPENSE_GROUP_DEFAULTS,
  DEFAULT_FINANCIAL_TRANSACTION_TYPES,
  EXPENSE_GROUP_LABELS,
  type SystemMetadataOption,
} from '@/lib/system-metadata-defaults';
import {
  isValidReportingPeriod,
  monthInputFromReportingPeriod,
  quarterFromMonthInput,
  reportingPeriodFromMonthInput,
  summarizePeriodLedger,
} from '@/services/financialReportingService';
import {
  createAdminFinancialLedger,
  loadAdminFinancialLedger,
  mutatePersonalAdvance,
  removeAdminLedgerAttachment,
  replaceAdminLedgerAttachment,
  setAdminFinancialLedgerPaid,
  transitionAdminReimbursement,
  updateAdminFinancialLedger,
  uploadAdminLedgerAttachment,
  type LoadLedgerParams,
} from '@/services/adminFinancialLedgerService';
import {
  PiggyBank, Plus, ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight,
} from 'lucide-react';

const formatCurrency = (value: string) => {
  if (!value) return '';
  const onlyNumbers = value.replace(/[^0-9]/g, '');
  return onlyNumbers.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const parseCurrency = (value: string) => {
  if (!value) return 0;
  return Number(value.replace(/,/g, ''));
};

const COMMON_FUND_SOURCE_ID = 'QUY_CHUNG';
type LedgerIssueField = 'category' | 'amount' | 'period' | 'beneficiary' | 'source' | 'attachment';
type QuickFilter = 'ALL' | 'EXPENSE' | 'INCOME' | 'CAPITAL' | 'UNPAID';
const SELF_PAID_SOURCE_PREFIX = 'SHAREHOLDER:';

interface EmployeeOption {
  id: number | string;
  full_name: string;
  bank_name?: string | null;
  bank_account_number?: string | null;
}

function shortPersonName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1] || fullName;
}

function toShareholderPaymentSourceOption(
  row: ShareholderPaymentSourceRow,
): ExpensePaymentSourceOption | null {
  const label = row.name?.trim();
  if (!label) return null;

  return {
    id: `${SELF_PAID_SOURCE_PREFIX}${row.id}`,
    label,
    kind: 'SHAREHOLDER',
    reporterName: label,
    isActive: row.status === 'ACTIVE',
  };
}

function getExpensePaymentSourceOptions(
  shareholderRows: ShareholderPaymentSourceRow[],
): ExpensePaymentSourceOption[] {
  return [
    {
      id: COMMON_FUND_SOURCE_ID,
      label: 'Tiền chung',
      kind: 'COMMON_FUND',
      reporterName: null,
      isActive: true,
    },
    ...shareholderRows
      .map(toShareholderPaymentSourceOption)
      .filter((option): option is ExpensePaymentSourceOption => option !== null),
  ];
}

function findPaymentSourceOption(
  options: ExpensePaymentSourceOption[],
  selectedId: string,
): ExpensePaymentSourceOption | null {
  return options.find((option) => option.id === selectedId) || null;
}

function isSelfPaidSource(option: ExpensePaymentSourceOption | null): boolean {
  return option?.kind === 'SHAREHOLDER';
}

function defaultSourceForGroup(
  group: ExpenseGroup | '',
  defaults: ExpenseGroupDefaultPayer[],
  sources: ExpensePaymentSourceOption[],
): string {
  if (!group) return '';
  const match = defaults.find((item) => item.code === group);
  if (match?.shareholderId != null) {
    const candidate = `${SELF_PAID_SOURCE_PREFIX}${match.shareholderId}`;
    if (sources.some((source) => source.id === candidate && source.isActive)) {
      return candidate;
    }
  }
  return '';
}

function LedgerSkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg border border-slate-800 bg-slate-900 ${className}`} />;
}

function LedgerLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <LedgerSkeletonBlock className="h-32" />
        <LedgerSkeletonBlock className="h-32" />
        <LedgerSkeletonBlock className="h-32" />
        <LedgerSkeletonBlock className="h-32" />
      </div>
      <LedgerSkeletonBlock className="h-44" />
      <section className="admin-table-shell">
        <h2 className="border-b border-slate-800 px-5 py-4 text-sm font-semibold">Danh sách thu chi</h2>
        <LedgerTableLoadingState />
      </section>
    </div>
  );
}

function LedgerTableLoadingState() {
  return (
    <div className="overflow-x-auto">
      <CommonTable aria-busy="true" className="min-w-[820px]">
        <LedgerTableHeader />
        <tbody><TableLoadingRows columns={5} /></tbody>
      </CommonTable>
    </div>
  );
}

export default function AdminFinancialLedger() {
  const { showToast } = useNotification();
  const { hideGlobalLoading, showGlobalLoading } = useGlobalLoading();

  const [periodMode, setPeriodMode] = useState<LedgerPeriodMode>('quarter');
  const [monthInput, setMonthInput] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [quarterState, setQuarterState] = useState<{ year: number; quarter: 1 | 2 | 3 | 4 }>(() => {
    const d = new Date();
    return { year: d.getFullYear(), quarter: (Math.floor(d.getMonth() / 3) + 1) as 1 | 2 | 3 | 4 };
  });

  const selectedMonth = reportingPeriodFromMonthInput(monthInput);
  const periodLabel = periodMode === 'quarter'
    ? `Quý ${quarterState.quarter}/${quarterState.year}`
    : periodMode === 'month'
      ? `Tháng ${selectedMonth}`
      : 'Từ đầu tới nay';
  const periodKey = periodMode === 'quarter'
    ? `Q${quarterState.quarter}-${quarterState.year}`
    : periodMode === 'month'
      ? monthInput
      : 'ALL';

  const [commonFundBalance, setCommonFundBalance] = useState(0);
  const [monthlyBreakdowns, setMonthlyBreakdowns] = useState<MonthlyLedgerBreakdown[]>([]);
  const [shareholderPeriod, setShareholderPeriod] = useState<ShareholderContributionSummary[]>([]);
  const [shareholderAllTime, setShareholderAllTime] = useState<ShareholderContributionSummary[]>([]);
  const [expenseGroupDefaults, setExpenseGroupDefaults] = useState<ExpenseGroupDefaultPayer[]>(() =>
    DEFAULT_EXPENSE_GROUP_DEFAULTS.map((item) => ({ ...item })),
  );

  const [salaryMailEnabled, setSalaryMailEnabled] = useState(false);
  const [personalAdvances, setPersonalAdvances] = useState<PersonalAdvance[] | null>(null);
  const [advanceSource, setAdvanceSource] = useState('');
  const [sourceTarget, setSourceTarget] = useState<FinancialLedgerEntry | null>(null);
  const [refundTarget, setRefundTarget] = useState<{ row: PersonalAdvance; requestId: string } | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [advanceBusy, setAdvanceBusy] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [ledger, setLedger] = useState<FinancialLedgerEntry[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [transactionTypes, setTransactionTypes] = useState<SystemMetadataOption[]>(() => [...DEFAULT_FINANCIAL_TRANSACTION_TYPES]);
  const [contributionTypes, setContributionTypes] = useState<SystemMetadataOption[]>(() => [...DEFAULT_CAPITAL_CONTRIBUTION_TYPES]);
  const [expensePaymentSources, setExpensePaymentSources] = useState<ExpensePaymentSourceOption[]>([]);
  const [expenseSourcesError, setExpenseSourcesError] = useState('');
  const [companyBankCode, setCompanyBankCode] = useState<string>('MB');
  const [companyBankAccount, setCompanyBankAccount] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);
  const pendingCreatedLedgerId = useRef<number | string | null>(null);
  const createIdempotencyKey = useRef(crypto.randomUUID());
  const [extendedSchemaEnabled, setExtendedSchemaEnabled] = useState(false);
  const [attachmentsEnabled, setAttachmentsEnabled] = useState(false);
  const [projects, setProjects] = useState<Array<{ id: number | string; name: string }>>([]);
  const [reimbursementCapabilities, setReimbursementCapabilities] = useState({ currentEmployeeId: '', canApprove: false, canPay: false });
  const [activeReimbursementActionId, setActiveReimbursementActionId] = useState<number | string | null>(null);
  const reimbursementActionLock = useRef(false);
  const activeLedgerRequest = useRef<{ key: string } | null>(null);

  useEffect(() => {
    const payrollMonth = new URLSearchParams(window.location.search).get('month');
    if (payrollMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(payrollMonth)) {
      setMonthInput(payrollMonth);
      setPeriodMode('month');
    }
  }, []);

  const [showAddModal, setShowAddModal] = useState(false);
  const createFieldPrefix = useId();
  const [createFieldError, setCreateFieldError] = useState<{ field: LedgerIssueField; message: string }>();
  const [createSaveError, setCreateSaveError] = useState<string>();
  const createErrorId = `${createFieldPrefix}-error`;

  const getCreateFieldProps = (field: LedgerIssueField) => ({
    id: `${createFieldPrefix}-${field}`,
    'aria-invalid': createFieldError?.field === field || undefined,
    'aria-describedby': createFieldError?.field === field ? createErrorId : undefined,
  });

  const renderCreateFieldError = (field: LedgerIssueField) => createFieldError?.field === field
    ? <p id={createErrorId} role="alert" className="text-xs text-rose-300">{createFieldError.message}</p>
    : null;

  const reportCreateFieldError = (field: LedgerIssueField, message: string) => {
    setCreateFieldError({ field, message });
    document.getElementById(getCreateFieldProps(field).id)?.focus();
  };

  // Create form state
  const [type, setType] = useState('CHI_PHI');
  const [expenseGroup, setExpenseGroup] = useState<ExpenseGroup | ''>('MATERIAL');
  const [subType, setSubType] = useState<'TIEN_MAT' | 'HIEN_VAT'>('TIEN_MAT');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [reporter, setReporter] = useState('');
  const [beneficiaryEmployeeId, setBeneficiaryEmployeeId] = useState('');
  const [beneficiaryExternalName, setBeneficiaryExternalName] = useState('');
  const [transactionDate, setTransactionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isPaid, setIsPaid] = useState(true);
  const [formMonthInput, setFormMonthInput] = useState(monthInput);
  const [expenseSource, setExpenseSource] = useState<string>('');

  // Edit form state
  const [showEditModal, setShowEditModal] = useState(false);
  const [activityEnabled, setActivityEnabled] = useState(false);
  const [canUpdateLedger, setCanUpdateLedger] = useState(false);
  const [canManageTestRecords, setCanManageTestRecords] = useState(false);
  const [showDeleted, setShowDeleted] = useState(false);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('ALL');
  const [testRecord, setTestRecord] = useState<FinancialLedgerEntry | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [editCorrectionReason, setEditCorrectionReason] = useState('');
  const [editingPaid, setEditingPaid] = useState(false);
  const [editingReimbursement, setEditingReimbursement] = useState(false);
  useEffect(() => {
    const linkedId = new URLSearchParams(window.location.search).get('ledgerId');
    if (linkedId && /^[1-9]\d{0,18}$/.test(linkedId)) setHistoryId(linkedId);
  }, []);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editType, setEditType] = useState('CHI_PHI');
  const [editExpenseGroup, setEditExpenseGroup] = useState<ExpenseGroup | ''>('');
  const [editSubType, setEditSubType] = useState<'TIEN_MAT' | 'HIEN_VAT'>('TIEN_MAT');
  const [editCategory, setEditCategory] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editReporter, setEditReporter] = useState('');
  const [editBeneficiaryEmployeeId, setEditBeneficiaryEmployeeId] = useState('');
  const [editBeneficiaryExternalName, setEditBeneficiaryExternalName] = useState('');
  const [editTransactionDate, setEditTransactionDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editProjectId, setEditProjectId] = useState('');
  const [editPendingFiles, setEditPendingFiles] = useState<File[]>([]);
  const [editAttachments, setEditAttachments] = useState<FinanceAttachment[]>([]);
  const [editIsPaid, setEditIsPaid] = useState(false);
  const [editMonthInput, setEditMonthInput] = useState(monthInput);
  const [editExpenseSource, setEditExpenseSource] = useState<string>(COMMON_FUND_SOURCE_ID);
  const [editError, setEditError] = useState<{ message: string; correlationId: string } | null>(null);
  const attachmentActionLock = useRef(false);
  const paymentActionLock = useRef(false);
  const [attachmentActionId, setAttachmentActionId] = useState<number | string | null>(null);

  // VietQR States
  const [showQrModal, setShowQrModal] = useState(false);
  const [activeQrUrl, setActiveQrUrl] = useState('');
  const [activeQrTarget, setActiveQrTarget] = useState<{
    id: number | string;
    title: string;
    bankName: string;
    accountNo: string;
    amount: number;
    category: string;
    type: string;
  } | null>(null);

  // Pagination & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const currentLoadParams = useCallback((): LoadLedgerParams => {
    if (periodMode === 'quarter') return { mode: 'quarter', year: quarterState.year, quarter: quarterState.quarter };
    if (periodMode === 'all') return { mode: 'all' };
    return { mode: 'month', month: selectedMonth };
  }, [periodMode, quarterState.quarter, quarterState.year, selectedMonth]);

  const applyLedgerResult = useCallback((ledgerResult: Awaited<ReturnType<typeof loadAdminFinancialLedger>>) => {
    setLedger(ledgerResult.ledger);
    setCommonFundBalance(ledgerResult.commonFundBalance ?? 0);
    setMonthlyBreakdowns(ledgerResult.monthlyBreakdowns ?? []);
    setShareholderPeriod(ledgerResult.shareholderContributionsPeriod ?? []);
    setShareholderAllTime(ledgerResult.shareholderContributionsAllTime ?? []);
    setExpenseGroupDefaults(ledgerResult.expenseGroupDefaults ?? DEFAULT_EXPENSE_GROUP_DEFAULTS.map((item) => ({ ...item })));
    setExpensePaymentSources(getExpensePaymentSourceOptions(ledgerResult.paymentSourceRows ?? []));
    setExpenseSourcesError(ledgerResult.paymentSourceRows === null ? 'Không tải được danh sách nguồn chi cá nhân.' : '');
    setPersonalAdvances(ledgerResult.personalAdvances);
    setSalaryMailEnabled(ledgerResult.salaryPaymentEmailEnabled);
    setActivityEnabled(ledgerResult.activityHistoryEnabled);
    setCanUpdateLedger(ledgerResult.canUpdate);
    setCanManageTestRecords(Boolean(ledgerResult.canManageTestRecords));
    setExtendedSchemaEnabled(ledgerResult.extendedSchemaEnabled);
    setAttachmentsEnabled(ledgerResult.attachmentsEnabled);
    setProjects(ledgerResult.projects);
    setReimbursementCapabilities(ledgerResult.reimbursementCapabilities);
    setCompanyBankCode(ledgerResult.companyBankCode || 'MB');
    setCompanyBankAccount(ledgerResult.companyBankAccount || '');
    setTransactionTypes(ledgerResult.transactionTypes);
    setContributionTypes(ledgerResult.contributionTypes);
    setHasLoadedData(true);
  }, []);

  const refreshLedger = useCallback(async () => {
    const request = activeLedgerRequest.current;
    const result = await loadAdminFinancialLedger(currentLoadParams());
    if (request?.key === periodKey && activeLedgerRequest.current === request) applyLedgerResult(result);
  }, [applyLedgerResult, currentLoadParams, periodKey]);

  const loadData = useCallback(async () => {
    const request = { key: periodKey };
    activeLedgerRequest.current = request;
    setLoading(true);
    setLoadError('');
    try {
      const [
        { data: emps, error: employeesError },
        ledgerResult,
      ] = await Promise.all([
        supabase.from('employees').select('id, full_name, bank_name, bank_account_number'),
        loadAdminFinancialLedger(currentLoadParams()),
      ]);

      if (activeLedgerRequest.current !== request) return;
      if (employeesError) throw employeesError;
      setEmployees(emps || []);
      if (emps && emps.length > 0) {
        setReporter((current) => current || String(emps[0].id));
      }
      applyLedgerResult(ledgerResult);
    } catch (e) {
      if (activeLedgerRequest.current !== request) return;
      console.error(e);
      setLoadError('Không tải được dữ liệu.');
      showToast('Không tải được sổ thu chi', 'Vui lòng thử lại sau.', 'error');
    } finally {
      if (activeLedgerRequest.current === request) setLoading(false);
    }
  }, [applyLedgerResult, currentLoadParams, periodKey, showToast]);

  useEffect(() => {
    setCurrentPage(1);
    loadData();
  }, [loadData]);

  useEffect(() => {
    setFormMonthInput(monthInput);
  }, [monthInput]);

  // Filter & hide system-generated counter rows from main table
  const visibleRows = ledger
    .filter((l) => (showDeleted ? Boolean(l.cancelled_at) : !l.cancelled_at))
    .filter((l) => l.source_type !== 'PERSONAL_ADVANCE')
    .filter((l) => {
      if (quickFilter === 'ALL') return true;
      if (quickFilter === 'EXPENSE') return l.type === 'CHI_PHI' || l.type === 'CHI_TIEU' || l.type === 'HOAN_UNG';
      if (quickFilter === 'INCOME') return l.type === 'DOANH_THU';
      if (quickFilter === 'CAPITAL') return l.type === 'VON_GOP' || l.source_type === 'MONTHLY_CAPITAL';
      if (quickFilter === 'UNPAID') return !l.is_paid;
      return true;
    })
    .filter((l) =>
      (l.category || '').toLowerCase().includes(searchTerm.toLowerCase())
      || (l.requested_by || '').toLowerCase().includes(searchTerm.toLowerCase())
      || (l.payer_name || '').toLowerCase().includes(searchTerm.toLowerCase())
      || (l.beneficiary_name || '').toLowerCase().includes(searchTerm.toLowerCase()),
    );

  // Group legacy unmigrated [Đối ứng] rows onto their parent expense row
  const mainRecords: Array<FinancialLedgerEntry & { linkedChild?: FinancialLedgerEntry | null }> = [];
  const potentialChildren = visibleRows.filter((l) => l.type === 'VON_GOP' && l.category?.startsWith('[Đối ứng]'));
  const remainingChildren = [...potentialChildren];

  visibleRows.forEach((l) => {
    if (l.type === 'VON_GOP' && l.category?.startsWith('[Đối ứng]')) return;
    const cIndex = remainingChildren.findIndex(
      (c) => c.category === `[Đối ứng] Vốn hiện vật: ${l.category}` && c.requested_by === l.requested_by,
    );
    let linkedChild = null;
    if (cIndex > -1) {
      linkedChild = remainingChildren[cIndex];
      remainingChildren.splice(cIndex, 1);
    }
    mainRecords.push({ ...l, linkedChild });
  });

  const finalGroupedData = [...mainRecords, ...remainingChildren];
  const totalPages = Math.ceil(finalGroupedData.length / itemsPerPage) || 1;
  const currentLedgerData = finalGroupedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const validateSelectedFiles = (files: File[], existingCount = 0): string | null => {
    if (files.length + existingCount > FINANCE_ATTACHMENT_POLICY.maxCount) return `Mỗi giao dịch tối đa ${FINANCE_ATTACHMENT_POLICY.maxCount} chứng từ.`;
    const unique = new Set<string>();
    for (const file of files) {
      const error = validateFinanceAttachment(file);
      if (error) return error;
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (unique.has(key)) return 'Danh sách có chứng từ bị trùng.';
      unique.add(key);
    }
    return null;
  };

  const mutationInput = (values: {
    type: string; subType: string; category: string; amount: string; monthInput: string;
    reporterId: string; beneficiaryEmployeeId: string; beneficiaryExternalName: string;
    transactionDate: string; description: string; projectId: string; isPaid: boolean;
    expenseSource: string; expenseGroup: ExpenseGroup | ''; checkCommonFund?: boolean;
  }, onInvalid?: (field: LedgerIssueField, message: string) => void): AdminLedgerMutationInput | null => {
    const reject = (field: LedgerIssueField, title: string, message: string) => {
      if (onInvalid) onInvalid(field, message);
      else showToast(title, message, 'error');
      return null;
    };
    const numericAmount = parseCurrency(values.amount);
    const targetPeriod = reportingPeriodFromMonthInput(values.monthInput);
    if (!values.category.trim()) {
      return reject('category', 'Thiếu nội dung', 'Vui lòng nhập nội dung giao dịch.');
    }
    if (!numericAmount) {
      return reject('amount', 'Số tiền không hợp lệ', 'Số tiền phải lớn hơn 0.');
    }
    if (!isValidReportingPeriod(targetPeriod)) {
      return reject('period', 'Tháng báo cáo không hợp lệ', 'Vui lòng chọn tháng hợp lệ.');
    }
    if (values.type === 'CHI_PHI' && !values.expenseSource) {
      return reject('source', 'Chưa chọn người trả', 'Vui lòng chọn Duy tự chi, Hà tự chi hoặc Tiền chung.');
    }
    if (extendedSchemaEnabled && values.type === 'HOAN_UNG' && !values.beneficiaryEmployeeId && !values.beneficiaryExternalName.trim()) {
      return reject('beneficiary', 'Thiếu người nhận tiền', 'Vui lòng chọn nhân sự nhận hoàn ứng.');
    }
    if (values.beneficiaryEmployeeId && values.beneficiaryExternalName.trim()) {
      return reject('beneficiary', 'Người nhận tiền chưa hợp lệ', 'Chỉ chọn nhân sự hoặc nhập người nhận bên ngoài.');
    }
    const selectedSource = findPaymentSourceOption(expensePaymentSources, values.expenseSource);
    const effectivePaid = values.type === 'CHI_PHI' && isSelfPaidSource(selectedSource) ? true : values.isPaid;

    if (
      values.checkCommonFund
      && (values.type === 'CHI_PHI' || values.type === 'CHI_TIEU')
      && effectivePaid
      && selectedSource?.kind === 'COMMON_FUND'
      && numericAmount > commonFundBalance
    ) {
      return reject(
        'source',
        'Tiền chung không đủ',
        `Tiền chung chỉ còn ${commonFundBalance.toLocaleString('vi-VN')} đ. Chọn Duy hoặc Hà tự chi.`,
      );
    }

    const payer = employees.find((employee) => String(employee.id) === values.reporterId);
    return {
      type: values.type,
      subType: values.type === 'VON_GOP' ? values.subType : null,
      category: values.category.trim(),
      amount: numericAmount,
      monthPeriod: targetPeriod,
      transactionDate: extendedSchemaEnabled ? values.transactionDate || null : null,
      description: extendedSchemaEnabled ? values.description.trim() || null : null,
      projectId: extendedSchemaEnabled ? values.projectId || null : null,
      beneficiaryEmployeeId: values.beneficiaryEmployeeId || null,
      beneficiaryExternalName: values.beneficiaryExternalName.trim() || null,
      payerEmployeeId: selectedSource?.kind === 'SHAREHOLDER' ? null : values.reporterId || null,
      requestedBy: selectedSource?.reporterName || payer?.full_name || null,
      isPaid: effectivePaid,
      expenseSourceId: values.expenseSource || COMMON_FUND_SOURCE_ID,
      expenseGroup: values.type === 'CHI_PHI' || values.type === 'CHI_TIEU' ? (values.expenseGroup || null) : null,
      idempotencyKey: crypto.randomUUID(),
    };
  };

  const handleInsertLedger = async () => {
    if (submitLock.current) return;
    setCreateFieldError(undefined);
    setCreateSaveError(undefined);
    const fileError = validateSelectedFiles(pendingFiles);
    if (fileError) return reportCreateFieldError('attachment', fileError);
    if (pendingFiles.length > 0 && !attachmentsEnabled) return reportCreateFieldError('attachment', 'Kho chứng từ riêng chưa được kích hoạt.');
    const draftInput = mutationInput({
      type,
      subType,
      category,
      amount,
      monthInput: formMonthInput,
      reporterId: reporter,
      beneficiaryEmployeeId,
      beneficiaryExternalName,
      transactionDate,
      description,
      projectId,
      isPaid,
      expenseSource,
      expenseGroup,
      checkCommonFund: true,
    }, reportCreateFieldError);
    const input = draftInput ? { ...draftInput, idempotencyKey: createIdempotencyKey.current } : null;
    if (!input) return;
    submitLock.current = true;
    setIsSubmitting(true);
    showGlobalLoading('Đang lưu thay đổi...');
    try {
      const ledgerId = pendingCreatedLedgerId.current ?? await createAdminFinancialLedger(input);
      pendingCreatedLedgerId.current = ledgerId;
      for (let index = 0; index < pendingFiles.length; index += 1) {
        await uploadAdminLedgerAttachment(ledgerId, pendingFiles[index]);
        setPendingFiles(pendingFiles.slice(index + 1));
      }
      pendingCreatedLedgerId.current = null;
      createIdempotencyKey.current = crypto.randomUUID();
      setShowAddModal(false);
      await refreshLedger();
      showToast('Đã ghi sổ', 'Giao dịch đã được lưu thành công.', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể ghi sổ giao dịch.';
      setCreateSaveError(message);
      showToast('Không thể ghi sổ', message, 'error');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
      hideGlobalLoading();
    }
  };

  const handleOpenCreateModal = () => {
    pendingCreatedLedgerId.current = null;
    createIdempotencyKey.current = crypto.randomUUID();
    const today = new Date().toISOString().slice(0, 10);
    const initialGroup: ExpenseGroup = 'MATERIAL';
    const initialSource = defaultSourceForGroup(initialGroup, expenseGroupDefaults, expensePaymentSources) || COMMON_FUND_SOURCE_ID;

    setType('CHI_PHI');
    setExpenseGroup(initialGroup);
    setExpenseSource(initialSource);
    setSubType('TIEN_MAT');
    setCategory('');
    setAmount('');
    setBeneficiaryEmployeeId('');
    setBeneficiaryExternalName('');
    setTransactionDate(today);
    setFormMonthInput(today.slice(0, 7));
    setDescription('');
    setProjectId('');
    setPendingFiles([]);
    setIsPaid(true);
    setCreateFieldError(undefined);
    setCreateSaveError(undefined);
    setShowAddModal(true);
  };

  const handleOpenEdit = (item: FinancialLedgerEntry & { linkedChild?: FinancialLedgerEntry | null }) => {
    const numericId = Number(item.id);
    if (!Number.isFinite(numericId)) return;

    const linkedAdvance = personalAdvances?.find((adv) => String(adv.ledger_id) === String(item.id));
    setEditingId(numericId);
    setEditingPaid(Boolean(item.is_paid));
    setEditingReimbursement(item.type === 'HOAN_UNG');
    setEditCorrectionReason('');
    setEditType(item.type || 'CHI_PHI');
    setEditExpenseGroup(item.expense_group || '');
    setEditCategory(item.category || '');
    setEditAmount(formatCurrency(String(item.amount || '')));
    setEditReporter(item.payer_employee_id == null ? '' : String(item.payer_employee_id));
    setEditBeneficiaryEmployeeId(item.beneficiary_employee_id == null ? '' : String(item.beneficiary_employee_id));
    setEditBeneficiaryExternalName(item.beneficiary_external_name || '');
    setEditTransactionDate(item.transaction_date || '');
    setEditDescription(item.description || '');
    setEditProjectId(item.project_id == null ? '' : String(item.project_id));
    setEditAttachments(item.attachments || []);
    setEditPendingFiles([]);
    setEditIsPaid(Boolean(item.is_paid));
    setEditMonthInput(monthInputFromReportingPeriod(item.month_period || selectedMonth));
    setEditSubType(item.sub_type === 'HIEN_VAT' ? 'HIEN_VAT' : 'TIEN_MAT');
    setEditExpenseSource(linkedAdvance ? `${SELF_PAID_SOURCE_PREFIX}${linkedAdvance.shareholder_id}` : COMMON_FUND_SOURCE_ID);
    setEditError(null);
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (submitLock.current || !editingId) return;
    const fileError = validateSelectedFiles(editPendingFiles, editAttachments.length);
    if (fileError) return showToast('Chứng từ chưa hợp lệ', fileError, 'error');
    if (editPendingFiles.length > 0 && !attachmentsEnabled) return showToast('Kho chứng từ chưa sẵn sàng', 'Kho chứng từ riêng chưa được kích hoạt.', 'error');
    const input = mutationInput({
      type: editType,
      subType: editSubType,
      category: editCategory,
      amount: editAmount,
      monthInput: editMonthInput,
      reporterId: editReporter,
      beneficiaryEmployeeId: editBeneficiaryEmployeeId,
      beneficiaryExternalName: editBeneficiaryExternalName,
      transactionDate: editTransactionDate,
      description: editDescription,
      projectId: editProjectId,
      isPaid: editIsPaid,
      expenseSource: editExpenseSource,
      expenseGroup: editExpenseGroup,
    });
    if (!input) return;
    if (activityEnabled && editingPaid) {
      try { input.correctionReason = validateCorrectionReason(editCorrectionReason); }
      catch { return showToast('Cần lý do điều chỉnh', 'Nhập lý do từ 5 đến 500 ký tự.', 'error'); }
    }
    submitLock.current = true;
    setIsSubmitting(true);
    showGlobalLoading('Đang lưu thay đổi...');
    setEditError(null);
    const correlationId = crypto.randomUUID();
    try {
      await updateAdminFinancialLedger(editingId, input);
      for (let index = 0; index < editPendingFiles.length; index += 1) {
        await uploadAdminLedgerAttachment(editingId, editPendingFiles[index]);
        setEditPendingFiles(editPendingFiles.slice(index + 1));
      }
      setShowEditModal(false);
      setEditingId(null);
      await refreshLedger();
      showToast('Đã cập nhật', 'Giao dịch và chứng từ đã được lưu.', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể lưu thay đổi. Dữ liệu biểu mẫu được giữ nguyên.';
      setEditError({ message, correlationId });
      showToast('Không thể cập nhật giao dịch', message, 'error');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
      hideGlobalLoading();
    }
  };

  const handleRetrySalaryEmail = async (id: number | string) => {
    if (paymentActionLock.current) return;
    paymentActionLock.current = true;
    try {
      const result = await retrySalaryLedgerEmail(id);
      showToast('Thông báo lương', result.notification.message, 'info');
      await refreshLedger();
    } catch (error) { showToast('Chưa gửi email', error instanceof Error ? error.message : 'Tải lại để kiểm tra kết quả.', 'error'); }
    finally { paymentActionLock.current = false; }
  };

  const handleTogglePaid = async (id: number | string, currentStatus: boolean) => {
    if (paymentActionLock.current) return;
    const row = ledger.find((entry) => String(entry.id) === String(id));
    if (personalAdvances && row && isLinkedPayrollLedger(row) && !currentStatus) {
      setPaymentError('');
      const payrollDefault = defaultSourceForGroup('PAYROLL', expenseGroupDefaults, expensePaymentSources);
      setAdvanceSource(payrollDefault);
      setSourceTarget(row);
      return;
    }
    const confirmCapitalReceipt = row?.source_type === 'MONTHLY_CAPITAL' && !currentStatus;
    if (confirmCapitalReceipt && !confirm(`Tiền chung đã nhận ${Number(row.amount).toLocaleString('vi-VN')} đ góp vốn từ ${row.payer_name || row.requested_by || 'người góp'}?`)) return;

    let salaryMonth: string | undefined;
    if (salaryMailEnabled && row && isSalaryLedger(row) && !currentStatus) {
      const chosen = isLinkedPayrollLedger(row) ? payrollMonthFromLedgerPeriod(row.month_period) : prompt('Tháng lương đã chuyển tiền (MM/YYYY):');
      if (chosen === null) return;
      if (!normalizeSalaryMonth(chosen)) return showToast('Tháng lương không hợp lệ', 'Nhập theo MM/YYYY.', 'error');
      salaryMonth = chosen.trim();
      if (!confirm(`Xác nhận đã chuyển ${Number(row.amount).toLocaleString('vi-VN')} đồng lương tháng ${salaryMonth} cho ${row.beneficiary_name || 'nhân sự'} và gửi thông báo email?`)) return;
    }
    paymentActionLock.current = true;
    showGlobalLoading('Đang lưu thay đổi...');
    try {
      const result = await setAdminFinancialLedgerPaid(id, !currentStatus, salaryMonth);
      setLedger((prev) => prev.map((l) => (l.id === id ? { ...l, is_paid: !currentStatus } : l)));
      showToast(
        confirmCapitalReceipt ? 'Đã ghi nhận thu' : 'Đã cập nhật thanh toán',
        result.notification?.message || (confirmCapitalReceipt ? 'Khoản góp đã được cộng vào tiền chung.' : 'Đã cập nhật trạng thái thanh toán.'),
        result.notification?.status === 'BLOCKED' || result.notification?.status === 'UNKNOWN' ? 'info' : 'success',
      );
      await refreshLedger();
    } catch (error) {
      showToast('Không thể đổi trạng thái', error instanceof Error ? error.message : 'Không thể kiểm tra kết quả. Tải lại sổ trước khi thử lại.', 'error');
    } finally {
      paymentActionLock.current = false;
      hideGlobalLoading();
    }
  };

  const handleTransitionReimbursement = async (
    item: FinancialLedgerEntry,
    status: 'APPROVED' | 'REJECTED' | 'PAID',
  ) => {
    if (reimbursementActionLock.current) return;
    let reason: string | null = null;
    if (status === 'REJECTED') {
      reason = prompt('Nhập lý do từ chối (ít nhất 3 ký tự):')?.trim() || null;
      if (!reason || reason.length < 3) return showToast('Thiếu lý do', 'Vui lòng nhập lý do từ chối ít nhất 3 ký tự.', 'error');
    } else if (!confirm(status === 'APPROVED' ? 'Xác nhận duyệt phiếu hoàn ứng này?' : 'Xác nhận đã thanh toán phiếu hoàn ứng này?')) {
      return;
    }
    reimbursementActionLock.current = true;
    setActiveReimbursementActionId(item.id);
    showGlobalLoading('Đang lưu thay đổi...');
    try {
      await transitionAdminReimbursement(item.id, status, reason);
      await refreshLedger();
      showToast('Đã cập nhật hoàn ứng', status === 'APPROVED' ? 'Phiếu đã được duyệt.' : status === 'REJECTED' ? 'Phiếu đã bị từ chối.' : 'Phiếu đã được xác nhận thanh toán.', 'success');
    } catch (error) {
      showToast('Không thể cập nhật hoàn ứng', error instanceof Error ? error.message : 'Vui lòng thử lại.', 'error');
    } finally {
      reimbursementActionLock.current = false;
      setActiveReimbursementActionId(null);
      hideGlobalLoading();
    }
  };

  const handleInstantPaymentSuccess = async () => {
    if (!activeQrTarget?.id || paymentActionLock.current) return;
    const targetId = activeQrTarget.id;
    const row = ledger.find((item) => String(item.id) === String(targetId));
    const source = personalAdvances && row && isLinkedPayrollLedger(row) ? advanceSource : undefined;
    if (source === '' || (source && !isAvailableAdvanceSource)) return;
    paymentActionLock.current = true;
    setPaymentError('');
    setAdvanceBusy(true);
    try {
      if (activeQrTarget.type === 'HOAN_UNG') {
        await transitionAdminReimbursement(targetId, 'PAID');
      } else {
        const result = await setAdminFinancialLedgerPaid(targetId, true, undefined, source);
        if (result.notification) showToast('Đã ghi nhận thanh toán', result.notification.message, 'info');
      }
      closeQr();
      await refreshAfterPayment('Đã ghi nhận thanh toán');
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'Không thể xác nhận thanh toán.');
    } finally {
      paymentActionLock.current = false;
      setAdvanceBusy(false);
    }
  };

  const handleGenerateVietQR = (item: FinancialLedgerEntry) => {
    setPaymentError('');
    const payrollDefault = isLinkedPayrollLedger(item)
      ? defaultSourceForGroup('PAYROLL', expenseGroupDefaults, expensePaymentSources)
      : '';
    setAdvanceSource(payrollDefault);
    if (item.type === 'CHI_PHI' || item.type === 'CHI_TIEU' || item.type === 'HOAN_UNG') {
      const matchedBeneficiary = employees.find((e) => String(e.id) === String(item.beneficiary_employee_id));
      const qrResult = buildBeneficiaryVietQrUrl({
        beneficiary: matchedBeneficiary
          ? {
              employeeId: matchedBeneficiary.id,
              fullName: matchedBeneficiary.full_name,
              bankName: matchedBeneficiary.bank_name,
              bankAccountNumber: matchedBeneficiary.bank_account_number,
            }
          : null,
        amount: item.amount || 0,
        note: item.category || '',
      });
      if (!qrResult.ok) return showToast('Thiếu thông tin nhận tiền', MISSING_EMPLOYEE_PAYMENT_INFO_MESSAGE, 'error');
      setActiveQrUrl(qrResult.url);
      setActiveQrTarget({ id: item.id, type: item.type || '', title: item.type === 'HOAN_UNG' ? 'QR thanh toán hoàn ứng' : 'QR thanh toán', bankName: matchedBeneficiary?.bank_name || '', accountNo: matchedBeneficiary?.bank_account_number || '', amount: Number(item.amount || 0), category: item.category || '' });
      setShowQrModal(true);
    } else {
      if (!companyBankAccount) return showToast('Thiếu cấu hình', 'Chưa cấu hình tài khoản công ty nhận tiền!', 'error');
      const prefix = item.type === 'DOANH_THU' ? 'Thu' : 'Gop von';
      const cleanCategory = encodeURIComponent(`${prefix}: ${item.requested_by}`);
      const qrUrl = `https://img.vietqr.io/image/${companyBankCode}-${companyBankAccount}-compact2.png?amount=${item.amount}&addInfo=${cleanCategory}`;
      setActiveQrUrl(qrUrl);
      setActiveQrTarget({ id: item.id, type: item.type || '', title: item.type === 'DOANH_THU' ? 'QR thu tiền khách hàng' : 'QR góp vào tiền chung', bankName: companyBankCode, accountNo: companyBankAccount, amount: Number(item.amount || 0), category: item.category || '' });
      setShowQrModal(true);
    }
  };

  const handleRemoveAttachment = async (attachment: FinanceAttachment) => {
    if (!editingId || String(attachment.id).startsWith('legacy:') || attachmentActionLock.current) return;
    attachmentActionLock.current = true;
    setAttachmentActionId(attachment.id);
    showGlobalLoading('Đang lưu thay đổi...');
    try {
      const result = await removeAdminLedgerAttachment(editingId, attachment.id);
      setEditAttachments((current) => current.filter((item) => item.id !== attachment.id));
      showToast('Đã gỡ chứng từ', result.cleanupPending ? 'Chứng từ đã được gỡ; tệp cũ đang chờ dọn nền.' : 'Chứng từ không còn hiển thị trong giao dịch.', result.cleanupPending ? 'info' : 'success');
    } catch (error) {
      showToast('Không thể gỡ chứng từ', error instanceof Error ? error.message : 'Vui lòng thử lại.', 'error');
    } finally {
      attachmentActionLock.current = false;
      setAttachmentActionId(null);
      hideGlobalLoading();
    }
  };

  const handleReplaceAttachment = async (attachment: FinanceAttachment, file: File) => {
    if (!editingId || String(attachment.id).startsWith('legacy:') || attachmentActionLock.current) return;
    const validation = validateFinanceAttachment(file);
    if (validation) return showToast('Chứng từ chưa hợp lệ', validation, 'error');
    attachmentActionLock.current = true;
    setAttachmentActionId(attachment.id);
    showGlobalLoading('Đang lưu thay đổi...');
    try {
      const replaceResult = await replaceAdminLedgerAttachment(editingId, attachment.id, file);
      const result = await loadAdminFinancialLedger(currentLoadParams());
      applyLedgerResult(result);
      const refreshed = result.ledger.find((entry) => String(entry.id) === String(editingId));
      setEditAttachments(refreshed?.attachments || []);
      showToast('Đã thay chứng từ', replaceResult.cleanupPending ? 'Chứng từ mới đã lưu; tệp cũ đang chờ dọn nền.' : 'Chứng từ mới đã được lưu trước khi dọn tệp cũ.', replaceResult.cleanupPending ? 'info' : 'success');
    } catch (error) {
      showToast('Không thể thay chứng từ', error instanceof Error ? error.message : 'Vui lòng thử lại.', 'error');
    } finally {
      attachmentActionLock.current = false;
      setAttachmentActionId(null);
      hideGlobalLoading();
    }
  };

  const activeSources = expensePaymentSources.filter((option) => option.isActive);
  const activeShareholderSources = activeSources.filter((option) => option.kind === 'SHAREHOLDER');
  const isAvailableAdvanceSource = activeSources.some((option) => option.id === advanceSource);
  const currentAdvance = sourceTarget?.is_paid
    ? personalAdvances?.find((row) => String(row.ledger_id) === String(sourceTarget.id))
    : undefined;
  const currentSourceId = currentAdvance ? `${SELF_PAID_SOURCE_PREFIX}${currentAdvance.shareholder_id}` : COMMON_FUND_SOURCE_ID;
  const canSaveSource = isAvailableAdvanceSource && (!sourceTarget?.is_paid || advanceSource !== currentSourceId);
  const qrNeedsSource = Boolean(personalAdvances && ledger.some((row) => String(row.id) === String(activeQrTarget?.id) && isLinkedPayrollLedger(row)));

  const closeQr = () => {
    setShowQrModal(false);
    setActiveQrUrl('');
    setActiveQrTarget(null);
  };

  const closeAdvance = () => {
    setSourceTarget(null);
    setRefundTarget(null);
  };

  const refreshAfterPayment = async (title: string) => {
    try {
      await refreshLedger();
      showToast(title, 'Sổ thu chi đã cập nhật.', 'success');
    } catch {
      showToast(title, 'Tải lại trang để xem số liệu mới.', 'info');
    }
  };

  const saveAdvance = async () => {
    if (paymentActionLock.current) return;
    const refundVal = Number(refundAmount);
    if (refundTarget && (!Number.isSafeInteger(refundVal) || refundVal <= 0
      || refundVal > Number(refundTarget.row.advanced) - Number(refundTarget.row.refunded))) return;
    if (sourceTarget && !canSaveSource) return;
    paymentActionLock.current = true;
    setAdvanceBusy(true);
    setPaymentError('');
    try {
      if (refundTarget) {
        await mutatePersonalAdvance(refundTarget.row.ledger_id, { action: 'refundPersonalAdvance', amount: refundVal, requestId: refundTarget.requestId });
      } else if (sourceTarget?.is_paid) {
        await mutatePersonalAdvance(sourceTarget.id, { action: 'changePersonalAdvanceSource', expenseSource: advanceSource });
      } else if (sourceTarget) {
        const result = await setAdminFinancialLedgerPaid(sourceTarget.id, true, undefined, advanceSource);
        if (result.notification) showToast('Thông báo lương', result.notification.message, 'info');
      }
      closeAdvance();
      await refreshAfterPayment(refundTarget ? 'Đã ghi nhận hoàn tiền' : sourceTarget?.is_paid ? 'Đã đổi người trả' : 'Đã ghi nhận thanh toán');
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'Không thể lưu thay đổi.');
    } finally {
      paymentActionLock.current = false;
      setAdvanceBusy(false);
    }
  };

  const sourceSelector = (
    <div className="space-y-2">
      <label className="block text-sm font-semibold">
        Ai trả tiền?
        <select className="admin-field mt-1" required disabled={advanceBusy}
          value={isAvailableAdvanceSource ? advanceSource : ''} onChange={(event) => { setAdvanceSource(event.target.value); setPaymentError(''); }}>
          <option value="">Chọn người trả</option>
          {activeSources.map((option) => (
            <option key={option.id} value={option.id}>{option.kind === 'COMMON_FUND' ? 'Tiền chung' : `${shortPersonName(option.label)} tự chi (${option.label})`}</option>
          ))}
        </select>
      </label>
      {expenseSourcesError ? <p role="status" className="text-xs text-amber-300">{expenseSourcesError}</p>
        : !activeSources.some((option) => option.kind === 'SHAREHOLDER') && <p className="text-xs text-amber-300">Chưa có nguồn chi cá nhân đang hoạt động.</p>}
      {advanceSource === COMMON_FUND_SOURCE_ID && (
        <p className="text-xs text-slate-400">Tiền chung hiện có: <strong className="tabular-nums text-emerald-300">{commonFundBalance.toLocaleString('vi-VN')} đ</strong></p>
      )}
      {advanceSource.startsWith(SELF_PAID_SOURCE_PREFIX) && isAvailableAdvanceSource && (
        <p className="text-xs text-slate-400">Khoản này được tính vào phần tự chi của cổ đông (tách riêng để hoàn sau). Tiền chung không bị trừ.</p>
      )}
    </div>
  );

  const periodSummary = summarizePeriodLedger(ledger, personalAdvances);

  const stepQuarter = (delta: -1 | 1) => {
    setQuarterState((prev) => {
      const next = prev.quarter + delta;
      if (next < 1) return { year: prev.year - 1, quarter: 4 };
      if (next > 4) return { year: prev.year + 1, quarter: 1 };
      return { year: prev.year, quarter: next as 1 | 2 | 3 | 4 };
    });
  };

  const handleSelectMonthFromBreakdown = (monthPeriod: string) => {
    const nextInput = monthInputFromReportingPeriod(monthPeriod);
    if (!nextInput) return;
    setMonthInput(nextInput);
    setPeriodMode('month');
  };

  const handleBackToQuarter = () => {
    const q = quarterFromMonthInput(monthInput);
    setQuarterState(q);
    setPeriodMode('quarter');
  };

  const selectedCreateSource = findPaymentSourceOption(expensePaymentSources, expenseSource);
  const createNumericAmount = parseCurrency(amount);
  const createExceedsCommonFund = type === 'CHI_PHI'
    && selectedCreateSource?.kind === 'COMMON_FUND'
    && isPaid
    && createNumericAmount > commonFundBalance;

  return (
    <div className="mx-auto min-h-screen max-w-7xl space-y-6 bg-slate-950 p-6 font-sans text-slate-100">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-bold text-slate-100">
            <PiggyBank className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            Sổ thu chi
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Theo dõi tiền chung, thu chi theo quý/tháng và đóng góp của cổ đông.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Chế độ xem thời gian" className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs">
            {([
              { id: 'quarter', label: 'Quý' },
              { id: 'month', label: 'Tháng' },
              { id: 'all', label: 'Tất cả' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={periodMode === tab.id}
                onClick={() => setPeriodMode(tab.id)}
                className={`rounded-md px-3 py-1.5 font-medium transition ${periodMode === tab.id ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {periodMode === 'quarter' && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1 text-xs font-semibold">
              <button type="button" aria-label="Quý trước" onClick={() => stepQuarter(-1)} className="rounded p-1 text-slate-300 hover:bg-slate-800">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[84px] text-center tabular-nums">Quý {quarterState.quarter}/{quarterState.year}</span>
              <button type="button" aria-label="Quý sau" onClick={() => stepQuarter(1)} className="rounded p-1 text-slate-300 hover:bg-slate-800">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {periodMode === 'month' && (
            <div className="z-10 flex items-center gap-2">
              <MonthPicker value={monthInput} onChange={setMonthInput} />
            </div>
          )}

          <button type="button" onClick={handleOpenCreateModal} className="admin-button-primary">
            <Plus className="h-4 w-4" /> Ghi thu / chi
          </button>
        </div>
      </div>

      {loading && !hasLoadedData ? (
        <LedgerLoadingSkeleton />
      ) : loadError && !hasLoadedData ? (
        <div className="rounded-2xl border border-red-900/40 bg-red-950/20 p-8 text-center text-sm font-bold text-red-300">
          <p>Không tải được dữ liệu.</p>
          <button type="button" onClick={() => void loadData()} className="mt-3 rounded-lg border border-red-500/40 px-3 py-2 text-xs hover:bg-red-950/40">Thử lại</button>
        </div>
      ) : (
        <>
          <LedgerMetrics
            commonFundBalance={commonFundBalance}
            periodLabel={periodLabel}
            cashCapital={periodSummary.cashCapital}
            revenue={periodSummary.revenue}
            fundExpense={periodSummary.fundExpense}
            selfPaidExpense={periodSummary.selfPaidExpense}
            pending={periodSummary.pending}
          />

          <MonthlyBreakdownSection
            mode={periodMode}
            periodLabel={periodLabel}
            breakdowns={monthlyBreakdowns}
            activeMonthPeriod={selectedMonth}
            onSelectMonth={handleSelectMonthFromBreakdown}
            onBackToQuarter={periodMode === 'month' ? handleBackToQuarter : undefined}
          />

          <CapitalShareCard
            periodContributions={shareholderPeriod}
            allTimeContributions={shareholderAllTime}
            periodLabel={periodLabel}
            canPay={reimbursementCapabilities.canPay}
            onRefund={(row) => {
              setRefundAmount(String(Number(row.advanced) - Number(row.refunded)));
              setPaymentError('');
              setRefundTarget({ row, requestId: crypto.randomUUID() });
            }}
          />

          <MonthlyCapitalSettings canUpdate={canUpdateLedger} />

          <div className="admin-table-shell">
            <div className="flex flex-col gap-4 border-b border-slate-800 bg-slate-950/40 px-5 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">Danh sách thu chi</h2>
                  <p className="mt-0.5 text-xs text-slate-400">{periodLabel} · {finalGroupedData.length} giao dịch</p>
                </div>
                <input
                  aria-label="Tìm giao dịch"
                  type="search"
                  placeholder="Tìm nội dung, người liên quan…"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 sm:w-72"
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div role="group" aria-label="Lọc nhanh loại giao dịch" className="flex flex-wrap gap-1.5">
                  {([
                    { id: 'ALL', label: 'Tất cả' },
                    { id: 'EXPENSE', label: 'Chi tiền' },
                    { id: 'INCOME', label: 'Thu tiền' },
                    { id: 'CAPITAL', label: 'Góp vào tiền chung' },
                    { id: 'UNPAID', label: 'Chưa trả' },
                  ] as const).map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      aria-pressed={quickFilter === chip.id}
                      onClick={() => { setQuickFilter(chip.id); setCurrentPage(1); }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        quickFilter === chip.id
                          ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {canManageTestRecords && (
                  <div role="group" aria-label="Lọc trạng thái giao dịch" className="inline-flex w-fit items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950 p-1">
                    {[{ deleted: false, label: 'Đang dùng' }, { deleted: true, label: 'Đã xóa' }].map((view) => (
                      <button
                        key={view.label}
                        type="button"
                        aria-pressed={showDeleted === view.deleted}
                        onClick={() => { setShowDeleted(view.deleted); setCurrentPage(1); }}
                        className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition ${showDeleted === view.deleted ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                      >
                        {view.label}
                        <span className="min-w-5 rounded bg-slate-800 px-1.5 py-0.5 text-center text-[10px] tabular-nums">
                          {ledger.filter((row) => row.source_type !== 'PERSONAL_ADVANCE' && Boolean(row.cancelled_at) === view.deleted).length}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {loading ? (
              <LedgerTableLoadingState />
            ) : loadError ? (
              <div className="p-8 text-center text-sm font-bold text-red-300">
                <p>Không tải được dữ liệu của kỳ này.</p>
                <button type="button" onClick={() => void loadData()} className="mt-3 rounded-lg border border-red-500/40 px-3 py-2 text-xs hover:bg-red-950/40">Thử lại</button>
              </div>
            ) : finalGroupedData.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                {searchTerm || quickFilter !== 'ALL' ? 'Không tìm thấy giao dịch phù hợp.' : showDeleted ? 'Chưa có bản ghi đã xóa trong kỳ này.' : 'Chưa có giao dịch trong kỳ này.'}
              </div>
            ) : (
              <LedgerTable
                key={`${periodKey}:${quickFilter}:${showDeleted}:${searchTerm}:${currentPage}`}
                data={currentLedgerData}
                salaryMailEnabled={salaryMailEnabled}
                onRetrySalaryEmail={handleRetrySalaryEmail}
                onTogglePaid={handleTogglePaid}
                canManageTestRecords={canManageTestRecords}
                onTestArchive={setTestRecord}
                onOpenEdit={handleOpenEdit}
                activityEnabled={activityEnabled}
                canUpdate={canUpdateLedger}
                onHistory={(item) => setHistoryId(String(item.id))}
                onGenerateQr={handleGenerateVietQR}
                personalAdvances={personalAdvances}
                onChangeSource={(row) => {
                  const advance = personalAdvances?.find((item) => String(item.ledger_id) === String(row.id));
                  setPaymentError('');
                  setAdvanceSource(advance ? `${SELF_PAID_SOURCE_PREFIX}${advance.shareholder_id}` : COMMON_FUND_SOURCE_ID);
                  setSourceTarget(row);
                }}
                reimbursementCapabilities={reimbursementCapabilities}
                activeReimbursementActionId={activeReimbursementActionId}
                onTransitionReimbursement={handleTransitionReimbursement}
              />
            )}

            {!loading && !loadError && finalGroupedData.length > 0 && (
              <div className="flex flex-col items-center justify-between border-t border-slate-800 bg-slate-950 px-5 py-3 sm:flex-row">
                <span className="mb-3 text-xs text-slate-400 sm:mb-0">
                  Hiển thị {(currentPage - 1) * itemsPerPage + 1} – {Math.min(currentPage * itemsPerPage, finalGroupedData.length)} / {finalGroupedData.length} giao dịch
                </span>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200 disabled:opacity-50"><ChevronsLeft className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))} disabled={currentPage === 1} className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200 disabled:opacity-50"><ChevronLeft className="h-4 w-4" /></button>
                  <span className="px-3 font-mono text-xs font-bold text-slate-300">{currentPage} / {totalPages}</span>
                  <button type="button" onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages} className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200 disabled:opacity-50"><ChevronRight className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200 disabled:opacity-50"><ChevronsRight className="h-4 w-4" /></button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {showAddModal && (
        <AdminSidePanel
          title="Ghi thu / chi"
          formWidth
          busy={isSubmitting}
          onClose={() => setShowAddModal(false)}
          actions={<>
            {createSaveError && <p role="alert" className="basis-full text-sm text-rose-300">{createSaveError}</p>}
            <button type="button" onClick={() => setShowAddModal(false)} disabled={isSubmitting} className="admin-button-secondary">Hủy</button>
            <button type="button" onClick={handleInsertLedger} disabled={isSubmitting || createExceedsCommonFund} className="admin-button-primary">
              {isSubmitting ? 'Đang ghi…' : 'Ghi sổ'}
            </button>
          </>}
        >
          <fieldset disabled={isSubmitting} className="min-w-0 space-y-4 text-sm">
            <legend className="sr-only">Thông tin ghi thu chi</legend>

            <div role="group" aria-label="Loại giao dịch" className="grid grid-cols-3 gap-2">
              {([
                { code: 'CHI_PHI', label: 'Chi tiền' },
                { code: 'DOANH_THU', label: 'Thu doanh thu' },
                { code: 'VON_GOP', label: 'Góp vào tiền chung' },
              ] as const).map((option) => (
                <button
                  key={option.code}
                  type="button"
                  aria-pressed={type === option.code}
                  onClick={() => {
                    setType(option.code);
                    if (option.code === 'CHI_PHI') {
                      const nextSource = defaultSourceForGroup(expenseGroup, expenseGroupDefaults, expensePaymentSources) || COMMON_FUND_SOURCE_ID;
                      setExpenseSource(nextSource);
                    } else {
                      setExpenseSource(COMMON_FUND_SOURCE_ID);
                    }
                    if (option.code !== 'VON_GOP') setSubType('TIEN_MAT');
                    setCreateFieldError(undefined);
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-center text-xs font-semibold transition ${
                    type === option.code
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <section className="admin-panel space-y-3 overflow-visible p-4">
              <div className="min-w-0">
                <label className="admin-label" htmlFor={getCreateFieldProps('category').id}>Nội dung</label>
                <input
                  {...getCreateFieldProps('category')}
                  required
                  placeholder={type === 'CHI_PHI' ? 'Ví dụ: Mua resin đúc, Tiền điện tháng 12' : type === 'DOANH_THU' ? 'Ví dụ: Bán đợt keycap Q4' : 'Ví dụ: Góp tiền chung tháng 12'}
                  className="admin-field mt-1"
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value);
                    if (createFieldError?.field === 'category') setCreateFieldError(undefined);
                  }}
                />
                {renderCreateFieldError('category')}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="admin-label" htmlFor={getCreateFieldProps('amount').id}>Số tiền (đ)</label>
                  <input
                    {...getCreateFieldProps('amount')}
                    required
                    inputMode="numeric"
                    className="admin-field mt-1 font-mono"
                    value={amount}
                    onChange={(event) => {
                      setAmount(formatCurrency(event.target.value));
                      if (createFieldError?.field === 'amount' || createFieldError?.field === 'source') setCreateFieldError(undefined);
                    }}
                  />
                  {renderCreateFieldError('amount')}
                </div>
                <label className="admin-label">
                  Ngày giao dịch
                  <input
                    type="date"
                    disabled={!extendedSchemaEnabled}
                    className="admin-field mt-1"
                    value={transactionDate}
                    onChange={(event) => {
                      const nextDate = event.target.value;
                      setTransactionDate(nextDate);
                      if (/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) setFormMonthInput(nextDate.slice(0, 7));
                    }}
                  />
                </label>
              </div>
            </section>

            {type === 'CHI_PHI' && (
              <section className="admin-panel space-y-3 p-4">
                <div>
                  <span className="admin-label block">Nhóm chi</span>
                  <div role="group" aria-label="Nhóm chi" className="mt-1.5 grid grid-cols-3 gap-2">
                    {(['PAYROLL', 'MATERIAL', 'OTHER'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={expenseGroup === code}
                        onClick={() => {
                          setExpenseGroup(code);
                          const mappedSource = defaultSourceForGroup(code, expenseGroupDefaults, expensePaymentSources);
                          setExpenseSource(mappedSource);
                          if (createFieldError?.field === 'source') setCreateFieldError(undefined);
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-center text-xs font-medium transition ${
                          expenseGroup === code
                            ? 'border-blue-400 bg-blue-500/15 text-blue-200'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {EXPENSE_GROUP_LABELS[code]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="admin-label block" id={getCreateFieldProps('source').id}>Ai trả tiền?</span>
                  <div role="group" aria-labelledby={getCreateFieldProps('source').id} className="mt-1.5 flex flex-wrap gap-2">
                    {activeShareholderSources.map((source) => (
                      <button
                        key={source.id}
                        type="button"
                        aria-pressed={expenseSource === source.id}
                        onClick={() => {
                          setExpenseSource(source.id);
                          setIsPaid(true);
                          if (createFieldError?.field === 'source') setCreateFieldError(undefined);
                        }}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                          expenseSource === source.id
                            ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {shortPersonName(source.label)} tự chi
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={expenseSource === COMMON_FUND_SOURCE_ID}
                      onClick={() => {
                        setExpenseSource(COMMON_FUND_SOURCE_ID);
                        if (createFieldError?.field === 'source') setCreateFieldError(undefined);
                      }}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        expenseSource === COMMON_FUND_SOURCE_ID
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      Tiền chung
                    </button>
                  </div>
                  {expenseSourcesError && <p className="mt-1 text-xs text-rose-300">{expenseSourcesError}</p>}
                  {expenseSource === COMMON_FUND_SOURCE_ID && (
                    <p className={`mt-1.5 text-xs ${createExceedsCommonFund ? 'font-semibold text-rose-300' : 'text-slate-400'}`}>
                      {createExceedsCommonFund
                        ? `Tiền chung chỉ còn ${commonFundBalance.toLocaleString('vi-VN')} đ. Chọn Duy hoặc Hà tự chi.`
                        : `Tiền chung hiện có: ${commonFundBalance.toLocaleString('vi-VN')} đ`}
                    </p>
                  )}
                  {isSelfPaidSource(selectedCreateSource) && (
                    <p className="mt-1.5 text-xs text-slate-400">
                      Tự động cộng vào mục Tự chi của {selectedCreateSource?.label} (tách riêng để hoàn sau). Tiền chung không đổi.
                    </p>
                  )}
                  {renderCreateFieldError('source')}
                </div>

                {expenseSource === COMMON_FUND_SOURCE_ID && (
                  <label className="flex min-h-9 items-center gap-2 text-xs text-slate-200">
                    <input type="checkbox" checked={isPaid} onChange={(event) => setIsPaid(event.target.checked)} className="h-4 w-4 accent-blue-500" />
                    Đã trả tiền (bỏ tích nếu hẹn trả sau)
                  </label>
                )}
              </section>
            )}

            {type === 'VON_GOP' && (
              <section className="admin-panel space-y-3 p-4">
                <label className="admin-label">
                  Ai góp vào tiền chung?
                  <select className="admin-field mt-1" value={reporter} onChange={(event) => setReporter(event.target.value)}>
                    <option value="">Chọn người góp</option>
                    {employees.map((employee) => <option key={employee.id} value={String(employee.id)}>{employee.full_name}</option>)}
                  </select>
                </label>
                <label className="flex min-h-9 items-center gap-2 text-xs text-slate-200">
                  <input type="checkbox" checked={isPaid} onChange={(event) => setIsPaid(event.target.checked)} className="h-4 w-4 accent-blue-500" />
                  Đã nhận vào tiền chung
                </label>
              </section>
            )}

            {type === 'DOANH_THU' && (
              <section className="admin-panel space-y-3 p-4">
                <label className="flex min-h-9 items-center gap-2 text-xs text-slate-200">
                  <input type="checkbox" checked={isPaid} onChange={(event) => setIsPaid(event.target.checked)} className="h-4 w-4 accent-blue-500" />
                  Đã nhận tiền
                </label>
              </section>
            )}

            <details className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <summary className="cursor-pointer text-xs font-semibold text-slate-300">
                Thêm chi tiết (không bắt buộc)
              </summary>
              <div className="mt-3 space-y-3">
                <div>
                  <label className="admin-label" htmlFor={getCreateFieldProps('period').id}>Tháng ghi nhận</label>
                  <div className="mt-1">
                    <MonthPicker
                      value={formMonthInput}
                      onChange={(value) => {
                        setFormMonthInput(value);
                        if (createFieldError?.field === 'period') setCreateFieldError(undefined);
                      }}
                      label="Tháng ghi nhận"
                      triggerId={getCreateFieldProps('period').id}
                      describedBy={getCreateFieldProps('period')['aria-describedby']}
                    />
                  </div>
                  {renderCreateFieldError('period')}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="admin-label" htmlFor={getCreateFieldProps('beneficiary').id}>Nhân sự nhận tiền</label>
                    <select
                      {...getCreateFieldProps('beneficiary')}
                      disabled={!extendedSchemaEnabled}
                      className="admin-field mt-1"
                      value={beneficiaryEmployeeId}
                      onChange={(event) => {
                        setBeneficiaryEmployeeId(event.target.value);
                        if (event.target.value) setBeneficiaryExternalName('');
                        if (createFieldError?.field === 'beneficiary') setCreateFieldError(undefined);
                      }}
                    >
                      <option value="">Không chọn (chi cho xưởng / bên ngoài)</option>
                      {employees.map((employee) => <option key={employee.id} value={String(employee.id)}>{employee.full_name}</option>)}
                    </select>
                  </div>
                  <label className="admin-label">
                    Nhà cung cấp / người nhận ngoài
                    <input
                      disabled={!extendedSchemaEnabled || Boolean(beneficiaryEmployeeId)}
                      className="admin-field mt-1"
                      value={beneficiaryExternalName}
                      onChange={(event) => {
                        setBeneficiaryExternalName(event.target.value);
                        if (createFieldError?.field === 'beneficiary') setCreateFieldError(undefined);
                      }}
                      placeholder="Có thể để trống"
                    />
                  </label>
                </div>
                {renderCreateFieldError('beneficiary')}

                <label className="admin-label">
                  Dự án liên quan
                  <select disabled={!extendedSchemaEnabled} className="admin-field mt-1" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                    <option value="">Không gắn dự án</option>
                    {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                  </select>
                </label>

                <label className="admin-label">
                  Ghi chú
                  <textarea rows={2} disabled={!extendedSchemaEnabled} className="admin-field mt-1" value={description} onChange={(event) => setDescription(event.target.value)} />
                </label>

                <div>
                  <label className="admin-label" htmlFor={getCreateFieldProps('attachment').id}>Ảnh hóa đơn / chứng từ</label>
                  <input
                    {...getCreateFieldProps('attachment')}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    disabled={!attachmentsEnabled}
                    onChange={(event) => {
                      setPendingFiles(Array.from(event.target.files ?? []));
                      if (createFieldError?.field === 'attachment') setCreateFieldError(undefined);
                    }}
                    className="admin-field mt-1 file:mr-2 file:rounded-[var(--radius-control)] file:border-0 file:bg-slate-700 file:px-2 file:py-1 file:text-slate-100"
                  />
                  {renderCreateFieldError('attachment')}
                  {pendingFiles.length > 0 && (
                    <ul className="mt-1 space-y-1 text-xs text-slate-300">
                      {pendingFiles.map((file) => <li key={`${file.name}:${file.lastModified}`}>{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</li>)}
                    </ul>
                  )}
                </div>
              </div>
            </details>
          </fieldset>
        </AdminSidePanel>
      )}

      {testRecord && <TestLedgerDialog row={testRecord} onClose={() => setTestRecord(null)} onSaved={refreshLedger} />}

      {showEditModal && (
        <AdminSidePanel
          title="Sửa giao dịch"
          wide
          busy={isSubmitting || attachmentActionId != null}
          onClose={() => { setShowEditModal(false); setEditingId(null); }}
          actions={<>
            <button type="button" onClick={() => { setShowEditModal(false); setEditingId(null); }} disabled={isSubmitting || attachmentActionId != null} className="admin-button-secondary">Hủy</button>
            <button type="button" onClick={handleSaveEdit} disabled={isSubmitting || attachmentActionId != null} className="admin-button-primary">{isSubmitting ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
          </>}
        >
          <div className="space-y-4 text-xs">
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                <h4 className="font-bold text-blue-300">Thông tin giao dịch</h4>
                <div>
                  <label className="text-slate-400">Tháng ghi nhận:</label>
                  <div className="mt-1"><MonthPicker value={editMonthInput} onChange={setEditMonthInput} /></div>
                </div>
                <div>
                  <label className="text-slate-400">Loại giao dịch:</label>
                  <select
                    className="mt-1 w-full cursor-pointer rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-slate-200"
                    value={editType}
                    disabled={activityEnabled && editingPaid}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditType(val);
                      if (val !== 'CHI_PHI') setEditExpenseSource(COMMON_FUND_SOURCE_ID);
                      if (val !== 'VON_GOP') setEditSubType('TIEN_MAT');
                    }}
                  >
                    {transactionTypes.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
                  </select>
                </div>

                {editType === 'CHI_PHI' && (
                  <>
                    <div>
                      <label className="text-slate-400">Nhóm chi:</label>
                      <select
                        className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-slate-200"
                        value={editExpenseGroup}
                        onChange={(e) => setEditExpenseGroup((e.target.value || '') as ExpenseGroup | '')}
                      >
                        <option value="">Chưa phân loại</option>
                        <option value="PAYROLL">Lương nhân sự</option>
                        <option value="MATERIAL">Vật tư – nguyên liệu</option>
                        <option value="OTHER">Chi khác</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-400">Ai trả tiền?</label>
                      <select
                        className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-slate-200 disabled:opacity-60"
                        value={editExpenseSource}
                        onChange={(e) => setEditExpenseSource(e.target.value)}
                        disabled={isSubmitting || expensePaymentSources.length === 0}
                      >
                        {expensePaymentSources.map((source) => (
                          <option key={source.id} value={source.id} disabled={!source.isActive && source.id !== editExpenseSource}>
                            {source.kind === 'COMMON_FUND' ? 'Tiền chung' : `${shortPersonName(source.label)} tự chi (${source.label})`}{!source.isActive ? ' (ngừng dùng)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {editType === 'VON_GOP' && (
                  <div>
                    <label className="text-slate-400">Hình thức góp:</label>
                    <select className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-slate-200" value={editSubType} onChange={(e) => setEditSubType(e.target.value as 'TIEN_MAT' | 'HIEN_VAT')}>
                      {contributionTypes.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                    </select>
                  </div>
                )}

                <div><label className="text-slate-400">Nội dung:</label><input type="text" className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-slate-200" value={editCategory} onChange={(e) => setEditCategory(e.target.value)} /></div>
                <div><label className="text-slate-400">Số tiền:</label><input type="text" className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono font-bold text-amber-400" value={editAmount} onChange={(e) => setEditAmount(formatCurrency(e.target.value))} /></div>
                <div><label className="text-slate-400">Ngày giao dịch:</label><input disabled={!extendedSchemaEnabled} type="date" className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 disabled:opacity-60" value={editTransactionDate} onChange={(e) => setEditTransactionDate(e.target.value)} /></div>
                <div><label className="text-slate-400">Ghi chú:</label><textarea disabled={!extendedSchemaEnabled} className="mt-1 min-h-[72px] w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 disabled:opacity-60" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} /></div>
                <div><label className="text-slate-400">Dự án liên quan:</label><select disabled={!extendedSchemaEnabled} className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 disabled:opacity-60" value={editProjectId} onChange={(e) => setEditProjectId(e.target.value)}><option value="">Không gắn dự án</option>{projects.map((project) => <option key={project.id} value={String(project.id)}>{project.name}</option>)}</select></div>
              </section>

              <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                <h4 className="font-bold text-emerald-300">Người liên quan & Thanh toán</h4>
                <div>
                  <label className="text-slate-400">Người góp / thực hiện:</label>
                  <select className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-slate-200" value={editReporter} disabled={activityEnabled && editingReimbursement} onChange={(e) => setEditReporter(e.target.value)}>
                    <option value="">Không chọn</option>
                    {employees.map((e) => <option key={e.id} value={String(e.id)}>{e.full_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400">Nhân sự nhận tiền:</label>
                  <select disabled={!extendedSchemaEnabled || (activityEnabled && editingReimbursement)} className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 disabled:opacity-60" value={editBeneficiaryEmployeeId} onChange={(e) => { setEditBeneficiaryEmployeeId(e.target.value); if (e.target.value) setEditBeneficiaryExternalName(''); }}>
                    <option value="">Không chọn / bên ngoài</option>
                    {employees.map((employee) => <option key={employee.id} value={String(employee.id)}>{employee.full_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400">Nhà cung cấp / người nhận ngoài:</label>
                  <input disabled={!extendedSchemaEnabled || Boolean(editBeneficiaryEmployeeId) || (activityEnabled && editingReimbursement)} className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 disabled:opacity-60" value={editBeneficiaryExternalName} onChange={(e) => setEditBeneficiaryExternalName(e.target.value)} />
                </div>
                <div className="pt-2">
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3">
                    <input type="checkbox" checked={editIsPaid} disabled={activityEnabled && editingPaid} onChange={(e) => setEditIsPaid(e.target.checked)} className="h-4 w-4 accent-blue-500" />
                    <span className="font-bold text-slate-300">Đã thanh toán</span>
                  </label>
                </div>
              </section>

              <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/40 p-4 lg:col-span-2">
                <h4 className="font-bold text-purple-300">Chứng từ</h4>
                {editAttachments.length > 0 && (
                  <ul className="space-y-2">
                    {editAttachments.map((attachment) => {
                      const attachmentUrl = attachment.signedUrl || attachment.legacyUrl;
                      const isLegacyAttachment = String(attachment.id).startsWith('legacy:');
                      const isAttachmentBusy = attachmentActionId === attachment.id;
                      return (
                        <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 p-3">
                          {attachmentUrl ? (
                            <a href={attachmentUrl} target="_blank" rel="noreferrer" className="max-w-full break-all font-bold text-blue-300 hover:underline">{attachment.originalFilename}</a>
                          ) : (
                            <span className="max-w-full break-all font-bold text-slate-400">{attachment.originalFilename} · Chưa tạo được liên kết xem</span>
                          )}
                          {!isLegacyAttachment && (
                            <div className="flex gap-2">
                              <label className={`rounded-lg border border-slate-700 px-2 py-1 ${isAttachmentBusy ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-slate-800'}`}>
                                {isAttachmentBusy ? 'Đang xử lý...' : 'Thay'}
                                <input disabled={isAttachmentBusy || !attachmentsEnabled} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; e.currentTarget.value = ''; if (file) void handleReplaceAttachment(attachment, file); }} />
                              </label>
                              <button disabled={isAttachmentBusy || !attachmentsEnabled} type="button" onClick={() => void handleRemoveAttachment(attachment)} className="rounded-lg border border-red-500/30 px-2 py-1 text-red-300 hover:bg-red-950/30 disabled:cursor-not-allowed disabled:opacity-60">Gỡ</button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" disabled={!attachmentsEnabled || isSubmitting || attachmentActionId != null} onChange={(e) => setEditPendingFiles(Array.from(e.target.files || []))} className="w-full rounded-xl border border-dashed border-slate-700 p-3 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-2 file:text-xs file:font-bold file:text-white disabled:opacity-60" />
                {editPendingFiles.length > 0 && <p className="text-[11px] text-slate-300">Sẽ thêm {editPendingFiles.length} chứng từ khi lưu.</p>}
              </section>
            </div>

            {activityEnabled && editingPaid && (
              <label className="block space-y-2">
                <span className="text-slate-300">Lý do điều chỉnh bản ghi đã trả <span className="text-red-300">*</span></span>
                <textarea value={editCorrectionReason} onChange={(event) => setEditCorrectionReason(event.target.value)} minLength={5} maxLength={500} className="admin-field" />
                <span className="block text-slate-500">Lịch sử ghi phần thay đổi và lý do. Trạng thái thanh toán giữ nguyên.</span>
              </label>
            )}
            {editError && (
              <div role="alert" className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-red-200">
                <p className="font-bold">{editError.message}</p>
                <p className="mt-1 text-[10px] text-slate-400">Mã hỗ trợ: {editError.correlationId}</p>
              </div>
            )}
          </div>
        </AdminSidePanel>
      )}

      {historyId && <ActivityHistoryDialog entityId={historyId} onClose={() => setHistoryId(null)} />}

      {(sourceTarget || refundTarget) && (
        <AdminSidePanel
          title={refundTarget ? `Hoàn tiền tự chi cho ${refundTarget.row.person}` : sourceTarget?.is_paid ? 'Đổi người trả' : 'Xác nhận đã trả lương'}
          description={sourceTarget ? [sourceTarget.beneficiary_name, `${Number(sourceTarget.amount).toLocaleString('vi-VN')} đ`].filter(Boolean).join(' · ') : undefined}
          onClose={closeAdvance}
          busy={advanceBusy}
          actions={<>
            <button type="button" className="admin-button-secondary" disabled={advanceBusy} onClick={closeAdvance}>Đóng</button>
            <button type="submit" form="ledger-advance-form" className="admin-button-primary" disabled={advanceBusy || Boolean(sourceTarget && !canSaveSource)}>
              {advanceBusy ? 'Đang lưu…' : refundTarget ? 'Xác nhận đã hoàn' : sourceTarget?.is_paid ? 'Lưu thay đổi' : CONFIRM_PAID_LABEL}
            </button>
          </>}
        >
          <form id="ledger-advance-form" className="space-y-4" onSubmit={(event) => { event.preventDefault(); void saveAdvance(); }}>
            {refundTarget ? (
              <label className="block text-sm font-semibold">
                Số tiền đã hoàn (đồng)
                <input
                  type="number"
                  required
                  min={1}
                  step={1}
                  max={Number(refundTarget.row.advanced) - Number(refundTarget.row.refunded)}
                  className="admin-field mt-1"
                  disabled={advanceBusy}
                  value={refundAmount}
                  onChange={(event) => { setRefundAmount(event.target.value); setPaymentError(''); }}
                />
                <span className="mt-2 block font-normal text-slate-400">Chuyển khoản trước rồi xác nhận để trừ vào Tiền chung.</span>
              </label>
            ) : (
              <>
                {sourceTarget?.is_paid && (
                  <p className="text-sm text-slate-400">
                    Đang ghi nhận: <strong className="text-slate-100">{currentAdvance ? `${shortPersonName(currentAdvance.person)} tự chi` : 'Tiền chung'}</strong>
                  </p>
                )}
                {sourceSelector}
              </>
            )}
            {paymentError && <p role="alert" className="text-sm text-red-300">{paymentError}</p>}
          </form>
        </AdminSidePanel>
      )}

      {showQrModal && activeQrTarget && (
        <AdminSidePanel
          title={activeQrTarget.title}
          description={activeQrTarget.category}
          onClose={closeQr}
          busy={advanceBusy}
          actions={<>
            <button type="button" className="admin-button-secondary" disabled={advanceBusy} onClick={closeQr}>Đóng</button>
            <button type="button" className="admin-button-primary" disabled={advanceBusy || (qrNeedsSource && !isAvailableAdvanceSource)} onClick={handleInstantPaymentSuccess}>
              {advanceBusy ? 'Đang lưu…' : activeQrTarget.type === 'VON_GOP' || activeQrTarget.type === 'DOANH_THU' ? 'Xác nhận đã nhận' : CONFIRM_PAID_LABEL}
            </button>
          </>}
        >
          <div className="space-y-4">
            {qrNeedsSource && sourceSelector}
            <div className="mx-auto w-fit max-w-full rounded-xl bg-white p-3">
              <Image src={activeQrUrl} alt="Mã VietQR" width={240} height={240} unoptimized className="h-auto max-w-full object-contain" />
            </div>
            <dl className="space-y-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-sm">
              <div className="flex flex-wrap justify-between gap-x-3"><dt className="text-slate-400">Ngân hàng</dt><dd>{activeQrTarget.bankName}</dd></div>
              <div className="flex flex-wrap justify-between gap-x-3"><dt className="text-slate-400">Số tài khoản</dt><dd className="font-mono">{activeQrTarget.accountNo}</dd></div>
              <div className="flex flex-wrap justify-between gap-x-3"><dt className="text-slate-400">Số tiền</dt><dd className="font-semibold">{activeQrTarget.amount.toLocaleString('vi-VN')} đ</dd></div>
            </dl>
            {paymentError && <p role="alert" className="text-sm text-red-300">{paymentError}</p>}
          </div>
        </AdminSidePanel>
      )}
    </div>
  );
}
