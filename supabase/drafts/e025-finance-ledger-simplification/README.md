# E-025 — Gói SQL chuẩn hóa Sổ thu chi & dữ liệu cũ

- **Forward migration:** `supabase/migrations/20261230070000_e025_finance_ledger_simplification.sql`
- **Validation SQL (chỉ đọc):** `validation.sql`
- **Rollback SQL:** `rollback.sql`
- **Đặc tả:** `specs/finance-ledger-simplification.md`

## Tóm tắt thay đổi
1. Thêm cột nullable `expense_group` (`PAYROLL` / `MATERIAL` / `OTHER`) trên `public.financial_ledger`, chỉ backfill `PAYROLL` từ `source_type IN ('PAYROLL', 'PAYROLL_SUPPLEMENT')`.
2. Bổ sung `expense_group` và bộ lọc `cancelled_at IS NULL` trong `public.list_personal_advances()`.
3. Thêm RPC `service_role`-only `public.record_expense_personal_advance(bigint, bigint, bigint)` để gắn liên kết tự chi bằng ID cho chi phí thường (`CHI_PHI`, `CHI_TIEU`).
4. Chuyển đổi fail-closed toàn bộ 21 dòng `[Đối ứng] Vốn hiện vật:` cũ sang liên kết ID trong `public.finance_personal_advances` (giữ nguyên ID gốc, `amount`, `category`, `activity_history`, không xóa vật lý).
5. Khởi tạo cấu hình `'Người trả mặc định theo nhóm chi'` trong `public.system_metadata` (`PAYROLL` → Hà, `MATERIAL` → Duy, `OTHER` → trống).

## Đối chiếu bất biến (Baseline 30/12/2026 trên `kwfmfmpgpbfewpiizesv`)
- `Tiền chung hiện có` = `24.201.000 đ` (sai lệch sau chạy phải = `0 đ`).
- `Tổng chi đã trả toàn xưởng` = `48.462.000 đ` (`Từ tiền chung: 25.799.000 đ`, `Cổ đông tự chi: 22.663.000 đ`).
- `Đào Tùng Duy`: `41.183.000 đ` (`25.000.000` góp tiền chung + `16.183.000` tự chi).
- `Nguyễn Sơn Hà`: `31.480.000 đ` (`25.000.000` góp tiền chung + `6.480.000` tự chi).
