# Sổ chi tiêu nhóm thực tập — Vercel

Project này biến giao diện HTML thành một website Vercel có tài khoản riêng cho từng người và một sổ chi tiêu chung online. Các khoản chi được lưu thành từng dòng trong Postgres, nên thao tác thêm/xóa của thành viên không ghi đè toàn bộ sổ của người khác. Trang kiểm tra cập nhật mới khoảng mỗi 4 giây.

## Đưa lên GitHub và Vercel

1. Tạo repository GitHub mới rồi tải toàn bộ nội dung thư mục này lên. Không tải `.env` hay mật khẩu database lên GitHub.
2. Trong Vercel, chọn **Add New → Project** và import repository.
3. Trong Vercel Marketplace, thêm **Neon Postgres** cho project. Cần có biến môi trường `DATABASE_URL`.
4. Trong Vercel → Project → Settings → Environment Variables, thêm `GROUP_INVITE_CODE` với một mã dài, khó đoán. Chỉ gửi mã này cho ba thành viên.
5. Mở Neon SQL Editor, dán nội dung `schema.sql`, rồi chạy một lần.
6. Redeploy trên Vercel. Trên website, mỗi người tạo tài khoản riêng bằng username/mật khẩu riêng và nhập cùng mã nhóm. Những lần sau đăng nhập bằng tài khoản đã tạo.

## Thành phần

- `index.html`: giao diện mùa Giáng sinh, biểu mẫu và tổng kết.
- `api/auth.js`: đăng ký/đăng nhập/đăng xuất.
- `api/ledger.js`: đọc sổ, lưu tên thành viên, thêm/xóa từng khoản chi.
- `lib/`: kết nối Postgres và phiên đăng nhập.
- `schema.sql`: cấu trúc các bảng cần khởi tạo.

## Lưu ý

- Mỗi tài khoản phải dùng cùng mã nhóm để tạo tài khoản thuộc nhóm này.
- `DATABASE_URL` chỉ đặt trong Environment Variables của Vercel. Không đưa URL này, password hoặc mã nhóm lên GitHub công khai.
- Nếu project GitHub là public, người khác có thể đọc source; các bí mật vẫn phải nằm trong Vercel Environment Variables.
- Nút **Lưu tiến trình** đồng bộ tên thành viên; các khoản chi được lưu online khi thêm/xóa. Trạng thái hiện trên đầu trang.
- Nếu đổi `GROUP_INVITE_CODE`, tài khoản cũ vẫn đăng nhập được; mã này chỉ dùng khi đăng ký mới.
