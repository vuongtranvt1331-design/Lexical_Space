# Test · Bài tập nghe IELTS

Bản 44.71.0, ngày 19/12/2026.

## Giáo viên

1. Trong Teacher dashboard, mở **Tạo bài nghe IELTS**. Nhập đề từ PDF có lớp chữ, DOCX, TXT hoặc dán câu hỏi. Dùng dấu # cho tiêu đề từng phần, đánh số câu và đặt từng lựa chọn A, B, C trên một dòng riêng.
2. Ghép mỗi phần với một tệp MP3, M4A, WAV hoặc OGG. Khi chọn nhiều tệp, hãy kiểm tra thứ tự và nghe thử. Có thể đặt các mốc phát lại theo từng câu.
3. Nhập đáp án theo đúng thứ tự, cách nhau bằng dấu phẩy. Ví dụ `B, 120, Monday/Mon`. Dấu gạch chéo phân tách các câu trả lời được chấp nhận cho một ô điền từ.
4. Bấm **Xuất bài cho Test** và gửi một tệp `.listening.json` cho học viên. Mỗi câu cần có đáp án. Có thể mở lại tệp ở bước 1 để sửa. **Xuất HTML** giữ cách gửi bài cũ, cho phép bỏ trống đáp án cần giáo viên chấm.

## Học viên

Mở **Arcade Hub → Test → Bài tập nghe IELTS**. Thả tệp của giáo viên vào Test hoặc bấm **Chọn tệp**. Nếu nhận tệp ZIP, giải nén rồi chọn tệp bài tập bên trong. Mở từng phần, nghe, đánh dấu từ khóa và trả lời. Bấm **Nộp bài** để kiểm tra, rồi **Tải bài làm** để gửi lại kết quả dạng TXT. Điểm trên thang 10 chỉ tính các câu có đáp án. Câu có đáp án nhưng bỏ trống được tính sai. Với bài thiếu toàn bộ đáp án, hệ thống để giáo viên chấm.

Tiến độ, câu trả lời và phần gạch chân chỉ lưu trên trình duyệt theo hồ sơ và nội dung tệp. Để tiếp tục, mở lại cùng tệp trên cùng trình duyệt và hồ sơ. Bài làm không tự gửi cho giáo viên. Tệp tự học có chứa đáp án nên không phù hợp cho kỳ thi cần giữ kín đáp án.

## Dữ liệu và kiểm thử

- Trình soạn ở `teacher/listening.html` dùng các thư viện PDF.js và fflate kèm giấy phép trong công cụ gốc. Trình soạn và Test dùng chung `apps/vocabulary-test/js/listening-format.js`.
- Giới hạn một bài 96 MB, 80 phần và 500 câu. Mỗi phần có `questions`, `sound` dạng Base64, `mime` và tùy chọn `parts` theo giây. Từng câu có `q`, `o` (mảng rỗng nếu điền từ), `num` và đáp án `a`. Có thể dùng HTML học viên cũ với dữ liệu `const lesson=…` và danh sách `lesson.tracks`.
- Test chỉ đọc dữ liệu JSON trong tệp. Văn bản hiển thị bằng DOM, âm thanh phát từ Blob trên thiết bị. Không thực thi mã trong tệp. Không ghi vào kho từ vựng hoặc Firestore.
- Chạy `node --test tests/listening-homework.test.js tests/vocabulary-test.test.js`. Khi thay đổi định dạng, xuất thử cả JSON và HTML rồi mở lại bằng hai giao diện.
