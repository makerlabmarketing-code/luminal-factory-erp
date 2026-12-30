export interface SystemMetadataOption extends Record<string, SystemMetadataValue> {
  code: string;
  label: string;
}

export type SystemMetadataValue = string | number | boolean | null;

export type SystemMetadataRow = Record<string, SystemMetadataValue>;

export interface SystemMetadataCategory {
  id: number;
  name: string;
  data: SystemMetadataRow[];
  isFallback?: boolean;
  is_active?: boolean;
  deactivated_at?: string | null;
}

export const FINANCIAL_TRANSACTION_TYPE_METADATA_NAME = 'Danh mục Nghiệp vụ';
export const CAPITAL_CONTRIBUTION_TYPE_METADATA_NAME = 'Danh mục Hình thức Góp vốn';
export const EXPENSE_CATEGORY_METADATA_NAME = 'Danh mục Loại Chi Tiêu';
export const EXPENSE_GROUP_DEFAULT_PAYER_METADATA_NAME = 'Người trả mặc định theo nhóm chi';
export const BANK_DIRECTORY_METADATA_NAME = 'Danh mục Ngân hàng';

export const EXPENSE_GROUP_LABELS = {
  PAYROLL: 'Lương nhân sự',
  MATERIAL: 'Vật tư – nguyên liệu',
  OTHER: 'Chi khác',
  UNCLASSIFIED: 'Chưa phân loại',
} as const;

export const DEFAULT_EXPENSE_GROUP_DEFAULTS = [
  { code: 'PAYROLL', label: 'Lương nhân sự', shareholderId: null },
  { code: 'MATERIAL', label: 'Vật tư – nguyên liệu', shareholderId: null },
  { code: 'OTHER', label: 'Chi khác', shareholderId: null },
] as const;

export function normalizeExpenseGroupDefaults(
  value: unknown,
): Array<{ code: 'PAYROLL' | 'MATERIAL' | 'OTHER'; label: string; shareholderId: number | null }> {
  const byCode = new Map<'PAYROLL' | 'MATERIAL' | 'OTHER', { code: 'PAYROLL' | 'MATERIAL' | 'OTHER'; label: string; shareholderId: number | null }>();
  if (Array.isArray(value)) {
    for (const row of value) {
      if (!row || typeof row !== 'object') continue;
      const item = row as Record<string, unknown>;
      const code = item.code === 'PAYROLL' || item.code === 'MATERIAL' || item.code === 'OTHER' ? item.code : null;
      if (!code) continue;
      const rawId = item.shareholder_id ?? item.shareholderId;
      const parsedId = rawId == null || rawId === '' ? null : Number(rawId);
      const shareholderId = parsedId != null && Number.isSafeInteger(parsedId) && parsedId > 0 ? parsedId : null;
      const label = typeof item.label === 'string' && item.label.trim() ? item.label.trim() : EXPENSE_GROUP_LABELS[code];
      byCode.set(code, { code, label, shareholderId });
    }
  }
  return DEFAULT_EXPENSE_GROUP_DEFAULTS.map((fallback) => byCode.get(fallback.code) ?? { ...fallback });
}

export const DEFAULT_FINANCIAL_TRANSACTION_TYPES: readonly SystemMetadataOption[] = [
  { code: 'CHI_PHI', label: '❌ Chi phí vận hành' },
  { code: 'VON_GOP', label: '🟢 Góp vốn' },
  { code: 'DOANH_THU', label: '💰 Doanh thu' },
  { code: 'HOAN_UNG', label: '🔄 Hoàn ứng' },
];

export const DEFAULT_CAPITAL_CONTRIBUTION_TYPES: readonly SystemMetadataOption[] = [
  { code: 'TIEN_MAT', label: '🏢 Góp vốn chung (Vào két quỹ)' },
  { code: 'HIEN_VAT', label: '👤 Cá nhân tự chi trả' },
];

export const DEFAULT_EXPENSE_CATEGORIES: readonly SystemMetadataOption[] = [
  { code: 'VAT_TU_SAN_XUAT', label: 'Vật tư sản xuất' },
  { code: 'DUNG_CU_XUONG', label: 'Dụng cụ xưởng' },
  { code: 'VAN_CHUYEN', label: 'Vận chuyển' },
  { code: 'VAN_PHONG', label: 'Văn phòng' },
  { code: 'KHAC', label: 'Khác' },
];

export const DEFAULT_BANK_DIRECTORY: readonly SystemMetadataOption[] = [
  { code: 'MB', label: 'MB Bank' },
  { code: 'VCB', label: 'Vietcombank' },
  { code: 'BIDV', label: 'BIDV' },
  { code: 'CTG', label: 'VietinBank' },
  { code: 'TCB', label: 'Techcombank' },
  { code: 'ACB', label: 'ACB' },
  { code: 'VPB', label: 'VPBank' },
  { code: 'TPB', label: 'TPBank' },
];

export const DEFAULT_SYSTEM_METADATA_CATEGORIES: readonly SystemMetadataCategory[] = [
  {
    id: -1,
    name: FINANCIAL_TRANSACTION_TYPE_METADATA_NAME,
    data: [...DEFAULT_FINANCIAL_TRANSACTION_TYPES],
    isFallback: true,
  },
  {
    id: -2,
    name: CAPITAL_CONTRIBUTION_TYPE_METADATA_NAME,
    data: [...DEFAULT_CAPITAL_CONTRIBUTION_TYPES],
    isFallback: true,
  },
  {
    id: -3,
    name: EXPENSE_CATEGORY_METADATA_NAME,
    data: [...DEFAULT_EXPENSE_CATEGORIES],
    isFallback: true,
  },
  {
    id: -4,
    name: BANK_DIRECTORY_METADATA_NAME,
    data: [...DEFAULT_BANK_DIRECTORY],
    isFallback: true,
  },
];

export function mergeSystemMetadataCategories(value: unknown): SystemMetadataCategory[] {
  const persisted = Array.isArray(value) ? value as SystemMetadataCategory[] : [];
  const persistedNames = new Set(persisted.map((category) => category.name));
  return [
    ...persisted,
    ...DEFAULT_SYSTEM_METADATA_CATEGORIES.filter((category) => !persistedNames.has(category.name)),
  ];
}

export function isSystemMetadataOption(value: unknown): value is SystemMetadataOption {
  if (!value || typeof value !== 'object') return false;
  const option = value as { code?: unknown; label?: unknown };
  return typeof option.code === 'string' && option.code.trim() !== '' && typeof option.label === 'string' && option.label.trim() !== '';
}

export function normalizeSystemMetadataOptions(
  value: unknown,
  fallback: readonly SystemMetadataOption[]
): SystemMetadataOption[] {
  if (!Array.isArray(value)) return [...fallback];
  const options = value.filter(isSystemMetadataOption).map((option) => ({
    code: option.code.trim(),
    label: option.label.trim(),
  }));
  return options.length > 0 ? options : [...fallback];
}
