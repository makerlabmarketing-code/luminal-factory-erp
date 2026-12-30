# E-025 — Đơn giản hóa Sổ thu chi, tổng kết Quý/Tháng và chuẩn hóa dữ liệu cũ

- **Ngày:** 24/12/2026 (Cập nhật 24/12/2026: thêm quy tắc ai trả tiền — Hà trả lương, Duy trả vật tư, Tiền chung khi cả 2 đồng thuận; đổi tên hiển thị thành "Tiền chung".)
- **Trạng thái:** `DESIGN_DRAFT / AWAITING_REVIEW`
- **Phạm vi:** Đặc tả giao diện, luồng ghi sổ, công thức tổng kết Quý/Tháng và kế hoạch chuẩn hóa dữ liệu cũ. **Chưa sửa code ứng dụng, chưa chạy SQL hay thay đổi dữ liệu Production.**
- **Liên quan:** `E-012` (liên kết quyết toán lương → Sổ thu chi), `QA-004` (focus panel & thanh thao tác khi chọn dòng), [erp-domain.md](../.agents/skills/luminal-erp/references/erp-domain.md), [ui-rules.md](../.agents/skills/luminal-erp/references/ui-rules.md), [DESIGN.md](../DESIGN.md).

---

## 1. Mục tiêu và nguyên tắc thiết kế

Giúp **người không rành kế toán** mở trang Sổ thu chi chỉ cần **5 giây** là nắm được 4 câu hỏi thực tế của xưởng:

1. **Tiền chung hiện có** đang còn bao nhiêu tiền thật? (khớp tiền trong tài khoản / két)
2. **Quý / tháng này** thu vào bao nhiêu, chi ra bao nhiêu?
3. **Mỗi cổ đông** đã đóng góp bao nhiêu? (tách rõ *góp vào tiền chung* và *tự chi cho xưởng* để sau này có doanh thu sẽ hoàn lại)
4. **Còn khoản nào chưa trả?** (lương hoặc hóa đơn đang chờ thanh toán)

### Nguyên tắc bắt buộc
- **Dùng tiếng Việt đời thường**, bỏ thuật ngữ kế toán nâng cao (*Sổ cái, kỳ hạch toán, đối ứng, vốn hiện vật, treo nợ, chưa tất toán*).
- **Một cơ chế duy nhất cho "cổ đông tự chi"**: gom hẳn hai cách lưu cũ (`[Đối ứng] Vốn hiện vật`) và mới (`PERSONAL_ADVANCE`) về cùng một chuẩn gắn bằng **ID số**, không khớp bằng chuỗi tên chữ.
- **Giữ nguyên toàn bộ lớp bảo vệ tài chính đang chạy**:
  - Phân quyền `FINANCE_VIEW`, `FINANCE_CREATE`, `FINANCE_UPDATE`, `FINANCE_APPROVE`, `FINANCE_PAY`.
  - Phiếu lương liên kết (`E-012`): chỉ điều chỉnh từ Bảng lương, giữ nguyên xác nhận trả lương và gửi email lương.
  - Phiếu hoàn ứng nhân viên (`HOAN_UNG`): giữ luồng đề xuất → duyệt → trả tiền.
  - Không có nút **thanh toán / duyệt / gửi email hàng loạt** khi chọn nhiều dòng (`QA-004`).
- **Tôn trọng thiết kế ERP**: dùng token màu, bo góc, panel trượt bên phải từ [DESIGN.md](../DESIGN.md) và `CommonTable` / `AdminSidePanel`.

## 1b. Quy tắc ai trả tiền (theo thực tế xưởng)

| Nhóm chi | Mặc định ai trả | Ghi chú |
| --- | --- | --- |
| Lương nhân sự | **Hà tự chi** | Khi bấm "Đã trả" phiếu lương, nguồn mặc định chọn sẵn Hà; vẫn đổi được |
| Vật tư – nguyên liệu | **Duy tự chi** | Mặc định chọn sẵn Duy; vẫn đổi được |
| Chi khác (điện nước, vận chuyển, dụng cụ…) | Không đặt sẵn | Người ghi tự chọn Duy / Hà / Tiền chung |
| Bất kỳ khoản nào cả 2 đồng thuận | **Tiền chung** | Chọn "Tiền chung" = đã đồng thuận, không cần thêm ô xác nhận |

- **Kiểm tra Tiền chung còn đủ** *(mặc định đề xuất — có thể đổi thành chỉ cảnh báo nếu muốn)*: khi chọn `Tiền chung` và số tiền > `Tiền chung hiện có`, **chặn lưu** (kiểm tra cả ở server, không chỉ giao diện), báo rõ: `Tiền chung chỉ còn X đ. Chọn Duy hoặc Hà tự chi.`
- **Phần tự chi của Duy / Hà** vẫn cộng vào `Tổng đã đóng góp` của người đó và tách riêng để sau có doanh thu thì hoàn lại (giữ nguyên quyết định `1-b`).
- **Không ghi cứng tên người trong code**: mapping `"nhóm chi → người trả mặc định"` lưu trong cấu hình hệ thống (`system_metadata`, mục mới ví dụ `Người trả mặc định theo nhóm chi`, giá trị là `shareholder_id`), Owner sửa được khi cần. Hằng số hiện có `DEFAULT_COMPANY_PAYER_NAME = 'Hà'` trong `app/admin/capital/page.tsx` sẽ được thay bằng cấu hình này.

---

## 2. Bảng chuẩn hóa từ ngữ hiển thị (Cũ → Mới)

| Từ cũ trên giao diện | Từ mới dễ hiểu | Ghi chú |
| --- | --- | --- |
| Sổ Cái & Quản Lý Giao Dịch | **Sổ thu chi** | Tiêu đề trang ngắn gọn |
| Kỳ hạch toán | **Tháng / Quý** | Bộ chọn nhanh `Quý · Tháng · Tất cả` |
| Loại nghiệp vụ | **Loại giao dịch** | 3 nút lớn: `Chi tiền` · `Thu doanh thu` · `Góp vào tiền chung` |
| Khoản mục | **Nội dung** | Ví dụ: *Mua resin đúc*, *Tiền điện T12* |
| Quỹ chung / két quỹ | **Tiền chung** | Thống nhất cách gọi trên toàn trang |
| Hình thức thanh toán chi phí | **Ai trả tiền?** | `Duy tự chi` · `Hà tự chi` · `Tiền chung` |
| Ghi nhận vốn hiện vật / Đối ứng cũ trong kỳ / Vốn kèm / Tiền cá nhân chờ hoàn | **Tự chi cho xưởng** | Một tên duy nhất xuyên suốt toàn trang |
| Khoản Treo Nợ | **Còn chưa trả** | Bao gồm lương/hóa đơn chưa thanh toán |
| Đánh dấu chưa tất toán | **Chưa trả** | Nhãn trạng thái rõ ràng |
| Người hưởng lợi | **Người nhận tiền** | Chỉ bắt buộc với Lương & Hoàn ứng nhân viên |
| Người thực hiện giao dịch | *(ẩn khỏi form chi xưởng)* | Tự ghi theo tài khoản đăng nhập / người tự chi |

---

## 3. Thiết kế giao diện & trình bày tổng kết Quý / Tháng

### 3.1. Bố cục tổng thể từ trên xuống dưới

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Sổ thu chi                                  [+ Ghi thu / chi]        │
│ Bộ xem: [ Quý ▾ ]  [ Quý 4/2026 ◂ ▸ ]   (chuyển nhanh: Quý | Tháng | Tất cả) │
├──────────────────────────────────────────────────────────────────────┤
│ [ Tiền chung hiện có ] [ Tiền vào quý ] [ Tổng chi xưởng ] [ Còn chưa trả ] │
│    (tích lũy thật)    Góp chung · Bán  Tiền chung · Tự chi  Lương · Hóa đơn │
├──────────────────────────────────────────────────────────────────────┤
│ Tổng kết từng tháng trong Quý 4/2026  (bấm vào tháng để lọc bảng)    │
│ ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐        │
│ │ Tháng 10/2026   │  │ Tháng 11/2026   │  │ Tháng 12/2026   │        │
│ │ Vào: +... đ     │  │ Vào: +... đ     │  │ Vào: +... đ     │        │
│ │ Chi: -... đ     │  │ Chi: -... đ     │  │ Chi: -... đ     │        │
│ │   Tiền chung:.. │  │   Tiền chung:.. │  │   Tiền chung:.. │        │
│ │   Duy tự chi:.. │  │   Duy tự chi:.. │  │   Duy tự chi:.. │        │
│ │   Hà tự chi: .. │  │   Hà tự chi: .. │  │   Hà tự chi: .. │        │
│ │ Còn lại: +/-... │  │ Còn lại: +/-... │  │ Còn lại: +/-... │        │
│ └─────────────────┘  └─────────────────┘  └─────────────────┘        │
├──────────────────────────────────────────────────────────────────────┤
│ Đóng góp của cổ đông                 [ Kỳ đang xem | Từ đầu tới nay ] │
│ ┌──────────────────────────────┐  ┌──────────────────────────────┐   │
│ │ Nguyễn Sơn Hà                │  │ Đào Tùng Duy                 │   │
│ │ Tổng đã đóng góp: 4.160.000đ │  │ Tổng đã đóng góp: 2.000.000đ │   │
│ │ • Góp tiền chung: 2.000.000đ │  │ • Góp tiền chung: 2.000.000đ │   │
│ │ • Tự chi xưởng:   2.160.000đ │  │ • Tự chi xưởng:         0 đ  │   │
│ │   (tách riêng để hoàn sau)   │  │                              │   │
│ │                    [Chi tiết]│  │                    [Chi tiết]│   │
│ └──────────────────────────────┘  └──────────────────────────────┘   │
│ ▸ Mức góp vốn hằng tháng (thu gọn)                                   │
├──────────────────────────────────────────────────────────────────────┤
│ Danh sách thu chi                                   [Tìm kiếm...]    │
│ Lọc nhanh: [Tất cả] [Chi tiền] [Thu tiền] [Góp vào tiền chung] [Chưa trả] │
│ Bảng 4 cột gọn: Nội dung | Liên quan | Trạng thái | Số tiền          │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.2. Bốn thẻ số lớn trên cùng (thay thế `LedgerMetrics.tsx`)

Cỡ chữ số tối thiểu `text-xl`–`text-2xl` (dùng `tabular-nums`, thay cho `text-[9px]` / `text-xs` hiện tại để dễ đọc cả trên điện thoại):

1. **Tiền chung hiện có** *(luôn là số tiền thật tích lũy từ trước tới nay, không bị âm giả do xem riêng 1 tháng)*:
   - Ghi chú nhỏ: *Tổng tiền thực tế đang còn trong tài khoản / két chung (không tính lẫn tiền cổ đông tự chi).*
2. **Tiền vào** *(theo Quý / Tháng / Tất cả đang xem)*:
   - Dòng phụ tách rõ: `Góp vào tiền chung: X đ` · `Doanh thu: Y đ`.
3. **Tổng chi xưởng** *(theo kỳ đang xem)*:
   - Dòng phụ tách rõ: `Từ tiền chung: X đ` · `Cổ đông tự chi: Y đ`.
4. **Còn chưa trả** *(theo kỳ đang xem)*:
   - Ghi chú nhỏ: *Hóa đơn / lương đã ghi nhận nhưng chưa chuyển tiền.*

### 3.3. Tổng kết từng tháng (dễ nhìn, so sánh nhanh)

- **Khi đang xem `Quý` (mặc định):**
  - Hiển thị **3 thẻ tháng cạnh nhau trên desktop** (xếp dọc gọn trên mobile) cho 3 tháng của quý đó (ví dụ `Tháng 10`, `Tháng 11`, `Tháng 12`).
  - Mỗi thẻ tháng gồm:
    - **Tiền vào** (`+` màu xanh lá) — tách nhỏ nếu cần khi hover/mở chi tiết: *Góp vào tiền chung* / *Bán hàng*.
    - **Tổng chi** (`-` màu đỏ) — tách tối đa 3 dòng nhỏ rõ ràng: `Tiền chung` · `Duy tự chi` · `Hà tự chi` *(ẩn dòng nào có giá trị 0 đ)*.
    - **Chênh lệch tháng** (`Vào − Chi từ tiền chung`, màu xanh nếu dương / cam-đỏ nếu âm, ghi chú *"Dư / Hụt tiền chung trong tháng"*).
    - **Chưa trả** (chỉ hiện nhãn vàng khi số tiền > 0).
    - **Thanh tỷ lệ trực quan nhỏ** (một thanh mảnh xanh vs đỏ để nhìn lướt biết ngay tháng nào chi nhiều).
  - **Bấm vào một thẻ tháng** → chuyển nhanh sang xem chi tiết tháng đó; có nút *Quay lại cả quý*.
- **Khi đang xem `Tháng`:**
  - Hiển thị **dải tổng kết tháng gọn** (Tổng vào · Chi từ tiền chung · Cổ đông tự chi · Chưa trả) kèm dòng so sánh nhanh với tháng trước *(nếu tháng trước có dữ liệu, ví dụ: "Chi giảm 1.200.000 đ so với T11")*.
- **Khi đang xem `Tất cả`:**
  - Hiển thị bảng tổng hợp theo **từng tháng gần nhất → cũ nhất** (có thể cuộn gọn, bấm 1 dòng để nhảy vào tháng đó).

### 3.4. Khối duy nhất `Đóng góp của cổ đông` (gộp `CapitalShareCard` + `PersonalAdvancesCard`)

- **Bỏ hoàn toàn khung `"Tiền cá nhân chờ hoàn"` và nút `"Hoàn tiền"` rời bên dưới màn hình chính.**
- Công tắc chuyển nhanh: **`Kỳ đang xem`** *(mặc định khớp bộ chọn Quý/Tháng)* | **`Từ đầu tới nay`**.
- Mỗi cổ đông có **1 thẻ duy nhất** trình bày tối giản:
  - **Tên cổ đông** + **Tổng đã đóng góp** *(con số lớn nhất = Góp vào tiền chung + Tự chi cho xưởng chưa hoàn)*.
  - 2 dòng số con rõ ràng:
    - **Góp vào tiền chung:** `... đ`
    - **Tự chi cho xưởng *(tính riêng để hoàn sau)*:** `... đ`
  - Chỉ hiện thêm dòng phụ *Đã hoàn lại: ... đ* khi cổ đông **đã thực sự từng được hoàn tiền** (> 0 đ).
  - Trong **`Chi tiết`** (panel nhỏ của cổ đông): phần **Tự chi cho xưởng** được tách nhỏ theo nhóm chi (ví dụ Hà: `Lương nhân sự: … đ`; Duy: `Vật tư – nguyên liệu: … đ`; `Chi khác: … đ` nếu có; dòng cũ chưa gắn nhóm hiện `Chưa phân loại`).
  - Nút **`Hoàn tiền tự chi`** nằm gọn bên trong **`Chi tiết`** (chỉ hiện cho người có quyền `FINANCE_PAY` và khi phần tự chi chưa hoàn > 0 đ). Khi có doanh thu và xưởng muốn hoàn, bấm vào đó nhập số tiền hoàn (hỗ trợ hoàn một phần hoặc toàn bộ); `Tiền chung` tự trừ và số dư *Tự chi còn lại* tự giảm.
- **Khối `Mức góp vốn hằng tháng`** giữ nguyên dạng thu gọn (`<details>`) bên dưới thẻ cổ đông.

### 3.5. Form `Ghi thu / chi` rút gọn

Thay cho panel dài hiện tại (mở trượt bên phải `AdminSidePanel` đúng chuẩn `QA-004`):

- **3 nút chọn lớn trên cùng:** **`Chi tiền`** · **`Thu doanh thu`** · **`Góp vào tiền chung`**
- **Các ô chính (luôn hiển thị):**
  1. **Nội dung** *(gợi ý: "Ví dụ: Mua resin đúc, Tiền điện tháng 12")*
  2. **Số tiền (đ)**
  3. **Ngày giao dịch** *(tự suy ra Tháng / Quý, vẫn cho đổi nếu hạch toán sang tháng khác)*
  4. **Khi chọn `Chi tiền`:**
     - **Nhóm chi** *(đặt trước ô nguồn tiền — 3 lựa chọn: `Lương nhân sự` · `Vật tư – nguyên liệu` · `Chi khác`)*; khi đổi nhóm chi, form tự chọn sẵn người trả theo cấu hình mục `1b` (vẫn đổi tay được).
     - **Ai trả tiền?** → 3 lựa chọn dạng nút: `[Tên cổ đông 1] tự chi` · `[Tên cổ đông 2] tự chi` · **`Tiền chung`** *(danh sách cổ đông lấy động từ bảng `shareholders` đang hoạt động, không ghi cứng tên)*.
       - Khi chọn cổ đông tự chi: mặc định `Đã trả` và **tự động** cộng vào mục "Tự chi cho xưởng" của người đó — không hỏi lặp thêm ô Người thực hiện.
       - Khi chọn **`Tiền chung`**: chỉ cần chọn là hiểu cả 2 đã đồng thuận (**không** thêm ô tích hay câu xác nhận dài); hiện dòng nhỏ: `Tiền chung hiện có: X đ`. Nếu số tiền > số còn lại → chặn lưu và báo `Tiền chung chỉ còn X đ. Chọn Duy hoặc Hà tự chi.`
     - **Trạng thái thanh toán:** `Đã trả` | `Chưa trả (trả sau)` *(ẩn khi chọn cổ đông tự chi vì đã tự trả cho bên bán)*.
  5. **Khi chọn `Góp vào tiền chung`:**
     - **Ai góp?** → chọn cổ đông.
     - **Đã chuyển vào tiền chung chưa?** → `Đã nhận` | `Chờ nhận`.
- **Khu vực thu gọn `Thêm chi tiết (không bắt buộc)`:**
  - **Người nhận tiền / Nhà cung cấp** — **KHÔNG bắt buộc** với chi phí xưởng (`CHI_PHI`, `CHI_TIEU`). Ghi chú rõ: *Có thể để trống nếu chi cho xưởng/tiệm lẻ.*
  - **Gắn với dự án** (tùy chọn).
  - **Ghi chú / Mô tả** (tùy chọn).
  - **Ảnh hóa đơn / chứng từ** (tùy chọn, giữ nguyên giới hạn 10 MB / 10 tệp JPG, PNG, WEBP, PDF).
- **Ngoại lệ giữ bắt buộc chọn nhân viên:**
  - Khoản **Lương** (tự tạo từ màn Quyết toán lương — cần số tài khoản tạo QR và email báo lương).
  - Khoản **Hoàn ứng nhân viên** (`HOAN_UNG` — nhân viên đề xuất để được duyệt và hoàn tiền).

### 3.6. Bảng danh sách thu chi (4 cột gọn)

- **Thanh lọc 1 chạm:** `Tất cả` · `Chi tiền` · `Thu tiền` · `Góp vào tiền chung` · `Chưa trả` (+ ô tìm kiếm và nút chuyển `Đang dùng / Đã xóa` cho Owner).
- **4 cột chính (thay cho 5 cột đầy chữ "Chưa ghi nhận / Chưa xác định"):**
  1. **Nội dung**: tên giao dịch + nhãn màu ngắn (`Chi`, `Thu`, `Góp vốn`, `Lương`, `Hoàn ứng`) + dòng phụ nguồn tiền (`Tiền chung` hoặc `Hà tự chi` / `Duy tự chi`) + số chứng từ nếu có.
  2. **Liên quan**: chỉ hiện thông tin có nghĩa (*Trả cho: ...*, *NCC: ...*, *Người góp: ...*, *Dự án: ...*). Nếu không có → hiện `—`.
  3. **Trạng thái**: `Đã trả` / `Chưa trả` / `Đã thu` / `Chờ thu` / `Chờ duyệt` / `Đã duyệt` / `Không phát sinh thanh toán` (lương 0 đ).
  4. **Số tiền**: căn phải, `tabular-nums`, có dấu **`+`** màu xanh cho tiền vào / **`-`** màu đỏ cho tiền ra.
- **Giữ nguyên thanh thao tác phía trên bảng** (`QA-004`): chọn 1 dòng hiện các nút hợp lệ cho dòng đó (*Chỉnh sửa, Đổi nguồn tiền, Mã QR, Đã trả, Lịch sử...*); chọn từ 2 dòng trở lên **không** cho thanh toán / duyệt / gửi email hàng loạt.

---

## 4. Hiện trạng nguồn & Công thức số liệu chính xác

### 4.1. Bản đồ file sở hữu hiện tại

| Thành phần | File sở hữu | Vấn đề hiện tại |
| --- | --- | --- |
| Trang chính & form ghi sổ | `app/admin/capital/page.tsx` | Bắt buộc người hưởng lợi với `CHI_PHI`/`CHI_TIEU` (dòng 436–438); chỉ tải 1 tháng; từ ngữ nặng kế toán |
| 5 thẻ tổng quan | `app/admin/capital/components/LedgerMetrics.tsx` | Chữ siêu nhỏ (`text-[9px]`), trộn số 1 tháng với nhãn *"Tiền mặt trong két"* |
| Thẻ đóng góp cổ đông | `app/admin/capital/components/CapitalShareCard.tsx` | Hiện nhãn *"Đối ứng cũ trong kỳ"*, tách khỏi tiền cá nhân chờ hoàn |
| Khung hoàn tiền ứng | `app/admin/capital/components/PersonalAdvancesCard.tsx` | Khung riêng gây cảm giác trùng lặp với đóng góp cổ đông |
| Mức góp tháng | `app/admin/capital/components/MonthlyCapitalSettings.tsx` | Giữ nguyên, đặt dưới khối cổ đông |
| Bảng danh sách | `app/admin/capital/components/LedgerTable.tsx` | 5 cột nhiều chữ *"Chưa xác định / Chưa ghi nhận"*, có dòng con *"Vốn kèm"* |
| Validation phía client/server | `lib/adminFinancialLedger.ts`, `lib/financeExpenseWorkflow.ts` | Backend **đã** cho phép `beneficiary = null` với chi xưởng; chỉ cần đồng bộ frontend |
| Công thức tổng hợp | `services/financialReportingService.ts` | Tính số dư từ tập dòng được truyền vào (1 tháng), chưa có `Tiền chung hiện có` tích lũy và tổng kết quý/tháng |
| API & ghi sổ | `services/server/adminFinancialLedger.ts`, `services/server/adminFinancialLedgerAtomic.ts` | Vẫn tạo dòng `[Đối ứng] Vốn hiện vật: <tên>` khớp bằng chuỗi tên (dễ conflict `21000`/`23505`); chưa có cột nhóm chi (`expense_group`) và chưa kiểm tra số dư tiền chung phía server |
| Dashboard | `services/adminDashboardDataCore.ts` | Cần giữ khớp công thức số dư và dòng tiền với `financialReportingService.ts` |

### 4.2. Công thức chuẩn (bất biến — chỉ tính dòng `cancelled_at IS NULL`)

Quy ước tập dòng:
- **Góp vào tiền chung** (`Q_in`): `type = 'VON_GOP'`, `sub_type != 'HIEN_VAT'`, `source_type != 'PERSONAL_ADVANCE'`, `is_paid = true`.
- **Doanh thu đã thu** (`R_in`): `type = 'DOANH_THU'`, `is_paid = true`.
- **Chi đã trả từ tiền chung** (`E_fund`): `type IN ('CHI_PHI','CHI_TIEU','HOAN_UNG')`, `is_paid = true`, **không** có liên kết tự chi của cổ đông (`shareholder_self_paid`).
- **Chi do cổ đông tự chi** (`E_self`): `type IN ('CHI_PHI','CHI_TIEU','HOAN_UNG')`, `is_paid = true`, **có** liên kết tự chi tới 1 `shareholder_id`.
- **Đã hoàn tiền tự chi** (`A_refund`): `source_type = 'PERSONAL_ADVANCE_REFUND'`, `is_paid = true`.
- **Chưa trả** (`Pending`): `is_paid = false`, không phải phiếu lương 0 đ (`isZeroPayrollObligation = false`).

Từ đó mọi con số trên màn hình được tính **từ một nguồn duy nhất**:

1. **Tiền chung hiện có (toàn thời gian, khớp tiền thật tài khoản/két):**
   $$\text{Tiền chung hiện có} = \sum_{\text{all}} Q_{\text{in}} + \sum_{\text{all}} R_{\text{in}} - \sum_{\text{all}} E_{\text{fund}} - \sum_{\text{all}} A_{\text{refund}}$$
   *(Không cộng `E_self` vào tiền chung, cũng không trừ `E_self` khỏi tiền chung — vì tiền chưa từng đi vào hay ra khỏi tiền chung.)*

2. **Tiền vào (trong kỳ đang xem — Quý / Tháng / Tất cả):**
   $$\text{Tiền vào kỳ} = \sum_{\text{kỳ}} Q_{\text{in}} + \sum_{\text{kỳ}} R_{\text{in}}$$

3. **Tổng chi xưởng (trong kỳ đang xem):**
   $$\text{Tổng chi xưởng kỳ} = \sum_{\text{kỳ}} E_{\text{fund}} + \sum_{\text{kỳ}} E_{\text{self}}$$

4. **Chênh lệch dòng tiền tháng (dùng trên thẻ tháng trong Quý):**
   $$\text{Chênh lệch tháng} = \text{Tiền vào tháng} - \text{Chi từ tiền chung tháng} - \text{Hoàn tiền tự chi tháng}$$

5. **Đóng góp của từng cổ đông `s` (theo `Kỳ đang xem` hoặc `Từ đầu tới nay`):**
   - `Góp tiền chung (s)` = tổng `Q_in` của cổ đông `s`
   - `Tự chi chưa hoàn (s)` = $\max(\text{tổng } E_{\text{self}}(s) - \text{tổng } A_{\text{refund}}(s), 0)$
   - **`Tổng đã đóng góp (s)` = `Góp tiền chung (s)` + `Tự chi chưa hoàn (s)`**
   - *(Lưu ý: `Tổng đóng góp` tính phần tự chi chưa hoàn để khi xưởng hoàn tiền từ doanh thu xong, phần đó trở về tiền chung/người đó, không bị đếm trùng cả góp vốn lẫn hoàn tiền.)*

---

## 5. Kế hoạch chuẩn hóa dữ liệu cũ (`Phương án B` — Zero-conflict)

### 5.1. Nguyên nhân conflict hiện tại
- **Luồng cũ** chèn thêm 1 dòng `financial_ledger` với `type = 'VON_GOP'`, `sub_type = 'HIEN_VAT'`, `category = '[Đối ứng] Vốn hiện vật: <tên khoản chi>'` và tìm lại bằng **so khớp chuỗi tên** (`adminFinancialLedgerAtomic.ts:150`). Chỉ cần 2 khoản chi cùng tên hoặc đổi tên/người chi sẽ sinh lỗi trùng dòng (`21000` / `23505`) hoặc dòng mồ côi.
- **Luồng mới** dùng `source_type = 'PERSONAL_ADVANCE'` liên kết bằng `ledger_id` + `shareholder_id` qua RPC `list_personal_advances`.
- Vì vậy giao diện hiện phải hiển thị **2 khung riêng** (*Đối ứng cũ trong kỳ* và *Tiền cá nhân chờ hoàn*) khiến số liệu khó đọc và dễ nhầm.

### 5.2. Quy trình chuẩn hóa an toàn (không xóa vật lý, sai lệch 0 đ)

1. **Bước 1 — Kiểm kê chỉ đọc trên Database (`0 mutation`):**
   Phân loại toàn bộ dòng `financial_ledger` hiện có thành 5 nhóm và xuất bảng tổng hợp:
   - Nhóm 1: Giao dịch thường (`VON_GOP` tiền mặt, `DOANH_THU`, `CHI_PHI`/`CHI_TIEU` từ tiền chung).
   - Nhóm 2: Cặp `[Đối ứng] Vốn hiện vật:` và `[Hủy đối ứng]` cũ (kiểm tra có dòng trùng tên, dòng mồ côi hoặc lệch số tiền không).
   - Nhóm 3: Dòng `PERSONAL_ADVANCE` và `PERSONAL_ADVANCE_REFUND` hiện có (như khoản lương `2.160.000 đ` tháng 11/2026 của Hà).
   - Nhóm 4: Phiếu `PAYROLL` (`E-012`) và `HOAN_UNG` nhân viên.
   - Nhóm 5: Bản ghi test / đã hủy (`cancelled_at IS NOT NULL`).
   - **Kiểm tra cột nhóm chi:** hiện `financial_ledger` chỉ có `category` dạng chữ tự do; Slice 1 phải xác minh xem DB đã có cột/nhóm chi nào dùng lại được chưa.
   - Ghi lại **ảnh chụp tổng số tiền baseline**: `Tiền chung hiện có`, `Tổng chi`, `Góp tiền chung từng cổ đông`, `Tự chi từng cổ đông`.

2. **Bước 2 — Quy về 1 chuẩn duy nhất gắn bằng ID số & bổ sung nhóm chi (nếu thiếu):**
   - Mọi khoản **tự chi cũ** (cặp `[Đối ứng]` đã xác minh khớp 1-1) được tạo liên kết `shareholder_self_paid` chuẩn bằng **`ledger_id` + `shareholder_id`** (giống hệt cấu trúc `PERSONAL_ADVANCE` mới — bỏ hẳn khớp bằng chuỗi tên).
   - Dòng `[Đối ứng] Vốn hiện vật:` cũ sau khi đã chuyển sang liên kết ID được **đánh dấu lưu trữ/đóng mềm** (không xóa vật lý, giữ nguyên `id` và liên kết `activity_history`, gắn metadata truy vết nguồn gốc chuyển đổi) để **không còn đếm trùng** và **không hiện dòng con "Vốn kèm"** trên bảng mới.
   - **Bổ sung cột nhóm chi (nếu Slice 1 xác nhận chưa có):** thêm một cột nullable **`expense_group`** (`PAYROLL` / `MATERIAL` / `OTHER`). Backfill an toàn: phiếu `PAYROLL`/lương → `PAYROLL`; các dòng còn lại **để trống** (`NULL`) cho tới khi Owner phân loại — **không tự đoán theo chữ trong nội dung**. Dòng cũ để trống vẫn hiển thị và tính tổng bình thường (nhóm `"Chưa phân loại"`).
   - **Quy tắc dừng an toàn:** bất kỳ dòng `[Đối ứng]` nào bị **mồ côi** (không tìm thấy khoản chi gốc), **trùng tên** (nhiều hơn 1 ứng viên) hoặc **lệch số tiền / không xác định được `shareholder_id`** → **dừng lại**, xuất danh sách exact ID để chủ xưởng xác nhận; tuyệt đối không tự đoán.

3. **Bước 3 — Xác minh bất biến sau chuẩn hóa:**
   Chạy `validation.sql` kiểm tra:
   - `Tiền chung hiện có` sau == `Tiền chung hiện có` trước (**sai lệch 0 đ**).
   - `Tổng chi xưởng` từng tháng sau == trước (**sai lệch 0 đ**).
   - `Tổng đóng góp` (`Góp tiền chung + Tự chi chưa hoàn`) từng cổ đông sau == trước (**sai lệch 0 đ**).
   - Không còn cặp `[Đối ứng]` đang hoạt động nào không có liên kết ID.
   - Toàn bộ `activity_history`, `PAYROLL` và `HOAN_UNG` giữ nguyên 100%.

---

## 6. Lộ trình triển khai (4 lát cắt nhỏ, an toàn)

| Lát cắt | Phạm vi | Điều kiện hoàn thành | Cổng duyệt |
| --- | --- | --- | --- |
| **Slice 1** | Audit chỉ đọc dữ liệu cũ trên DB | Báo cáo đủ 5 nhóm bản ghi, kiểm tra cột nhóm chi, danh sách ngoại lệ (nếu có) và bảng tổng tiền baseline | Chỉ đọc — làm ngay khi có quyền truy vấn DB |
| **Slice 2** | Gói SQL chuẩn hóa dữ liệu cũ (`forward.sql`, `validation.sql`, `rollback.sql`) | Vượt qua test trên PostgreSQL cô lập (gồm ca cặp cũ, trùng tên, `PERSONAL_ADVANCE`, cột `expense_group`, rollback trả nguyên trạng, sai lệch 0 đ) | Kiểm thử cô lập trước; áp Production khi đúng DB & có xác nhận |
| **Slice 3** | API & service backend | Hỗ trợ lọc `Quý` / `Tháng` / `Tất cả`; trả `Tiền chung hiện có` tích lũy, `Tổng kết từng tháng`, `Đóng góp cổ đông` hợp nhất; đọc cấu hình `system_metadata` cho người trả mặc định; chặn chi vượt số dư Tiền chung ở server; ngưng tạo dòng `[Đối ứng]` theo chuỗi tên; đồng bộ Dashboard | Chạy đủ 4 cổng CI (`npm test`, `lint`, `tsc`, `build`) |
| **Slice 4** | Giao diện `/admin/capital` mới | 4 thẻ số lớn, 3 thẻ tổng kết tháng trong quý, 1 khung cổ đông gộp (tách nhóm chi trong Chi tiết), form có ô Nhóm chi & nút `Tiền chung` gọn (không bắt buộc người nhận với chi xưởng), bảng 4 cột tiếng Việt dễ hiểu | QA trình duyệt Owner + Staff (desktop `1440×900` & mobile `390×844`) |

---

## 7. Ma trận nghiệm thu

| Kịch bản | Kỳ vọng |
| --- | --- |
| Mở `/admin/capital` mặc định | Hiện đúng Quý hiện tại, `Tiền chung hiện có` là tổng tích lũy mọi kỳ (khớp tài khoản/két), không bị âm giả. |
| Xem tổng kết tháng trong Quý | Hiện 3 thẻ tháng rõ ràng (Vào / Chi tách `Tiền chung`, `Duy tự chi`, `Hà tự chi` / Chênh lệch / Chưa trả); bấm 1 tháng lọc đúng bảng tháng đó. |
| Chuyển sang xem `Tháng` | Hiện tổng kết tháng gọn và so sánh với tháng trước (nếu có dữ liệu). |
| Ghi chi `Vật tư – nguyên liệu` | Nguồn tự chọn sẵn `Duy tự chi`; lưu xong `Tiền chung` không đổi, phần tự chi của Duy tăng đúng số tiền. |
| Bấm "Đã trả" phiếu lương | Nguồn mặc định chọn sẵn `Hà tự chi` (vẫn đổi được); xác nhận xong phần tự chi của Hà tăng đúng số tiền. |
| Chọn `Tiền chung` khi đủ tiền | Lưu được ngay, `Tiền chung` giảm đúng số tiền, **không** hỏi thêm ô xác nhận đồng thuận. |
| Chọn `Tiền chung` khi không đủ tiền | Bị chặn với thông báo `Tiền chung chỉ còn X đ. Chọn Duy hoặc Hà tự chi.` (chặn cả ở API trực tiếp). |
| Ghi chi phí xưởng từ `Tiền chung` **không điền Người nhận** | Lưu thành công, không báo lỗi bắt buộc, bảng hiện `—` ở cột Liên quan, tiền chung giảm đúng số tiền. |
| Ghi chi phí xưởng **Cổ đông tự chi** (Duy/Hà) | `Tiền chung` **không đổi**, tổng chi xưởng tăng, `Tự chi cho xưởng` & `Tổng đã đóng góp` của cổ đông tăng đúng số tiền, **không** sinh dòng `[Đối ứng]` theo tên chữ. |
| Hoàn một phần / toàn bộ tiền tự chi cho cổ đông | Thực hiện từ nút `Hoàn tiền tự chi` trong chi tiết cổ đông; `Tiền chung` giảm đúng số hoàn, `Tự chi chưa hoàn` giảm tương ứng, hiện dòng `Đã hoàn lại`. |
| Phiếu lương `E-012` và lương 0 đ | Giữ nguyên liên kết từ Bảng lương, không sửa/xóa tay được từ Sổ thu chi, lương 0 đ không hiện nút trả/QR/email. |
| Phiếu `HOAN_UNG` nhân viên | Giữ nguyên bắt buộc nhân viên, giữ luồng duyệt/từ chối/trả tiền và không cho tự duyệt. |
| Chọn 1 / nhiều dòng (`QA-004`) | Chọn 1 dòng hiện nút phù hợp; chọn ≥ 2 dòng **không** có bulk thanh toán/duyệt/email; tìm kiếm/đổi kỳ reset checkbox. |
| Đối chiếu số liệu cũ sau chuẩn hóa | Chênh lệch `Tiền chung`, `Tổng chi`, `Đóng góp từng cổ đông` = `0 đ`. |
| Mobile `390×844` & bàn phím | Không tràn ngang, chữ số dễ đọc, panel `Ghi thu / chi` giữ focus trap & `Escape` trả focus. |

---

## 8. Rollback

- **Ứng dụng (Slice 3–4):** Revert PR giao diện/API; toàn bộ giao dịch cũ đã chuẩn hóa vẫn giữ `id`, `amount`, `type`, `month_period`, `activity_history` nên vẫn hiển thị an toàn.
- **Database (Slice 2):** Chạy `rollback.sql` đi kèm gói SQL để gỡ liên kết mới, cột mới (nếu rỗng) và mở lại nguyên trạng các dòng `[Đối ứng]` cũ từ bản ghi truy vết chuyển đổi; **không có thao tác xóa vật lý** nên không mất dữ liệu.

---

## 9. Trạng thái chốt quyết định

### Đã chốt (24/12/2026)
- **Phân công chi mặc định:** **Hà tự chi lương nhân sự**, **Duy tự chi vật tư – nguyên liệu**, **Tiền chung** khi cả 2 đồng thuận.
- **Cách ghi nhận đồng thuận:** chỉ cần chọn nguồn **`Tiền chung`** là hiểu đã đồng thuận; **không** có bước duyệt thứ 2 và **không** thêm ô xác nhận dài.
- **Tên gọi hiển thị:** thống nhất dùng **`Tiền chung`** (thay cho *Quỹ chung*).
- **Tự chi & dữ liệu cũ:** tự chi cộng vào `Tổng đã đóng góp` nhưng tách riêng để sau có doanh thu hoàn lại (`1-b`); chuẩn hóa dữ liệu cũ gắn bằng ID số (`2-b`).

### Mặc định đề xuất (đổi được nếu muốn)
- **Khi `Tiền chung` không đủ tiền:** **chặn lưu** và báo số còn lại (có thể đổi thành chỉ cảnh báo vàng).
- **Nhóm `Chi khác`** (điện nước, vận chuyển, dụng cụ…): **không đặt người trả sẵn**, người ghi tự chọn mỗi lần.
- **Cách tính `Tổng đã đóng góp` sau khi hoàn tiền:** `Góp vào tiền chung + Tự chi chưa hoàn` (kèm dòng nhỏ *Đã hoàn lại* nếu > 0 đ) để tránh đếm trùng.
- **Kỳ mở mặc định:** **`Quý hiện tại`** kèm 3 thẻ tháng bên dưới.
