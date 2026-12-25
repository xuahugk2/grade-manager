# Cài đặt và đưa app lên mạng

## 1. Tạo dự án Firebase
1. Vào https://console.firebase.google.com, chọn tạo dự án mới (không cần bật Analytics, giữ gói Spark).
2. Authentication → Sign-in method → bật **Google**.
3. Firestore Database → Create database → chế độ production, chọn vùng gần bạn (ví dụ `asia-southeast1`).
4. Project settings → Your apps → thêm Web app. Chép `apiKey`, `authDomain`, `projectId`, `appId` vào `src/data/firebaseConfig.ts`.
   Đây là giá trị công khai, commit được; quyền truy cập do rules bảo vệ.

## 2. Đưa mã lên GitHub
1. Tạo kho mới (công khai), rồi trong thư mục dự án:
   `git remote add origin https://github.com/<user>/<repo>.git` và `git push -u origin main`.
2. Kho → Settings → Pages → Source: **GitHub Actions**.
3. Firebase → Authentication → Settings → Authorized domains → thêm `<user>.github.io`.

## 3. Khóa dữ liệu chỉ cho bạn
1. Mở app trên mạng và đăng nhập một lần (lần này sẽ báo không có quyền).
2. Firebase → Authentication → Users → chép **User UID** của bạn.
3. Firestore → Rules → dán nội dung `firestore.rules`, thay `OWNER_UID` bằng UID vừa chép, bấm Publish.
   Không đưa UID thật vào kho mã.
4. Tải lại app.

## 4. Kiểm tra trên điện thoại
- Đăng nhập trong trình duyệt, rồi "Thêm vào màn hình chính" và mở lại từ biểu tượng (chú ý trên iPhone).
- Bật chế độ máy bay, sửa một điểm, bật mạng lại và xem trên máy thứ hai.
- Đăng nhập bằng một tài khoản Google khác: phải thấy "Tài khoản này không có quyền".
