# Kết nối Bii với AI Automation

1. Trong Monitor, mở **Tiện ích → Plugin bổ sung → Website Connect**. Cài, kiểm tra và bật plugin. Trong **Quyền & Agent**, cấp `connections`, `send`, `result` và `events` cho agent cần điều khiển.
2. Thêm origin của website và chọn agent một lần. Sao chép đoạn script Monitor tạo rồi dán trong `<head>` của trang chủ và các trang cần kết nối. Nhúng ở HTML được máy chủ trả về. Nếu website chuyển hướng sang `www`, đăng ký origin cuối cùng.
3. Publish trang. Lần mở trang đầu tiên, Monitor kiểm tra thẻ script trong HTML trang chủ. Những tab trên origin đã đăng ký tự kết nối trong nền. Bạn có thể xem tab đang kết nối hoặc tắt kết nối trong Monitor.

```html
<script defer
  src="/website-connect/connect.js"
  data-monitor-url="https://monitor.example.com"
  data-site-id="SITE_ID_TỪ_MONITOR"></script>
```

Portfolio đã chứa `public/website-connect/connect.js` và adapter Bii. Có thể đặt `VITE_WEBSITE_CONNECT_URL` và `VITE_WEBSITE_CONNECT_SITE_ID` khi build để Vite tự chèn đúng thẻ. Website khác có thể copy script vào cùng đường dẫn tĩnh hoặc dùng URL của bản đã publish.

## Adapter và tool

Website cung cấp `window.websiteConnectAdapter` với `actions()`, `execute(name, input)` và tùy chọn `stop()`. Adapter kiểm tra tham số và trả `{ state: 'completed' | 'failed', result }`. Phát `CustomEvent('website-connect:event', { detail: 'ten-su-kien' })` trên `window` để gửi sự kiện. Với Content Security Policy, cho phép origin của script trong `script-src` và origin Monitor trong `connect-src`.

- `connections` trả về tab online và action được adapter công bố.
- `send` nhận `tabId`, tên action và `input`. Dùng `mascot.actions` với `{}` để lấy mã, tên và mô tả các trò. Gọi từng trò trực tiếp bằng mã đã công bố, ví dụ `mascot.wave`, `mascot.stand_still` hoặc `mascot.resume_movement` với `{}`. `mascot.run` vẫn nhận `{ action: 'wave' }`. Agent tự chọn hành động để gọi.
- `result` đọc theo `actionId`. `submitted` nghĩa là đã nhận lệnh. `completed` nghĩa là tab đã thực hiện và gửi kết quả.
- `events` đọc sự kiện gần đây của tab, ví dụ đập tay và bắt sao.

Mỗi tab tự nhận khóa phiên riêng trong bộ nhớ. Website công khai có thể có nhiều tab khách kết nối. Chỉ cấu hình agent gửi nội dung phù hợp để tab khách nhìn thấy. Đóng tab ngừng nhận lệnh. Tắt kết nối trong Monitor thu hồi toàn bộ phiên tại website.

## Kiểm thử cục bộ

Ví dụ dùng Monitor `http://127.0.0.1:3000` và portfolio `http://127.0.0.1:5179`. Đặt `WEBSITE_CONNECT_DEV_ORIGIN=http://127.0.0.1:5179` cho Monitor phát triển. Website production cần HTTPS. [Kế hoạch thiết kế ban đầu](WEBSITE_CONNECT_PLAN.md) ghi lại các phương án đã xem xét.
