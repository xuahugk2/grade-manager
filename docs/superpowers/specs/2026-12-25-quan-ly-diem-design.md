# Thiết kế: web app quản lý điểm cá nhân

Ngày: 25/12/2026. Ghi chú "(mình đề xuất)" là chỗ người viết thiết kế tự quyết, bạn có thể đổi.

## Mục đích
Thay file Excel theo dõi điểm đại học bằng web app dùng trên điện thoại, một người dùng, nhiều máy, dùng thêm hơn 1 năm.

## Mục tiêu
- Nhập và sửa môn học, điểm; xem ngay điểm học phần, GPA theo kỳ và tích lũy.
- Theo dõi mục tiêu GPA theo kỳ và mục tiêu dài hạn.
- Đăng nhập Google, dữ liệu giống nhau trên mọi máy; xuất và nhập file sao lưu.

## Không làm
Nhiều người dùng, chia sẻ, điểm chữ A, B, C, D, F, GPA thang 4, cột học bổng, app trên chợ ứng dụng.

## Điều làm dự án thất bại
Tính sai điểm; mất điểm đã nhập; người khác đọc được điểm; khó nhập trên màn hình điện thoại.

## Ràng buộc
- Toàn bộ mã bằng tiếng Anh; giao diện hiển thị tiếng Việt.
- Trang tĩnh trên GitHub Pages, kho mã công khai. Mã nguồn không chứa điểm, email, tên trường hay danh sách học phần.
- Firebase gói Spark (miễn phí).

## Cách làm đã cân nhắc
| Cách | Được | Mất |
|---|---|---|
| A. Lưu trong trình duyệt | Đơn giản nhất | Không đồng bộ giữa các máy |
| B. Đồng bộ qua kho GitHub riêng | Mọi thứ trong GitHub | Phải quản lý token, tự xử lý đồng bộ |
| **C. Firebase (đã chọn)** | Đăng nhập Google, đồng bộ sẵn | Phụ thuộc thêm một dịch vụ, phải cấu hình quyền |

Bạn chọn C vì cần dùng trên nhiều máy. Supabase bị loại vì gói miễn phí tạm dừng dự án khi không hoạt động.

## Màn hình
Thanh điều hướng dưới cùng: Tổng quan, Môn học, Cài đặt. Giao diện tiếng Việt, số dùng dấu phẩy, ô điểm nhận cả dấu phẩy và chấm, mở bàn phím số.

**Tổng quan**
```
GPA tích lũy           7,62
mục tiêu 8,00    còn thiếu 0,38
Tín chỉ  40/92
Cần trung bình 8,29 ở 52 tín chỉ còn lại
─────────────────────────
Kỳ 1   7,9   mục tiêu 8,0   chưa đạt
Kỳ 2   chưa xong kỳ
─────────────────────────
```
Dòng "Cần trung bình..." là mình đề xuất thêm. Nếu kết quả trên 10 thì ghi "Không còn đạt được mục tiêu"; nếu đã đủ tín chỉ thì ẩn.

**Môn học**: danh sách chia theo kỳ, mỗi dòng có tên, số tín chỉ, điểm học phần; môn thiếu điểm ghi "Chưa có điểm". Nút thêm môn. Chạm một dòng để sửa hoặc xóa (xóa phải xác nhận).

**Sửa môn**: tên (bắt buộc), mã, kỳ (số nguyên từ 1), tín chỉ (số nguyên từ 1), điểm giữa học phần, điểm cuối khóa (0 đến 10, được để trống), ô đánh dấu "Chỉ có điểm cuối" cho thực tập, khóa luận, thi tốt nghiệp (mình đề xuất; khi bật thì ẩn ô giữa học phần).

**Cài đặt**: mục tiêu GPA dài hạn (mặc định 8), mục tiêu từng kỳ (mặc định 8), trọng số giữa kỳ/cuối khóa (mặc định 40/60), xuất sao lưu, nhập sao lưu, đăng xuất.

## Cách tính
- Điểm học phần = giữa học phần × 40% + cuối khóa × 60% (mình đề xuất, theo tỷ lệ trong file cũ; dùng chung cho mọi môn, đổi trọng số thì mọi môn được tính lại), làm tròn 1 chữ số thập phân, 0,05 làm tròn lên. Chỉ tính khi đủ cả hai điểm. Môn "Chỉ có điểm cuối": điểm học phần = điểm cuối.
- Mọi môn đều tính vào GPA và tổng tín chỉ (bạn xác nhận không có môn ngoại lệ).
- Tổng tín chỉ cần học được cộng tự động từ mọi môn trong danh sách (môn chưa nhập tín chỉ thì chưa cộng).
- Môn đạt khi điểm học phần từ 4,0; dưới 4,0 là không đạt, điểm hiện màu đỏ.
- GPA (thang 10) = tổng (điểm học phần × tín chỉ) / tổng tín chỉ của các môn đã có điểm, kể cả môn không đạt (mình đề xuất). Chưa có môn nào thì hiện "—".
- Tín chỉ đã hoàn thành: chỉ môn đã có điểm và đạt (mình đề xuất).
- Cần trung bình = (mục tiêu × tổng tín chỉ yêu cầu − tổng điểm × tín chỉ của các môn đã đạt) / (tổng tín chỉ yêu cầu − tín chỉ đã hoàn thành). Môn không đạt không tính ở công thức này vì học lại sẽ thay điểm cũ (mình đề xuất).
- Xếp loại kỳ (chỉ khi mọi môn trong kỳ đã có điểm): Xuất sắc từ 9; Giỏi từ 8; Khá từ 7; Trung bình từ 5; Yếu từ 4; còn lại Kém.
- So sánh mục tiêu và xếp loại dùng GPA đã làm tròn 2 chữ số.
- Học lại: mỗi môn một dòng, sửa điểm vào dòng đó (mình đề xuất).

## Dữ liệu và đồng bộ
- `users/{uid}/subjects/{id}`: tên, mã, kỳ, tín chỉ, giữa kỳ, cuối khóa, cờ chỉ có điểm cuối, thời điểm sửa.
- `users/{uid}/meta/settings`: các giá trị ở Cài đặt.
- Bật bộ nhớ đệm ngoại tuyến của Firestore; app mở được và nhập được khi mất mạng, tự đồng bộ sau. Hai máy sửa cùng một môn thì lần ghi sau cùng được giữ.
- Quy tắc Firestore: chỉ đọc, ghi khi `request.auth.uid` trùng `{uid}` và trùng UID của chủ app. UID được điền trực tiếp trên Firebase console; kho mã chỉ có bản mẫu.
- Tài khoản khác đăng nhập được Google nhưng thấy thông báo "Tài khoản này không có quyền".

## Sao lưu và chuyển dữ liệu cũ
- File JSON có số phiên bản, gồm môn học và cài đặt.
- Nhập file: kiểm tra hợp lệ trước; hiện số môn sẽ thêm và cập nhật rồi mới ghi; môn trùng mã (không có mã thì trùng tên và kỳ) được cập nhật; không xóa môn nào.
- File Excel cũ chưa có điểm nào. Danh sách học phần ở sheet ẩn được chuyển một lần thành file JSON giao riêng cho bạn (không đưa vào kho mã), chỉ có tên, mã, tín chỉ. Kỳ để trống và được xếp vào nhóm "Chưa xếp kỳ"; bạn rà lại vì sheet có lỗi chính tả và vài môn thiếu tín chỉ. Vì vậy kỳ và tín chỉ được phép trống ở môn chưa có điểm, môn thiếu tín chỉ không tính vào GPA.

## Kỹ thuật (mình quyết)
- Vite + TypeScript, không framework; Firebase SDK; triển khai bằng GitHub Actions.
- Phần tính điểm tách riêng, có kiểm thử tự động (Vitest) cho các mốc biên.
- Thêm vào màn hình chính được (manifest, service worker lưu giao diện).
- Đăng nhập bằng cửa sổ bật lên; phải thử trên điện thoại thật, nhất là khi mở từ màn hình chính trên iPhone.

## Giao diện
Lấy cảm hứng từ sổ điểm: nền trắng xanh nhạt `#F5F8FA`, chữ xanh mực `#14263D`, đường kẻ `#C9D6E2`, nhấn đỏ bút chấm `#B3262E` cho chỗ chưa đạt, xanh lá `#1F6B4A` cho đạt. Một phông Be Vietnam Pro, số canh cột. Danh sách dạng dòng kẻ, không dùng thẻ bo tròn. Điểm nhấn duy nhất là GPA tích lũy cỡ lớn. Vùng chạm tối thiểu 44px.

## Việc bạn cần làm
Tạo dự án Firebase (bật đăng nhập Google, Firestore), thêm tên miền `<user>.github.io` vào danh sách được phép, tạo kho GitHub. Sẽ có hướng dẫn từng bước.

## Để người làm tự quyết
Cấu trúc tệp, cách dựng màn hình, biểu tượng app, nội dung thông báo lỗi.
