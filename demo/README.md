# HealthInfo Demo V4.6 — Phiếu xét nghiệm đa nhóm

Chỉ dùng dữ liệu giả lập. Đọc [phạm vi bảo vệ dữ liệu và lưu ý khi triển khai](PRIVACY.md).
Khi kho mở, ẩn thẻ sẽ khóa kho và xóa nội dung đang soạn. Thẻ hết phiên sau 5 phút không hoạt động.

[Mở bản demo](https://health-info-demo.vercel.app/) hoặc xem [báo cáo thực nghiệm](https://health-info-demo.vercel.app/reports/index.html).

Bảng **Tổng quan chỉ số** phân loại ngay trong trình duyệt khi sửa phiếu hoặc bấm **Đổi mẫu**.
Chọn **Ngoài khoảng** để lọc và mở từng dòng để xem giá trị gốc, khoảng tham chiếu và giải thích.
Bấm **Giải thích theo luật** để xem thẻ từng chỉ số công thức máu, ưu tiên nhóm Khám sớm rồi đến Theo dõi.
Mỗi thẻ có ý nghĩa, kết quả và khoảng tham chiếu cùng đơn vị. Khi quy đổi, dòng **Đã nhập** giữ số đo ban đầu.
Khi có cả hai nhóm, ứng dụng mở trước các chỉ số ngoài khoảng. Bấm **Xem thêm** hoặc **Tất cả** để mở phần còn lại. Dải xanh giữa thang đo là khoảng tham chiếu. Điểm nằm ngoài thang hiển thị được giữ ở mép. Xem con số và **Xem chi tiết** để đối chiếu.
Chọn **Aa** để tăng cỡ chữ. Cuối phần giải thích có **Quay lại phiếu**, **In nháp** và **Lưu vào hồ sơ**. In và lưu vẫn dùng toàn bộ phiếu như ở bảng tổng quan.
Chỉ dùng dữ liệu giả lập. Bản demo phục vụ nghiên cứu, không dùng để chẩn đoán.

## Chọn nơi đăng nhập

Từ trang chính, chọn **Đăng nhập**. [Trang đăng nhập](https://health-info-demo.vercel.app/me/) có hai lựa chọn.

- **Sổ cá nhân** mở tài khoản trên trình duyệt hoặc ứng dụng đã cài. Mã cá nhân do người dùng tự đặt.
- **[Trạm Mini](https://health-info-demo.vercel.app/me/#clinic)** dẫn đến **Đăng nhập tại trạm**. Trạm phải chạy ngay trên máy đang mở trang. Mã QTV, NV, BS hoặc BN chỉ dùng ở Mini. Quyền do trạm xác định sau khi xác thực.
- Đường dẫn **Kho hồ sơ trên trình duyệt** ở cuối trang mở hộp thoại mật khẩu của mục Hồ sơ. Kho dùng chung một mật khẩu trên trình duyệt. Đây là luồng mô phỏng độc lập.

Khi chuyển nơi đăng nhập, người dùng nhập lại thông tin ở đúng nơi. Các liên kết không mang theo mã, mật khẩu, phiên hoặc kết quả. Đăng xuất trước khi đổi người dùng. Sau khi nâng cấp, chọn **Bản mới → Tải lại để cập nhật** nếu trình duyệt còn giữ giao diện trước đó.

## Sức khỏe của tôi

Mở [trang cá nhân](https://health-info-demo.vercel.app/me/) hoặc đường dẫn `/me/` của bản phát hành nội bộ. Chọn **Xem thử với 6 phiếu mẫu** để thử các biểu đồ. Dùng **Cài ứng dụng** trên trình duyệt hỗ trợ để mở trực tiếp trang cá nhân ở lần sau.

1. Chọn **Tạo tài khoản**, đặt mã giả lập và mật khẩu dài ít nhất 15 ký tự. Mỗi tài khoản có lịch sử riêng trên trình duyệt này. Không dùng mật khẩu của kho phòng khám.
2. Chọn **Thêm phiếu** để tự nhập ngày, chỉ số, đơn vị và khoảng nếu có. Bản tự nhập dùng khoảng ghi trên phiếu. Số đo khác đơn vị hiển thị ở các chuỗi riêng. Phiếu định tính xem ở lịch sử.
3. Để thử chuyển phiếu, tại **Hồ sơ** chọn đúng hồ sơ có phiếu đã duyệt, bấm **Xuất cho cá nhân**, nhập lại mã hồ sơ rồi lưu tệp .hix. Chuyển mật khẩu tệp qua kênh riêng sau khi xác minh người nhận. Bản mẫu MAU-001 có năm phiếu đã duyệt. Để thử cập nhật qua nhiều phiên, tạo hồ sơ trong **Kho trên máy** trước khi xuất. Tải lại phiên thử sẽ tạo lại hồ sơ mẫu với liên kết mới.
4. Người nhận đăng nhập ở **Sức khỏe của tôi**, chọn **Nhận phiếu**, nhập tệp, mã hồ sơ và mật khẩu tệp. Đối chiếu đúng hồ sơ trước khi xác nhận. Tệp mới của cùng hồ sơ thay phần lịch sử đã nhận, giữ các phiếu tự nhập. Xuất lại sau khi thu hồi duyệt nếu cần cập nhật. Bản sao cũ vẫn tồn tại cho tới khi người nhận thay thế hoặc xóa.
5. Khi đổi máy, vào **Tài khoản** và tải bản sao .hibak. Trên trình duyệt mới chọn **Khôi phục từ tệp sao lưu**, dùng mã cá nhân và mật khẩu ban đầu. Không có đồng bộ nền hoặc khôi phục mật khẩu. Dùng một máy chính và sao lưu sau mỗi lần sửa.
6. **Đăng xuất** sau khi dùng. Chuyển thẻ hoặc để trang không hoạt động trong 5 phút cũng kết thúc phiên. Có thể xóa tài khoản trong mục **Tài khoản**. Thao tác này chỉ áp dụng cho trình duyệt hiện tại.

## Phòng khám mini trên một máy

Chọn **Đăng nhập → Trạm Mini → Chưa mở được trạm?** rồi tải [gói ZIP](https://health-info-demo.vercel.app/HealthInfo-Mini.zip).
Giải nén, chạy `node start.mjs` với Node.js 24, mở `http://127.0.0.1:8174/`.
Xem [hướng dẫn khởi tạo, phân công và thu hồi quyền](mini/README.md). Trạm tách biệt với kho của bản web.
Trên Mini 4.6, QTV cấp tài khoản BN sau khi đối chiếu giả lập. BN tạo mã nhận phiếu dùng một lần. NV nhập mã khi liên kết phiếu. BS đối chiếu mã BN trước khi duyệt. BN đăng nhập lại để xem phiếu và biểu đồ. Có thể chuyển thủ công lịch sử từ **Tải lịch sử .hix** sang **Nhận phiếu** trong Sổ cá nhân bằng mã BN và mật khẩu tệp. Không dùng mật khẩu trạm trên web. Việc xác nhận và cấp quyền trong bản thử chỉ là mô phỏng.
Nếu chạy từ mã nguồn, dựng bản phát hành trước để tạo `demo/mini/engine.cjs`, sau đó chạy `node demo/mini/start.mjs`.

## Nhập phiếu đa nhóm

Bấm **Mẫu đa nhóm** để thử phiếu giả lập gồm tám dòng. Bấm **Danh mục** để tìm theo
tên tiếng Việt có hoặc không dấu, mã, nhóm hay bí danh. Chọn một kết quả để chèn mã
vào cuối phiếu và nhập giá trị. Kiểm tra đơn vị được điền sẵn trước khi tiếp tục.
Danh mục gồm 200 mã trong 18 nhóm. 22 mã CBC và bộ luật của bài nghiên cứu được giữ
riêng. 178 mã bổ sung dùng để nhập liệu và đối chiếu. Danh mục minh họa chưa được
thẩm định chuyên môn và không bao quát mọi phiếu xét nghiệm tại Việt Nam.

Ví dụ dưới đây dùng số và khoảng giả lập để thử phần mềm.

```text
GLU 5,2 mmol/L [4–6]
AST 36 U/L [<40]
HbA1c 5.6 %
U-NIT Âm tính
U-PRO ++
```

- Có thể nhập khoảng hai đầu hoặc giới hạn một phía với `<`, `<=`, `>`, `>=`.
  Đặt khoảng sau đơn vị. Khoảng và giá trị phải cùng đơn vị. Chỉ so sánh số đo cụ thể
  sau khi người nhập đối chiếu và đánh dấu xác nhận. Sửa phiếu sẽ hủy xác nhận.
  Trường hợp kết quả dạng bất đẳng thức cần được kiểm tra riêng.
- Mở **Khoảng tham chiếu theo cơ sở** để nhập các dòng cấu hình tạm thời theo mẫu
  `PK01|F|18|40|GLU|mmol/L|4-6`. Từng cột là mã cơ sở, giới tính (F, M hoặc *),
  tuổi từ, tuổi đến (năm tròn, gồm hai đầu), mã chỉ số, đơn vị (1 khi không có) và khoảng.
  Dùng khoảng trên phiếu trước. Cấu hình chỉ áp dụng khi khớp các trường và không chồng lấn.
  Kiểm tra lại cơ sở, tuổi và giới tính khi thay phiếu. **Xóa hết** xóa cả cấu hình.
  Cấu hình không được lưu riêng. Khi lưu phiếu, nguồn khoảng đã dùng có thể gồm
  mã cơ sở, tuổi và giới tính giả lập. Khi sửa bản đã lưu, khoảng cũ hiện trong ngoặc
  vuông để kiểm tra lại và được coi là khoảng nhập trực tiếp trên bản sửa.
- Chọn đúng mã cho loại mẫu. `GLU` là glucose máu, `U-GLU` là glucose nước tiểu,
  `PCT` là thể tích khối tiểu cầu theo phần trăm, `PROCAL` là Procalcitonin.
  Xem đơn vị của từng mã trong danh mục. Các mã định tính nhận các kết quả như
  âm tính, dương tính, dấu cộng hoặc âm. Phần mềm không suy ra chẩn đoán từ các kết quả này.
- Chế độ đa nhóm tự bật khi gặp mã mở rộng, khoảng trên dòng CBC hoặc cấu hình cơ sở.
  Chế độ này xử lý tại máy, giữ đơn vị của từng dòng và không gọi AI. Chỉ so sánh
  các giá trị số cùng đơn vị. Dòng thiếu khoảng hiện **Chưa so sánh**.
  Ở phiếu chỉ gồm CBC không có khoảng hay cấu hình, bộ luật nghiên cứu dùng các
  ngưỡng cố định trong `_chiso.js`. Luôn kiểm tra lại phạm vi áp dụng.
- **Nghe theo nhóm** đọc các nhóm đang lọc và loại kết quả. Lưu và in vẫn áp dụng
  cho toàn bộ phiếu. OCR hỗ trợ dòng có tên, kết quả, đơn vị và khoảng cùng dòng.
  Đối chiếu với ảnh gốc vì bố cục bảng hoặc dấu thập phân có thể bị đọc sai.

Tham khảo [các nhóm xét nghiệm tại BVĐK Bạc Liêu](https://bvdkbaclieu.gov.vn/gioi-thieu/don-vi-truc-thuoc/khoa-can-lam-san/khoa-xet-nghiem),
[Viện Huyết học – Truyền máu Trung ương](https://vienhuyethoc.vn/y-nghia-cac-chi-so-xet-nghiem-tong-phan-tich-te-bao-mau-ngoai-vi/)
và [MedlinePlus về khoảng tham chiếu](https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/).

## Xuất dữ liệu thử nghiệm

Trong hồ sơ, mở phiếu đã duyệt rồi chọn **Xuất FHIR R4 · JSON**. Tệp chứa một
[Bundle dạng collection](https://hl7.org/fhir/R4/bundle.html) với một
[Observation](https://hl7.org/fhir/R4/observation.html) ở trạng thái `preliminary`
cho mỗi dòng. Tệp giữ kết quả, không gồm ngày xét nghiệm, mã hồ sơ, người duyệt hay ghi chú
duyệt. Người dùng chịu trách nhiệm bảo vệ tệp sau khi tải. Đây là xuất một chiều,
chưa kết nối trực tiếp LIS/HIS hoặc xác nhận tương thích với cấu hình riêng của cơ sở.

Mặc định chỉ dùng mã nội bộ. Chọn loại mẫu đã xác nhận để gắn thêm LOINC khi khớp
đơn vị. Có 14 ánh xạ cho 12 chỉ số trong `export.js`, đối chiếu với
[nhóm sinh hóa](https://loinc.org/24322-0), [ALT](https://loinc.org/1742-6),
[glucose theo lượng chất](https://loinc.org/14749-6),
[creatinin theo lượng chất](https://loinc.org/14682-9) và
[HbA1c trong máu](https://loinc.org/4548-4). Với phiếu có nhiều loại mẫu, chỉ chọn
loại mẫu khi chắc chắn mọi dòng được ánh xạ trong nhóm đó đều khớp.

## Thử quy trình hồ sơ

Mở [Hồ sơ](https://health-info-demo.vercel.app/#records). Phiên thử có ba hồ sơ giả lập.
Thay đổi ở phiên này chỉ tồn tại đến khi tải lại trang.

1. Chọn **MAU-001**, đổi chỉ số từ WBC sang HGB hoặc PLT. Biểu đồ sắp xếp theo ngày,
   bỏ qua lần thiếu chỉ số và dùng giá trị đã quy đổi. Vùng xanh chỉ hiện khi các
   phiếu cùng khoảng tham chiếu. Chọn **Chỉ đã duyệt** hoặc mở một điểm để xem phiếu.
2. Chọn **Chờ duyệt**, mở phiếu và kiểm tra giá trị gốc, đơn vị, kết quả quy đổi
   cùng lời giải thích. Điền mã thử như `BS-01`, đánh dấu đã đối chiếu rồi duyệt.
   Có thể yêu cầu sửa hoặc thu hồi duyệt kèm lý do. Phiếu đã duyệt hỗ trợ nghe
   tóm tắt bằng Piper tại máy và in riêng phiên bản đó. Các bản in trong ứng dụng
   đều ghi rõ mục đích minh họa.
3. Chọn **Tạo hồ sơ** rồi **Thêm phiếu**, hoặc **Lưu vào hồ sơ** từ màn hình **Xét nghiệm**.
   Chỉ dùng mã giả lập. Ngày không được ở tương lai. Mọi dòng phải nhận diện được
   và mỗi mã chỉ xuất hiện một lần. Hệ thống kiểm tra phiếu trùng trong cùng ngày.
4. Có thể lưu nháp hoặc chuyển duyệt. Phiếu đang chờ và đã duyệt không sửa trực tiếp.
   Khi sửa phiếu được trả về, phiên bản trước và ghi chú có trong **Nhật ký và phiên bản**.
   Mỗi phiên bản giữ nguyên dữ liệu, khoảng tham chiếu và lời giải thích đã lưu.
   Bản đóng gói còn ghi mã phiên bản bộ luật. Chỉ lưu lời AI khi chọn thêm sau
   khi chạy đủ bốn tầng và lời giải thích qua kiểm tra lại. Sửa phiếu sẽ dùng mẫu theo luật.

### Lưu trên máy và giới hạn

Để thử lưu qua nhiều lần mở, chọn **Kho trên máy** trước khi tạo hồ sơ. Kho mới trống,
tách riêng khỏi phiên thử. Chỉ dữ liệu đã lưu từ biểu mẫu hồ sơ được giữ lại.
Phiếu đang soạn ở màn hình CBC tách biệt với kho, có thể bấm **Xóa hết** để xóa khỏi màn hình.

- Mỗi địa chỉ web và hồ sơ trình duyệt có kho riêng trong IndexedDB. Kho dùng
  Web Crypto với PBKDF2-SHA256 600.000 vòng, muối ngẫu nhiên, AES-GCM 256 bit và IV mới mỗi lần ghi.
  Kho mới cần mật khẩu tối thiểu 14 ký tự. Mật khẩu của kho cũ vẫn dùng được. Không có chức năng khôi phục mật khẩu hay sao lưu tự động.
  Xóa dữ liệu trang, dùng chế độ riêng tư hoặc bị thu hồi dung lượng có thể làm mất kho.
- Bấm **Khóa kho** sau khi thử. Trang tự khóa khi ẩn thẻ hoặc sau 5 phút không tương tác.
  Khi hai thẻ mở cùng kho, thẻ có dữ liệu cũ sẽ bị chặn ghi, nghe và in.
  Khóa rồi mở lại để tải dữ liệu mới. Nút bánh răng bên cạnh **Thêm phiếu** cho phép
  xóa cả hồ sơ và lịch sử sau khi nhập đúng mã xác nhận.
- Màn hình hồ sơ không gửi số đo đến dịch vụ AI hoặc dịch vụ đọc giọng trực tuyến.
  Ảnh gốc và nội dung trò chuyện không đưa vào kho. Mã người duyệt do người dùng tự khai.
  Chưa có xác thực bác sĩ, phân quyền, nhật ký chống sửa đổi hay đồng bộ nhiều máy.
  Chỉ dùng dữ liệu giả lập. Đây là bản nghiên cứu, chưa dùng cho quy trình khám thực tế.

## Dùng ngoại tuyến

Mở trang bằng HTTPS hoặc localhost khi có mạng. Đợi nhãn **Sẵn sàng ngoại tuyến**
trên thanh đầu trang. Trên màn hình nhỏ, bấm biểu tượng tải xuống để kiểm tra.
Có thể bấm **Cài HealthInfo** khi trình duyệt hỗ trợ hoặc tiếp tục dùng thẻ web.
Mở lại cùng địa chỉ trong cùng hồ sơ trình duyệt. Sau khi xóa dữ liệu trang hoặc
khi trình duyệt thu hồi bộ nhớ, cần mở trang khi có mạng để tải lại.

- **Tại máy** luôn được chọn khi mở trang. OCR dùng gói tải riêng từ cùng nguồn.
  Khi không có mạng, dùng bản đầy đủ phục vụ bằng localhost để quét ảnh.
- **So sánh phiếu** dùng phiếu đang nhập và một phiếu trước dán vào hộp thoại.
  Chỉ so sánh mã xuất hiện đúng một lần trên cả hai phiếu sau khi chuẩn hóa.
  Mã thiếu, mã trùng và dòng bị từ chối được báo riêng. Đóng hộp thoại để xóa phiếu trước.
- **In nháp** và **In so sánh** in bản nháp của các chỉ số đã nhận. Dữ liệu nhập thô, ảnh và văn bản
  mô hình không được đưa vào bản in. Tệp do người dùng lưu hoặc in nằm ngoài quản lý của ứng dụng.

Bộ nhớ đệm ngoại tuyến lưu cố định các tệp giao diện, giọng Piper, bộ luật và báo cáo
nghiên cứu công khai. Danh sách tệp nằm trong `build.mjs`. Mã xử lý yêu cầu nằm trong
`sw-template.js`. Các tùy chọn như màu nền, giọng trên thiết bị và tốc độ có thể được
nhớ trong trình duyệt. Phiếu đang nhập trên màn hình CBC không được
khôi phục khi tải lại. Khi có phiên bản mới, bấm **Bản mới** để cập nhật sau khi
hoàn tất thao tác đang làm.

## Chạy bản tại máy

```bash
npm ci --prefix demo --ignore-scripts
node demo/build.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory demo/public
```

Mở `http://127.0.0.1:8000` trên máy riêng. Với bản ZIP, giải nén và làm theo
`HUONG-DAN.txt`. Chỉ phục vụ thư mục `web` hoặc `demo/public`, không phục vụ cả kho mã nguồn.
Dự án Vercel lấy nhánh main, thư mục gốc là demo và cho phép đọc báo cáo tổng hợp
bên ngoài thư mục này. Bản build dùng danh sách tệp cho phép, gồm cả thư viện OCR cố định phiên bản.

## Thử mô hình trên máy

Chọn **Đổi mẫu** và **Thử AI mẫu**. Đọc thông báo trước khi bật. Nút hỏi trực tiếp,
hệ thống 4 tầng và hỏi đáp chỉ dùng các phiếu và câu hỏi mẫu cố định.
Mở kho hoặc sửa phiếu sẽ tắt quyền thử AI. Không lưu tùy chọn bật AI, tên mô hình hay địa chỉ máy chủ.
Bản này không dùng API giọng trực tuyến, micro hoặc khóa API.

Để thử, cài mô hình cục bộ và đặt [`OLLAMA_NO_CLOUD=1`](https://docs.ollama.com/faq)
rồi khởi động lại Ollama. Ứng dụng chỉ kết nối `127.0.0.1` cổng 11434 hoặc cầu nối
11435 do người dùng chọn. Nếu cần cầu nối, chạy `python demo/cau_noi.py` và dừng
bằng Ctrl+C khi xong. Chỉ cho phép các nguồn nêu trong tệp đó, hai đường dẫn tạo
kết quả và liệt kê mô hình. Không chuyển tiếp yêu cầu qua đường hầm.
Phiên bản cũ ở `src/demo` đã ngừng tiếp nhận phiếu.

## Quét ảnh phiếu

Trang có nút **Quét ảnh phiếu**. Ngoài ra kéo thả ảnh vào ô nhập, hoặc chụp màn hình rồi
Ctrl+V cũng được. Máy đọc chữ bằng Tesseract chạy ngay trong trình duyệt, ảnh không gửi đi đâu.
Trên Vercel cần mạng để tải gói OCR. Bản đầy đủ tại máy đã kèm gói này.
Ảnh gốc và khối chữ thô không được hiển thị lại hay đưa vào kho.

Sau khi quét, trang điền sẵn các dòng đọc được vào ô phiếu để bạn **sửa lại cho khớp ảnh**
rồi mới bấm chạy. Những dòng lệch quá xa khoảng tham chiếu sẽ bị tô đỏ, vì đó thường là
lỗi đọc ảnh chứ không phải kết quả thật, ví dụ mất dấu chấm thập phân hoặc mũi tên dính vào số.

**Lưu ý khi trình bày:** phần đọc ảnh chỉ là tiện ích nhập liệu của trang demo. Bài báo nêu rõ
hệ thống chưa xử lý ảnh chụp, và phần thực nghiệm chạy trên dữ liệu đã có cấu trúc.
Đừng trình bày phần quét ảnh như một kết quả nghiên cứu.

## Nghe tóm tắt bằng Piper

Bấm **Nghe tóm tắt** ngay dưới bảng đếm chỉ số trên Vercel hoặc localhost. Không cần chạy
Ollama hay cài giọng Việt. Bản web lưu sẵn `piper-vi.mp3` cho CBC, `lab-vi.mp3` cho các nhóm mở rộng và `reading-vi.mp3` cho phần đọc từng thẻ (khoảng 1,06 MB cho cả ba tệp). Chỉ giải mã gói được yêu cầu khi bấm nghe. Các lần nghe trong cùng trang dùng lại âm thanh đã giải mã.
Khi mở thẳng bằng `file://`, trình duyệt có thể cấm tải tệp. Hãy dùng máy chủ localhost ở trên.

Trình phát ghép tên các chỉ số theo nhóm cao, thấp và tóm tắt nhóm trong khoảng.
Với phiếu CBC, trình phát đọc toàn bộ các dòng đã nhận, kể cả khi lọc bảng. Nếu có dòng bị bỏ qua,
trình phát báo trước. Phiếu có chỉ số trùng cần được sửa trước khi phát. Thay phiếu sẽ
dừng ngay lượt đọc cũ. Đối chiếu giá trị và đơn vị trên bảng. Tóm tắt không đọc số đo.

Âm thanh gồm 33 đoạn CBC và 26 đoạn cho phiếu đa nhóm, tổng hợp bằng
[Piper vi_VN-vais1000-medium, Rhasspy](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD).
Mô hình sử dụng bộ dữ liệu [VAIS-1000](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus)
theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Các đoạn đã được cắt khoảng lặng,
chuẩn hóa âm lượng, nối và nén MP3 mono. `clipMap` trong `player.js` lưu vị trí theo mẫu PCM
ở 22.050 Hz. Khi tạo lại tệp, cập nhật cả bảng vị trí, nghe kiểm tra từng câu và đổi tên tệp
để tránh trình duyệt dùng lại bản cũ. Không cần đóng gói trọng số ONNX vào trang web.

## Nghe từng thẻ công thức máu

Vào **Cài đặt → Giọng đọc** để nghe thử trước. Tốc độ từ 0,8× đến 1,5×.
Chọn **Nghe từng thẻ** ở đầu phần giải thích để mở tất cả các thẻ và nghe theo thứ tự hiển thị. Piper đọc tên, ý nghĩa theo bộ luật và hướng so với khoảng tham chiếu, không đọc số đo hoặc câu trả lời của AI. Tệp dùng chung cho mọi phiếu. Bảng `readingMap` trong `reading.js` ánh xạ 22 lời giải thích và 3 hướng so sánh theo mẫu PCM. Hai câu có từ “virus” dùng cách phát âm “vi rút”.
Để nghe toàn văn kèm số đo, chọn **Cài đặt → Giọng đọc → Nội dung đọc → Giọng trên thiết bị** nếu có giọng Việt cục bộ.
Thẻ đang đọc được đánh dấu theo âm thanh. Cuộn tay tắt tự cuộn. Nhấn **Cuộn theo giọng** để tiếp tục. Có thể tạm dừng, tiếp tục, dừng hẳn hoặc lọc để dừng nghe. Ẩn thẻ trình duyệt cũng dừng phát. Nếu thiết bị yêu cầu giảm chuyển động, nội dung chuyển vị trí ngay.

- Chỉ dùng giọng Việt được [trình duyệt báo là cục bộ](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService).
  Khi không có giọng cục bộ, vẫn có thể nghe tóm tắt bằng Piper.

## So sánh mô hình nhẹ

Vào **Cài đặt → Mô hình AI**. Mặc định vẫn là Qwen 2.5 3B. Dung lượng bên dưới là
kích thước tải tham khảo của từng thẻ Ollama, không phải RAM hoặc thời gian chạy.

| Mô hình cho Ollama | Dung lượng | Mục đích |
|---|---:|---|
| [qwen2.5:0.5b](https://ollama.com/library/qwen2.5:0.5b) | 398 MB | Thử trên máy hạn chế tài nguyên |
| [gemma3:1b](https://ollama.com/library/gemma3:1b) | 806 MB | So sánh với họ mô hình khác |
| [qwen2.5:1.5b](https://ollama.com/library/qwen2.5:1.5b) | 986 MB | Thử giảm kích thước trong họ Qwen |
| [qwen2.5:3b](https://ollama.com/library/qwen2.5:3b) | 1,9 GB | Mốc so sánh hiện có |

Bấm **Tìm mô hình đã cài** để lấy danh sách qua [GET /api/tags](https://docs.ollama.com/api/tags)
ở địa chỉ đang chọn. Có thể nhập tên thủ công. Trang không tự tải hay cài mô hình.

Để so sánh, chọn từng mô hình rồi bấm **Đo tốc độ**. Mỗi lần gửi đúng một yêu cầu
tới máy chủ đã chọn với mẫu giả lập cố định gồm WBC, HGB và PLT. Trình duyệt ghi lại
tối đa năm lần đo gần nhất, bao gồm cả thời gian nạp mô hình nếu có. Mỗi lần có giới hạn
90 giây. Bấm **Dừng đo** để hủy chờ. Máy chủ có thể tiếp tục công việc đã nhận.

Để thử nhiều mô hình, bấm **Tìm mô hình đã cài**, mở **So sánh tốc độ nhiều mô hình**
rồi chọn 2–4 tên từ máy chủ. Bấm **Chạy so sánh**. Mỗi mô hình chạy tuần tự ba phiếu
giả lập có cùng các mã WBC, HGB và PLT. Mỗi yêu cầu chờ tối đa 90 giây. Cột trung vị
chỉ có giá trị khi máy chủ phản hồi đủ ba lượt. Một lượt đạt cần đầu ra có cấu trúc,
qua các bộ lọc của demo và có cách diễn đạt khớp hướng của từng chỉ số. Đây là kiểm tra
chuỗi theo luật, có thể bỏ sót lỗi hoặc loại nhầm. Phần gợi ý chọn trung vị thấp nhất
trong các mô hình đạt cả ba lượt. Cần bấm **Dùng** để thay đổi mô hình. Đóng cài đặt sẽ
hủy lượt đo đang chạy.

Khi đánh giá, tách lần nạp đầu khỏi các lần tiếp theo và xem cả lỗi định dạng lẫn tỷ lệ
qua kiểm tra. Một mẫu nhỏ chỉ giúp thử kết nối và tốc độ. Ba mô hình nhẹ chưa được
đánh giá trên toàn bộ tập nghiên cứu. Không dùng kết quả thử tốc độ để quyết định lâm sàng.

## Thời gian chạy

Đo trên máy Intel Core i5-9400F, 24 GB RAM, không có card đồ họa: khoảng 7 đến 40 giây cho
một phiếu, tùy mô hình có phải viết lại hay không. Lần gọi đầu tiên sau khi bật Ollama lâu
hơn vì mô hình phải nạp vào bộ nhớ, nên **hãy chạy thử một lần trước khi lên trình bày**.

## Kiểm thử

Chạy `node --test tests/demo.test.mjs` tại thư mục gốc. Để kiểm tra chế độ ngoại tuyến,
chạy `node demo/build.mjs` rồi `python tests/check_demo_offline.py` trong môi trường
có Playwright và Chrome. Chạy thêm `python tests/check_records.py` để thử tạo kho, duyệt,
in, nghe, khởi động lại ngoại tuyến, xung đột giữa các thẻ và xóa hồ sơ.
Chạy `python tests/check_labs.py` để thử danh mục, khoảng tham chiếu, phát giọng theo nhóm và xuất tệp FHIR khi ngoại tuyến.
Chạy `python tests/check_privacy.py` để thử giới hạn AI, chặn in, kết thúc phiên và OCR cùng nguồn.
Sau khi dựng, chạy `node --test tests/mini.test.mjs` để thử quyền truy cập và các giới hạn phiên.
Chạy `python tests/check_personal.py` để thử hai tài khoản, chuyển tệp, xem lại khi mất mạng và khôi phục ở trình duyệt thứ hai.
Chạy `python tests/check_mini.py` để kiểm tra gói ZIP bằng trình duyệt.
Các bài thử dùng hồ sơ tạm, máy chủ localhost và phiếu giả lập.

## File

| File | Nội dung |
|---|---|
| `index.html`, `demo.css`, `ui.js`, `demo.js`, `cells.webp` | Giao diện và tương tác |
| `privacy.js`, `privacy.css`, `PRIVACY.md` | Giới hạn phiên, bảo vệ đầu ra và phạm vi áp dụng |
| `offline.js`, `manifest.webmanifest`, `sw-template.js` | Cài ứng dụng, cập nhật và mở ngoại tuyến |
| `labs.js`, `labs.css`, `lab-ui.js`, `lab-vi.mp3` | Danh mục đa nhóm, đối chiếu và giọng đọc |
| `export.js` | Xuất JSON FHIR R4 và ánh xạ LOINC có điều kiện |
| `me/`, `history.js` | Trang cá nhân, biểu đồ, tệp trao đổi và sao lưu |
| `clinic.js`, `records.js`, `records.css`, `vault.js` | Hồ sơ, diễn biến, quy trình duyệt và kho mã hóa |
| `compare.js`, `models.js` | So sánh phiếu, in và đo nhiều mô hình |
| `build.mjs`, `vercel.json` | Đóng gói demo kèm báo cáo thực nghiệm |
| `reading.js`, `reading.css`, `reading-vi.mp3` | Trình bày và đọc từng thẻ công thức máu |
| `player.js`, `piper-vi.mp3` | Ghép tóm tắt bằng giọng nữ Piper |
| `giong_doc.js` | Điều khiển âm thanh và đọc toàn văn |
| `pipeline.js` | Bốn tầng, viết lại từ `src/classifier.py` và `src/prompt_builder.py` |
| `_chiso.js` | Bảng 22 chỉ số, sinh từ `data/reference_ranges.csv` |
