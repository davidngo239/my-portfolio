# Kết nối Bii với AI Automation

1. Trong Monitor, vào **Plugin bổ sung → Coolkits Website Connect**. Cài và bật plugin. Cấp quyền `send` cho agent nếu muốn khách yêu cầu Bii thực hiện hành động trên trang.
2. Trong tab **Website**, nhập URL HTTPS đầy đủ của profile, chẳng hạn `https://example.com/profile/anh`. Sao chép mã xác minh và script vào phần `<head>` của đúng trang đó. Nếu trang chuyển hướng sang URL khác, đăng ký URL cuối cùng.
3. Đưa trang lên website và bấm **Xác minh** trong Monitor. Chọn agent, rồi mở **Cài đặt chat** để chọn **Công khai**, **Yêu cầu đăng nhập** hoặc **Tắt chat**.
4. Nếu site đã bật chat trước khi dùng SDK giao thức 2, xác nhận lại URL trong Monitor, cập nhật mã xác minh, chọn lại agent và lưu chế độ chat.

```html
<meta name="coolkits-site-verification" content="MA_XAC_MINH_TU_MONITOR">
<script defer
  src="/website-connect/connect.js"
  data-monitor-url="https://monitor.example.com"
  data-site-id="SITE_ID_TU_MONITOR"></script>
```

Portfolio đã chứa SDK và adapter Bii. Dùng `VITE_WEBSITE_CONNECT_URL`, `VITE_WEBSITE_CONNECT_SITE_ID` và `VITE_WEBSITE_CONNECT_PROOF` ở bước build để Vite tự chèn đoạn nhúng và mã xác minh. Cả ba giá trị này xuất hiện trong HTML. Khóa chống bot và khóa dùng cho giới hạn lưu lượng được cấu hình riêng trên máy chủ Monitor.

Với chế độ **Công khai**, Monitor cần `WEBSITE_CHAT_RATE_KEY`, `WEBSITE_CHAT_TURNSTILE_SITE_KEY` và `WEBSITE_CHAT_TURNSTILE_SECRET`. Widget Turnstile phải cho phép hostname của profile. Nếu profile dùng CSP, cho phép script và iframe từ `https://challenges.cloudflare.com`, cùng kết nối đến Monitor trong `connect-src`. Chế độ **Yêu cầu đăng nhập** dùng tài khoản AI Automation và cần đường dẫn `/website-chat/authorize` trên Monitor.

## Adapter và tool

Website cung cấp `window.websiteConnectAdapter` với `actions()`, `execute(name, input)` và tùy chọn `stop()`. Adapter kiểm tra tham số và trả `{ state: 'completed' | 'failed', result }`. Phát `CustomEvent('website-connect:event', { detail: 'ten-su-kien' })` trên `window` để gửi sự kiện. Với Content Security Policy, cho phép origin của script trong `script-src` và origin Monitor trong `connect-src`.

- `connections` trả về tab online và action được adapter công bố.
- `send` nhận `tabId`, tên action và `input`. Dùng `mascot.actions` với `{}` để lấy mã, tên và mô tả các trò. Gọi từng trò trực tiếp bằng mã đã công bố, ví dụ `mascot.wave`, `mascot.stand_still` hoặc `mascot.resume_movement` với `{}`. `mascot.run` vẫn nhận `{ action: 'wave' }`. Agent tự chọn hành động để gọi.
- `result` đọc theo `actionId`. `submitted` nghĩa là đã nhận lệnh. `completed` nghĩa là tab đã thực hiện và gửi kết quả.
- `events` đọc sự kiện gần đây của tab, ví dụ đập tay và bắt sao.

Mỗi tab tự nhận khóa phiên riêng trong bộ nhớ. Chat công khai cấp phiên theo tab sau bước xác minh khách. Chỉ cấu hình agent gửi nội dung phù hợp để tab khách nhìn thấy. Đóng tab ngừng nhận lệnh. Tắt chat hoặc đổi agent trong Monitor thu hồi quyền chat của các phiên cũ.

## Kiểm thử cục bộ

Đặt `VITE_WEBSITE_CONNECT_URL=http://127.0.0.1:5173` trong `.env.development.local` để SDK dùng Monitor web cho cả API lẫn trang đăng nhập. Mở portfolio tại `http://127.0.0.1:5179/` và đặt `WEBSITE_CONNECT_DEV_ORIGIN=http://127.0.0.1:5179` trên backend. URL portfolio phải khớp với URL đã xác minh trong Monitor. Website production cần HTTPS. [Kế hoạch thiết kế ban đầu](WEBSITE_CONNECT_PLAN.md) ghi lại các phương án đã xem xét.
