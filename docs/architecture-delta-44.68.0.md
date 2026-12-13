# Test · Thi thử Internet & Thương mại điện tử

Bản 44.68.0, ngày 13/12/2026.

- Ngân hàng tĩnh trong `apps/vocabulary-test/assets/internet-tmdt.json` gồm 714 dòng từ 207 trang PDF. Mỗi dòng giữ số câu gốc, trang, chương, thứ tự bốn lựa chọn và đáp án đánh dấu trong tài liệu. Đã chuẩn hóa khoảng trắng, dấu và lỗi ghép chữ, bỏ đoạn câu khác bị chèn giữa từ “thương” ở câu 2. Đã đối chiếu dấu chọn trên ảnh từng trang với cả 714 khóa.
- Câu 312 ở trang 81 có đáp án B và câu 626 ở trang 176 có đáp án D dù đề và các lựa chọn trùng nhau. Cả hai có trường `excluded` để chờ xác nhận. Khi có đáp án thống nhất, cập nhật khóa và bỏ trường đó.
- `js/exam.js` nhóm các câu theo đề đã chuẩn hóa, bỏ qua dấu câu và khoảng trắng. Mỗi lượt rút đều các nhóm bằng Fisher–Yates, rồi chọn ngẫu nhiên một biến thể trong mỗi nhóm. Hai lượt khác nhau có thể gặp lại một câu.
- Thi thử có một phút mỗi câu trong tổng thời gian. Điểm bằng 10 nhân số câu đúng chia tổng số câu, làm tròn đến hai chữ số thập phân. Câu bỏ trống nhận 0 điểm. Đồng hồ tính theo hạn nộp tuyệt đối. Tiến độ bài Internet được lưu theo hồ sơ trong sessionStorage của tab tới khi nộp. Năm bộ từ vựng và đề JSON riêng vẫn dùng thời lượng và thứ tự có sẵn.
- Trình duyệt tự chấm từ tệp tĩnh. Không ghi điểm vào hồ sơ, cơ sở dữ liệu hoặc dịch vụ bên ngoài. Cần cập nhật tệp và chạy lại `python tools/build-suite.py` khi tài liệu thay đổi.
- Kiểm tra bằng `node --test tests/vocabulary-test.test.js` và `npm test`.
