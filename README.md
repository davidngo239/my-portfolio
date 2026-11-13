# AnhDevCapital — 3D profile

Trạng thái: bản đang phát triển, phần nhân vật đang được làm lại theo ảnh tham chiếu. Snow đã tải local nhưng chưa tích hợp vào trang. Bộ Blender portable và các file tải lớn không được đưa lên Git.

Ứng dụng React + Vite + React Three Fiber. Căn phòng, nhân vật, robot, bàn và cây là mesh 3D thật; không dùng ảnh tham chiếu làm nền giả 3D. Màn hình máy tính dùng HTML gắn vào không gian 3D bằng Drei.

## Chạy

```sh
npm install
npm run dev
```

Mở URL Vite in trong terminal (mặc định http://127.0.0.1:5173). `npm run build` tạo thư mục `dist`; `npm run preview` xem bản production. Upload `dist` lên hosting static để triển khai.

## Điều khiển

- Explore in 3D: bật kéo xoay, cuộn zoom; Reset camera trở về bố cục đầu.
- Pause/Resume: tắt/bật tóc, chớp mắt, chuyển động thở, cây và quạt PC.
- Tự tắt animation nếu hệ thống chọn reduced motion.
- Các tab trên màn hình máy tính đổi nội dung; menu About/Projects/AI Automation mở dialog, Escape đóng.
- CV và dự án dẫn đến hai URL được cung cấp, không có video hoặc thông tin nghề nghiệp tự bịa.

## Chỉnh sửa

- `src/Scene.jsx`: căn phòng, Robot, Plant, Desk, Monitor và CameraRig.
- `src/Character.jsx`: nhân vật procedural hiện tại, đang chờ thay bằng asset phù hợp.
- `src/main.jsx`: nội dung profile, liên kết, menu, điều khiển.
- `src/style.css`: màu sắc và responsive; trang cao 100svh, fallback 100vh.
- `src/animation.js`: hàm chớp mắt và gió; `npm test` chạy test bằng Node.

## Giới hạn cần biết

Đây là bản stylized procedural, **chưa giống ảnh tham chiếu 100%**. Muốn đạt mức chi tiết đó cần model nhân vật được sculpt, UV và texture, tóc dạng hair cards/mesh, rig và morph target Blink, cùng vật liệu/ánh sáng được art-direct. Có thể thay riêng component Avatar bằng GLB đã rig mà giữ lại phần giao diện và căn phòng. Ảnh 2D đơn lẻ không cung cấp hình học hoặc texture của các mặt bị khuất.

R3F khai báo mesh và tự quản lý lifecycle, nhưng chưa có phiên bản Three.js thuần tương đương để đo; không khẳng định mức giảm 40–60% dòng code.

Font tải từ Google Fonts, có font hệ thống dự phòng. Chưa benchmark FPS trên điện thoại thật. Three.js khiến bundle lớn; Vite có cảnh báo chunk lớn, build vẫn thành công. Chưa triển khai lên domain của bạn.
