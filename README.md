# Web Học Từ Vựng Hàn – Nhật

Ứng dụng web cá nhân giúp tự nhập từ vựng tiếng Hàn hoặc tiếng Nhật theo lesson/chủ đề và luyện tập (flashcard, trắc nghiệm, điền từ, ghép từ), kèm học bảng chữ cái tiếng Nhật (Hiragana, Katakana).

Tài liệu kế hoạch gốc được giữ nguyên trong thư mục: `Phân tích dự án web học từ vựng Hàn – Nhật.docx`.

## Cấu trúc thư mục

```text
Lan/
├── backend/       # API Spring Boot (Java 21, Maven Wrapper, Flyway, MySQL/TiDB)
├── frontend/      # Web React + Vite + TypeScript + Tailwind CSS
├── .gitignore
├── README.md
└── Phân tích dự án web học từ vựng Hàn – Nhật.docx
```

## Kiến trúc triển khai

```text
Trình duyệt → Vercel (frontend) → rewrite /api/* → Render (Spring Boot Docker) → TiDB Cloud Starter
```

## Yêu cầu môi trường (máy cá nhân)

| Công cụ | Mục đích | Ghi chú |
|---|---|---|
| Git | Quản lý mã nguồn | Đã cài |
| Node.js & npm | Chạy/build `frontend/` | Đã cài (Node 25, npm 11) |
| **JDK 21** | Biên dịch & chạy `backend/` | **Cần cài** (máy hiện mới có JRE 1.8, chưa có `javac` 21) |
| Docker Desktop | Test container trên máy | Không bắt buộc nếu chỉ build trên Render |

### Checklist cài JDK 21 trên Windows
1. Tải **JDK 21 LTS** (ví dụ Eclipse Temurin 21 hoặc Oracle JDK 21).
2. Cài đặt và bật tuỳ chọn thêm vào `PATH` + thiết lập `JAVA_HOME`.
3. Đóng và mở lại terminal/IDE, sau đó kiểm tra:
   ```powershell
   java -version
   javac -version
   ```
   Cả hai lệnh cần hiển thị phiên bản `21.x`.

## Chạy local (sau khi hoàn tất Bước 2 & Bước 3)

### Backend
```powershell
cd backend
mvn test
mvn spring-boot:run
```
> Nếu muốn tạo Maven Wrapper (`mvnw`, `mvnw.cmd`) sau khi cài JDK 21 + Maven, chạy `mvn wrapper:wrapper` trong thư mục `backend/`. (Trên Render, `Dockerfile` dùng sẵn image `maven:3.9.9-eclipse-temurin-21` nên không phụ thuộc `mvnw`.)

API mặc định chạy tại `http://localhost:8080` (kiểm tra sức khoẻ tại `GET /api/health`, Swagger UI tại `/swagger-ui.html` ở profile `local`).

### Frontend
```powershell
cd frontend
npm install
npm run dev
```
Web dev server chuyển tiếp `/api` sang `http://localhost:8080` thông qua cấu hình proxy của Vite.

## Biến môi trường dự kiến (Backend)

> **Lưu ý bảo mật:** Không commit mật khẩu thật hoặc `JWT_SECRET` lên Git. Chỉ khai báo trên máy local (file `.env`, đã được bỏ qua trong `.gitignore`) và trong mục Environment Variables của Render.

| Biến | Mô tả |
|---|---|
| `PORT` | Cổng lắng nghe của Spring Boot (Render tự cấp, local mặc định `8080`) |
| `DB_URL` | Chuỗi JDBC kết nối MySQL/TiDB (TiDB Cloud bật TLS: `sslMode=VERIFY_IDENTITY`) |
| `DB_USERNAME` | Tên đăng nhập database |
| `DB_PASSWORD` | Mật khẩu database |
| `JWT_SECRET` | Chuỗi bí mật ký JWT (dùng từ Tuần 2) |
| `CORS_ALLOWED_ORIGINS` | Danh sách origin được phép khi gọi trực tiếp không qua proxy |

## Checklist triển khai Tuần 1 (bạn tự thao tác tài khoản)

1. **GitHub:** Tạo repository mới và push mã nguồn từ thư mục này lên.
2. **TiDB Cloud Starter:** Tạo instance miễn phí tại region **Singapore**, tạo database và lấy chuỗi kết nối JDBC + tài khoản (bật TLS).
3. **Render (Web Service):** Tạo service từ repo GitHub (root directory: `backend`, runtime: Docker, region: **Singapore**), nhập các biến môi trường ở bảng trên.
4. **Vercel:** Import repo GitHub (root directory: `frontend`), cập nhật URL Render thật vào `vercel.json` để rewrite `/api/:path*` sang Render.
5. **Kiểm tra thông luồng:** Mở URL Vercel và xác nhận trang chủ gọi được `GET /api/health` từ Render + TiDB Cloud (lưu ý Render bản miễn phí ngủ sau 15 phút không truy cập, lần gọi đầu có thể chờ ~1 phút để dậy).
