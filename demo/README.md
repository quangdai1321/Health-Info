# Trang demo — Diễn giải kết quả xét nghiệm máu có ràng buộc theo luật

[Mở bản demo](https://health-info-demo.vercel.app/) hoặc xem [báo cáo thực nghiệm](https://health-info-demo.vercel.app/reports/index.html).

Bảng **Tổng quan chỉ số** phân loại ngay trong trình duyệt khi sửa phiếu hoặc bấm **Đổi mẫu**.
Chọn **Ngoài khoảng** để lọc và mở từng dòng để xem giá trị gốc, khoảng tham chiếu và giải thích.
Chỉ dùng dữ liệu đã ẩn danh. Bản demo phục vụ nghiên cứu, không dùng để chẩn đoán.

Hai nút AI gọi máy chủ Ollama trong **Cài đặt**. **Hỏi thẳng AI** gửi nguyên văn phiếu.
**Chạy hệ thống 4 tầng** gửi các chỉ số đã nhận dạng và kết luận theo luật để mô hình diễn giải.
Nếu không nhận được phản hồi hợp lệ, trang đánh dấu bản mẫu theo luật. Khi đổi phiếu,
trang xóa các phản hồi và lịch sử hỏi đáp cũ.

## Cách 1 — chạy tại chỗ (khuyên dùng khi báo cáo)

```bash
ollama serve                 # hoặc mở Ollama từ khay hệ thống
node demo/build.mjs          # từ thư mục gốc của repo
python -m http.server 8000 --bind 127.0.0.1 --directory demo/public
```

Mở `http://localhost:8000`. Chạy lại lệnh build khi chỉnh giao diện hoặc báo cáo.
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

Rồi trong trang, mở **Cài đặt** và bấm **Dùng cầu nối cổng 11435**.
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
trên Vercel, vào **Cài đặt và cách chạy**, bấm **Dán địa chỉ đường hầm** và dán dòng đó vào.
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

## Đọc kết quả thành tiếng

Sau khi chạy xong, có nút **Đọc kết quả**. Đây chính là phần "thêm lớp đọc thành
tiếng cho người già và người đọc kém" nêu trong hướng phát triển của bài báo.

| Giọng | Cần gì | Dữ liệu | Chất lượng |
|---|---|---|---|
| **Trình duyệt** (mặc định) | Không cần gì | Tùy dịch vụ giọng nói của máy | Tùy máy, nhiều máy không có giọng tiếng Việt |
| **Gemini Live** | Khóa API Gemini | Chữ gửi lên máy chủ Google | Giọng người Việt thật, 7 giọng để chọn |

Phần Gemini dùng **Live API qua WebSocket**, model `gemini-3.8-live`, giọng lấy từ thư viện giọng
tiếng Việt của Google (`vi-vn-csagent-4`, `vi-vn-assistant-8`, …). Đo thực tế: khoảng **3 giây**
cho một đoạn 7 giây. WebSocket không vướng CORS nên gọi được cả khi trang nằm trên Vercel.

Không dùng model `gemini-3.8-flash-tts` vì bản miễn phí **chỉ cho 10 lượt mỗi ngày**, không đủ để
demo. Live API không gặp giới hạn này trong lúc thử.

**Tốc độ đọc.** Các giọng Gemini mặc định nói khoảng 3,1 âm tiết mỗi giây, trong khi người Việt
nói chuyện bình thường khoảng 4,5. Trang có ô **Tốc độ đọc**, mặc định 1,35 lần, phát nhanh hơn
mà vẫn giữ nguyên cao độ giọng nên không bị méo tiếng. Chọn giọng trầm và nhẹ thì nên để 1,5.

**Khi demo trước hội đồng nên dùng giọng trình duyệt**, vì bài báo nói rõ dữ liệu không rời khỏi
đơn vị. Dùng giọng Gemini thì phải nói trước điều đó với người nghe.

Khóa API lưu trong trình duyệt của bạn. Gemini lỗi thì trang tự lùi về giọng trình duyệt.

## Khóa API để ở máy, khỏi nhập lại

Khi mở trực tiếp `demo/index.html` trên máy cá nhân, có thể chép `khoa.mau.js` thành
`khoa.js` trong thư mục `demo` rồi thêm khóa. Không đưa tệp này lên GitHub hoặc máy chủ.
Bản build và Vercel không bao gồm `khoa.js`. Muốn dùng Gemini, nhập khóa trong **Cài đặt**
trên trình duyệt cá nhân.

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

Trong khung hỏi đáp có nút **Hỏi bằng giọng nói**. Bấm, nói câu hỏi, trình duyệt chuyển thành chữ,
rồi câu đó đi qua đúng đường hỏi đáp có ràng buộc ở trên. Trả lời xong máy đọc lên luôn.

**Vì sao không dùng thẳng chế độ hội thoại của Gemini Live.** Chế độ đó để mô hình tự nghe và tự
trả lời, tức là bỏ qua tầng 2 và tầng 4, đúng cái mà bài báo chứng minh là nguy hiểm: mô hình tự
phán đoán thì sai chiều ở 91,3% số phiếu và trấn an sai ở 32%. Ở đây Gemini chỉ làm hai việc không
dính tới y khoa: nghe thành chữ là do trình duyệt làm, còn Gemini chỉ đọc câu đã được kiểm chứng.
Phần quyết định và kiểm tra vẫn chạy bằng luật và bằng mô hình tại máy.

Nhận giọng nói cần Chrome hoặc Edge và cần mạng. Lần đầu trình duyệt sẽ hỏi quyền dùng micro.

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

## File

| File | Nội dung |
|---|---|
| `index.html`, `demo.css`, `demo.js`, `cells.webp` | Giao diện và tương tác |
| `build.mjs`, `vercel.json` | Đóng gói demo kèm báo cáo thực nghiệm |
| `pipeline.js` | Bốn tầng, viết lại từ `src/classifier.py` và `src/prompt_builder.py` |
| `_chiso.js` | Bảng 22 chỉ số, sinh từ `data/reference_ranges.csv` |
