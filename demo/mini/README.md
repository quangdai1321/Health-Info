# HealthInfo Mini 4.6 · Trạm xét nghiệm thử nghiệm

**Chỉ dùng dữ liệu giả lập.** Mỗi phiếu là một lượt thử riêng. Không dùng cho người bệnh, chẩn đoán, lưu bệnh án hay ký duyệt thật. Đọc QUYEN-RIENG-TU.md trong gói phát hành.

## Chọn đúng tài khoản

Trên trang web, chọn **Đăng nhập → Trạm Mini → Đăng nhập tại trạm** trên máy đang chạy Mini. Cũng có thể mở trực tiếp `http://127.0.0.1:8174/`. Màn hình sẽ hướng dẫn mở kho nếu cần. Đăng nhập bằng mã QTV, NV, BS hoặc BN để vào màn hình tương ứng. Mỗi tài khoản chỉ có quyền do trạm cấp.

Tại màn hình đăng nhập, chọn **Sổ cá nhân** và xác nhận để mở trang web công khai `https://health-info-demo.vercel.app/me/`. Nếu chỉ dùng nội bộ hoặc không có mạng, hãy ở lại trạm. Trạm không tự kết nối trang web, không chuyển mật khẩu hay đăng nhập thay người dùng. Tài khoản cá nhân và kho hồ sơ trên trình duyệt độc lập với trạm.

## Chạy trên một máy

1. Giải nén vào thư mục riêng. Dùng Node.js 24 có bản vá phù hợp. Không cần chạy npm hoặc có mạng sau khi cài Node.
2. Mở cửa sổ lệnh tại thư mục vừa giải nén và chạy `node start.mjs`. Chỉ chạy một bản. Để dừng dịch vụ và khóa kho, nhấn Ctrl+C.
3. Mở đúng `http://127.0.0.1:8174/` trên máy đó. Không chia sẻ cổng, dùng đường hầm hay đặt sau máy chủ trung gian.
4. Lần đầu, nhập mã dùng một lần trong cửa sổ lệnh và đặt mật khẩu QTV từ 15 ký tự. Không có khóa dự phòng hay chức năng lấy lại mật khẩu. Khi khởi động lại cần QTV mở kho trước.
5. QTV cấp hai tài khoản riêng **Nhập liệu** và **Duyệt phiếu**. Chuyển riêng mã tài khoản và mã kích hoạt cho đúng người. Mã kích hoạt chỉ dùng một lần, hết hạn sau 10 phút. Chọn **Đăng xuất** để đổi người. Mỗi nhân viên chọn **Tôi có mã kích hoạt** và tự đặt mật khẩu.
6. Kích hoạt người duyệt trước khi nhập phiếu. Người nhập bấm **Tạo phiếu**, xác nhận mô phỏng, chọn người duyệt, **Điền ví dụ**, kiểm tra rồi chuyển duyệt. Chỉ dùng mã xét nghiệm, giá trị, đơn vị và khoảng giả lập. Danh mục dùng chung với bản web, không suy diễn ngưỡng khi thiếu khoảng.
7. Người duyệt mở phiếu được giao và duyệt hoặc trả lại. Người nhập sửa phiếu bị trả lại và gửi lại. Cả hai chỉ được xem các phiếu có liên quan. QTV có thể tạm khóa tài khoản và xem 100 sự kiện gần nhất.
8. Người nhập có thể **Rút đồng ý** để dừng truy cập và loại số đo khỏi trạng thái hiện hành. Nhật ký và mã liên quan vẫn được giữ. Không có cam kết xóa vật lý. Việc rút ở đây chỉ mô phỏng mục đích lưu, đối chiếu và duyệt tại máy. Không áp dụng quy trình này cho hồ sơ bệnh án thật.

## Liên kết phiếu với bệnh nhân giả lập

1. QTV chọn **Cấp tài khoản BN** sau khi đối chiếu người nhận giả lập. Chuyển riêng mã tài khoản BN và mã kích hoạt. Người nhận chọn **Tôi có mã kích hoạt** và tự đặt mật khẩu tại trạm. Các bước đối chiếu là xác nhận của người thao tác trong bản thử.
2. BN đăng nhập, chọn **Tạo mã nhận phiếu**. Chuyển mã BN và mã nhận phiếu cho nhân viên nhập liệu đã đối chiếu, rồi đăng xuất. Mã nhận phiếu chỉ dùng một lần trong 10 phút. BN có thể hủy mã hoặc thay bằng mã mới. Không đưa mật khẩu hay mã kích hoạt cho nhân viên nhập liệu.
3. NV tạo phiếu và chọn **Liên kết với tài khoản BN**, hoặc mở một phiếu của mình và chọn **Liên kết với BN**. Kiểm tra ngày xét nghiệm, nhập hai mã và xác nhận người nhận. Phiếu cũ không tự liên kết. Liên kết một phiếu đã duyệt sẽ đưa phiếu về trạng thái chờ duyệt lại.
4. BS kiểm tra nội dung, đối chiếu người nhận và nhập lại mã BN để duyệt. Nếu có sai sót, trả lại phiếu. NV có thể **Gỡ liên kết** để dừng hiển thị tại trạm. Muốn liên kết lại cần mã mới và duyệt lại.
5. BN đăng nhập lại tại trạm để mở **Sức khỏe của tôi**. Chỉ các phiếu đã duyệt của tài khoản đó mới xuất hiện. Chọn chỉ số và đơn vị để xem các lần đo. Mở từng phiếu để đọc kết quả định tính.
6. Để thử trên điện thoại, BN chọn **Tải lịch sử .hix** rồi giữ mật khẩu tệp ở nơi riêng. Đăng nhập bằng tài khoản riêng của **Sổ cá nhân** trên thiết bị nhận, chọn **Nhận phiếu**, nhập tệp, mã BN và mật khẩu tệp. Mỗi sổ nhận lịch sử từ một nguồn. Tải lại và nhập bản mới khi cần cập nhật. Việc thu hồi trên trạm không xóa các bản đã chuyển. Xóa tệp trên máy dùng chung sau khi chuyển.

## Hồ sơ quản trị

Đăng nhập bằng mã **QTV** rồi bấm **Hồ sơ quản trị**. Điền tên hiển thị và tên cơ sở giả lập rồi chọn **Lưu hồ sơ**. Để trống cả hai và lưu nếu muốn khôi phục nhãn mặc định. Mã đăng nhập và vai trò được giữ cố định. Nhật ký ghi loại thao tác, thời gian và mã QTV. Chỉ QTV thấy hai tên này.

Để đổi mật khẩu, chọn **Hồ sơ quản trị** → **Đổi mật khẩu**. Nhập mật khẩu hiện tại, nhập hai lần mật khẩu mới từ 15 đến 128 ký tự và chọn **Đổi mật khẩu và khóa kho**. Ghi nhớ mật khẩu mới trước khi xác nhận. Kho sẽ được mã hóa lại và phiên đang dùng kết thúc. Mở lại bằng QTV và mật khẩu mới. Các tài khoản nhân viên và BN giữ mật khẩu riêng của họ.

Khi nâng cấp từ phiên bản cũ, lưu xong công việc, dừng máy chủ cũ bằng Ctrl+C và khởi động 4.6 với cùng tài khoản hệ điều hành. Tải lại trang. Kho cũ sử dụng được ngay, không cần tạo lại tài khoản.

## Giới hạn bảo vệ

- Kho riêng trên Windows nằm ở `%LOCALAPPDATA%\.healthinfo-mini-v1\mini.sqlite`. Trên hệ điều hành khác, mặc định dùng thư mục `.healthinfo-mini-v1` trong thư mục người dùng. Không đặt kho trong Git, vùng web hoặc thư mục đồng bộ.
- Tài khoản và kết quả tách khỏi kho trình duyệt và Vercel. Chỉ bốn tệp giao diện được phục vụ. Không nhập ảnh, không gọi mô hình. Chỉ BN có thể tải bản sao .hix của chính tài khoản đó. Không có tính năng chặn chụp màn hình, sao chép hoặc ghi lại từ thiết bị.
- Mỗi lần đăng nhập thay thế phiên trước. Ẩn thẻ xóa màn hình, cố gắng đăng xuất ngay và có thể làm mất bản nháp. Phiên hết hạn sau 5 phút không gửi yêu cầu đã xác thực. Việc gõ chưa lưu và tự kiểm tra phiên không gia hạn. Màn hình kiểm tra lại sau mỗi 10 giây và khi cửa sổ nhận tiêu điểm. Trình duyệt có thể tạm dừng bộ đếm. Kho máy chủ vẫn mở khi đổi người và tự khóa sau 30 phút không dùng. QTV dùng **Khóa kho** hoặc dừng dịch vụ khi rời trạm.
- Kho dùng AES-256-GCM. Khóa lấy từ mật khẩu QTV bằng scrypt. Tài khoản nhân viên và BN dùng scrypt và muối riêng. Máy chủ giữ dữ liệu đã giải mã trong bộ nhớ khi mở. Quyền hệ điều hành hoặc mật khẩu QTV có thể cho phép truy cập trực tiếp vào dữ liệu. Bảo vệ máy và khóa đĩa riêng.
- Nhật ký ở cùng kho, chưa có đối soát độc lập, chống khôi phục bản cũ hoặc dịch vụ thời gian tin cậy. Ghi lần mở phiếu, thao tác, từ chối đã xác thực và đăng nhập sai lúc kho mở. Không ghi nội dung chỉ số. Nhật ký có thể tăng dần. Bản này chỉ dành cho tập thử nhỏ.
- Không có đồng bộ, sao lưu, phục hồi, MFA, phân công lại, liên thông hay bằng chứng đồng ý có giá trị pháp lý. Không tự di chuyển dữ liệu giữa các phiên bản. Giữ riêng thư mục thử. Tham khảo danh sách rà soát trong tài liệu quyền riêng tư.
