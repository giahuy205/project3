-- ====================================================================
-- HỆ THỐNG QUẢN LÝ NHÀ HÀNG (RESTAURANT MANAGEMENT SYSTEM)
-- DATABASE INITIALIZATION SCRIPT (POSTGRESQL)
-- ĐỒ ÁN 3 - HUST
-- ====================================================================

-- 1. XÓA CÁC BẢNG NẾU ĐÃ TỒN TẠI (THEO THỨ TỰ NGƯỢC LẠI ĐỂ TRÁNH RÀNG BUỘC FK)
DROP TABLE IF EXISTS shift_assignments CASCADE;
DROP TABLE IF EXISTS staff_unavailability CASCADE;
DROP TABLE IF EXISTS work_shifts CASCADE;
DROP TABLE IF EXISTS recipes CASCADE;
DROP TABLE IF EXISTS stock_issue_details CASCADE;
DROP TABLE IF EXISTS stock_issues CASCADE;
DROP TABLE IF EXISTS stock_receipt_details CASCADE;
DROP TABLE IF EXISTS stock_receipts CASCADE;
DROP TABLE IF EXISTS inventory_items CASCADE;
DROP TABLE IF EXISTS point_transactions CASCADE;
DROP TABLE IF EXISTS bills CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS reservations CASCADE;
DROP TABLE IF EXISTS dining_tables CASCADE;
DROP TABLE IF EXISTS areas CASCADE;
DROP TABLE IF EXISTS dishes CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS vouchers CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS restaurant_configs CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS branches CASCADE;

-- ====================================================================
-- 2. TẠO CÁC BẢNG DỮ LIỆU CỐT LÕI (23 BẢNG)
-- ====================================================================

-- 2.1. Chi nhánh
CREATE TABLE branches (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    address VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.2. Tài khoản nhân viên
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_STAFF', 'ROLE_CHEF')),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.3. Cấu hình hệ thống động
CREATE TABLE restaurant_configs (
    id BIGSERIAL PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    config_key VARCHAR(100) NOT NULL,
    config_value TEXT NOT NULL,
    description VARCHAR(255),
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_branch_config_key UNIQUE(branch_id, config_key)
);

-- 2.4. Khu vực / Tầng
CREATE TABLE areas (
    id BIGSERIAL PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.5. Bàn ăn
CREATE TABLE dining_tables (
    id BIGSERIAL PRIMARY KEY,
    area_id BIGINT NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
    table_number VARCHAR(20) NOT NULL,
    capacity INT NOT NULL DEFAULT 4 CHECK (capacity > 0),
    status VARCHAR(20) DEFAULT 'EMPTY' CHECK (status IN ('EMPTY', 'OCCUPIED', 'RESERVED', 'CLEANING')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.6. Khách hàng
CREATE TABLE customers (
    id BIGSERIAL PRIMARY KEY,
    phone VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    points INT DEFAULT 0 CHECK (points >= 0),
    total_spent DECIMAL(12,2) DEFAULT 0.00 CHECK (total_spent >= 0),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.7. Mã giảm giá / Vouchers
CREATE TABLE vouchers (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('PERCENT', 'FIXED_AMOUNT')),
    discount_value DECIMAL(12,2) NOT NULL CHECK (discount_value > 0),
    max_discount DECIMAL(12,2),
    min_order_amount DECIMAL(12,2) DEFAULT 0.00,
    valid_from TIMESTAMPTZ NOT NULL,
    valid_to TIMESTAMPTZ NOT NULL,
    usage_limit INT DEFAULT 0,
    used_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.8. Đặt bàn trước
CREATE TABLE reservations (
    id BIGSERIAL PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    table_id BIGINT REFERENCES dining_tables(id) ON DELETE SET NULL,
    customer_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    guest_count INT NOT NULL CHECK (guest_count > 0),
    reservation_time TIMESTAMPTZ NOT NULL,
    deposit_amount DECIMAL(12,2) DEFAULT 0.00,
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.9. Danh mục món
CREATE TABLE categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE
);

-- 2.10. Món ăn / Đồ uống
CREATE TABLE dishes (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(12,2) NOT NULL CHECK (price >= 0),
    original_price DECIMAL(12,2),
    scheduled_price DECIMAL(12,2),
    price_effective_date DATE,
    preparation_time INT NOT NULL DEFAULT 15 CHECK (preparation_time > 0),
    station VARCHAR(30) DEFAULT 'KITCHEN_HOT' CHECK (station IN ('KITCHEN_HOT', 'KITCHEN_COLD', 'BAR', 'GRILL')),
    image_url VARCHAR(500),
    description TEXT,
    unit VARCHAR(20) DEFAULT 'Đĩa',
    is_available BOOLEAN DEFAULT TRUE,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.11. Đơn gọi món (Orders)
CREATE TABLE orders (
    id BIGSERIAL PRIMARY KEY,
    order_code VARCHAR(30) NOT NULL UNIQUE,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    table_id BIGINT REFERENCES dining_tables(id) ON DELETE SET NULL,
    staff_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    customer_name VARCHAR(100),
    order_type VARCHAR(20) DEFAULT 'DINE_IN' CHECK (order_type IN ('DINE_IN', 'TAKE_AWAY')),
    status VARCHAR(20) DEFAULT 'SERVING' CHECK (status IN ('PENDING', 'SERVING', 'COMPLETED', 'CANCELLED')),
    total_amount DECIMAL(12,2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.12. Chi tiết món trong đơn (Order Items & Bếp KDS)
CREATE TABLE order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    dish_id BIGINT NOT NULL REFERENCES dishes(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),
    price_at_order DECIMAL(12,2) NOT NULL,
    notes VARCHAR(255),
    kitchen_status VARCHAR(20) DEFAULT 'PENDING' CHECK (kitchen_status IN ('PENDING', 'COOKING', 'READY', 'SERVED', 'CANCELLED')),
    cancel_reason VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.13. Hóa đơn thanh toán (Bills)
CREATE TABLE bills (
    id BIGSERIAL PRIMARY KEY,
    bill_code VARCHAR(30) NOT NULL UNIQUE,
    order_id BIGINT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
    customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    voucher_id BIGINT REFERENCES vouchers(id) ON DELETE SET NULL,
    cashier_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    subtotal DECIMAL(12,2) NOT NULL,
    discount_amount DECIMAL(12,2) DEFAULT 0.00,
    points_used INT DEFAULT 0,
    points_discount DECIMAL(12,2) DEFAULT 0.00,
    vat_rate DECIMAL(5,2) DEFAULT 10.00,
    vat_amount DECIMAL(12,2) DEFAULT 0.00,
    final_amount DECIMAL(12,2) NOT NULL CHECK (final_amount >= 0),
    received_amount DECIMAL(12,2) DEFAULT 0.00,
    change_amount DECIMAL(12,2) DEFAULT 0.00,
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('CASH', 'TRANSFER', 'POS')),
    transaction_ref VARCHAR(100),
    payment_status VARCHAR(20) DEFAULT 'PAID' CHECK (payment_status IN ('PAID', 'REFUNDED')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.14. Lịch sử tích / tiêu điểm
CREATE TABLE point_transactions (
    id BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    points_change INT NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('EARN', 'REDEEM', 'EXPIRED', 'ADJUST')),
    description VARCHAR(255),
    expired_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.15. Danh mục nguyên vật liệu kho
CREATE TABLE inventory_items (
    id BIGSERIAL PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    name VARCHAR(150) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    current_stock DECIMAL(10,3) DEFAULT 0.000 CHECK (current_stock >= 0),
    min_threshold DECIMAL(10,3) DEFAULT 5.000,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.16. Phiếu nhập kho
CREATE TABLE stock_receipts (
    id BIGSERIAL PRIMARY KEY,
    receipt_code VARCHAR(30) NOT NULL UNIQUE,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    supplier_name VARCHAR(150),
    created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    total_cost DECIMAL(12,2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.17. Chi tiết phiếu nhập kho
CREATE TABLE stock_receipt_details (
    id BIGSERIAL PRIMARY KEY,
    receipt_id BIGINT NOT NULL REFERENCES stock_receipts(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    quantity DECIMAL(10,3) NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(12,2) NOT NULL CHECK (unit_price >= 0)
);

-- 2.18. Phiếu xuất kho
CREATE TABLE stock_issues (
    id BIGSERIAL PRIMARY KEY,
    issue_code VARCHAR(30) NOT NULL UNIQUE,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    reason VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.19. Chi tiết phiếu xuất kho
CREATE TABLE stock_issue_details (
    id BIGSERIAL PRIMARY KEY,
    issue_id BIGINT NOT NULL REFERENCES stock_issues(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    quantity DECIMAL(10,3) NOT NULL CHECK (quantity > 0)
);

-- 2.20. Công thức định lượng (BOM - Recipes)
CREATE TABLE recipes (
    id BIGSERIAL PRIMARY KEY,
    dish_id BIGINT NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
    inventory_item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    quantity_needed DECIMAL(10,3) NOT NULL CHECK (quantity_needed > 0),
    wastage_percentage DECIMAL(5,2) DEFAULT 0.00 CHECK (wastage_percentage >= 0),
    notes VARCHAR(255),
    CONSTRAINT uq_dish_inventory_item UNIQUE (dish_id, inventory_item_id)
);

-- 2.21. Định nghĩa ca làm việc
CREATE TABLE work_shifts (
    id BIGSERIAL PRIMARY KEY,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    min_staff INT DEFAULT 3 CHECK (min_staff > 0),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2.22. Nhân viên đăng ký lịch bận / nghỉ
CREATE TABLE staff_unavailability (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    shift_id BIGINT REFERENCES work_shifts(id) ON DELETE CASCADE,
    unavailable_date DATE NOT NULL,
    reason VARCHAR(255),
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_staff_date_shift UNIQUE (user_id, unavailable_date, shift_id)
);

-- 2.23. Lịch phân công ca làm việc chính thức
CREATE TABLE shift_assignments (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    shift_id BIGINT NOT NULL REFERENCES work_shifts(id) ON DELETE RESTRICT,
    work_date DATE NOT NULL,
    role_in_shift VARCHAR(20),
    status VARCHAR(20) DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'ATTENDED', 'ABSENT', 'CANCELLED')),
    assigned_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_work_shift_date UNIQUE (user_id, work_date, shift_id)
);

-- ====================================================================
-- 3. TẠO INDEXES TỐI ƯU TRUY VẤN
-- ====================================================================
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_order_items_kitchen_status ON order_items(kitchen_status);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_dishes_category_id ON dishes(category_id);
CREATE INDEX idx_dining_tables_status ON dining_tables(status);
CREATE INDEX idx_vouchers_code ON vouchers(code);
CREATE INDEX idx_restaurant_configs_key ON restaurant_configs(config_key);
CREATE INDEX idx_reservations_time ON reservations(reservation_time);
CREATE INDEX idx_shift_assignments_work_date ON shift_assignments(work_date);
CREATE INDEX idx_staff_unavail_date ON staff_unavailability(unavailable_date);

-- ====================================================================
-- 4. DỮ LIỆU MẪU BAN ĐẦU (SEED DATA ĐỂ TEST VÀ DEMO)
-- ====================================================================

-- 4.1. Chi nhánh mặc định
INSERT INTO branches (id, name, address, phone, is_active)
VALUES (1, 'Nhà hàng Nom Nom', 'Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội', '02438682222', TRUE);

-- 4.2. Cấu hình vận hành mặc định
INSERT INTO restaurant_configs (branch_id, config_key, config_value, description) VALUES
(1, 'OPENING_TIME', '08:00', 'Giờ mở cửa phục vụ hàng ngày'),
(1, 'CLOSING_TIME', '22:30', 'Giờ đóng cửa nhà hàng'),
(1, 'DEFAULT_VAT_RATE', '10.00', 'Thuế suất VAT (%) mặc định trên hóa đơn'),
(1, 'EARN_POINT_RATE', '100000', 'Chi tiêu 100.000 VNĐ được tích 1 điểm'),
(1, 'REDEEM_POINT_RATE', '1000', '1 điểm quy đổi thành 1.000 VNĐ khi thanh toán'),
(1, 'POINT_VALIDITY_DAYS', '365', 'Thời hạn sử dụng điểm tích lũy (ngày)');

-- 4.3. Tài khoản mẫu 4 roles (Mật khẩu mặc định: 123456 - hash BCrypt $2a$10$7EqJtq98hPqEX7fNZaFWoO.8/K0dF1E7t60n/Z.X4E17sQy/O2tOa)
INSERT INTO users (branch_id, username, password_hash, full_name, role, phone) VALUES
(1, 'admin', '$2a$10$7EqJtq98hPqEX7fNZaFWoO.8/K0dF1E7t60n/Z.X4E17sQy/O2tOa', 'Nguyễn Chủ Quán (Admin)', 'ROLE_ADMIN', '0912000001'),
(1, 'manager', '$2a$10$7EqJtq98hPqEX7fNZaFWoO.8/K0dF1E7t60n/Z.X4E17sQy/O2tOa', 'Trần Quản Lý (Manager)', 'ROLE_MANAGER', '0912000002'),
(1, 'waiter1', '$2a$10$7EqJtq98hPqEX7fNZaFWoO.8/K0dF1E7t60n/Z.X4E17sQy/O2tOa', 'Lê Phục Vụ (Staff/Cashier)', 'ROLE_STAFF', '0912000003'),
(1, 'chef1', '$2a$10$7EqJtq98hPqEX7fNZaFWoO.8/K0dF1E7t60n/Z.X4E17sQy/O2tOa', 'Phạm Bếp Trưởng (Chef)', 'ROLE_CHEF', '0912000004');

-- 4.4. Khu vực & Bàn ăn
INSERT INTO areas (id, branch_id, name) VALUES
(1, 1, 'Tầng 1 - Sảnh chính'),
(2, 1, 'Tầng 2 - Phòng VIP'),
(3, 1, 'Sân vườn ngoài trời');

INSERT INTO dining_tables (area_id, table_number, capacity, status) VALUES
-- Tầng 1 - Sảnh chính (10 bàn)
(1, 'T1-01', 2, 'EMPTY'),
(1, 'T1-02', 2, 'EMPTY'),
(1, 'T1-03', 4, 'EMPTY'),
(1, 'T1-04', 4, 'EMPTY'),
(1, 'T1-05', 4, 'EMPTY'),
(1, 'T1-06', 4, 'EMPTY'),
(1, 'T1-07', 4, 'EMPTY'),
(1, 'T1-08', 6, 'EMPTY'),
(1, 'T1-09', 6, 'EMPTY'),
(1, 'T1-10', 6, 'EMPTY'),
-- Tầng 2 - Phòng VIP (5 bàn)
(2, 'VIP-01', 6, 'EMPTY'),
(2, 'VIP-02', 8, 'EMPTY'),
(2, 'VIP-03', 8, 'EMPTY'),
(2, 'VIP-04', 10, 'EMPTY'),
(2, 'VIP-05', 12, 'EMPTY'),
-- Sân vườn ngoài trời (5 bàn)
(3, 'SV-01', 4, 'EMPTY'),
(3, 'SV-02', 4, 'EMPTY'),
(3, 'SV-03', 4, 'EMPTY'),
(3, 'SV-04', 6, 'EMPTY'),
(3, 'SV-05', 6, 'EMPTY');

-- 4.5. Danh mục món ăn
INSERT INTO categories (id, name, description, display_order) VALUES
(1, 'Khai vị', 'Salad phô mai tươi và các món khai vị nhẹ', 1),
(2, 'Mì Ý & Món Chính', 'Mì Ý thủ công và bít tết nướng lò', 2),
(3, 'Pizza Lò Củi', 'Pizza nướng lò củi truyền thống phong cách 4P', 3),
(4, 'Đồ uống', 'Trà trái cây, bia thủ công và nước giải khát', 4),
(5, 'Tráng miệng', 'Bánh ngọt Ý và kem mát lạnh', 5);

-- 4.6. Món ăn mẫu (50 món tinh chọn chia đều 5 danh mục)
INSERT INTO dishes (category_id, name, price, original_price, preparation_time, station, unit, image_url, description, is_available) VALUES
-- 1. Khai vị (10 món)
(1, 'Salad Phô Mai Burrata Tươi', 145000, NULL, 5, 'KITCHEN_COLD', 'Đĩa', 'https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?w=500', 'Phô mai Burrata nhà làm béo mịn ăn kèm cà chua bi và sốt pesto', TRUE),
(1, 'Salad lườn ngỗng hun khói', 75000, NULL, 5, 'KITCHEN_COLD', 'Đĩa', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500', 'Salad rau củ tươi cùng lườn ngỗng sốt giấm đen balsamic', TRUE),
(1, 'Khoai tây chiên lắc phô mai', 45000, 50000, 7, 'KITCHEN_HOT', 'Đĩa', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500', 'Khoai tây giòn rụm phủ bột phô mai béo ngậy', TRUE),
(1, 'Mực Chiên Giòn Calamari', 115000, NULL, 8, 'KITCHEN_HOT', 'Đĩa', 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500', 'Mực ống tẩm bột chiên giòn chấm sốt tartar chanh tươi', TRUE),
(1, 'Salad Caesar Gà Nướng', 95000, NULL, 6, 'KITCHEN_COLD', 'Đĩa', 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=500', 'Xà lách giòn, ức gà áp chảo, bánh mì nướng giòn và sốt Caesar', TRUE),
(1, 'Súp Bí Đỏ Kem Tươi', 65000, NULL, 6, 'KITCHEN_HOT', 'Bát', 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?w=500', 'Súp bí đỏ nghiền mịn hòa quyện kem tươi béo nhẹ và hạt bí rang', TRUE),
(1, 'Súp Nấm Truffle & Bánh Mì Bơ Tỏi', 85000, NULL, 7, 'KITCHEN_HOT', 'Bát', 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=500', 'Súp nấm rừng thơm hương dầu Truffle ăn kèm bánh mì nướng giòn', TRUE),
(1, 'Bánh Mì Bơ Tỏi Nướng Phô Mai', 55000, NULL, 6, 'KITCHEN_HOT', 'Phần', 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=500', 'Bánh mì baguette phủ bơ tỏi thơm lừng và phô mai kéo sợi', TRUE),
(1, 'Cá Hồi Xông Khói Cuộn Bơ', 135000, NULL, 5, 'KITCHEN_COLD', 'Đĩa', 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500', 'Cá hồi Na Uy xông khói cuộn bơ sáp, nụ bạch hoa và sốt chanh', TRUE),
(1, 'Khoai Tây Nghiền Phô Mai Đút Lò', 75000, NULL, 8, 'KITCHEN_HOT', 'Phần', 'https://images.unsplash.com/photo-1568901346375-23c9452c58cd?w=500', 'Khoai tây nghiền mịn phủ phô mai Mozzarella nướng vàng ruộm', TRUE),
-- 2. Mì Ý & Món Chính (10 món)
(2, 'Mì Ý Sốt Kem Cua', 195000, NULL, 12, 'KITCHEN_HOT', 'Đĩa', 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=500', 'Sợi mì Ý tươi hòa quyện sốt kem cà chua béo ngậy và thịt cua ngọt thanh', TRUE),
(2, 'Mì Ý Bò Bằm Bolognese', 165000, NULL, 12, 'KITCHEN_HOT', 'Đĩa', 'https://images.unsplash.com/photo-1598866594230-a7c12756260f?w=500', 'Thịt bò Úc hầm chậm cùng cà chua, rượu vang đỏ và phô mai bào', TRUE),
(2, 'Bò bít tết sốt tiêu đen', 185000, 210000, 18, 'KITCHEN_HOT', 'Phần', 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500', 'Bò Mỹ nướng mềm ngọt ăn kèm khoai nghiền và sốt tiêu đen', TRUE),
(2, 'Mì Ý Carbonara Thịt Xông Khói', 155000, NULL, 11, 'KITCHEN_HOT', 'Đĩa', 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=500', 'Mì Ý sốt kem trứng Parmesan béo ngậy cùng thịt ba chỉ xông khói', TRUE),
(2, 'Mì Ý Hải Sản Sốt Cà Chua Cay', 185000, NULL, 13, 'KITCHEN_HOT', 'Đĩa', 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=500', 'Tôm sú, mực tươi và nghêu xào sốt cà chua tỏi ớt đậm đà', TRUE),
(2, 'Mì Ý Pesto Húng Quế & Tôm Nướng', 175000, NULL, 12, 'KITCHEN_HOT', 'Đĩa', 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500', 'Sốt Pesto lá húng quế tươi xay cùng hạt thông và tôm sú nướng', TRUE),
(2, 'Nui Bỏ Lò Phô Mai (Mac & Cheese)', 135000, NULL, 14, 'KITCHEN_HOT', 'Phần', 'https://images.unsplash.com/photo-1543339494-b4cd4f7ba686?w=500', 'Nui ống đút lò cùng 3 loại phô mai béo ngậy vàng giòn mặt', TRUE),
(2, 'Cơm Ý Risotto Nấm Truffle', 215000, NULL, 16, 'KITCHEN_HOT', 'Đĩa', 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=500', 'Gạo Ý nấu chậm trong nước dùng nấm, bơ lạt và dầu Truffle', TRUE),
(2, 'Cá Hồi Áp Chảo Sốt Chanh Dây', 225000, NULL, 15, 'KITCHEN_HOT', 'Phần', 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=500', 'Phi-lê cá hồi áp chảo da giòn ăn kèm măng tây và sốt chanh dây', TRUE),
(2, 'Sườn Non Nướng Sốt BBQ Mật Ong', 245000, NULL, 18, 'KITCHEN_HOT', 'Phần', 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500', 'Sườn heo nướng chậm mềm rục phủ sốt BBQ mật ong thơm lừng', TRUE),
-- 3. Pizza Lò Củi (10 món)
(3, 'Pizza 4 Loại Phô Mai (4 Cheese)', 245000, NULL, 12, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500', 'Mozzarella, Parmesan, Camembert và Blue Cheese nướng lò củi rưới mật ong', TRUE),
(3, 'Pizza Burrata & Thịt Nguội Parma', 285000, NULL, 12, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500', 'Phô mai Burrata tươi nguyên quả kết hợp thịt nguội Parma và rau rocket', TRUE),
(3, 'Pizza Cá Hồi Nướng Teriyaki', 235000, NULL, 12, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500', 'Sự kết hợp Ý – Nhật với cá hồi áp chảo, sốt Teriyaki và rong biển', TRUE),
(3, 'Pizza Margherita Cổ Điển', 175000, NULL, 10, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=500', 'Sốt cà chua San Marzano, phô mai Mozzarella tươi và lá húng quế', TRUE),
(3, 'Pizza Xúc Xích Pepperoni Cay', 195000, NULL, 11, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500', 'Xúc xích Pepperoni nhập khẩu nướng giòn trên nền sốt cà chua và phô mai', TRUE),
(3, 'Pizza Hải Sản Sốt Pesto', 240000, NULL, 12, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1595854341625-f33ee10dbf94?w=500', 'Tôm, mực tươi và sò điệp phủ sốt Pesto thơm nồng mùi húng quế', TRUE),
(3, 'Pizza Nấm Truffle & Phô Mai Kem', 255000, NULL, 12, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=500', 'Nấm mỡ, nấm hương nướng cùng sốt kem nấm Truffle và phô mai tươi', TRUE),
(3, 'Pizza Gà Nướng BBQ & Hành Tây', 185000, NULL, 11, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=500', 'Thịt gà xé nướng sốt BBQ đậm vị kết hợp hành tây tím và phô mai', TRUE),
(3, 'Pizza Thịt Nguội & Dứa Hawaii', 180000, NULL, 11, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=500', 'Thịt nguội Jambon mặn mà cân bằng cùng vị chua ngọt của dứa tươi', TRUE),
(3, 'Pizza Bò Bằm & Ngô Ngọt', 190000, NULL, 11, 'KITCHEN_HOT', 'Chiếc', 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=500', 'Thịt bò bằm xào thơm cùng bắp ngọt Mỹ và phô mai Mozzarella', TRUE),
-- 4. Đồ uống (10 món)
(4, 'Trà Yuzu Mật Ong', 45000, NULL, 3, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500', 'Thanh mát vị thanh yên Nhật Bản kết hợp mật ong rừng', TRUE),
(4, 'Trà đào cam sả', 35000, NULL, 3, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500', 'Thơm nồng hương sả, mát lạnh vị cam vàng và đào ngâm', TRUE),
(4, 'Bia Thủ Công Craft IPA', 75000, NULL, 2, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=500', 'Bia thủ công ủ hoa bia thơm nồng hương cam chanh', TRUE),
(4, 'Bia Heineken lon', 25000, NULL, 1, 'BAR', 'Lon', 'https://images.unsplash.com/photo-1608270197972-749e49eb7297?w=500', 'Bia ướp lạnh sảng khoái', TRUE),
(4, 'Nước Ép Cam Tươi', 45000, NULL, 3, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=500', 'Cam vàng vắt tươi nguyên chất không đường, giàu vitamin C', TRUE),
(4, 'Nước Ép Dưa Hấu Bạc Hà', 42000, NULL, 3, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=500', 'Dưa hấu đỏ ép lạnh giải nhiệt cùng lá bạc hà thơm mát', TRUE),
(4, 'Soda Chanh Dây Tươi', 40000, NULL, 2, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500', 'Chanh dây tươi sủi bọt ga mát lạnh sảng khoái', TRUE),
(4, 'Soda Việt Quất & Bạc Hà', 45000, NULL, 2, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500', 'Mứt việt quất chua ngọt kết hợp soda và chanh tươi', TRUE),
(4, 'Trà Vải Hoa Hồng', 48000, NULL, 3, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500', 'Trà ô long ủ lạnh cùng vải thiều mọng nước và hương hoa hồng', TRUE),
(4, 'Cà Phê Latte Nóng / Đá', 49000, NULL, 3, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=500', 'Espresso đậm đà hòa quyện cùng sữa tươi thanh trùng béo mịn', TRUE),
-- 5. Tráng miệng (10 món)
(5, 'Bánh Tiramisu Cổ Điển', 75000, NULL, 3, 'KITCHEN_COLD', 'Phần', 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=500', 'Bánh tiramisu mềm mịn vị cà phê Espresso và kem Mascarpone', TRUE),
(5, 'Kem dừa Côn Đảo', 40000, NULL, 2, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=500', 'Kem dừa béo thơm rắc dừa nạo và đậu phộng rang', TRUE),
(5, 'Panna Cotta Sốt Dâu Rừng', 65000, NULL, 3, 'KITCHEN_COLD', 'Phần', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=500', 'Pudding kem tươi Ý tan chảy phủ sốt dâu tây chua ngọt', TRUE),
(5, 'Bánh Phô Mai Nướng Basque (Cheesecake)', 85000, NULL, 3, 'KITCHEN_COLD', 'Phần', 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500', 'Cheesecake cháy cạnh thơm mùi caramen, bên trong béo mịn', TRUE),
(5, 'Bánh Sô-cô-la Tan Chảy (Lava Cake)', 89000, NULL, 8, 'KITCHEN_HOT', 'Phần', 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=500', 'Bánh sô-cô-la nướng nóng nhân chảy dùng kèm 1 viên kem Vani', TRUE),
(5, 'Kem Gelato Vani & Hạt Dẻ Cười', 65000, NULL, 2, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500', 'Kem Ý ít béo vị Vani Madagascar và hạt dẻ cười bùi thơm', TRUE),
(5, 'Kem Gelato Matcha Nhật Bản', 65000, NULL, 2, 'BAR', 'Ly', 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=500', 'Bột trà xanh Uji Matcha nguyên chất vị thanh chát nhẹ', TRUE),
(5, 'Bánh Crème Brûlée Đường Cháy', 75000, NULL, 4, 'KITCHEN_COLD', 'Phần', 'https://images.unsplash.com/photo-1470324161839-ce2bb6fa6bc3?w=500', 'Kem trứng vani nướng với lớp đường caramen giòn rụm trên mặt', TRUE),
(5, 'Sữa Chua Hy Lạp & Trái Cây Tươi', 58000, NULL, 3, 'KITCHEN_COLD', 'Phần', 'https://images.unsplash.com/photo-1488477304112-4944851de03d?w=500', 'Sữa chua Hy Lạp dẻo mịn ăn kèm granola giòn và dâu việt quất', TRUE),
(5, 'Đĩa Hoa Quả Tươi Theo Mùa', 79000, NULL, 4, 'KITCHEN_COLD', 'Đĩa', 'https://images.unsplash.com/photo-1519996529931-28324d5a630e?w=500', 'Dưa hấu, dứa, kiwi, nho và táo tươi ướp lạnh mát lành', TRUE);

-- 4.7. Khách hàng thân thiết mẫu
INSERT INTO customers (phone, full_name, email, points, total_spent) VALUES
('0988111222', 'Hoàng Văn Khách', 'khach.hoang@gmail.com', 25, 2500000.00),
('0977333444', 'Vũ Thị Thành Viên', 'thanhvien.vu@gmail.com', 50, 5000000.00);

-- 4.8. Mã voucher mẫu
INSERT INTO vouchers (code, name, discount_type, discount_value, max_discount, min_order_amount, valid_from, valid_to, usage_limit, is_active) VALUES
('CHAOBANMOI', 'Giảm 10% chào mừng khách mới', 'PERCENT', 10.00, 50000.00, 200000.00, NOW() - INTERVAL '1 day', NOW() + INTERVAL '30 days', 100, TRUE),
('GIAM50K', 'Giảm trực tiếp 50.000 VNĐ cho đơn từ 500k', 'FIXED_AMOUNT', 50000.00, NULL, 500000.00, NOW() - INTERVAL '1 day', NOW() + INTERVAL '30 days', 50, TRUE);

-- 4.9. Nguyên liệu kho mẫu
INSERT INTO inventory_items (branch_id, name, unit, current_stock, min_threshold) VALUES
(1, 'Thịt bò Mỹ', 'kg', 25.500, 5.000),
(1, 'Tôm sú tươi', 'kg', 12.000, 3.000),
(1, 'Gạo tám xoan', 'kg', 80.000, 20.000),
(1, 'Bia Heineken', 'lon', 120.000, 24.000),
(1, 'Trà đào (túi lọc)', 'gói', 45.000, 10.000);

-- 4.10. Định lượng mẫu (BOM)
INSERT INTO recipes (dish_id, inventory_item_id, quantity_needed, wastage_percentage, notes) VALUES
(3, 1, 0.200, 10.00, '200g thịt bò nạc, hao hụt 10% khi rã đông và lọc mỡ'),
(4, 3, 0.150, 0.00, '150g gạo cho 1 dĩa cơm chiên'),
(5, 1, 0.150, 5.00, '150g bò nhúng lẩu'),
(5, 2, 0.200, 15.00, '200g tôm sú, hao hụt bóc vỏ đầu tôm 15%'),
(7, 4, 1.000, 0.00, '1 lon bia xuất kho');

-- 4.11. Ca làm việc mẫu
INSERT INTO work_shifts (branch_id, name, start_time, end_time, min_staff) VALUES
(1, 'Ca Sáng', '08:00:00', '13:00:00', 3),
(1, 'Ca Chiều', '13:00:00', '18:00:00', 3),
(1, 'Ca Tối (Cao điểm)', '18:00:00', '23:00:00', 5);

-- ====================================================================
-- KẾT THÚC SCRIPT KHỞI TẠO CSDL
-- ====================================================================

