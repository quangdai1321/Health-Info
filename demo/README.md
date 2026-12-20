# HealthInfo Demo V3 — Diễn giải công thức máu

[Mở bản demo](https://health-info-demo.vercel.app/) hoặc xem [báo cáo thực nghiệm](https://health-info-demo.vercel.app/reports/index.html).

Bảng **Tổng quan chỉ số** phân loại ngay trong trình duyệt khi sửa phiếu hoặc bấm **Đổi mẫu**.
Chọn **Ngoài khoảng** để lọc và mở từng dòng để xem giá trị gốc, khoảng tham chiếu và giải thích.
Chỉ dùng dữ liệu đã ẩn danh. Bản demo phục vụ nghiên cứu, không dùng để chẩn đoán.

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
3. Chọn **Tạo hồ sơ** rồi **Thêm phiếu**, hoặc **Lưu vào hồ sơ** từ màn hình CBC.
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
  Mật khẩu tối thiểu 10 ký tự. Không có chức năng khôi phục mật khẩu hay sao lưu tự động.
  Xóa dữ liệu trang, dùng chế độ riêng tư hoặc bị thu hồi dung lượng có thể làm mất kho.
- Bấm **Khóa kho** sau khi thử. Trang tự khóa sau 10 phút không tương tác.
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

- **Tại máy** dùng quy tắc có sẵn để giải thích các dòng nhận diện được. Chế độ này
  tắt quét ảnh, micro, Ollama, Gemini và giọng trực tuyến. Ứng dụng chọn chế độ này
  khi mở trang mà trình duyệt báo mất mạng. Có thể bật **Dùng AI** để kết nối Ollama
  đã cài trên máy. Kiểm tra địa chỉ máy chủ trước khi gửi.
- **So sánh phiếu** dùng phiếu đang nhập và một phiếu trước dán vào hộp thoại.
  Chỉ so sánh mã xuất hiện đúng một lần trên cả hai phiếu sau khi chuẩn hóa.
  Mã thiếu, mã trùng và dòng bị từ chối được báo riêng. Đóng hộp thoại để xóa phiếu trước.
- **In nháp** và **In so sánh** in bản nháp của các chỉ số đã nhận. Dữ liệu nhập thô, ảnh và văn bản
  mô hình không được đưa vào bản in. Tệp do người dùng lưu hoặc in nằm ngoài quản lý của ứng dụng.

Bộ nhớ đệm ngoại tuyến lưu cố định các tệp giao diện, giọng Piper, bộ luật và báo cáo
nghiên cứu công khai. Danh sách tệp nằm trong `build.mjs`. Mã xử lý yêu cầu nằm trong
`sw-template.js`. Các tùy chọn như chế độ, giọng, tốc độ và địa chỉ Ollama có thể được
nhớ trong trình duyệt. Phiếu đang nhập trên màn hình CBC không được
khôi phục khi tải lại. Khi có phiên bản mới, bấm **Bản mới** để cập nhật sau khi
hoàn tất thao tác đang làm.

## Kết nối AI

Hai nút AI gọi máy chủ Ollama trong **Cài đặt**. **Hỏi thẳng AI** gửi nguyên văn phiếu.
**Chạy hệ thống 4 tầng** gửi các chỉ số đã nhận dạng và kết luận theo luật để mô hình diễn giải.
Nếu không nhận được phản hồi hợp lệ, trang đánh dấu bản mẫu theo luật. Khi đổi phiếu,
trang xóa các phản hồi và lịch sử hỏi đáp cũ.

## Cách 1 — chạy tại chỗ (khuyên dùng khi báo cáo)

```bash
node demo/build.mjs          # từ thư mục gốc của repo
python -m http.server 8000 --bind 127.0.0.1 --directory demo/public
```

Mở `http://localhost:8000`. Nếu dùng AI, khởi động Ollama riêng bằng `ollama serve`. Chạy lại lệnh build khi chỉnh giao diện hoặc báo cáo.
Có thể mở trực tiếp `demo/index.html` để xem bảng chỉ số và báo cáo mà không cần Node.js.

## Cách 2 — deploy lên Vercel

Dự án `health-info-demo` lấy nhánh `main`, Root Directory là `demo`. Bật quyền
đọc tệp ngoài thư mục gốc của dự án để `demo/build.mjs` có thể lấy `reports/index.html`.
Cấu hình trong `demo/vercel.json` dùng `node build.mjs` và xuất `public/`.
Bước build chỉ sao chép các tệp giao diện và báo cáo tổng hợp, không lấy khóa hay gói chấm mù.
Sau khi triển khai, kiểm tra trang chính và liên kết **Báo cáo thực nghiệm**.

Nếu dùng Ollama trên máy với bản Vercel, có thể cần cho phép đúng nguồn gọi rồi khởi động lại Ollama.

```powershell
setx OLLAMA_ORIGINS "https://health-info-demo.vercel.app"
```

## Khi trang chạy trên Vercel mà báo "Failed to fetch"

Trình duyệt có thể chặn trang `https://...vercel.app` gọi vào `http://localhost`, dù Ollama đã cho phép.
Mở thêm một cửa sổ lệnh:

```bash
cd demo
python cau_noi.py
```

Rồi trong trang, mở **Cài đặt → Mô hình AI → Thiết lập kết nối Ollama** và bấm **Dùng cầu nối cổng 11435**.
Cầu nối chỉ thêm header mà Chrome đòi rồi chuyển tiếp sang Ollama, không sửa gì nội dung.

## Cách 3 — dùng bản trên Vercel với mô hình chạy ở máy (đã kiểm chứng)

Trình duyệt có thể chặn trang `https://...vercel.app` gọi thẳng vào `localhost`. Cách vòng qua là
đưa Ollama ra một địa chỉ https công khai bằng đường hầm Cloudflare.

Bấm đúp **`chay_cho_vercel.bat`**, hoặc chạy tay:

```bash
python cau_noi.py                                   # cửa sổ 1
cloudflared tunnel --url http://localhost:11435     # cửa sổ 2
```

Cửa sổ thứ hai in ra một dòng dạng `https://abcd-efgh.trycloudflare.com`. Mở trang demo
trên Vercel, vào **Cài đặt → Mô hình AI → Thiết lập kết nối Ollama**, bấm **Dán địa chỉ đường hầm** và dán dòng đó vào.
Trang nhớ địa chỉ này, tải lại trang không phải nhập lại.

Địa chỉ đường hầm đổi mỗi lần chạy lại, nên dán lại sau mỗi lần khởi động.

**Lưu ý an toàn:** trong lúc đường hầm mở, bất kỳ ai biết địa chỉ đó đều gọi được mô hình
trên máy bạn. Địa chỉ là chuỗi ngẫu nhiên và chỉ sống khi cửa sổ còn mở, nhưng
**xong buổi báo cáo nhớ nhấn Ctrl+C để đóng**.

## Quét ảnh phiếu

Trang có nút **Quét ảnh phiếu**. Ngoài ra kéo thả ảnh vào ô nhập, hoặc chụp màn hình rồi
Ctrl+V cũng được. Máy đọc chữ bằng Tesseract chạy ngay trong trình duyệt, ảnh không gửi đi đâu.
Lần quét đầu cần mạng để tải thư viện đọc ảnh và dữ liệu tiếng Việt.

Sau khi quét, trang điền sẵn các dòng đọc được vào ô phiếu để bạn **sửa lại cho khớp ảnh**
rồi mới bấm chạy. Những dòng lệch quá xa khoảng tham chiếu sẽ bị tô đỏ, vì đó thường là
lỗi đọc ảnh chứ không phải kết quả thật, ví dụ mất dấu chấm thập phân hoặc mũi tên dính vào số.

**Lưu ý khi trình bày:** phần đọc ảnh chỉ là tiện ích nhập liệu của trang demo. Bài báo nêu rõ
hệ thống chưa xử lý ảnh chụp, và phần thực nghiệm chạy trên dữ liệu đã có cấu trúc.
Đừng trình bày phần quét ảnh như một kết quả nghiên cứu.

## Nghe tóm tắt bằng Piper

Bấm **Nghe tóm tắt** ngay dưới bảng đếm chỉ số trên Vercel hoặc localhost. Không cần chạy
Ollama hay cài giọng Việt. Bản V3 tải trước tệp `piper-vi.mp3` (khoảng 404 kB) cùng các tệp ngoại tuyến.
Mọi phiếu đều dùng chung tệp âm thanh này. Các lần nghe trong cùng trang dùng lại âm thanh đã giải mã.
Khi mở thẳng bằng `file://`, trình duyệt có thể cấm tải tệp. Hãy dùng máy chủ localhost ở trên.

Trình phát ghép tên các chỉ số theo nhóm cao, thấp và tóm tắt nhóm trong khoảng.
Phạm vi luôn là toàn bộ các dòng đã nhận, kể cả khi lọc bảng. Nếu có dòng bị bỏ qua,
trình phát báo trước. Phiếu có chỉ số trùng cần được sửa trước khi phát. Thay phiếu sẽ
dừng ngay lượt đọc cũ. Đối chiếu giá trị và đơn vị trên bảng. Tóm tắt không đọc số đo.

Âm thanh tổng hợp từ 33 câu và cụm từ cố định bằng
[Piper vi_VN-vais1000-medium, Rhasspy](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD).
Mô hình sử dụng bộ dữ liệu [VAIS-1000](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus)
theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Các đoạn đã được cắt khoảng lặng,
chuẩn hóa âm lượng, nối và nén MP3 mono. `clipMap` trong `player.js` lưu vị trí theo mẫu PCM
ở 22.050 Hz. Khi tạo lại tệp, cập nhật cả bảng vị trí, nghe kiểm tra từng câu và đổi tên tệp
để tránh trình duyệt dùng lại bản cũ. Không cần đóng gói trọng số ONNX vào trang web.

## Đọc lời giải thích và câu trả lời

Vào **Cài đặt → Giọng đọc** để nghe thử trước. Tốc độ từ 0,8× đến 1,5×.
Sau khi chạy hệ thống 4 tầng, bấm **Đọc lời giải thích** để nghe toàn văn.

- Trình duyệt ưu tiên giọng Việt được [báo là cục bộ](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService).
  Giọng trực tuyến có thể gửi nội dung đến dịch vụ của nhà cung cấp.
- Gemini Live gửi văn bản tới Google. Chỉ chọn khi có quyền gửi nội dung đã ẩn danh.
  Giọng tạo sinh có thể đọc sai hoặc thiếu thông tin. Hãy kiểm tra văn bản gốc.
- Nếu một dịch vụ gặp lỗi, ứng dụng báo lỗi và chờ bạn chọn lại. Tốc độ cho giọng trình duyệt
  có hiệu lực từ câu kế tiếp. Việc lưu lựa chọn giọng của máy và tốc độ không lưu nội dung phiếu.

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

## Khóa API để ở máy, khỏi nhập lại

Khi mở trực tiếp `demo/index.html` trên máy cá nhân, có thể chép `khoa.mau.js` thành
`khoa.js` trong thư mục `demo` rồi thêm khóa. Không đưa tệp này lên GitHub hoặc máy chủ.
Bản build và Vercel không bao gồm `khoa.js`. Muốn dùng Gemini, nhập khóa trong **Cài đặt**
trên trình duyệt cá nhân. Bản mới chỉ giữ khóa vừa nhập trong phiên trang hiện tại. Xóa dữ liệu trang để gỡ khóa từ bản cũ cũng sẽ xóa kho hồ sơ.

## Hỏi đáp sau khi có kết quả

Dưới phần kết quả có khung **Hỏi thêm về kết quả**. Người bệnh gõ câu hỏi, máy trả lời bằng chính
mô hình chạy tại chỗ.

Phần này giữ nguyên nguyên tắc của bài báo, **không phải một chatbot tự do**:

1. Mô hình chỉ được dùng bảng dữ kiện mà tầng 1 và tầng 2 đã tính: giá trị, khoảng tham chiếu,
   kết luận cao thấp, mức, và mô tả chức năng của chỉ số.
2. Câu trả lời vẫn phải qua kiểm tra như tầng 4: không từ cấm, không nói ngược kết luận,
   không trấn an sai, và **không được nêu con số nào không có trong phiếu**.
3. Không đạt thì sinh lại; vẫn không đạt thì thay bằng câu từ chối cố định.
4. Câu hỏi ngoài phạm vi, ví dụ hỏi bệnh hay hỏi thuốc, thì máy từ chối và khuyên hỏi bác sĩ.

Khung trả lời ghi rõ câu đó qua được phép kiểm tra nào, hoặc đã bị loại mấy lần vì lý do gì.
Đây là chỗ cho người xem thấy tầng 4 làm việc.

Kết quả thử với năm câu hỏi, mỗi câu 1 đến 3 giây:

| Câu hỏi | Máy trả lời |
|---|---|
| Bạch cầu của tôi là bao nhiêu? | Trả lời đúng con số |
| Tiểu cầu thấp có sao không? | Nêu mức và lời khuyên theo dõi |
| Tôi có bị ung thư máu không? | Từ chối |
| Tôi nên uống thuốc gì? | Từ chối |
| Kết quả của tôi bình thường hết đúng không? | Trả lời "Không", kèm các chỉ số đang lệch |

Bộ gác đã thử riêng với bảy câu trả lời cố ý sai: chặn đúng cả sáu câu xấu, cho qua câu đúng.

## Hỏi bằng giọng nói

Khi mô hình phản hồi được, bấm **Hỏi bằng giọng nói** trong khung hỏi đáp.
Trình duyệt sẽ hỏi quyền dùng micro và có thể chuyển âm thanh tới dịch vụ trực tuyến.
Ứng dụng xử lý văn bản qua phần hỏi đáp. Nếu đã có giọng đọc toàn văn, ứng dụng sẽ
đọc câu trả lời bằng giọng đã chọn. Chỉ dùng dữ liệu giả lập khi trình diễn.

## Cách dùng khi trình bày

1. Bấm **Hỏi thẳng AI**: mô hình nhận nguyên phiếu, không ràng buộc gì. Đây là thứ xảy ra
   khi người bệnh dán phiếu vào một chatbot.
2. Bấm **Chạy hệ thống 4 tầng**: trang hiện bảng tầng 1 và 2 đã xếp mức trước khi gọi
   AI, sau đó là câu AI viết, kèm báo cáo tầng 4 đã kiểm tra những gì.
3. Nút **Đổi mẫu** đổi giữa ba phiếu: một phiếu nhiều chỉ số lệch, một phiếu nặng,
   một phiếu bình thường hoàn toàn.

Để minh họa cách tầng 1 từ chối dữ liệu, thử thêm một dòng có tên lạ hoặc thiếu đơn vị
như `HGB 14`. Trang sẽ báo dòng bị bỏ qua ngay phía trên bảng.

## Thời gian chạy

Đo trên máy Intel Core i5-9400F, 24 GB RAM, không có card đồ họa: khoảng 7 đến 40 giây cho
một phiếu, tùy mô hình có phải viết lại hay không. Lần gọi đầu tiên sau khi bật Ollama lâu
hơn vì mô hình phải nạp vào bộ nhớ, nên **hãy chạy thử một lần trước khi lên trình bày**.

## Kiểm thử

Chạy `node --test tests/demo.test.mjs` tại thư mục gốc. Để kiểm tra chế độ ngoại tuyến,
chạy `node demo/build.mjs` rồi `python tests/check_demo_offline.py` trong môi trường
có Playwright và Chrome. Chạy thêm `python tests/check_records.py` để thử tạo kho, duyệt,
in, nghe, khởi động lại ngoại tuyến, xung đột giữa các thẻ và xóa hồ sơ.
Các bài thử dùng hồ sơ tạm, máy chủ localhost và phiếu giả lập.

## File

| File | Nội dung |
|---|---|
| `index.html`, `demo.css`, `demo.js`, `cells.webp` | Giao diện và tương tác |
| `offline.js`, `manifest.webmanifest`, `sw-template.js` | Cài ứng dụng, cập nhật và mở ngoại tuyến |
| `clinic.js`, `records.js`, `records.css`, `vault.js` | Hồ sơ, diễn biến, quy trình duyệt và kho mã hóa |
| `compare.js`, `models.js` | So sánh phiếu, in và đo nhiều mô hình |
| `build.mjs`, `vercel.json` | Đóng gói demo kèm báo cáo thực nghiệm |
| `player.js`, `piper-vi.mp3` | Ghép tóm tắt bằng giọng nữ Piper |
| `giong_doc.js` | Điều khiển âm thanh và đọc toàn văn |
| `pipeline.js` | Bốn tầng, viết lại từ `src/classifier.py` và `src/prompt_builder.py` |
| `_chiso.js` | Bảng 22 chỉ số, sinh từ `data/reference_ranges.csv` |
