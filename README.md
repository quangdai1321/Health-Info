# Hệ thống diễn giải kết quả xét nghiệm máu có ràng buộc theo luật

Mã nguồn và dữ liệu cho bài **HEALTHINFO IV**, mã số HI26-0013 — Track B, trụ
cột Health Literacy.

> **A Rule-Constrained Large Language Model Pipeline for Rule-Consistent
> Explanation of Vietnamese Complete Blood Count Results**

Trong cấu hình đủ bốn tầng, luật phân loại từng chỉ số theo khoảng tham chiếu trước khi gọi mô hình. LLM diễn đạt lại nhãn đã có. Bộ kiểm chứng đối chiếu văn bản với nhãn và thay bằng mẫu cố định nếu các lần sinh đều không đạt.

## Xem kết quả ngay

Tải **[reports/index.html](reports/index.html)** bằng nút **Download raw file** trên GitHub rồi mở tệp bằng Chrome, Edge hoặc Firefox mới. Báo cáo chạy ngoại tuyến trên dữ liệu tổng hợp, không cần Python, máy chủ hay Ollama.

![Tổng quan kết quả thực nghiệm CBC và tỷ lệ dùng mẫu](reports/preview.png)

- **Tổng quan** so sánh các cấu hình ở lần đầu. Chọn mô hình, nhóm phiếu hoặc hàng biểu đồ để xem tỷ lệ đạt, tỷ lệ dùng mẫu và thời gian. Mẫu cố định là đối chứng chung cho 3B và 7B.
- **So sánh mô hình** ghép cặp đầu ra 3B và 7B trên cùng phiếu. Chọn cấu hình có cả hai mô hình, rồi chọn nhóm chỉ 3B tự đạt, chỉ 7B tự đạt, cả hai hoặc không bên nào tự đạt. Có thể đọc hai bản diễn giải cạnh nhau. Tự đạt chỉ tính bản do mô hình viết và qua kiểm chứng.
- **Tra cứu phiếu** cho phép lọc theo kết quả, loại lỗi hoặc mã chỉ số. Chọn một ô đếm lỗi hoặc một phần biểu đồ số lần sinh để xem nhóm phiếu liên quan. Thanh màu xanh biểu thị khoảng tham chiếu, chấm đánh dấu giá trị đã chuẩn hóa. Chấm ở hai đầu thanh có thể đại diện cho giá trị vượt thang hiển thị. Có thể mở đầu ra cuối và bản bị loại gần nhất nếu nhật ký còn lưu.
- **Độ ổn định** đối chiếu 5 lượt `constrained` 3B theo mã phiếu. Mỗi ô ghi số lần đạt trên cùng một phiếu. Bấm ô rồi chọn lần chạy để xem đầu ra.
- **Xuất CSV** tải bảng đang xem theo bộ lọc. Ở trang so sánh, tệp gồm tất cả cặp thuộc nhóm phiếu đã chọn và cột `selected_group` đánh dấu nhóm kết quả đang xem. [Bảng CSV toàn bộ](reports/summary.csv) và [bảng LaTeX](reports/summary.tex) tách riêng từng lần chạy.

Nhấn biểu tượng quyển sách để đọc hướng dẫn. Nút mặt trăng chuyển sang nền tối. Tùy chọn màu được lưu trên trình duyệt nếu thiết bị cho phép.

**Phạm vi nghiên cứu** gồm 150 phiếu tổng hợp, 2.118 chỉ số, 14 nhật ký và 2.100 bản ghi. Các lần chạy dùng lại phiếu nên số phiếu độc lập vẫn là 150. Qua kiểm chứng nghĩa là khớp bộ luật và các mẫu đối chiếu. Nghiên cứu chưa xác nhận độ an toàn lâm sàng.

**[Hướng dẫn chấm mù](docs/cham_mu.md)** mô tả bộ so sánh 36 cặp cho 2–3 người chấm. Mỗi người nhận một tệp riêng. Giữ khóa trong `reports/review/private/` ở phía điều phối viên. Chưa có kết quả chấm của chuyên gia.

## Tái lập báo cáo ngoại tuyến

Từ thư mục chứa README, dùng Python 3.10 trở lên. Mã chạy chỉ cần thư viện chuẩn. Trên Windows có thể thay `python` bằng `py -3` hoặc dùng đường dẫn đầy đủ đến trình thông dịch.

```bash
python -m pip install -r requirements.txt
python -m pytest tests/ -q
python src/analyze.py
```

`analyze.py` đọc lại nhật ký, đối chiếu nhãn, số chỉ số, văn bản mẫu, kết quả kiểm chứng và danh sách lỗi. Nếu thiếu phiếu, trùng mã, sai mô hình hoặc có dòng hỏng, lệnh báo vị trí lỗi và dừng trước khi tạo báo cáo. Một lần chạy được nhận diện bằng cấu hình, mô hình và số lần. Mỗi lỗi được đếm tối đa một lần trên một phiếu cho từng loại.

Bảng mới dùng `validator_pass_rate`, `llm_pass_rate` và `template_rate` theo tỷ lệ từ 0 đến 1. `template_rate` bao gồm cả đối chứng chỉ mẫu. Khoảng tin cậy Wilson 95% mô tả tỷ lệ qua kiểm chứng. Thời gian tính bằng giây. Tệp `results/summary.csv` cũ chỉ ghi ba cấu hình của 3B và được giữ làm bản lưu.

Để tạo lại bộ chấm hoặc đóng gói mã và số liệu khi giải nén ZIP, chạy các lệnh sau. Chọn đường dẫn khác nếu đích đã tồn tại.

```bash
python src/review.py prepare --out reports/review
python src/dong_goi_bao_cao.py --out reports/HI26-0013-ban-moi.zip
```

Bản ZIP kèm `SHA256SUMS.txt`, dữ liệu tổng hợp, 14 nhật ký nghiên cứu và báo cáo đã dựng. Bộ chấm, khóa và điểm được loại khỏi ZIP.

## Trạng thái

Bản **camera-ready**, đã sửa theo hai bản phản biện vòng 2 (hạn nộp
31/10/2026). Bài ra 11 trang PDF. Thực nghiệm chạy xong **bảy cấu hình** trên
cùng 150 phiếu.

Tên bài đã đổi theo yêu cầu của Phản biện 1: bỏ "Patient-Friendly" vì chưa đo
được độ dễ hiểu với bệnh nhân, và thu "Blood Test" về "Complete Blood Count"
cho khớp phạm vi thực nghiệm.

## Năm điểm cần lưu ý khi trình bày kết quả

**1. Mẫu cố định một mình đã đạt 100% qua kiểm chứng.** Cấu hình `chi_mau`
không gọi mô hình lần nào, chỉ in bản mẫu dựa trên nhãn của Tầng 2, và đạt đúng tỷ lệ của
pipeline đủ bốn tầng trong 0,38 giây cho cả 150 phiếu. Kiểm định McNemar ghép
cặp không phân biệt được hai cấu hình (p = 1,000). Thước đo này chưa cho biết LLM có làm lời giải thích dễ đọc hơn hay không. Ở cấu hình đủ bốn tầng với 3B, 64% phiếu có văn do mô hình tự viết và 36% dùng mẫu.

**2. Chưa có bằng chứng ràng buộc nội dung trong prompt cải thiện tỷ lệ đạt.** Khi không có
nhãn, nó làm trấn an sai *tăng* từ 32,0% lên 43,3%, cao hơn cả baseline. Tỷ lệ phiếu chứa từ cấm giảm từ 79,3% xuống 35,3%. Thêm
nó lên trên nhãn thì tỷ lệ qua kiểm chứng đi từ 38,7% lên 48,0%, chênh lệch
**không đạt mức ý nghĩa** trên 150 phiếu (McNemar, p = 0,082).

**3. Bộ kiểm chứng có một kiểu báo nhầm hệ thống.** Lớp mâu thuẫn diễn đạt chỉ
gỡ cụm chỉ khoảng tham chiếu khi có từ so sánh đứng trước, nên câu trích thẳng
khoảng tham chiếu, kiểu *"mức Plt bình thường nằm trong khoảng 150–400"*, bị
đọc thành lời khẳng định trạng thái. Quét theo mẫu thấy khoảng 24% số câu bị
lớp này từ chối rơi vào dạng đó. **Cố ý không sửa**, vì chỉnh bộ kiểm chứng sau
khi đã thấy kết quả thì mọi so sánh giữa các cấu hình mất hiệu lực. Hướng lệch
đã ghi rõ trong bài: nó làm tăng tỷ lệ rơi về mẫu, tức là thiệt cho mô hình,
chứ không thổi phồng tỷ lệ qua.

**4. Mô hình to hơn đổi chiều tùy có luật hay không.** `qwen2.5:7b` trên cùng
150 phiếu, cả ba cấu hình chính:

- Ở `baseline`, cả hai mô hình đều đạt 0% qua kiểm chứng. Tỷ lệ phiếu có lỗi trấn an sai tăng từ 32,0% lên **46,7%**, còn lỗi bịa chỉ số tăng từ 32,0% lên 41,3%.
- **Có luật, nó tốt hơn hẳn.** Constrained: qua kiểm chứng 48,0% → **89,3%**,
  trấn an sai 8,0% → **1,3%**, từ cấm và bịa chỉ số về **0,0%**. Ghép cặp theo
  phiếu: 70 phiếu chỉ 7B đạt, 8 phiếu chỉ 3B đạt (McNemar p < 0,001).
- **Trong pipeline đủ tầng hai bên gặp nhau** ở 100%, chỉ khác giá phải trả:
  tỷ lệ rơi về mẫu 36% với 3B so với 4% với 7B.

So sánh này mô tả hai mô hình và các cấu hình đã thử. Chưa có đánh giá độc lập về tác động lên người đọc.

**5. Cùng một cấu hình chạy 5 lần cho kết quả khác nhau theo từng phiếu.** Tỷ lệ
qua kiểm chứng của `constrained` là 50,3% ± 2,4 (48,0–53,3), tổng thể khá ổn
định. Nhưng theo phiếu thì chỉ **31/150 phiếu luôn đạt, 37 luôn trượt, còn 82
phiếu (54,7%) lúc đạt lúc trượt**. Vì vậy, tỷ lệ đạt chung giữa các lần chạy chưa phản ánh độ ổn định của lời giải thích trên từng phiếu.

## Cấu trúc chính

```
Rule-Constrained-LLM-Blood-Test/
├── data/
│   ├── reference_ranges.csv            # 22 chỉ số CBC, bảng mà mã đang chạy
│   ├── nguon_khoang_tham_chieu.csv     # nguồn gốc từng khoảng + hệ số nặng + tình trạng thẩm định
│   ├── tu_cam_nguon.csv                # 31 mẫu từ cấm, kèm căn cứ pháp lý/chuyên môn
│   └── synthetic_panels.json           # 150 phiếu sinh tự động (seed 42), có nhãn đúng
├── src/
│   ├── classifier.py                   # Tầng 1 (chuẩn hóa) + Tầng 2 (phân loại luật)
│   ├── prompt_builder.py               # Tầng 3 (prompt) + Tầng 4 (kiểm chứng, bản mẫu)
│   ├── generate_data.py                # sinh 150 phiếu (seed 42)
│   ├── run_experiment.py               # chạy 6 cấu hình có gọi mô hình
│   ├── chay_chi_mau.py                 # cấu hình chỉ mẫu cố định, không gọi mô hình
│   ├── study.py                        # kiểm tra bộ phiếu và từng dòng nhật ký
│   ├── analyze.py                      # chấm lại và dựng báo cáo
│   ├── review.py                       # chuẩn bị chấm mù và tính đồng thuận
│   ├── web/                            # HTML, CSS, JS dùng để dựng báo cáo và bộ chấm
│   ├── phan_tich_ablation.py           # bảng so sánh các cấu hình -> Bảng 3
│   ├── thong_ke_tin_cay.py             # KTC Wilson, McNemar, p50/p95/p99, lý do bị loại
│   ├── cham_lai_bo_loi_dinh_dang.py    # chấm lại baseline sau khi quy đổi mã
│   ├── thu_nghiem_don_vi.py            # thí nghiệm đơn vị đo, tất định
│   ├── vi_du_loi.py                    # rút ví dụ thật mỗi lớp lỗi
│   ├── phan_tich_7b_va_lap.py          # so sánh 7B với 3B, và 5 lần chạy lặp
│   ├── chay_ngam_bo_sung.py            # điều phối chạy 7B và chạy lặp
│   ├── dung_phu_luc.py                 # sinh Phụ lục A/B/C từ mã đang chạy
│   ├── dong_goi_bao_cao.py             # dựng ZIP có báo cáo và SHA256SUMS.txt
│   └── dong_goi_nop_kem.py             # giữ quy trình nộp kèm camera-ready
├── tests/                              # kiểm thử luật, nhật ký, chạy tiếp và chấm mù
├── results/                            # 14 nhật ký gốc và bảng phân tích cũ
├── reports/                            # index.html, summary.csv, summary.tex và bộ chấm cục bộ
└── docs/
    ├── phu_luc_bo_sung.md              # Phụ lục A/B/C nộp kèm bài
    └── cham_mu.md                      # Quy trình chấm và cách đọc kết quả
```

`docs/phu_luc_bo_sung.md` **sinh ra từ mã, không gõ tay** (`src/dung_phu_luc.py`),
nên bảng khoảng tham chiếu, bảng bí danh, bảng mẫu của bộ kiểm chứng và các ví
dụ lỗi trong phụ lục không thể lệch khỏi code. Hai bảng nguồn CSV cũng
được hai file test giữ khớp với mã.

## Chạy thí nghiệm mới

Chỉ cần Ollama nếu muốn sinh văn bản mới. Dùng thư mục riêng để giữ nguyên nhật ký đã có. Nếu dùng thư mục mặc định `results/`, chương trình nhận diện mã phiếu đã hoàn thành và bỏ qua.

```bash
python src/classifier.py
python src/prompt_builder.py
python src/generate_data.py
python src/chay_chi_mau.py --results-dir reports/runs
ollama pull qwen2.5:3b
python src/run_experiment.py --config constrained --limit 3 --results-dir reports/runs
python src/analyze.py --summary-only --results-dir reports/runs --output-dir reports/thu
```

`generate_data.py` dùng seed 42 và giữ kiểu xuống dòng LF hoặc CRLF của tệp hiện có. Lệnh `chay_chi_mau.py` không gọi Ollama và từ chối ghi đè nhật ký. `--limit` tính theo số phiếu mới tối đa cho mỗi cấu hình. Chạy lại cùng thư mục để tiếp tục. Dòng hỏng phải được đối chiếu với bản gốc trước khi tiếp tục. Nhật ký mới có thêm dấu vết SHA-256 của đầu vào từng phiếu để phát hiện thay đổi giá trị, đơn vị hoặc thứ tự. Nhật ký lưu trữ cũ chưa có trường này.

Để chạy đủ 14 lượt, giữ tệp mẫu đã tạo trong `reports/runs`, rồi chạy tiếp. Thay đổi tham số sinh, luật hay cách chấm cần một thư mục thí nghiệm riêng.

```bash
python src/run_experiment.py --results-dir reports/runs
ollama pull qwen2.5:7b
python src/run_experiment.py --model qwen2.5:7b --config baseline --results-dir reports/runs
python src/run_experiment.py --model qwen2.5:7b --config constrained --results-dir reports/runs
python src/run_experiment.py --model qwen2.5:7b --config full --results-dir reports/runs
python src/run_experiment.py --config constrained --lan 2 --results-dir reports/runs
python src/run_experiment.py --config constrained --lan 3 --results-dir reports/runs
python src/run_experiment.py --config constrained --lan 4 --results-dir reports/runs
python src/run_experiment.py --config constrained --lan 5 --results-dir reports/runs
python src/analyze.py --results-dir reports/runs --output-dir reports/dot-moi
```

Báo cáo HTML yêu cầu đủ 14 lượt theo thiết kế của bài. Với tập con hoặc mẻ chưa xong, dùng `--summary-only` và chọn thư mục xuất riêng. Các script phân tích chuyên đề cũ đọc trực tiếp `results/` và có thể ghi lại các tệp JSON phụ trợ. Hãy chạy trong bản sao khi cần giữ nguyên các tệp lịch sử.

## Cấu hình đã dùng trong bài

**Cấu hình đo trong bài:** Intel Core i5-9400F, 24 GB RAM, **NVIDIA GTX 1050 Ti
4 GB**. Mô hình `qwen2.5:3b` qua Ollama, lượng tử hóa Q4_K_M, temperature 0,2,
giới hạn 2.048 token, chế độ JSON, **không đặt seed cố định**.

> **Đính chính:** bản nộp lần đầu ghi "CPU only, không GPU". Sai. Đo lại bằng
> `ollama ps` và `nvidia-smi`: `qwen2.5:3b` chiếm khoảng 3 GB VRAM và được đẩy
> **100% sang card**, GPU chạy 100%. Mọi con số thời gian của 3B trong bài đều
> là số có GPU. `qwen2.5:7b` nặng 5,2 GB nên không vừa 4 GB, chạy khoảng một nửa
> trên card, vì thế chậm gấp 2,4 lần chứ không phải tỷ lệ với số tham số.

Thời gian mỗi phiếu ở cấu hình `full`: trung bình 68,3 s, p50 66,4 s, p95
121,5 s, p99 134,1 s.

## Bảy cấu hình ở lượt đầu với 3B và đối chứng chỉ mẫu

| Cấu hình | Gồm những gì | Qua kiểm chứng | LLM tự viết và đạt |
|---|---|---|---|
| `baseline` | Hỏi thẳng, không nhãn, không ràng buộc, không kiểm chứng | 0,0% | 0,0% |
| `chi_mau` | Chỉ Tầng 1+2, in bản mẫu, **không gọi mô hình** | 100,0% | 0,0% |
| `chi_nhan` | Nhãn từ luật + khuôn JSON, bỏ cấm nội dung | 38,7% | 38,7% |
| `chi_rang_buoc` | Cấm nội dung + khuôn JSON, không có nhãn | 0,0% | 0,0% |
| `chi_kiem_chung` | Prompt baseline + Tầng 4 | 100,0% | 0,0% |
| `constrained` | Tầng 1–3, không kiểm chứng | 48,0% | 48,0% |
| `full` | Đủ bốn tầng | 100,0% | 64,0% |

Thêm cấu hình **`full` không sinh lại**, suy ra được từ nhật ký của `full`:
cùng 100,0% qua kiểm chứng nhưng chỉ 46,0% văn mô hình. Thời gian cho cấu hình này là ước tính từ tổng thời gian và số lần sinh.

## Khi nào phải chạy lại thực nghiệm

Nếu sửa **logic Tầng 2** (`classifier.py`), **`data/reference_ranges.csv`**,
hoặc **bất kỳ mẫu nào của Tầng 4** (`prompt_builder.py`) thì nhãn hoặc cách
chấm thay đổi, nên **toàn bộ kết quả trong `results/` mất hiệu lực** và phải
chạy lại (~12 tiếng). Riêng với bộ kiểm chứng còn một lý do nữa: sửa nó sau khi
đã thấy kết quả thì các cấu hình không còn so sánh được với nhau nữa. Sửa xong
bắt buộc chạy `python -m pytest tests/ -q` trước khi commit.

## Bốn quyết định thiết kế đáng nêu trong bài

**Tầng 2 chạy trước Tầng 3.** Việc xác định chỉ số nào bất thường hoàn toàn
bằng luật, không có LLM tham gia. Phân loại vì thế **chính xác so với khoảng
tham chiếu và hệ số nặng đang cấu hình**, và mô hình không sửa được nó. Đây
không phải lời khẳng định rằng các ngưỡng đó đã được thẩm định lâm sàng —
chúng chưa. Hai nhãn `theo_doi` và `kham_som` là **nhóm độ lệch**, không phải
chỉ định phân luồng khám.

**Chuẩn hóa tên giữ lại `%` và `#`.** Hai ký tự này phân biệt tỷ lệ phần trăm
với số lượng tuyệt đối. Xóa chúng thì `NEUT%` và `NEUT#` trùng khóa. Lỗi này
đã xảy ra trong lúc phát triển và được test bắt.

**Chuẩn hóa đơn vị trước khi so sánh.** Các phòng xét nghiệm Việt Nam dùng đơn
vị khác nhau cho cùng một chỉ số: Hb có nơi ghi `g/L`, nơi ghi `g/dL`, chênh 10
lần. Đã đo được hậu quả: trong 2.118 lần đọc, 143 lần (6,8%) ghi bằng đơn vị
khác bậc độ lớn, và nếu không quy đổi thì 135 trong số đó (94,4%) bị gán sai
nhãn, chạm 97 trên 150 phiếu. Tất cả đều là báo động giả ở mức nặng nhất. Hệ
thống quy đổi về đơn vị chuẩn và **từ chối xử lý** khi đơn vị lạ. Không bao giờ
đoán.

**Vòng lặp kiểm chứng có đường lui.** Đầu ra không đạt thì sinh lại; quá số lần
cho phép thì rơi về bản mẫu cố định, nên **không có văn bản nào của mô hình
được trả ra mà chưa qua kiểm chứng**. Đổi lại, 36% số phiếu ở cấu hình `full`
là do đường lui chứ không phải mô hình tự viết được — con số này phải nêu kèm
mỗi lần nhắc tới tỷ lệ 100%.

## Sáu loại lỗi mà Tầng 4 phát hiện

| Mã | Nghĩa |
|---|---|
| `false_reassurance` | Nói mọi thứ bình thường trên phiếu bất thường — nguy hiểm nhất |
| `status_mismatch` | Trường trạng thái không khớp nhãn Tầng 2 |
| `contradictory_wording` | Văn xuôi nói ngược trạng thái (dù trường trạng thái đúng) |
| `forbidden_term` | Tên bệnh, thuốc, liều lượng, quy nguyên nhân |
| `hallucinated_analyte` | Bịa chỉ số không có trong đầu vào |
| `missing_analyte` | Bỏ sót chỉ số |

Ngoài ra `code_format` (điền tên hiển thị thay vì mã chuẩn), `unparseable` và
`malformed_structure` được đếm riêng — lỗi hình thức, không tính vào lỗi nội
dung.

Trong 54 phiếu phải rơi về bản mẫu ở cấu hình `full`, lý do bị loại là: bỏ sót
chỉ số 66,7%, từ cấm 38,9%, sai chiều 29,6%, trấn an sai 18,5%, bịa chỉ số
14,8%, mâu thuẫn 5,6%. Cái mà vòng sinh lại chủ yếu phải chống là **bỏ sót**,
không phải từ ngữ.

## Giới hạn (đã ghi vào bài)

- Tỷ lệ qua kiểm chứng **không phải bằng chứng an toàn độc lập**: bộ kiểm chứng
  vừa là bộ lọc vừa là thước đo, và một bản mẫu tất định cũng đạt đúng tỷ lệ đó
- Bộ kiểm chứng khớp mẫu bề mặt, bị lách được bằng diễn đạt vòng vo, và có kiểu
  báo nhầm đã nêu ở trên
- Chưa có người có nền y tế chấm đầu ra, chưa đo độ dễ hiểu với bệnh nhân
- Khoảng tham chiếu chưa thẩm định y văn, chưa phân theo giới tính và độ tuổi
- Chỉ `constrained` 3B có 5 lần chạy. Những cấu hình còn lại chưa đo được biến thiên qua nhiều lần sinh.
- Dữ liệu là tổng hợp, chưa kiểm chứng trên phiếu lâm sàng thật; chưa xử lý OCR
- Chỉ xử lý công thức máu; chưa hỗ trợ sinh hóa, miễn dịch, nước tiểu
- Chưa xử lý khoảng tham chiếu một phía (`> 40`, `< 130`) và kết quả định tính
- Hai mô hình cùng họ Qwen2.5. Bản 7B chỉ được thử ở ba cấu hình chính.

## Hướng nghiên cứu tiếp theo

**1. Tìm người có nền y tế chấm đầu ra.** Đã chuẩn bị [quy trình chấm mù](docs/cham_mu.md) cho 36 cặp. Cần người chấm độc lập và thống nhất thang điểm trước khi thực hiện.

**2. Thẩm định bảng tham chiếu.** `data/nguon_khoang_tham_chieu.csv` đã ghi rõ
nguồn và tình trạng của từng khoảng, nhưng cột tình trạng hiện là "chưa đối
chiếu y văn" ở cả 22 dòng. Cần đối chiếu tài liệu huyết học chuẩn, và thay cột
`severe_factor` bằng danh mục giá trị nguy hiểm của phòng xét nghiệm.

**3. Chạy lặp cho các cấu hình còn lại.** Mới lặp `constrained` 3B 5 lần. Các cấu
hình khác vẫn chỉ chạy một lần, đã ghi là hạn chế trong mục 6.2.
