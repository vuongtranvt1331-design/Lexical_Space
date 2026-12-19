# Arcade Hub, Companion và Test · 44.72.0

Ngày 19/12/2026

## Mở ứng dụng

- Trang gốc mở Arcade Hub. LexicalSpace, Companion và Test nằm cạnh nhau, có lối tắt phía trên. Chọn hồ sơ ở góc trái. Mỗi thẻ trình duyệt vẫn ưu tiên hồ sơ đang dùng trong thẻ đó.
- Sổ từ LexicalSpace dùng `lexical.html`. Các đường dẫn vào sổ từ và tham số bộ từ được giữ ở trang chuyển hướng. Tên bộ cài hiển thị Arcade Hub. Định danh, phạm vi và địa chỉ khởi động vẫn là `./`.
- Hai biểu trưng mới dùng SVG theo lưới pixel. Compa của Companion tạo dáng chữ A. LexicalSpace dùng sách mở và thẻ từ. Trang chính dùng lại các bản WebP của bộ hình hiện có.

## Ôn tập và làm bài

**Companion** nằm tại `apps/companion/`. Chọn môn Internet & Thương mại điện tử, một hay nhiều chương, 10, 20, 30, 40 hoặc 50 câu và thời lượng. Bài trắc nghiệm hiển thị từng câu, có đồng hồ, phiếu trả lời, cờ và gạch chân. Có thể tiếp tục bài ôn môn này khi tải lại trong cùng thẻ. Các bộ trắc nghiệm từ vựng có sẵn cũng nằm ở đây.

**Test** nằm tại `apps/vocabulary-test/`. Chọn thời gian rồi thả một tệp JSON hoặc HTML do giáo viên xuất. Với dạng Listening, mỗi bản nghe tương ứng một phần. Toàn bộ câu của phần đó xuất hiện trên cùng một trang. Bốn phần mười câu tạo phiếu từ 1 đến 40. Các đề cũ có số phần hoặc số câu khác vẫn theo cấu trúc giáo viên đã soạn. Bài nghe không giới hạn thời gian theo mặc định. Có thể mở lại đúng tệp trên cùng trình duyệt và hồ sơ để tiếp tục. Khi có đáp án, máy chấm sau khi nộp. Học viên có thể tải kết quả về rồi gửi cho giáo viên.

Cả hai dùng chung công cụ gạch chân, bảng số câu, đồng hồ và giao diện thi. Bật **Gạch chân** rồi chạm vào một từ hoặc kéo qua nhiều từ. Chạm lại để bỏ nét. Các tệp làm bài tại nhà có chứa đáp án nên phù hợp cho tự luyện.

## Tải tài nguyên

Một service worker dùng chung lưu trước phần giao diện học. Khi có mạng, mở môn, game hoặc công cụ giáo viên cần dùng để tải các tài nguyên tương ứng. Mở đủ từng phần muốn dùng trước khi học ngoại tuyến. Không có thay đổi về quyền ghi dữ liệu, Firebase, IndexedDB hoặc cách lưu từ.
