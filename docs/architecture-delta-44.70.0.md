# Test · Chọn chương

Bản 44.70.0, ngày 14/12/2026.

- Bộ Internet lấy danh sách chương từ các dòng đủ điều kiện trong ngân hàng. Mặc định chọn tất cả. Bộ từ vựng và tệp JSON riêng giữ nguyên cách tạo đề.
- Lọc theo chương và loại các dòng đang chờ xác nhận trước khi nhóm theo nội dung câu. Mỗi đề chỉ dùng một biến thể của mỗi câu. Với một tập con gồm nhiều chương, ưu tiên một câu ngẫu nhiên từ mỗi chương rồi rút phần còn lại từ các nhóm chưa sử dụng. Trộn lại thứ tự trước khi hiển thị. Với **Tất cả**, rút ngẫu nhiên trên toàn ngân hàng.
- Khóa mức số câu vượt quá số nhóm hợp lệ và chặn bắt đầu nếu thiếu câu hoặc chưa chọn chương. Chương 4 có 40 câu khác nhau, chương 7 có 32.
- Trường `chapters` lưu lựa chọn trong phiên thi Internet hiện có. Khi khôi phục, xác nhận chương và câu hỏi thuộc phạm vi đã lưu. Bài cũ thiếu trường này dùng toàn bộ các chương. Tạo đề mới giữ nguyên phạm vi và tùy chọn thời gian.
- Kiểm tra bằng `node --test tests/vocabulary-test.test.js`. Xem thêm [ngân hàng câu hỏi](architecture-delta-44.68.0.md) và [đồng hồ](architecture-delta-44.69.0.md).
