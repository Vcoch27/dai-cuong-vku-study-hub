# Kế hoạch cải thiện trải nghiệm ôn Tư tưởng Hồ Chí Minh

Ưu tiên bảo vệ bài đang làm, giữ vị trí khi tra cứu và giảm số bước để tiếp tục học. Giữ đường dẫn hiện tại, dữ liệu học, màu xanh chủ đạo và cách chấm bài.

## Bản đã triển khai trong mã nguồn

- **Luyện tập** mở thẳng câu hỏi. Trả lời đủ số câu trong lượt để nhận đề xuất ôn sai. Nếu tới cuối danh sách khi còn câu trống, chọn “Làm tiếp”. Có thể nghỉ và mở lại trên cùng trình duyệt.
- **Lượt mới** cho chọn nhóm, số lượng, trộn câu, đảo phương án hoặc ôn nhanh. Tắt cả hai tùy chọn trộn để làm lại theo thứ tự gốc. Chọn “Về lượt dở” để khôi phục bài trước. “Bộ lọc” có lối vào ôn sai ngay cả khi chưa kết thúc lượt.
- **Lịch sử** tách kết quả lần đầu với từng vòng sửa sai. Dữ liệu lưu tại trình duyệt theo từng môn và nguồn. Dữ liệu cũ thiếu điểm lần đầu được giữ riêng. Không suy ngược điểm từ đáp án gần nhất.
- **Chưa chắc** đánh dấu câu cần xem lại. Các câu từng sai hoặc chưa chắc được gợi ý khi đến hạn, thử nghiệm các khoảng 1, 3, 7 ngày. Lịch ôn chỉ chạy trong ứng dụng.

[Trắc nghiệm trên điện thoại](images/hcm-mobile-practice.png) · [Đề xuất sửa sai](images/hcm-repair-prompt.png) · [Lịch sử](images/hcm-practice-history.png) · [Thiết lập lượt mới](images/hcm-new-round.png)

### Kiểm chứng trên bản cục bộ

| Kiểm tra | Kết quả |
|---|---|
| Chrome, chương 1 có 30 câu | Lần đầu đúng 22. Ôn lại 8 → 3 → 1 → 0 câu sai, tải lại giữa các vòng. Lịch sử hiện 22/30, 5/8, 2/3 và 1/1. Lượt trộn mới về 0/30 |
| Kiểm thử tự động | Kiểm tra thêm thứ tự và tập mã câu, câu bỏ trống, chuyển nguồn, ôn nhanh và quay lại, dữ liệu cũ, một câu sai lặp lại, ôn đến hạn, đọc và thi |
| Giao diện mô phỏng | Không tràn ngang thẻ câu hỏi ở 360, 390, 720, 721, 1024 và 1366 px. Ở 390 × 844, câu đầu của slide bắt đầu khoảng 281 px và ngân hàng khoảng 297 px |
| Giới hạn | Đã thử hủy làm lại đề và giả lập hết giờ. Chưa kiểm tra trên điện thoại thật hay thử nghiệm với nhóm sinh viên. Chưa phát hành lên Vercel |

## Những gì đã kiểm tra trên phiên bản ban đầu

Thử [Ôn theo slide](https://dai-cuong-study-hub.vercel.app/?course=hcm) và [Ngân hàng câu hỏi](https://dai-cuong-study-hub.vercel.app/?course=hcm&track=bank) trên Chrome trong phiên riêng. Đã thử luyện, lọc, lưu, đọc, tìm kiếm, làm lại đề, hủy nộp và nộp sớm. Chưa chờ hết 15 phút hoặc thử trên điện thoại thật. Các số dưới đây là vị trí đo trên trình duyệt ở kích thước mô phỏng, chưa phải kết quả nghiên cứu với sinh viên.

| Màn hình | Quan sát | Hệ quả |
|---|---|---|
| 390 × 844, ôn theo slide | Câu 1 bắt đầu ở 656 px. Đáp án A ở 729 px, D ở 949 px. Sau khi chọn sai A, nút tiếp theo ở 1.335 px | Chỉ đọc trọn một đáp án khi mới vào. Phải cuộn để xem kết quả và đi tiếp |
| Cùng màn hình, câu 2 | Câu hỏi ở 157 px sau khi bấm tiếp | Luồng chuyển câu đã khá gọn. Có thể lấy làm mẫu cho lần mở đầu |
| 390 × 844, ngân hàng | Câu đầu ở 917 px, sau thống kê nguồn và bộ lọc loại câu | Hết màn hình đầu vẫn chưa thấy câu hỏi |
| 1366 × 768 | Cột đối chiếu rộng khoảng 340 px chỉ có lời nhắc trước khi trả lời. Nút tiếp nằm dưới màn hình | Thiếu chỗ cho hành động thường dùng dù còn nhiều khoảng trống |
| Đọc học liệu trên máy tính | Chọn chương 3 đưa về làm câu hỏi. Mã xử lý tìm kiếm cũng đặt lại chế độ | Người học phải mở lại phần đọc |

[Ảnh điện thoại](images/hcm-mobile-before.png) · [Ảnh máy tính](images/hcm-desktop-before.png)

## Đánh giá luồng thao tác

| Mã | Thao tác đã thử | Phản hồi hiện tại | Ảnh hưởng |
|---|---|---|---|
| A | Chọn một đáp án thi → Danh sách đề → Làm lại | Lượt thi từ 1/30 về 0/30 ngay, đồng hồ về 15 phút. Nộp bài có xác nhận nhưng làm lại thì không | Có thể mất toàn bộ đáp án của lượt đang thi chỉ vì một lần bấm |
| B | Tại câu 12 → Lưu → Đã lưu → Tất cả | Trở về câu 1/330 dù câu 12 vẫn được lưu | Phải tự nhớ số câu và tìm lại vị trí |
| C | Mở một mục học liệu → phóng to slide → Esc | Số mục mở từ 1 về 0, tiêu điểm rơi về thân trang. Tải lại lúc đang đọc cũng đưa về làm câu hỏi | Tra cứu xong phải mở lại mục vừa đọc |
| D | Gõ từng ký tự trong ô tìm trên màn hình 390 × 844 | Mép trên ô tìm từ 171 px lên −12 px khi có kết quả rồi về 171 px khi hết kết quả. Với chuỗi “hồ chí”, có lúc lên −328 px | Mất dấu nội dung đang gõ. Cần kiểm tra thêm với bộ gõ tiếng Việt trên điện thoại thật |
| E | Trả lời sai → Làm sai → Luyện lại câu sai → sửa đúng câu cuối | Bước “Làm sai” hiện đáp án cũ và khóa cả 4 lựa chọn. Sau khi luyện đúng 1/1, nút Tiếp bị vô hiệu hóa | Khó phân biệt xem lại với làm lại, thiếu lối trở về bài chính |
| F | Mở Đã lưu khi chưa lưu gì | Chỉ hiện “Không có câu hỏi phù hợp. Hãy đổi từ khóa hoặc bộ lọc.” | Không biết chưa lưu câu nào hay bộ lọc đang che kết quả |

**Độ mượt.** Trong 20 lần chuyển câu liên tiếp trên Chrome, phần xử lý đồng bộ của mỗi lần bấm mất 4,8–7,0 ms. Cả 20 lần đều thay nội dung gốc của ứng dụng. Nhấn Enter ở nút lưu cũng làm mất tiêu điểm. Phép đo chưa bao gồm thời gian vẽ khung hình hay độ trễ trên máy yếu. Bằng chứng rõ nhất hiện tại là vị trí và tiêu điểm thay đổi ngoài ý muốn. Chưa đủ dữ liệu để kết luận nguyên nhân là tốc độ máy hay mạng.

**Quy tắc chung đề xuất**

- Ghi nhớ riêng vị trí luyện và đọc theo môn, nguồn, chương. Lưu mã câu hoặc mã mục đọc thay vì chỉ nhớ số thứ tự trong danh sách đã lọc. Tách lượt thi khỏi cả hai.
- Khi mở tìm kiếm, câu sai hoặc câu đã lưu, ghi lại điểm quay về. Đóng phần tra cứu thì khôi phục đúng câu, phạm vi, vị trí cuộn và tiêu điểm. Chỉ đổi điểm học chính khi chọn “Học tiếp từ đây”.
- Chỉ cuộn đến câu mới khi người học chủ động điều hướng. Khi lưu câu, gõ tìm, mở hoặc đóng slide, giữ nguyên vị trí. Khi chọn đáp án, báo kết quả ngay và giữ lời giải cho đến khi người học bấm tiếp.
- Hành động bắt đầu lại phải nêu rõ phạm vi ảnh hưởng. Giữ lịch sử tiến độ khi luyện lại. Đồng hồ thi tiếp tục chạy khi rời đề hoặc đang xác nhận, hiển thị thời gian còn lại trên thẻ đề đang làm.

## Cấu trúc đề xuất

Tách ba quyết định của người học theo thứ tự môn và nguồn, việc muốn làm, phạm vi nội dung. Giữ trang vào thẳng câu đang học, tránh thêm bước chọn trên trang chào.

~~~text
Tư tưởng Hồ Chí Minh ▾             0/330 đã làm
Nguồn học · Slide bài giảng ▾

Luyện tập         Đọc học liệu         Thi thử
Tất cả chương ▾   Bộ lọc (0)           Tìm kiếm
──────────────────────────────────────────────
Câu 1/330 · Chương 1                     ☆ Lưu
Tư tưởng Hồ Chí Minh được xác định là hệ
thống quan điểm về lĩnh vực nào?

A   Quy luật chung của cách mạng xã hội
B   Các sự kiện trong lịch sử hoạt động cách mạng
C   Những vấn đề cơ bản của cách mạng Việt Nam
D   Các chính sách quản lý nhà nước Việt Nam

    [Sau khi chọn] Kết quả, giải thích, xem slide
──────────────────────────────────────────────
Trước            Danh sách câu           Tiếp →
~~~

- **Điện thoại** — Cố định hàng điều hướng cuối khi luyện, chừa khoảng đệm để không che đáp án hoặc lời giải. Ẩn hàng này khi bàn phím tìm kiếm mở. Danh sách câu mở theo yêu cầu và đánh dấu câu hiện tại. Khi đóng, trả tiêu điểm về nút mở.
- **Máy tính** — Giữ mục lục chương bên trái. Giới hạn dòng đọc ở giữa khoảng 720–800 px. Chỉ mở cột tài liệu khi người học chọn “Xem slide”. Giữ vị trí câu đang đọc khi đóng hoặc mở.
- **Đọc học liệu** — Dùng chung bộ chọn chương. Tìm trong tiêu đề và nội dung tài liệu. Bỏ bộ lọc câu sai và nút làm lại ở chế độ này. Cho phép chuyển sang “Luyện chương này” một cách chủ động.
- **Thi thử** — Hiện phạm vi từng đề, 30 câu và 15 phút ngay trên thẻ đề. Khi thi, dành chỗ cho thời gian, số câu đã chọn, danh sách câu và nộp bài. Giữ xác nhận nộp, không cho xem đáp án trước khi nộp.
- **Ngân hàng** — Thay chương bằng tập/nhóm, dùng “Đọc câu gốc” và chỉ hiện các chế độ nguồn này hỗ trợ. Thu thống kê 291 mục gốc vào “Thông tin nguồn”. Ghi rõ “147 mục” khi duyệt và “0/141 câu trắc nghiệm đã làm” khi tính tiến độ. Giữ quyền truy cập 4 mục cần đối chiếu và 2 câu tự luận.

## Bảng kế hoạch triển khai

P0 xử lý nguy cơ mất bài và gián đoạn phiên học. P1 rút ngắn đường đi và làm rõ kết quả. P2 hoàn thiện chi tiết sau khi đo lại. Bảng dưới mô tả mục tiêu thiết kế. Kết quả kiểm chứng nằm ở đầu tài liệu.

| Ưu tiên | Thay đổi trong mã | Tiêu chí nghiệm thu đề xuất |
|---|---|---|
| P0.1 · A · Bảo vệ đề | Trong renderExam() và bind(), đặt “Tiếp tục” làm nút chính. Đưa “Làm lại đề” vào menu phụ, xác nhận số câu sẽ mất và thời gian còn lại. Tách thao tác mở đề khỏi tạo lượt mới | Hủy, Esc hoặc bấm Tiếp tục giữ nguyên đáp án, câu hiện tại và thời điểm bắt đầu. Chỉ tạo lượt mới sau xác nhận. Nếu hết giờ khi hộp thoại mở, nộp lượt cũ đúng một lần |
| P0.2 · B, C · Giữ vị trí | Trong dist/app.js, tách trạng thái đọc, luyện, bộ lọc và điểm quay về. Cập nhật save(), khởi tạo trạng thái và điều hướng. Đọc được dữ liệu lưu cũ | Câu 12 → Đã lưu → Tất cả vẫn ở câu 12. Đóng slide trả về đúng nút và mục đang mở. Tải lại khi đọc giữ đúng mục. Không ghi đè tiến độ nguồn khác |
| P0.3 · D · Tìm kiếm ổn định | Giữ nguyên phần tử nhập trong bind(), cập nhật riêng kết quả. Không gọi cuộn đến câu khi gõ. Chờ kết thúc ghép dấu tiếng Việt. Trong chế độ đọc, tìm trong học liệu | Khi gõ, xóa, dán hoặc sửa giữa chuỗi, ô tìm vẫn trong màn hình và con trỏ đúng chỗ. Chọn kết quả mới chuyển vị trí. Hủy tìm trở lại câu ban đầu |
| P0.4 · Điều hướng chương | Trong dist/style.css, bổ sung bộ chọn chương tại ≤720 px thay cho danh sách đang bị ẩn. Dùng lại cách chọn tập trên di động. Trong dist/app.js, sửa bind() cho chương và cập nhật renderReader() | Chọn chương 3 trong tối đa 2 thao tác. Khi đang đọc vẫn thấy học liệu chương 3. Xóa tìm kiếm vẫn giữ chương. Khi thi không hiện tìm kiếm luyện tập |
| P0.5 · Màn hình đầu | Rút gọn render(), renderQuiz() và renderBankSummary(). Bỏ tiêu đề, mô tả và thẻ nguồn trùng lặp. Đưa công cụ làm lại nhóm vào menu “Lượt luyện”. Gom lọc sai, đã lưu, loại câu vào “Bộ lọc” | Ở 390 × 844, câu đầu cả hai nguồn bắt đầu trong 300 px đầu. Câu mẫu theo slide hiển thị đủ A–D. Bộ lọc đang dùng có tên và nút xóa. Không tự cuộn qua các điều khiển khi tải |
| P0.6 · Chuyển câu | Tách điều hướng khỏi phần giải thích. Ưu tiên phản hồi ngay dưới đáp án. Thu lưới số câu và cột đối chiếu khi chưa dùng | Thấy nút Tiếp trước và sau khi trả lời. Đọc được hết lời giải kể cả câu dài. Mở slide rồi đóng vẫn ở cùng câu. Không tự chuyển câu |
| P0.7 · E · Ôn sai | Chủ động đề xuất vòng sửa sai dưới lời giải cuối. “Xem câu sai” trong bộ lọc chỉ để tra cứu. Xem bảng nâng cấp trải nghiệm học bên dưới | Một lần bấm để vào vòng sửa sai. Lặp đến khi hết sai hoặc người học chủ động nghỉ. Luôn giữ lời giải và kết quả lần đầu |
| P1.2 · F · Không có kết quả | Phân biệt chưa lưu, chưa có câu sai, không khớp từ khóa, bộ lọc chồng nhau. Thêm “Bỏ lọc” hoặc “Về bài đang học”. Cho hoàn tác khi bỏ lưu câu cuối | Không cần tải lại trang. Xóa bộ lọc giữ nguồn và chương. Hoàn tác khôi phục đúng câu |
| P1.3 · Phản hồi | Cập nhật riêng nút lưu, đáp án, tiến độ và mục trong lưới thay vì dựng lại toàn trang. Giữ tiêu điểm bàn phím, đo lại độ trễ tương tác đến khung hình kế tiếp | Lưu bằng Enter vẫn ở nút lưu. Chuyển 20 câu không nhảy sai vị trí. Đo ít nhất 30 lần cho mỗi thao tác lưu, chọn đáp án, chuyển câu trên thiết bị mục tiêu, đặt mục tiêu phân vị 75 ≤200 ms |
| P2 | Chuẩn hóa kích thước nút, khoảng cách, trạng thái chọn và tiêu điểm bàn phím. Tái sử dụng màu và kiểu thẻ đáp án hiện có | Vùng chạm chính tối thiểu 44 × 44 px theo mục tiêu thiết kế. Có chữ báo đúng/sai. Tab, Enter, Esc và phím mũi tên hoạt động đúng ngữ cảnh |

## Bảng nâng cấp trải nghiệm học bằng trắc nghiệm

Áp dụng cho các môn đại cương trong chế độ luyện tập. Giữ quy định riêng của thi thử. Người mới vào thẳng câu hỏi, thử trả lời, đọc giải thích và mở đúng trang slide nếu cần. Người quay lại tiếp tục đúng câu đang dở. Không thêm màn hình thiết lập bắt buộc.

**Điểm vướng trong ảnh.** “30/30 đã làm · Lượt này 22/30” có nghĩa là còn 8 câu chưa trả lời trong lượt hiện tại. Không thể suy ra số sai của lượt này từ các ô đỏ vì màu đang lấy theo kết quả gần nhất. Trong phiên kiểm tra riêng, sau 30 câu và 21 câu sai, bấm luyện lại cho ra “21/21 đã làm · Lượt này 0/21”. Bấm lần nữa vẫn thấy cùng bộ đếm. Khi về Tất cả, trang hiện “30/30 đã làm · Lượt này 9/30”. Nút đã mở đáp án để chọn lại, nhưng giao diện khó phân biệt bắt đầu, tiếp tục và đặt lại. Chưa xác nhận lỗi mất sự kiện bấm.

| Mã | Nhu cầu | Trải nghiệm đề xuất | Điều kiện kiểm tra |
|---|---|---|---|
| H1 · P0 | Học ngay, biết mình đang ở đâu | Trên thẻ chỉ hiện “Chương 1 · Đã trả lời 22/30” và “Tiếp tục 8 câu còn lại”. Đưa số từng làm vào mục Tiến độ | Ô chưa trả lời trong lượt này có màu trung tính. Nhảy tới câu 30 vẫn tìm được câu bỏ qua đầu tiên. Không phải dò lưới |
| H2 · P0 | Hiểu sau mỗi lần chọn | Giữ ngay dưới đáp án phần đúng/sai, lý do và liên kết đến đúng slide như ảnh. Khi có dữ liệu, giải thích ngắn vì sao lựa chọn vừa chọn dễ nhầm | Không tự chuyển câu. Đóng slide về đúng lời giải. Không tự tạo lý do khi học liệu thiếu căn cứ |
| H3 · P0 | Hết lượt biết làm gì tiếp | Khi trả lời đủ, hiện tổng kết ngay dưới lời giải và thay nút Tiếp bằng “Ôn lại 8 câu sai”. “Xem kết quả” và “Nghỉ tại đây” là thao tác phụ | Tự hiện dù câu trả lời cuối nằm ở giữa danh sách. Không cần cuộn lên tìm bộ lọc hoặc đóng hộp thoại để đọc lời giải |
| H4 · P0 | Lặp đến hết sai | Một lần bấm mở “Sửa sai · Vòng 1 · 0/8”, đưa thẳng tới câu đầu chưa lộ đáp án. Kết thúc mỗi vòng chỉ mời làm lại các câu vẫn sai trong vòng vừa xong | Ví dụ 8 → 3 → 1 → 0. Không lẫn câu ngoài lượt. Không hiện lại nút khởi động cùng vòng khi đang làm. Chạm đúp không tạo hai vòng. Nghỉ rồi mở lại tiếp tục đúng câu |
| H5 · P0 | Ôn từ đầu mà giữ lịch sử | Khi hết sai, hiện “Đã sửa hết câu sai” và nút “Luyện lại 30 câu” cùng tùy chọn “Trộn câu”. Khi đúng hết ngay lượt đầu, hiện “Đúng 30/30 ngay lần đầu”. Luôn có “Lượt mới” trong menu luyện | Lượt mới bắt đầu từ 0/30, chưa tô đáp án. Giữ lượt trước, dấu lưu và kết quả thi. Nếu đang dở, cho tiếp tục hoặc lưu lượt dở trước khi bắt đầu lại. Không yêu cầu xóa dữ liệu trình duyệt |
| H6 · P0 | Tránh nhớ vị trí | Lần đầu theo thứ tự bài. Khi luyện lại, đề xuất trộn thứ tự câu trong phạm vi đang chọn, cho đổi sang thứ tự gốc. Đảo phương án độc lập với trộn câu | Mỗi mã câu xuất hiện một lần trong vòng. Tải lại giữ thứ tự. Chấm theo mã phương án gốc. Không đảo phương án phụ thuộc vị trí như “Cả A và B” nếu chưa biên tập |
| H7 · P1 | Học lúc rảnh | Thêm “Ôn nhanh 10 câu” ở menu lượt mới. Ưu tiên câu đến hạn, từng sai rồi đến câu chưa làm. Cho phép chọn nhiều chương để trộn | Nếu chỉ có 6 câu hợp lệ, hiện rõ 6 câu. Không lặp cho đủ 10. Quay lại được lượt chính |
| H8 · P1 | Đúng do đoán | Sau khi trả lời đúng có nút tùy chọn “Chưa chắc”. Đưa vào nhóm ôn sau, tách khỏi số sai | Không bắt đánh giá độ tự tin từng câu. Có thể bỏ đánh dấu. Không thay đổi điểm |
| H9 · P1 | Kiểm tra lại sau vài ngày | Khi quay lại, gợi ý “Ôn 5 câu từng sai” nếu đến hạn. Thử mốc sau 1, 3, 7 ngày cho câu từng sai hoặc chưa chắc. Sai thì đưa về mốc đầu | Không ép học hoặc gửi thông báo. Không gọi một câu vừa sửa đúng là đã nhớ lâu. Các mốc là giả thuyết sản phẩm cần thử |
| H10 · P1 | Biết mình tiến bộ thật | Cuối buổi tách “Đúng lần đầu 22/30”, “Đã sửa 8/8” và kết quả lần ôn sau. Cho xem các câu hay nhầm | Không biến 22/30 thành 30/30 ở lịch sử lần đầu. Không cộng các vòng sửa vào tổng số câu duy nhất |

### Quy tắc chuyển lượt

| Trạng thái | Nút chính | Khi bấm |
|---|---|---|
| Đang làm, còn câu kế tiếp | Câu tiếp theo | Đi tiếp và giữ phản hồi đã xem |
| Đến cuối danh sách nhưng còn bỏ trống | Làm tiếp N câu chưa trả lời | Về câu trống đầu tiên trong vòng, không tính bỏ qua là sai |
| Đã trả lời đủ, còn câu sai | Ôn lại N câu sai | Tạo vòng mới chỉ từ các mã sai, bỏ đáp án hiển thị của vòng trước |
| Đã trả lời đủ, không còn sai | Luyện lại N câu hoặc Học chương tiếp | Bắt đầu lượt độc lập theo lựa chọn. Nếu đang ôn tạm từ bài dở, ưu tiên “Về bài đang học” |
| Đóng trang giữa vòng | Tiếp tục vòng đang dở | Giữ đúng câu, đáp án đã chọn, thứ tự và phạm vi |

**Quy tắc lưu và chấm.** Tách kết quả lần chọn đầu, câu trả lời từng vòng và kết quả gần nhất theo môn, nguồn, mã câu. “Làm lại câu này” là thử riêng, không sửa điểm lần đầu hoặc âm thầm xóa câu khỏi danh sách sai của vòng. Cố định danh sách khi bắt đầu vòng. Bộ lọc chỉ thay đổi phần đang xem. Chỉ tính trắc nghiệm có đáp án, loại mục trùng theo mã gốc trong lượt hỗn hợp. Dữ liệu cũ thiếu lịch sử thì ghi “Chưa có dữ liệu lần đầu”. Nếu người dùng đã làm hết trước khi nâng cấp, cho luyện lại ngay. Giữ cách lưu trên trình duyệt, không hứa đồng bộ giữa thiết bị.

**Kiểm tra cảm giác bấm không ăn.** Thử chạm đơn, chạm kép, Enter và mạng chậm trên điện thoại thật. Mỗi lần bắt đầu hợp lệ phải hiện tên vòng mới, số lượng và đáp án có thể chọn ngay. Nếu không còn câu sai, đưa ra lựa chọn tiếp theo. Nếu lưu thất bại, báo rõ tiến độ chưa được lưu. Kiểm tra cả trường hợp 1 câu sai lặp nhiều vòng, đúng hết lần đầu, 8 câu bỏ trống và tải lại giữa vòng.

### Cơ sở lựa chọn

- [Butler và cộng sự về phản hồi sau câu trắc nghiệm](https://pubmed.ncbi.nlm.nih.gov/18194050/) là cơ sở để ưu tiên giải thích sau khi người học thử trả lời. Hiện lời giải ngay là lựa chọn trải nghiệm cho chế độ luyện.
- [Nghiên cứu về câu trả lời đúng nhưng thiếu tự tin](https://pubmed.ncbi.nlm.nih.gov/18605878/) gợi ý nên cho ôn lại cả những câu đoán đúng.
- [Hướng dẫn ôn cách quãng của Carnegie Mellon](https://www.cmu.edu/teaching/resources/instructionalstrategies/activelearningstrategies/spacedopractice/) hỗ trợ việc ôn lại qua nhiều buổi. Trộn câu và lịch cụ thể cần được kiểm chứng riêng. Nên so sánh tỷ lệ đúng lần đầu ở buổi sau và số người quay lại ôn, bên cạnh số vòng hoàn thành.

## Kiểm tra trước khi phát hành

1. Chạy `node --experimental-vm-modules tests/progress-smoke.mjs` gồm cả ca đổi chương khi đọc. Kiểm thử trình duyệt riêng cho bố cục vì bài kiểm tra hiện tại dùng DOM mô phỏng.
2. Thử ở chiều rộng 360, 390, 720, 721, 1024 và 1366 px. Kiểm tra câu dài, bàn phím ảo, mở slide, thu phóng và xoay ngang trên điện thoại thật.
3. Thử với tiến độ đã lưu. Đánh dấu câu, trả lời sai, luyện lại, đổi nguồn, tải lại, trở về. Xác nhận không mất lịch sử, không trộn hai nguồn. Kiểm tra CNXH vì dùng chung tệp giao diện.
4. Làm đề thử, rời rồi vào lại, nộp sớm và hết giờ. Xác nhận đồng hồ, kết quả và quyền xem lời giải.
5. Mời 5 sinh viên thử bản cũ và bản mới, đổi thứ tự giữa hai nhóm. Giao ba việc gồm luyện chương 3, tìm slide giải thích câu sai và quay lại câu đã lưu. Ghi thời gian, lượt bấm nhầm và số lần cần hướng dẫn. Mục tiêu ban đầu là ít nhất 4/5 người hoàn thành từng việc không cần trợ giúp.
