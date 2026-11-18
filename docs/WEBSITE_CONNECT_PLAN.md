# Website Connect

Đề xuất V1 để review. Portfolio và Bii là tích hợp đầu tiên. Giả định website vẫn deploy tĩnh, người vận hành có tài khoản Monitor và muốn chọn đúng tab để agent tương tác. Địa chỉ HTTPS của gateway triển khai sẽ lấy từ cấu hình khi làm.

## Trải nghiệm kết nối

1. Mở **Extensions → Website Connect → Thêm website** trong Monitor. Dán URL chính xác cần kết nối. Monitor tạo `siteId` và cho tải file xác minh để đặt vào `public/.well-known/automation-site.json` trong portfolio. File chứa `siteId`, phiên bản giao thức và chuỗi xác minh công khai do Monitor phát.
2. Gắn SDK vào website và deploy. Bấm **Xác minh**. Backend tải đúng file trên HTTPS và so khớp chuỗi với bản ghi đang chờ của workspace. Người vận hành chọn agent và những action được phép. Trạng thái **Đã xác minh** và **Đã cấp quyền** hiển thị riêng.
3. Trên tab portfolio muốn điều khiển, mở **Kết nối AI** trong menu Bii. Website hiện mã ghép dùng một lần. Người vận hành nhập mã trong Monitor, thấy website và agent cần ghép rồi xác nhận. Tab nhận phiên có hạn, hiện **Đang kết nối**, kèm nút **Ngắt**. Tab mới cần ghép riêng. Khi mất mạng, tab gốc có thể kết nối lại trong thời hạn phiên.
4. Agent thấy tab đang online và danh sách action được cấp. Ví dụ, khi gọi `mascot.wave`, Bii thực hiện qua `window.biiMascot.run()`. Browser trả kết quả cùng ID lệnh. Một thao tác rõ ràng trên web như **Nhờ Bii chào** có thể gửi sự kiện ngược lên Monitor để kích hoạt workflow đã cấu hình.

File xác minh chứng minh người cấu hình có quyền đăng nội dung lên đúng HTTPS origin. `www`, subdomain và origin khác được quản lý riêng. Cách này lấy cảm hứng từ xác minh URL bằng file của [Google Search Console](https://support.google.com/webmasters/answer/9008080). Quyền điều khiển đến từ grant trong Monitor và phiên ghép của tab.

## Ranh giới plugin

| Phần | Trách nhiệm | Điểm tích hợp dự kiến |
| --- | --- | --- |
| `website-identity` | Xác minh origin, cấp quyền agent, ghép/ngắt phiên | Monitor API, mô hình tenant và màn Extensions hiện có |
| `website-transport` | Gửi action tới đúng tab, nhận kết quả và sự kiện, lưu trạng thái | Socket.IO riêng `/website`, gắn qua `attachMonitorTransports`, hợp đồng dùng chung trong `@automation/realtime-protocol` |
| `website-tools` | Đưa các tool vào Auto/Chat và ghi nhận kết quả | Extension SDK, một binding builtin trong ExtensionHost và ToolGateway hiện có |
| `website-sdk` | Kết nối browser, đăng ký handler theo tên và schema, hỗ trợ ngắt phiên | SDK có thể bundle trong Vite hoặc nhúng script có phiên bản cố định. Adapter Bii nằm trong portfolio |

Thứ tự phụ thuộc là identity → transport → tools/SDK. Hệ AI Automation đã có Extension SDK với định danh extension/contribution, quyền theo tenant/agent và `ToolInvocation`. Thành phần bổ sung là builtin binding Website Connect và lớp phiên/action cho website. Tool dùng cơ chế phát tên và quyền hiện có, ví dụ contribution `list_sessions`, `run_action` và `get_action_result`. Việc kiểm tra website đã xác minh được lưu riêng với tình trạng online của từng tab.

Website mới có thể đăng ký `gallery.focus` hoặc `map.highlight` bằng cùng SDK. Với mỗi tích hợp, owner đăng ký và duyệt action/schema trong Monitor trước, SDK khai báo những handler thực tế đang có trên trang. Agent chỉ được dùng phần giao giữa danh sách đã duyệt, grant của mình và handler mà tab thông báo. Manifest do website khai báo là dữ liệu đầu vào, không tự sinh quyền. Phiên bản schema không khớp thì trả `unsupported`. V1 dùng plugin tích hợp sẵn trong AI Automation và adapter nhỏ trên từng website. Phát hành registry plugin bên ngoài có thể làm sau.

## Hai chiều và trạng thái lệnh

| Chiều | Thông điệp | Ý nghĩa |
| --- | --- | --- |
| Agent → tab | `action.request` | `requestId`, `sessionId`, tên action, `args`, deadline. Ví dụ `mascot.wave` với `{}` |
| Tab → backend | `action.accepted` | Tab đã nhận và kiểm tra lệnh |
| Tab → backend | `action.result` | Bii thực thi xong và trả `completed`, `busy`, `unreachable`, `cancelled` hoặc `failed` |
| Tab → backend | `site.event` | Sự kiện theo schema, ví dụ `mascot.greeting_requested` từ nút do người dùng bấm |

V1 gửi tới **một phiên đã chọn**, với tối đa một action đang diễn ra trong phiên. Lệnh có deadline và ID ổn định, không tự phát lại khi tab reload. Nếu chưa gửi thì có thể trả `offline`. Nếu đã gửi rồi mất kết nối mà chưa có kết quả, trả `outcome_unknown` và tra bằng ID lệnh trước khi thử lại. Persistence dùng MongoDB để worker Auto và API process thấy cùng trạng thái. API sở hữu socket; worker ghi lệnh vào hàng đợi bản ghi cục bộ trong MongoDB, gateway theo dõi thay đổi để đẩy tới tab. Với action dài, tool có thể trả `pending` cùng ID để truy vấn sau, trong giới hạn deadline của run. ACK nhận lệnh và kết quả thực thi là hai trạng thái riêng. [Socket.IO delivery guarantees](https://socket.io/docs/v4/delivery-guarantees/).

Gateway giữ quyền gửi theo phiên kết nối hiện hành và nhận lệnh bằng chuyển trạng thái nguyên tử trong MongoDB. Retry cùng ID đọc bản ghi cũ. Kết quả chỉ được chấp nhận từ phiên đã nhận lệnh. Extension ánh xạ trạng thái đang chờ sang `submitted` và lỗi thực thi sang kết quả có `successful: false`, phù hợp cách `ToolGateway` phân biệt receipt đã hoàn tất với thao tác thành công. Không dùng lần gửi mới để giải quyết receipt chưa rõ kết quả.

Sự kiện website đi vào workflow chỉ khi có mapping do owner bật, gắn theo site, agent và loại sự kiện. Backend kiểm tra schema, loại trùng và giới hạn tần suất, rồi đưa qua luồng tiếp nhận run hiện có để áp dụng quyền, quota và hàng đợi. `action.result` chỉ cập nhật receipt, tránh vòng lặp tự kích hoạt.

## Quyền và triển khai

- File xác minh công khai; backend lưu chuỗi ngẫu nhiên gắn với site, workspace và origin. Chỉ owner hoặc vai trò có quyền quản lý extension mới được Verify, cấp quyền hoặc ghép tab. Xác minh lại định kỳ, và khóa phát action khi mất xác minh. Thu hồi grant hoặc ngắt phiên phải có hiệu lực trước lần gửi tiếp theo.
- Backend chỉ tải file tại path cố định, HTTPS, không redirect. Tái dùng hoặc tách phần kiểm DNS và ghim IP từ `safeDispatcher`, chặn địa chỉ private/loopback/link-local/metadata, giới hạn dung lượng và thời gian. Phản hồi HTML do SPA fallback không hợp lệ. Không cho tool yêu cầu tải URL tùy ý.
- Mã ghép thử ít lần, hết hạn nhanh và tiêu thụ một lần. Tab giữ bí mật của chính lần ghép trong bộ nhớ, không đưa vào URL, bản build hay lịch sử. Gateway đổi bí mật đó lấy ticket Socket.IO ngắn hạn, kiểm `Origin`, site, phiên, tenant và grant trên từng thao tác. Ưu tiên V1 bắt đầu lại pairing khi reload hoặc mở tab mới, reconnect do mất mạng vẫn dùng phiên cũ nếu còn hạn. Monitor cookie và khóa model giữ trong AI Automation.
- Website tĩnh cần một URL HTTPS mà trình duyệt truy cập được. Tái dùng backend Monitor với đường dẫn Website Connect riêng, qua reverse proxy nếu triển khai từ xa. Chỉ công bố endpoint ghép/poll/ticket và đường socket cần cho SDK. Màn quản trị và API cấp quyền tiếp tục dùng auth hiện có. Nếu AI Automation hiện chỉ chạy trong WSL/localhost thì cần một gateway HTTPS tới instance đó hoặc deploy Monitor tại host có thể truy cập. Chọn host/tunnel ở bước triển khai sau khi biết môi trường thực tế.
- V1 truyền dữ liệu action theo schema và các sự kiện opt-in. Không đưa DOM, form, cookie, phím gõ, secret hoặc quyền chạy JS tùy ý vào giao thức. Website tự giới hạn handler. `mascot.move_to` chỉ dùng ID hoặc tọa độ hợp lệ của Bii, không nhận selector/đường dẫn tùy ý.

## Thứ tự triển khai và nghiệm thu

1. **Đăng ký và xác minh.** Thêm site record, role guard, nút tải file và nút Verify. Thử đúng/sai challenge, tenant khác, origin khác, SPA trả HTML, redirect và thu hồi.
2. **Ghép tab và adapter Bii.** Thêm SDK, pairing, kênh riêng và thử `mascot.wave` từ Monitor. Mở hai tab để xác nhận chỉ tab đã ghép nhận lệnh. Thử hết hạn, reconnect và ngắt.
3. **Nối Cordis.** Nạp tool qua ExtensionHost/ToolGateway cho agent được cấp. Chạy một Auto task thật ở môi trường dev, đối chiếu ID bên agent, gateway và tab. Thử người dùng đang chơi, agent bị thu hồi, tab offline, timeout và không phát lại lệnh không rõ kết quả.
4. **Chiều website → agent.** Thử nút **Nhờ Bii chào**, một sự kiện hợp lệ kích hoạt đúng một run, gửi trùng không chạy thêm. Thử tắt mapping và thử tenant/grant sai. Thêm một handler demo khác, kiểm SDK và Cordis không phải sửa để hiểu tên action mới trong cùng giao thức.

Chạy `pnpm test:extensions`, `pnpm --filter @automation/monitor-server typecheck`, `pnpm check:boundaries`, kiểm tra build/test Monitor UI theo vùng thay đổi và `npm test` / `npm run build` ở portfolio. Nghiệm thu end-to-end trên tab đã ghép với log ID tương ứng. Đây là kế hoạch, chưa chạy kiểm thử cho các thành phần đề xuất.
