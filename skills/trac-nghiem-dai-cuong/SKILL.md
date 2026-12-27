---
name: trac-nghiem-dai-cuong
description: Soạn hoặc rà soát câu trắc nghiệm đại cương tiếng Việt theo chương, slide và đề mẫu đại học. Dùng khi cần phương án nhiễu sát đáp án đúng, tránh đoán bằng từ khóa, sắc thái, độ dài hay lệch chủ đề. Giữ nguyên đề gốc khi người học yêu cầu nhập nguyên văn.
---

# Trắc nghiệm đại cương

## Đọc trước khi soạn

- Xem đề cương và mục lục toàn bộ học liệu có sẵn. Lập bảng ngắn gồm khái niệm, nội dung quyết định, ví dụ, trang nguồn, khái niệm dễ lẫn ở chương này hoặc chương khác. Đọc kỹ đoạn gốc và lân cận trước khi dùng. Khi thiếu tài liệu, ghi rõ giới hạn.
- Tách nội dung cần nhớ nguyên văn khỏi nội dung cần hiểu quan hệ. Dùng đề mẫu để nhận diện cách hỏi, không mặc định chữ đậm là khóa chính thức. Giữ các bản đề thật tách khỏi câu luyện đã biên tập.
- Giữ phạm vi người học chọn. Có thể dùng kiến thức chương khác làm nhiễu nếu câu vẫn giải được bằng kiến thức trong phạm vi học.

## Đi từ đáp án đúng

1. Viết mệnh đề đúng và ghi nguồn trước. Xác định điều kiện làm nó đúng, chẳng hạn chủ thể, vai trò, phạm vi, giai đoạn, chiều nhân quả hoặc điều kiện cần và đủ.
2. Nêu ba nhầm lẫn mà người đã đọc bài vẫn có thể mắc. Với mỗi nhầm lẫn, tạo một lựa chọn bằng cách đổi một quan hệ hoặc một thành phần của mệnh đề đúng. Ghi rõ vì sao dễ chọn và chi tiết nào loại nó. Nếu lý do duy nhất là “không liên quan” hoặc “nghe tiêu cực”, thay phương án đó.
3. Cố định kiểu đáp án. Hỏi quan hệ chính trị thì bốn lựa chọn đều phải là quan hệ chính trị. Hỏi tác dụng tích cực thì cả bốn cùng có lợi. Hỏi hệ quả bất lợi thì cả bốn cùng bất lợi. Có thể dùng mệnh đề đúng ở hoàn cảnh khác nhưng phải có dữ kiện trong câu dẫn để phân biệt.
4. Viết câu dẫn đủ hẹp để có một đáp án tốt nhất. Nếu hai phương án đều đúng, thêm tiêu chí, mốc thời gian hoặc tình huống. Tránh dùng “đúng nhất” để che mơ hồ. Tránh “theo slide”, “trong ghi chú”, hoặc lặp nguyên từ khóa của riêng đáp án đúng.
5. Cân bằng cú pháp, mức khái quát, số vế, độ dài và dấu câu. Tránh dành riêng cho nhiễu các từ “chỉ”, “hoàn toàn”, “tách rời”, “thu hẹp”, “thay thế”. Không xóa phủ định có ý nghĩa học thuật. Không thêm chữ đệm để cân độ dài.
6. Giải thích bằng tiêu chí phân biệt và chỉ ra nhầm lẫn gần nhất, không phụ thuộc ký tự A–D hoặc thứ tự phương án. Gắn trang chứng minh trực tiếp, đánh dấu riêng trang liên quan. Nếu còn tranh chấp, nêu rõ mức chắc chắn.

## Hai mẫu để tự kiểm

- Khi hỏi cặp vai trò trong công trình tập thể của dân do Đảng lãnh đạo, dùng các cặp xây dựng – lãnh đạo, lãnh đạo – quản lý, nòng cốt – đồng minh, ủy quyền – đại diện. Người học phải nhận diện đúng quan hệ. Các đáp án về khoa học kỹ thuật hay sở hữu khiến câu này quá dễ.
- Khi hỏi kết quả cải thiện cả vật chất và tinh thần, dùng bữa ăn tốt hơn cùng sinh hoạt văn hóa phong phú hơn. Ba nhiễu có thể nêu thu nhập và nhà ở, đọc sách và học tập, ngân sách và cơ sở văn hóa. Hai nhóm đầu mỗi nhóm đo một mặt, nhóm cuối đo đầu vào. Cả bốn đều tích cực.

## Rà soát trước khi giao

- Che câu dẫn, thử đoán bằng sắc thái, từ tuyệt đối, độ dài, độ cụ thể, ngữ pháp, một từ nổi bật hay ba lựa chọn đồng nghĩa. Sau đó che đáp án đúng, kiểm tra cả ba nhiễu còn lại có cùng trả lời đúng loại câu hỏi không. Đảo thứ tự và thử bảo vệ từng phương án bằng tài liệu.
- Chạy `python -X utf8 scripts/audit_mcq.py <file.json>` với mảng câu hoặc đối tượng có trường `questions`. Mỗi câu gồm `id`, `question`, `choices`, `answer` tính từ 0. Xem các câu bị gắn cờ bằng mắt. Thống kê không xác định được tính đúng sai hay độ khó thực.
- Khi sửa ngân hàng đang dùng, giữ ID, vị trí khóa, liên kết nguồn, lịch sử và nhóm đề. Không đổi sang kiến thức khác dưới cùng ID. Chỉnh lời giải đồng bộ. Báo số câu đã rà, số câu sửa và hạn chế còn lại.
- Với kho Đại cương VKU, chỉnh nguồn `content/hcm/authored_*.txt` rồi chạy `compile_hcm_bank.py`, `build_hcm_data.py`, `audit_hcm_data.py` và `node --experimental-vm-modules tests/progress-smoke.mjs`. Đề thi thử dùng chung ID với bài luyện nên cần kiểm tra cả hai.
