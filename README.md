# Nom Nom Hub — Hệ Thống Quản Lý & Vận Hành Nhà Hàng

**Nom Nom Hub** là nền tảng quản lý và vận hành nhà hàng toàn diện (POS, Bếp KDS, Thu ngân, Đặt bàn trực tuyến, Chăm sóc khách hàng thành viên và Báo cáo doanh thu), được xây dựng phục vụ **Đồ án 3 (HUST)**.

---

## 1. Công Nghệ Sử Dụng

- **Backend:** Java 21, Spring Boot 3.4.13, Spring Security (JWT Stateless), Spring Data JPA (Hibernate), WebSocket (STOMP), Swagger / OpenAPI
- **Frontend:** Angular 21 (Standalone Components), TypeScript 5.9, RxJS, Material Symbols
- **Database:** PostgreSQL (hỗ trợ Neon PostgreSQL Cloud)

---

## 2. Chức Năng Theo Vai Trò

### 🌐 Khách Hàng (Public Landing & Customer Portal)
- **Trang chủ & Thực đơn trực tuyến:** Giới thiệu nhà hàng, xem thực đơn **8 nhóm món** (*Khai vị, Salad, Mì Ý & Cơm, Pizza, Món chính, Món ăn kèm, Tráng miệng, Đồ uống*) với thanh ghim tự động theo vị trí cuộn.
- **Đặt bàn từ xa:** Chọn ngày trên lịch và khung giờ mở cửa (10:00 – 21:00) không cần đăng nhập.
- **Thành viên (SĐT + PIN 6 số):** Tự động đồng bộ danh sách khách hàng tại quầy, theo dõi lịch sử đặt bàn, lịch sử hóa đơn và điểm tích lũy.

### 🍽️ Phục Vụ & Thu Ngân (`ROLE_STAFF`)
- **Sơ đồ 20 bàn (3 khu vực):** *Tầng 1 – Sảnh chính*, *Tầng 2 – Phòng VIP*, *Sân vườn ngoài trời*; lọc theo khu vực và bấm chip lọc trạng thái (*Tất cả, Trống, Có khách, Đang dọn, Đặt trước*).
- **Gọi món POS:** Hiển thị món theo trình tự bữa ăn có dòng ngăn cách danh mục, tìm nhanh theo tên/mã món, gửi bếp, chuyển bàn, hủy bàn, xác nhận dọn bàn.
- **Thông báo Popup Realtime:** Tự động bật popup thông báo (tự ẩn sau 5 giây) khi Bếp chuyển món sang trạng thái nấu xong (`READY`).
- **Quầy Thu Ngân & In Bill K80:** Hỗ trợ áp mã giảm giá (Voucher), đổi điểm thành viên, tính thuế VAT 10%, thanh toán Tiền mặt / Chuyển khoản QR / Quẹt thẻ POS, chặn thanh toán hóa đơn trống và in hóa đơn khổ nhiệt K80.
- **Hóa đơn trong ngày & Đặt trước:** Tra cứu/in lại hóa đơn trong ngày; duyệt, gán bàn thông minh và check-in đơn đặt trước (*Hôm nay, Ngày mai, 7 ngày tới, Lịch sử*).

### 👨‍🍳 Bếp / Bar (`ROLE_CHEF`)
- **Màn hình KDS tối ưu:** Bố cục 2 vùng (2/3 trái *Đang nấu*, 1/3 phải *Chờ xác nhận*), thẻ vuông hiển thị tối đa 18 món/khung hình để hạn chế cuộn trang.
- **Thuật toán điều phối bếp thông minh (`KitchenSchedulingService`):** Ưu tiên khai vị & đồ uống, giữ tráng miệng ở cuối khi bàn còn món chính, cộng điểm chờ chống đói tiến trình (Aging), gom mẻ cùng món và ưu tiên nhẹ bàn nhỏ.
- **Xử lý hủy món:** Nhận cảnh báo và xác nhận hủy món khi nhân viên gửi yêu cầu hủy lúc bếp đang nấu.

### 📊 Quản Lý (`ROLE_MANAGER`) & Quản Trị Viên (`ROLE_ADMIN`)
- **Quản Lý (`ROLE_MANAGER`):** Vận hành Sơ đồ bàn, Thu ngân, Đặt trước; quản lý Thực đơn (thêm/sửa/tạm ngưng/hết món, sắp xếp cột), Khách hàng thân thiết (tạo/sửa/khóa-mở tài khoản), xem Danh bạ nhân sự, Lịch sử hóa đơn toàn quán và Báo cáo doanh thu.
- **Quản Trị Viên (`ROLE_ADMIN`):** Thiết lập cấu trúc Phòng & Bàn (thêm khu vực, thêm/sửa/xóa bàn), quản lý Thực đơn, Khách hàng, toàn quyền Nhân sự (tạo tài khoản, phân quyền, khóa/mở, đặt lại mật khẩu), Lịch sử hóa đơn toàn quán và Báo cáo doanh thu.
- **Báo cáo & Thống kê:** Lọc theo *Hôm nay / 7 ngày / 30 ngày / Từ ngày – Đến ngày*, 4 thẻ KPI, biểu đồ cột doanh thu theo ngày, tỷ trọng phương thức thanh toán và Top món bán chạy nhất.

---

## 3. Cấu Trúc Thư Mục

```text
Project 3/
├── backend/                     # Spring Boot API Server (Java 21, port 8080, context /api)
│   ├── pom.xml
│   └── src/main/java/com/restaurant/app/
│       ├── config/              # Security, DataInitializer (seed bàn, thực đơn 8 danh mục)
│       ├── controller/          # REST Controllers (Auth, Table, Order, Kitchen, Bill, Report, Reservation, Public)
│       ├── dto/                 # Request & Response DTOs
│       ├── entity/              # JPA Entities & Enums
│       ├── repository/          # Spring Data JPA Repositories
│       ├── security/            # JWT Filter & UserDetailsService
│       └── service/             # Business Logic & KitchenSchedulingService
├── frontend/                    # Angular 21 SPA (port 4200, proxy /api -> 8080)
│   ├── package.json
│   └── src/app/
│       ├── components/          # Sidebar, Topbar, ToastContainer
│       ├── core/                # AuthGuard, Interceptor, Models, Services
│       └── pages/               # Landing, Login, Waiter, Checkout, Kitchen, Admin, Reservations, StaffBills
├── schema.sql                   # Script khởi tạo schema & dữ liệu mẫu PostgreSQL
├── DATABASE_DESIGN.md           # Tài liệu thiết kế cơ sở dữ liệu
├── PROJECT_SPEC.md              # Đặc tả yêu cầu hệ thống
├── BAO_CAO_TIEN_DO_DO_AN_3.md   # Báo cáo tiến độ đồ án
└── README.md
```

---

## 4. Hướng Dẫn Chạy Dự Án

### Yêu cầu môi trường
- **JDK 21** & **Maven 3.9+**
- **Node.js 20+** & **npm**
- **PostgreSQL** (hoặc chuỗi kết nối Neon PostgreSQL cấu hình trong `backend/src/main/resources/application.yml`)

### Bước 1: Chạy Backend (Port `8080`)
```powershell
cd backend
mvn spring-boot:run
```
> Khi khởi động lần đầu, `DataInitializer` sẽ tự động kiểm tra constraints, chuẩn hóa 20 bàn ăn, đồng bộ thực đơn 8 danh mục và mật khẩu BCrypt mặc định.

### Bước 2: Chạy Frontend (Port `4200`)
```powershell
cd frontend
npm install
npm start
```
Truy cập ứng dụng tại: **http://localhost:4200**

---

## 5. Tài Khoản Trải Nghiệm Nhanh

Mật khẩu mặc định cho tất cả tài khoản nội bộ: **`123456`**

| Vai trò | Tên đăng nhập | Mô tả quyền |
| :--- | :--- | :--- |
| **Quản Trị Viên (`ROLE_ADMIN`)** | `admin` | Phòng bàn, Thực đơn, Khách hàng, Nhân sự, Hóa đơn, Báo cáo |
| **Quản Lý (`ROLE_MANAGER`)** | `manager` | Sơ đồ bàn, Thu ngân, Thực đơn, Khách hàng, Danh bạ NV, Hóa đơn, Báo cáo, Đặt trước |
| **Phục Vụ (`ROLE_STAFF`)** | `waiter1` | Sơ đồ bàn, Gọi món POS, Thu ngân, Hóa đơn trong ngày, Đặt trước |
| **Đầu Bếp (`ROLE_CHEF`)** | `chef1` | Màn hình Bếp KDS |
