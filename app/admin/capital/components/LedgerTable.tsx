'use client';
import { CONFIRM_PAID_LABEL } from '../../../../lib/financeExpenseWorkflow';
import { SALARY_EMAIL_LABELS, isSalaryLedger } from '@/lib/salary-payment';
import { isLinkedPayrollLedger, isZeroPayrollObligation } from '@/lib/payroll-ledger-link';
import { EXPENSE_GROUP_LABELS } from '@/lib/system-metadata-defaults';
import { CommonTable, TableRowActions } from '@/component/data-table/CommonTable';
import { Fragment, useState } from 'react';
import { Check, Edit2, QrCode, Lock, X, ArrowDownLeft, ArrowUpRight, RefreshCcw } from 'lucide-react';
import type { FinancialLedgerEntry, PersonalAdvance } from '@/lib/types/finance';

type LedgerRow = FinancialLedgerEntry & { linkedChild?: FinancialLedgerEntry | null };

interface LedgerTableProps {
  salaryMailEnabled: boolean;
  personalAdvances?: PersonalAdvance[] | null;
  onChangeSource?: (row: LedgerRow) => void;
  onRetrySalaryEmail: (id: number | string) => void;
  activityEnabled: boolean;
  canUpdate: boolean;
  canManageTestRecords: boolean;
  onTestArchive: (item: LedgerRow) => void;
  onHistory: (item: LedgerRow) => void;
  data: LedgerRow[];
  onTogglePaid: (id: number | string, currentStatus: boolean) => void;
  onOpenEdit: (item: LedgerRow) => void;
  onGenerateQr: (item: LedgerRow) => void;
  reimbursementCapabilities: {
    currentEmployeeId: string;
    canApprove: boolean;
    canPay: boolean;
  };
  activeReimbursementActionId: number | string | null;
  onTransitionReimbursement: (item: LedgerRow, status: 'APPROVED' | 'REJECTED' | 'PAID') => void;
}

export function LedgerTableHeader({ allSelected = false, partiallySelected = false, onSelectAll }: {
  allSelected?: boolean;
  partiallySelected?: boolean;
  onSelectAll?: (checked: boolean) => void;
} = {}) {
  return (
    <thead>
      <tr>
        <th scope="col" className="w-[6%]">
          {onSelectAll ? <input type="checkbox" aria-label="Chọn tất cả giao dịch trên trang" checked={allSelected}
            ref={node => { if (node) node.indeterminate = partiallySelected; }}
            onChange={event => onSelectAll(event.target.checked)} /> : <span className="sr-only">Chọn</span>}
        </th>
        <th scope="col" className="w-[42%]">Nội dung</th>
        <th scope="col" className="w-[20%]">Liên quan</th>
        <th scope="col" className="w-[16%]">Trạng thái</th>
        <th scope="col" className="w-[16%] text-right">Số tiền</th>
      </tr>
    </thead>
  );
}

const badgeTone = {
  neutral: 'border-slate-600/60 bg-slate-800/50 text-slate-300',
  success: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
  pending: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
  info: 'border-blue-500/25 bg-blue-500/10 text-blue-300',
  error: 'border-red-500/25 bg-red-500/10 text-red-300',
};

const rowAction = 'admin-button-secondary px-3';

function shortPersonName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1] || name;
}

function ledgerStatus(row: FinancialLedgerEntry): { label: string; tone: keyof typeof badgeTone } {
  if (row.cancelled_at) return { label: isLinkedPayrollLedger(row) ? 'Đã thay thế' : 'Đã xóa', tone: 'neutral' };
  if (isZeroPayrollObligation(row)) return { label: 'Không phát sinh thanh toán', tone: 'neutral' };
  if (row.type === 'HOAN_UNG') {
    switch (row.reimbursement_status) {
      case 'PAID': return { label: 'Đã trả', tone: 'success' };
      case 'APPROVED': return { label: 'Đã duyệt', tone: 'info' };
      case 'REJECTED': return { label: 'Đã từ chối', tone: 'error' };
      default: return { label: 'Chờ duyệt', tone: 'pending' };
    }
  }
  const tone = row.is_paid ? 'success' : 'pending';
  if (row.type === 'VON_GOP' && row.sub_type === 'HIEN_VAT') return { label: row.is_paid ? 'Đã ghi nhận' : 'Chờ ghi nhận', tone };
  if (row.source_type === 'MONTHLY_CAPITAL' || row.type === 'VON_GOP' || row.type === 'DOANH_THU') {
    return { label: row.is_paid ? 'Đã thu' : 'Chờ thu', tone };
  }
  return { label: row.is_paid ? 'Đã trả' : 'Chưa trả', tone };
}

function LedgerStatusBadge({ row }: { row: FinancialLedgerEntry }) {
  const { label, tone } = ledgerStatus(row);
  return <span className={`admin-badge whitespace-nowrap ${badgeTone[tone]}`}>{label}</span>;
}

export default function LedgerTable({
  data,
  salaryMailEnabled, personalAdvances, onChangeSource, onRetrySalaryEmail,
  activityEnabled, canUpdate, onHistory, canManageTestRecords, onTestArchive,
  onTogglePaid,
  onOpenEdit,
  onGenerateQr,
  reimbursementCapabilities,
  activeReimbursementActionId,
  onTransitionReimbursement,
}: LedgerTableProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const selectedRows = data.filter(row => selectedIds.has(String(row.id)));
  const allSelected = data.length > 0 && selectedRows.length === data.length;
  const partiallySelected = selectedRows.length > 0 && !allSelected;
  const selectedTotal = selectedRows.reduce((sum, row) => sum + Math.abs(Number(row.amount) || 0), 0);
  const toggleSelected = (id: string, checked: boolean) => setSelectedIds(previous => {
    const next = new Set(previous);
    if (checked) next.add(id);
    else next.delete(id);
    return next;
  });

  const renderSelectedRowActions = (l: LedgerRow) => {
    const isOrphanedCounterEntry = l.type === 'VON_GOP' && /^\[(Đối ứng|Hủy đối ứng)\]/.test(l.category || '');
    const isReimbursement = l.type === 'HOAN_UNG';
    const monthlyCapital = l.source_type === 'MONTHLY_CAPITAL';
    const linkedPayroll = isLinkedPayrollLedger(l);
    const personalAdvance = personalAdvances?.find(item => String(item.ledger_id) === String(l.id));
    const generatedAdvance = l.source_type === 'PERSONAL_ADVANCE' || l.source_type === 'PERSONAL_ADVANCE_REFUND';
    const zeroPayroll = isZeroPayrollObligation(l);
    const isOwnReimbursement = String(l.reimbursement_requester_employee_id) === reimbursementCapabilities.currentEmployeeId;
    const reimbursementBusy = String(activeReimbursementActionId) === String(l.id);
    const canTogglePaid = !l.cancelled_at && !isReimbursement && !generatedAdvance && !isOrphanedCounterEntry && !zeroPayroll && canUpdate
    && (!linkedPayroll || (salaryMailEnabled && reimbursementCapabilities.canPay))
    && (!salaryMailEnabled || !isSalaryLedger(l) || reimbursementCapabilities.canPay)
    && (!l.is_paid || (!activityEnabled && !monthlyCapital));
    const isIncome = monthlyCapital || l.type === 'VON_GOP' || l.type === 'DOANH_THU';
    const paymentAction = l.is_paid ? 'Đánh dấu chưa trả' : isIncome ? 'Xác nhận đã thu' : CONFIRM_PAID_LABEL;
    return (
      <TableRowActions renderActions={function renderRowActions() { return <>
                    {personalAdvances && canUpdate && linkedPayroll && l.is_paid && !l.cancelled_at && !Number(personalAdvance?.refunded) &&
                      <button type="button" className={rowAction} onClick={() => onChangeSource?.(l)}>Đổi người trả</button>}
                    {generatedAdvance ? null : l.cancelled_at ? (canManageTestRecords && isReimbursement && !l.source_type && !l.source_reference ? <button type="button" onClick={() => onTestArchive(l)} className={rowAction}><RefreshCcw className="h-3.5 w-3.5" />Khôi phục</button> : null) : isReimbursement ? (
                      l.reimbursement_status === 'PAID' && activityEnabled && canUpdate ? (
                        <button type="button" onClick={()=>onOpenEdit(l)} className={rowAction}>Điều chỉnh</button>
                      ) : isOwnReimbursement ? (
                        <span className="text-[11px] text-slate-500">Không tự duyệt</span>
                      ) : l.reimbursement_status === 'SUBMITTED' ? (
                        <>
                          <button type="button" disabled={!reimbursementCapabilities.canApprove || reimbursementBusy} onClick={() => onTransitionReimbursement(l, 'APPROVED')} className={rowAction}><Check className="h-3.5 w-3.5" /> Duyệt</button>
                          <button type="button" disabled={!reimbursementCapabilities.canApprove || reimbursementBusy} onClick={() => onTransitionReimbursement(l, 'REJECTED')} className={`${rowAction} text-red-300`}><X className="h-3.5 w-3.5" /> Từ chối</button>
                        </>
                      ) : l.reimbursement_status === 'APPROVED' ? (
                        <>
                          <button type="button" disabled={!reimbursementCapabilities.canPay || reimbursementBusy} onClick={() => onGenerateQr(l)} className={rowAction}><QrCode className="h-3.5 w-3.5" /> Mã QR</button>
                          <button type="button" disabled={!reimbursementCapabilities.canPay || reimbursementBusy} onClick={() => onTransitionReimbursement(l, 'PAID')} className={rowAction}>{CONFIRM_PAID_LABEL}</button>
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-500">Đã hoàn tất</span>
                      )
                    ) : zeroPayroll ? <span className="text-slate-500">Không cần trả tiền</span> : isOrphanedCounterEntry ? (
                      <span className="flex items-center justify-end gap-1 text-[11px] text-slate-400">
                        <Lock className="h-3 w-3 text-slate-600" /> Tự động
                      </span>
                    ) : (
                      <>
                        {monthlyCapital && canTogglePaid && (
                          <button type="button" onClick={() => onTogglePaid(l.id, false)} className={rowAction}>{paymentAction}</button>
                        )}
                        {!linkedPayroll && <button type="button" disabled={!canUpdate} onClick={() => onOpenEdit(l)} className={rowAction}><Edit2 className="h-3.5 w-3.5"/> Chỉnh sửa</button>}
                        {!l.is_paid && !zeroPayroll && (
                          <button type="button" onClick={() => onGenerateQr(l)} className={rowAction}><QrCode className="h-3.5 w-3.5"/> Mã QR</button>
                        )}
                      </>
                    )}
                    {!monthlyCapital && canTogglePaid && (
                      <button type="button" className={rowAction} onClick={() => onTogglePaid(l.id, Boolean(l.is_paid))}>{paymentAction}</button>
                    )}
                    {salaryMailEnabled && canUpdate && reimbursementCapabilities.canPay && (l.salaryEmailStatus === 'PENDING' || l.salaryEmailStatus === 'BLOCKED') && <button type="button" onClick={() => onRetrySalaryEmail(l.id)} className={rowAction}>Thử gửi email</button>}
                    {canManageTestRecords && !l.cancelled_at && isReimbursement && !l.source_type && !l.source_reference && <button type="button" onClick={()=>onTestArchive(l)} className={rowAction}>Xóa bản ghi thử</button>}
                    <button type="button" onClick={()=>onHistory(l)} className={rowAction}>Lịch sử</button>
                  </>; }} />
    );
  };

  const getDisplayCategory = (item: FinancialLedgerEntry) =>
    (item.category || '').replace(/^\[(Đối ứng|Hủy đối ứng)\]\s*/, '');

  const getTypeBadge = (item: FinancialLedgerEntry) => {
    if (isLinkedPayrollLedger(item) || item.expense_group === 'PAYROLL') {
      return <span className="inline-flex items-center gap-1 text-rose-300"><ArrowUpRight className="h-3 w-3" /> Lương</span>;
    }
    if (item.type === 'HOAN_UNG') {
      return <span className="inline-flex items-center gap-1 text-cyan-300"><RefreshCcw className="h-3 w-3" /> Hoàn ứng</span>;
    }
    if (item.source_type === 'PERSONAL_ADVANCE_REFUND') {
      return <span className="inline-flex items-center gap-1 text-blue-300"><RefreshCcw className="h-3 w-3" /> Hoàn tiền tự chi</span>;
    }
    switch (item.type) {
      case 'CHI_PHI':
      case 'CHI_TIEU': return <span className="inline-flex items-center gap-1 text-rose-300"><ArrowUpRight className="h-3 w-3" /> Chi</span>;
      case 'VON_GOP': return <span className="inline-flex items-center gap-1 text-emerald-300"><ArrowDownLeft className="h-3 w-3" /> Góp vào tiền chung</span>;
      case 'DOANH_THU': return <span className="inline-flex items-center gap-1 text-amber-300"><ArrowDownLeft className="h-3 w-3" /> Thu</span>;
      default: return <span>Giao dịch</span>;
    }
  };

  const renderRelatedPeople = (row: LedgerRow, selfPaidPerson: string | null) => {
    const lines: string[] = [];
    if (row.type === 'VON_GOP' || row.source_type === 'MONTHLY_CAPITAL') {
      const contributor = row.payer_name || row.requested_by;
      if (contributor) lines.push(`Người góp: ${contributor}`);
    } else {
      const recipient = row.beneficiary_name && row.beneficiary_name !== 'Chưa xác định' ? row.beneficiary_name : null;
      if (recipient) lines.push(`Nhận: ${recipient}`);
      if (selfPaidPerson) lines.push(`Trả hộ: ${selfPaidPerson}`);
    }
    if (row.approver_name) lines.push(`Duyệt: ${row.approver_name}`);
    if (lines.length === 0) return <span className="text-slate-500">—</span>;
    return (
      <div className="space-y-0.5 text-xs text-slate-300">
        {lines.map((line) => <span key={line} className="block">{line}</span>)}
      </div>
    );
  };

  return (
    <div>
      <section aria-label="Công cụ giao dịch đã chọn" className="flex min-h-14 flex-wrap items-center gap-3 border-b border-slate-800 px-5 py-3">
        <div className="min-w-0 flex-1 text-xs text-slate-400" aria-live="polite">
          {selectedRows.length === 0 ? 'Chọn giao dịch để hiện thao tác. Có thể chọn nhiều dòng.' :
            <><strong className="text-slate-100">{selectedRows.length} giao dịch đã chọn</strong><span className="ml-2">Tổng giá trị: {selectedTotal.toLocaleString('vi-VN')} đ</span></>}
        </div>
        {selectedRows.length === 1 ? renderSelectedRowActions(selectedRows[0]) : selectedRows.length > 1 ?
          <span className="text-xs text-amber-300">Thao tác thanh toán, duyệt và email cần xác nhận riêng cho từng giao dịch.</span> : null}
        {selectedRows.length > 0 && <button type="button" onClick={() => setSelectedIds(new Set())} className="admin-button-secondary">Bỏ chọn</button>}
      </section>
      <div className="overflow-x-auto">
        <CommonTable className="min-w-[820px]">
          <LedgerTableHeader allSelected={allSelected} partiallySelected={partiallySelected}
            onSelectAll={checked => setSelectedIds(new Set(checked ? data.map(row => String(row.id)) : []))} />
          <tbody>
            {data.map((l) => {
              const personalAdvance = personalAdvances?.find(item => String(item.ledger_id) === String(l.id));
              const selfPaidPerson = personalAdvance?.person || (l.linkedChild?.requested_by ?? null);
              const isIncome = l.type === 'VON_GOP' || l.type === 'DOANH_THU' || l.source_type === 'MONTHLY_CAPITAL';
              const isExpense = l.type === 'CHI_PHI' || l.type === 'CHI_TIEU' || l.type === 'HOAN_UNG' || l.source_type === 'PERSONAL_ADVANCE_REFUND';
              const amountText = `${isIncome ? '+' : isExpense ? '-' : ''}${Number(l.amount).toLocaleString('vi-VN')} đ`;

              return (
                <Fragment key={l.id}>
                  <tr className={l.cancelled_at ? 'bg-slate-950/35 opacity-75' : undefined}>
                    <td className="text-center">
                      <input type="checkbox" aria-label={`Chọn giao dịch ${getDisplayCategory(l)}`} checked={selectedIds.has(String(l.id))}
                        onChange={event => toggleSelected(String(l.id), event.target.checked)} />
                    </td>
                    <td>
                      <p className="break-words font-semibold leading-5 text-slate-100">{getDisplayCategory(l)}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className={`admin-badge ${badgeTone.neutral}`}>{getTypeBadge(l)}</span>
                        {isExpense && l.source_type !== 'PERSONAL_ADVANCE_REFUND' && (
                          <span className={`admin-badge ${selfPaidPerson ? badgeTone.pending : badgeTone.neutral}`}>
                            {selfPaidPerson ? `${shortPersonName(selfPaidPerson)} tự chi` : 'Tiền chung'}
                          </span>
                        )}
                        {l.expense_group && l.expense_group !== 'PAYROLL' && (
                          <span className={`admin-badge ${badgeTone.neutral}`}>{EXPENSE_GROUP_LABELS[l.expense_group]}</span>
                        )}
                        {l.month_period && (
                          <span className="text-slate-400">· T{l.month_period}</span>
                        )}
                        {Boolean(l.attachments?.length) && (
                          <span className={`admin-badge whitespace-nowrap ${badgeTone.neutral}`}>{l.attachments?.length} chứng từ</span>
                        )}
                      </div>
                    </td>
                    <td className="max-w-[200px] break-words p-4">
                      {renderRelatedPeople(l, selfPaidPerson)}
                    </td>
                    <td>
                      <LedgerStatusBadge row={l} />
                      {l.salaryEmailStatus && <p className="mt-1 text-[10px] text-slate-400">{SALARY_EMAIL_LABELS[l.salaryEmailStatus]}</p>}
                    </td>
                    <td className={`whitespace-nowrap text-right text-sm font-bold tabular-nums ${isIncome ? 'text-emerald-400' : isExpense ? 'text-rose-300' : 'text-slate-100'}`}>
                      {amountText}
                    </td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </CommonTable>
      </div>
    </div>
  );
}
