# Test · Chọn thời gian làm bài

Bản 44.69.0, ngày 14/12/2026.

- Màn hình tạo đề cho phép chọn thời lượng có sẵn hoặc nhập số phút nguyên từ 1 đến 180. Đổi số câu chỉ cập nhật thời lượng tự động. Đổi ngân hàng sẽ khôi phục thời lượng mặc định của bộ đề mới.
- Đồng hồ bắt đầu khi người học bấm **Bắt đầu làm bài**. Thời gian cố định trong suốt lượt thi. **Tạo đề mới** và **Làm lại** giữ thời lượng đã chọn và bắt đầu đếm lại.
- Bài thi Internet lưu thêm trường tùy chọn `minutes` trong phiên hiện có. Tải lại trang giữ hạn nộp gốc. Trường trống hay vắng mặt dùng một phút mỗi câu để tương thích bản 44.68.0. Phạm vi lưu theo tab và hồ sơ giữ nguyên.
- Kiểm tra bằng `node --test tests/vocabulary-test.test.js`. Ngân hàng và cách chấm điểm theo [bản 44.68.0](architecture-delta-44.68.0.md).
