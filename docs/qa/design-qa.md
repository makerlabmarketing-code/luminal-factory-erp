# ERP Design QA

Bộ công cụ QA nằm ở `tools/design-qa`, dùng Node 22.19 trở lên và lockfile riêng.
CI dùng Node 24. Các gói này phục vụ kiểm tra ở local và CI, tách khỏi dependency
của ứng dụng. Chỉ chạy linter trên `DESIGN.md` của repo. Bản linter hiện tại
đi kèm [Zod có advisory về mức dùng bộ nhớ](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).

## Dùng với Codex, Claude Code và Gemini CLI

Mở công cụ tại thư mục gốc của repo. Khi cập nhật hướng dẫn, chỉnh
[`AGENTS.md`](../../AGENTS.md) và các `SKILL.md` gốc trong `.agents/skills/`.
Các file dành cho từng công cụ trỏ về những nguồn đó.

| Công cụ | Hướng dẫn khi mở repo | Quy trình UI có thể gọi |
|---|---|---|
| Codex | `AGENTS.md` | `.agents/skills/` |
| Claude Code | `CLAUDE.md` nạp `AGENTS.md` | `/luminal-erp-ui-review` |
| Gemini CLI | `GEMINI.md` nạp `AGENTS.md` | `.agents/skills/` qua `/skills list` |

Nếu công cụ không tự nhận diện, mở [quy trình review UI](../../.agents/skills/luminal-erp-ui-review/SKILL.md)
trực tiếp từ repo. Cả ba dùng các lệnh QA bên dưới, độc lập với plugin của từng công cụ.
Khi môi trường thiếu MCP cho trình duyệt, dùng Playwright theo [hướng dẫn Browser QA](erp-browser-qa.md).

## Công cụ kiểm tra

| Công cụ | Phạm vi |
|---|---|
| [Google DESIGN.md](https://github.com/google-labs-code/design.md) | Kiểm tra cấu trúc, token và tham chiếu trong `DESIGN.md`. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Quét mã nguồn và trang public được chọn để tìm vấn đề thiết kế; xác nhận kết quả trên giao diện trước khi sửa. |
| [Playwright](https://github.com/microsoft/playwright) và [axe](https://github.com/dequelabs/axe-core) | Kiểm tra trạng thái thực tế, thu kết quả accessibility và kiểm tra thao tác bằng bàn phím theo harness. |
| [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) | Đo hiệu năng các trang public ở cấu hình đã lưu. |

## Chạy từ thư mục gốc của repo

```bash
npm ci --prefix tools/design-qa --ignore-scripts --no-audit --no-fund
npm run lint --prefix tools/design-qa
npm run detect --prefix tools/design-qa -- app component
npm run lighthouse --prefix tools/design-qa
```

Lighthouse cần Chrome hoặc Chromium cài sẵn. Có thể đặt `CHROME_PATH` trỏ tới
binary trên máy chạy. Bộ đo chạy ba lượt mỗi URL cho trang đăng nhập ERP, chỉ lưu
HTML, JSON và manifest vào `tools/design-qa/reports/lighthouse`. Workflow
**Design QA** tự kiểm tra tài liệu và quét mẫu khi các đường dẫn liên quan thay
đổi. Lượt quét bao phủ trang và component dùng chung, rồi in nhóm phát hiện
vào Summary. Xác nhận màu chữ và viền ở đúng trạng thái đã render trước khi sửa.
Dùng **Run workflow** để đo Lighthouse và xem điểm giữa ba lượt ở phần
Summary của GitHub Actions. Dùng cùng môi trường chạy để so sánh kết quả.

Smoke ERP chạy axe trên trang đăng nhập ở bốn viewport. Phiên local có xác thực có thể quét panel Sổ thu chi đang mở. Báo cáo `.qa-browser-results/report.json` chỉ ghi mã rule, mức độ và số phần tử, không ghi HTML hay dữ liệu phiên. Xem [Browser QA](erp-browser-qa.md) để chạy smoke và chuẩn bị phiên local.

Lỗi công cụ và `DESIGN.md` không hợp lệ làm CI thất bại. Kết quả Impeccable, axe
và Lighthouse được dùng làm báo cáo ban đầu. Xác nhận từng lỗi trên cùng màn hình,
trạng thái và kích thước. Kết hợp kiểm tra bằng bàn phím và kiểm tra thủ công khi
axe báo cần xem xét. Khi cần đo hiệu năng trên điện thoại, lưu riêng kết quả từ
thiết bị thật.
