# Quyền riêng tư của HealthInfo V4.6

Bản này phục vụ trình diễn bằng dữ liệu giả lập. Không nhập hồ sơ, ảnh phiếu hay kết quả của người bệnh thật vào bản demo. Việc thay tên bằng mã vẫn có thể cho phép nhận diện qua thông tin khác. Các biện pháp bên dưới không chứng nhận tuân thủ pháp luật hoặc đủ điều kiện dùng trong khám chữa bệnh.

## Chọn đúng chế độ

**Đăng nhập** có hai lối vào. Chọn **Sổ cá nhân** để mở lịch sử trên trình duyệt. Chọn **Trạm Mini** để xem hướng dẫn rồi mở trạm tại `http://127.0.0.1:8174/`. Trang web không kiểm tra tự động xem trạm có chạy hay không. Liên kết mở trạm không chứa dữ liệu và không gửi mật khẩu từ biểu mẫu này sang biểu mẫu khác. Từ Mini, chọn **Sổ cá nhân** và xác nhận sẽ mở website trên Vercel. Máy chủ web có thể nhận IP và thông tin trình duyệt như khi truy cập trực tiếp.

- Trên trang web, **Kho trên máy** vẫn dùng chung một mật khẩu. Mã người duyệt chỉ là thông tin mô phỏng.
- **Phòng khám mini** là một gói tùy chọn, chạy bằng Node.js trên máy riêng. Trang web chỉ cung cấp tệp ZIP. Không đồng bộ tài khoản. BN có thể chủ động chuyển lịch sử bằng tệp .hix.

## Tài khoản cá nhân trên web và ứng dụng

- **Sức khỏe của tôi** dùng mã cá nhân và mật khẩu để mở lịch sử trong IndexedDB. Mã được băm làm khóa tra cứu, không dùng tên hay thông tin định danh. Ai đọc được bộ nhớ trình duyệt có thể biết số tài khoản và thử đối chiếu mã. Đây là tài khoản cục bộ, không xác minh danh tính ngoài đời.
- Kho cá nhân tách dữ liệu với kho hồ sơ, cùng nguồn web. Mã chạy trên nguồn này và thiết bị cần được tin cậy. Dữ liệu trong lúc mở kho có thể bị đọc. Ẩn trang, đăng xuất hoặc 5 phút không thao tác sẽ đóng phiên và xóa màn hình. Không dùng trên máy lạ.
- Tệp .hix chỉ chứa liên kết ngẫu nhiên, thời điểm xuất và các phiếu đã duyệt mô phỏng của một hồ sơ, gồm ngày, mã phiếu, mã xét nghiệm, giá trị, đơn vị và dữ liệu đối chiếu. Nhật ký, ghi chú, tên người duyệt và diễn giải AI bị loại bỏ. Bản web tạo mã liên kết khi xuất lần đầu. Trạm Mini tạo mã liên kết riêng khi cấp tài khoản BN và mã ngẫu nhiên cho từng phiếu khi liên kết. Tệp .hibak chứa bản sao lịch sử cá nhân để chuyển máy.
- Tệp dùng AES-GCM với khóa dẫn xuất bằng PBKDF2 như kho trên máy. Mật khẩu mở .hix được tạo khi xuất. Mật khẩu .hibak là mật khẩu cá nhân. Tệp không có chữ ký của phòng khám. Không dùng tệp làm chứng cứ xác nhận kết quả. Kiểm tra người nhận trước khi chuyển, gửi mật khẩu qua kênh riêng và kiểm soát thư mục tải xuống.
- Không có đồng bộ tự động giữa máy, trình duyệt, app hoặc trạm Mini. Thu hồi, xóa và chỉnh sửa không ảnh hưởng những bản đã tải, kể cả bản sao lưu hệ điều hành. Xóa dữ liệu trang có thể làm mất tài khoản và lịch sử trên máy.

## Dữ liệu trên bản web

| Thao tác | Xử lý và lưu giữ | Cách hạn chế rủi ro |
|---|---|---|
| Mở trang web | Nhà cung cấp lưu trữ có thể nhận IP, thời điểm, tên tệp và thông tin trình duyệt. Trang dùng bộ nhớ đệm cho giao diện, báo cáo tổng hợp và các gói giọng đọc. | Dùng gói tại máy trên thiết bị riêng, không đặt dữ liệu trong URL. Không phục vụ thư mục chứa mã nguồn hoặc dữ liệu thật. |
| Dán phiếu, so sánh, đối chiếu | Xử lý trong trình duyệt. Bộ lọc thử nhận diện một số dòng có thông tin định danh, có thể bỏ sót hoặc nhận nhầm. | Chỉ dùng dữ liệu giả lập. Kiểm tra lại các dòng còn lại. Dùng **Xóa hết** để xóa phiếu và cấu hình trên màn hình nhập. |
| Quét ảnh | Thư viện OCR và dữ liệu ngôn ngữ tải cùng nguồn. Ảnh được đọc trên thiết bị. Không lưu ảnh và bản chữ thô vào kho, không hiển thị lại ảnh. | Chỉ dùng ảnh giả lập. Kiểm tra với bản gốc. Xóa tệp nguồn và bộ nhớ tạm của hệ điều hành theo quy định của đơn vị. |
| Giọng đọc | Piper ghép đoạn ghi âm tại máy. Đọc toàn văn chỉ chọn giọng mà trình duyệt báo là cục bộ. Không dùng micro hoặc Gemini. | Dùng tai nghe, tránh phát ở nơi đông người. Kiểm tra cấu hình ngôn ngữ, tiện ích mở rộng và đồng bộ hệ điều hành. |
| Thử AI | Mặc định tắt. Chỉ gửi phiếu và câu hỏi có sẵn đến hai cổng Ollama cho phép trên máy này. Tên mô hình và yêu cầu có thể có trong nhật ký máy chủ cục bộ. | Chỉ sử dụng mô hình cục bộ đã kiểm tra. Tắt đám mây Ollama. Không mở đường hầm hay cho phép tùy ý nguồn gọi. |
| Phiên thử | Nội dung tạm thời, không đồng bộ. Có thể còn trong bộ nhớ trình duyệt khi thẻ mở. | Bấm **Kết thúc phiên** trên từng thẻ. Sau 5 phút không hoạt động ứng dụng cố gắng khóa và tải lại. Hệ điều hành có thể tạm dừng bộ đếm. Khóa máy khi rời bàn. |
| Kho có mật khẩu | Mã hồ sơ, ngày, số đo, nguồn tham chiếu, lời giải thích và lịch sử duyệt được mã hóa trong IndexedDB. Nguồn tham chiếu có thể chứa mã cơ sở, tuổi, giới. Không có sao lưu tự động. | Dùng mật khẩu riêng. Ẩn thẻ khóa kho đang mở và xóa phiếu đang soạn. Chọn bánh răng của hồ sơ để xóa toàn bộ lịch sử của mã đó. Kết thúc phiên không xóa dữ liệu đã lưu. |
| In hoặc tải FHIR | Có bước xác nhận. Bản xuất lược mã hồ sơ, ngày xét nghiệm, ghi chú và người duyệt. Kết quả vẫn có thể nhạy cảm. | Bảo vệ cả tệp, máy in, hàng đợi, bản sao lưu và thư mục tải xuống. Xóa kho không xóa các bản sao. |

Dữ liệu mã hóa có thể bị đọc trong phiên đang mở hoặc bởi mã độc trên máy. Mật khẩu bị mất không thể phục hồi. Không cam kết xóa vật lý khỏi bộ nhớ, bản sao lưu thiết bị hay dữ liệu đã được các phiên bản trước gửi đi. Nếu từng nhập khóa API trên thiết bị dùng chung, hãy thu hồi khóa tại nhà cung cấp. Đóng các thẻ cũ và kiểm tra nhãn **V4.3** trước khi thử.

## Dữ liệu trên trạm Mini

Dịch vụ chỉ nghe trên 127.0.0.1. Mỗi phiên sử dụng một tài khoản. QTV cấp hoặc khóa tài khoản và kiểm tra nhật ký. Tên hiển thị và tên cơ sở giả lập trong hồ sơ QTV là tùy chọn, chỉ trả về cho QTV. Đổi mật khẩu yêu cầu xác thực lại, mã hóa lại kho và khóa phiên. Người nhập xem các phiếu do mình tạo. Người duyệt chỉ nhận các phiếu được giao. Dịch vụ kiểm tra quyền theo tài khoản và mã phiếu trong từng yêu cầu. Không dùng AI, giọng đọc, ảnh, FHIR hay đường hầm trong trạm. Đăng xuất khi đổi người và dừng dịch vụ sau khi dùng.

BN chỉ xem và tải lịch sử đã duyệt gắn với chính tài khoản đó. QTV, NV và BS xác nhận đối chiếu giả lập khi cấp tài khoản, liên kết và duyệt phiếu. Mã nhận phiếu khác mã kích hoạt. Trạm lưu bản băm của mã, giới hạn hiệu lực trong 10 phút và hủy mã khi dùng, thay mã, hủy hoặc khóa tài khoản. Thu hồi liên kết ngăn xem lại tại trạm. Tệp .hix đã tải không tự thay đổi. Cần kiểm soát bản sao, mật khẩu tệp và máy dùng chung.

Tài khoản, các chỉ số, tình trạng xử lý, thông tin đồng ý mô phỏng và nhật ký ở cùng một kho mã hóa trên thiết bị. Nhật ký gồm thời điểm, mã tài khoản, hành động và mã liên quan. Các mã vẫn có thể nhạy cảm. Khi rút đồng ý, gỡ số đo trong kho hiện hành, giữ thông tin sự kiện. Không có xóa vật lý được kiểm chứng, đối soát độc lập hoặc bằng chứng chính chủ đã đồng ý. QTV nắm mật khẩu mở kho. Bảo vệ quyền hệ điều hành, thiết bị và mật khẩu này. Phạm vi kỹ thuật được mô tả trong README.md của gói Mini.

## Trước khi xem xét triển khai tại phòng khám

Cơ sở cần đánh giá riêng theo mục đích, loại dữ liệu, hạ tầng và vai trò từng bên. Các hạng mục sau cần được người phụ trách bảo vệ dữ liệu, pháp chế và chuyên môn của cơ sở xác nhận.

1. Lập danh sách dữ liệu, mục đích, căn cứ xử lý, bên tiếp nhận, nơi lưu, thời hạn, quy trình thực hiện quyền của chủ thể và địa chỉ tiếp nhận yêu cầu. Thiết kế thông báo và cơ chế ghi nhận, kiểm chứng, rút lại sự đồng ý nếu áp dụng. Xác định và ghi nhận ngoại lệ luật định nếu có. Nút thử AI, xác nhận tham chiếu và duyệt mô phỏng không phải sự đồng ý của người bệnh.
2. Thiết lập tài khoản riêng, xác thực đủ mạnh, phân quyền tối thiểu theo nhiệm vụ, kiểm soát truy cập từng hồ sơ, nhật ký kiểm tra được và quản lý vòng đời khóa. Bản Mini mô phỏng một phần trên một trạm. Vẫn cần quản lý danh tính, xác thực đa yếu tố, kiểm soát độc lập và quy trình thu hồi quyền ở cấp cơ sở.
3. Rà soát nghĩa vụ đánh giá tác động xử lý và chuyển dữ liệu xuyên biên giới nếu áp dụng, kể cả bên cung cấp hạ tầng, hỗ trợ kỹ thuật, nhật ký và sao lưu. Không kết luận vị trí xử lý chỉ dựa vào tên miền hoặc giao diện.
4. Lập kế hoạch ứng phó, ghi nhận và thông báo vi phạm theo quy định áp dụng. Kiểm thử độc lập, diễn tập khôi phục và đánh giá lại khi thay đổi hệ thống.
5. Áp dụng chế độ lưu giữ và tiếp cận hồ sơ y tế phù hợp. Không dùng thao tác xóa của bản minh họa thay cho quy trình lưu trữ hồ sơ bệnh án. Thẩm định quy tắc xét nghiệm và quy trình sử dụng với người có thẩm quyền.

## Văn bản dùng để đối chiếu

- [Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15](https://vanban.chinhphu.vn/?classid=1&docid=214590&orggroupid=1&pageid=27160), đặc biệt các điều 19–21 và 26. [Chính phủ giải thích quy định riêng về thông tin sức khỏe](https://xaydungchinhsach.chinhphu.vn/quy-dinh-bao-ve-du-lieu-ca-nhan-doi-voi-thong-tin-suc-khoe-va-trong-hoat-dong-kinh-doanh-bao-hiem-119250725170233556.htm).
- [Nghị định 356/2025/NĐ-CP](https://vanban.chinhphu.vn/?classid=1&docid=216387&pageid=27160), Điều 4 về dữ liệu cá nhân nhạy cảm.
- [Luật Khám bệnh, chữa bệnh, văn bản hợp nhất 26/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/26-vbhn-vpqh.pdf), Điều 10 và Điều 69 về bí mật riêng tư và hồ sơ bệnh án.

Phạm vi trên là hướng dẫn kỹ thuật và danh sách cần rà soát cho bản thử nghiệm. Cần kiểm tra lại văn bản áp dụng tại thời điểm triển khai cụ thể.
