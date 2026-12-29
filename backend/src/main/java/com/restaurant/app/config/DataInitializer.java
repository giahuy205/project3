package com.restaurant.app.config;

import com.restaurant.app.entity.User;
import com.restaurant.app.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        fixDatabaseSchemaAndConstraints();

        List<User> users = userRepository.findAll();
        for (User user : users) {
            boolean modified = false;

            // Tự động chuẩn hóa họ tên, xóa hậu tố vai trò trong ngoặc đơn như (Admin), (Manager), (Chef)...
            if (user.getFullName() != null && user.getFullName().contains("(")) {
                String cleanName = user.getFullName().replaceAll("\\s*\\([^)]*\\)", "").trim();
                user.setFullName(cleanName);
                modified = true;
                log.info(">>> Đã chuẩn hóa họ tên cho user '{}': '{}'", user.getUsername(), cleanName);
            }

            // Tự động đồng bộ mật khẩu 123456 chuẩn mã hóa BCrypt của hệ thống
            if (!passwordEncoder.matches("123456", user.getPasswordHash())) {
                user.setPasswordHash(passwordEncoder.encode("123456"));
                modified = true;
                log.info(">>> Đã đồng bộ mật khẩu chuẩn BCrypt cho user '{}' (Mật khẩu: 123456)", user.getUsername());
            }

            if (modified) {
                userRepository.save(user);
            }
        }
    }

    private void fixDatabaseSchemaAndConstraints() {
        try {
            // Cập nhật check constraint cho kitchen_status của order_items bao gồm CANCEL_REQUESTED
            jdbcTemplate.execute("ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_kitchen_status_check");
            jdbcTemplate.execute("ALTER TABLE order_items ADD CONSTRAINT order_items_kitchen_status_check " +
                    "CHECK (kitchen_status IN ('PENDING', 'COOKING', 'CANCEL_REQUESTED', 'READY', 'SERVED', 'CANCELLED'))");

            // Đảm bảo cột cancel_reason tồn tại
            jdbcTemplate.execute("ALTER TABLE order_items ADD COLUMN IF NOT EXISTS cancel_reason VARCHAR(255)");

            // Đảm bảo check constraint cho status của dishes bao gồm SUSPENDED
            jdbcTemplate.execute("ALTER TABLE dishes DROP CONSTRAINT IF EXISTS dishes_status_check");
            jdbcTemplate.execute("ALTER TABLE dishes ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'AVAILABLE'");
            jdbcTemplate.execute("ALTER TABLE dishes ADD CONSTRAINT dishes_status_check " +
                    "CHECK (status IN ('AVAILABLE', 'OUT_OF_STOCK', 'SUSPENDED'))");

            // Đảm bảo check constraint cho status của dining_tables bao gồm CLEANING
            jdbcTemplate.execute("ALTER TABLE dining_tables DROP CONSTRAINT IF EXISTS dining_tables_status_check");
            jdbcTemplate.execute("ALTER TABLE dining_tables ADD CONSTRAINT dining_tables_status_check " +
                    "CHECK (status IN ('EMPTY', 'OCCUPIED', 'RESERVED', 'CLEANING'))");

            // Đồng bộ tên chi nhánh thành Nhà hàng Nom Nom
            jdbcTemplate.execute("UPDATE branches SET name = 'Nhà hàng Nom Nom' WHERE id = 1 OR name LIKE '%Bách Khoa%'");

            // Đồng bộ trạm chế biến cho Bò bít tết sang KITCHEN_HOT (Bếp Nóng)
            jdbcTemplate.execute("UPDATE dishes SET station = 'KITCHEN_HOT' WHERE name ILIKE '%Bò bít tết%' OR station = 'GRILL'");

            // Đảm bảo bảng customers hỗ trợ mã PIN và trạng thái khóa/mở tài khoản
            jdbcTemplate.execute("ALTER TABLE customers ADD COLUMN IF NOT EXISTS pin_hash VARCHAR(255)");
            jdbcTemplate.execute("ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE");

            // Chuẩn hóa tên 8 bàn cũ sang mã ngắn gọn và bổ sung đủ 20 bàn cho quán
            seedAndNormalize20Tables();

            // Đồng bộ thực đơn tinh gọn phong cách Pizza 4P's
            seed4PStyleMenu();

            log.info(">>> Đã đồng bộ kiểm tra và cập nhật Check Constraints, Tên chi nhánh & Trạm bếp thành công!");
        } catch (Exception e) {
            log.warn(">>> Lưu ý khi cập nhật database constraints: {}", e.getMessage());
        }
    }

    private void seedAndNormalize20Tables() {
        String[][] renames = {
                {"Bàn 01", "T1-01"}, {"Bàn 02", "T1-02"}, {"Bàn 03", "T1-03"}, {"Bàn 04", "T1-04"},
                {"VIP 01", "VIP-01"}, {"VIP 02", "VIP-02"},
                {"Vườn 01", "SV-01"}, {"Vườn 02", "SV-02"}
        };
        for (String[] pair : renames) {
            Integer targetExists = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM dining_tables WHERE table_number = ?", Integer.class, pair[1]);
            if (targetExists != null && targetExists == 0) {
                jdbcTemplate.update("UPDATE dining_tables SET table_number = ? WHERE table_number = ?", pair[1], pair[0]);
            }
        }

        Object[][] tables = {
                {1L, "T1-01", 2}, {1L, "T1-02", 2}, {1L, "T1-03", 4}, {1L, "T1-04", 4}, {1L, "T1-05", 4},
                {1L, "T1-06", 4}, {1L, "T1-07", 4}, {1L, "T1-08", 6}, {1L, "T1-09", 6}, {1L, "T1-10", 6},
                {2L, "VIP-01", 6}, {2L, "VIP-02", 8}, {2L, "VIP-03", 8}, {2L, "VIP-04", 10}, {2L, "VIP-05", 12},
                {3L, "SV-01", 4}, {3L, "SV-02", 4}, {3L, "SV-03", 4}, {3L, "SV-04", 6}, {3L, "SV-05", 6}
        };
        for (Object[] tbl : tables) {
            Integer exists = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM dining_tables WHERE table_number = ?", Integer.class, tbl[1]);
            if (exists != null && exists == 0) {
                jdbcTemplate.update(
                        "INSERT INTO dining_tables (area_id, table_number, capacity, status) VALUES (?, ?, ?, 'EMPTY')",
                        tbl[0], tbl[1], tbl[2]);
            }
        }
    }

    private void seed4PStyleMenu() {
        // Đồng bộ sequence PostgreSQL tránh lỗi trùng PK khi đã có dữ liệu seed sẵn ID
        jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('categories', 'id'), COALESCE((SELECT MAX(id) FROM categories), 1))");
        jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('dishes', 'id'), COALESCE((SELECT MAX(id) FROM dishes), 1))");

        // Cập nhật và chuẩn hóa 8 danh mục theo thứ tự bữa ăn
        jdbcTemplate.update("UPDATE categories SET name = 'Khai vị', display_order = 1 WHERE id = 1");
        jdbcTemplate.update("UPDATE categories SET name = 'Mì Ý & Cơm', display_order = 3 WHERE id = 2");
        jdbcTemplate.update("UPDATE categories SET name = 'Pizza', display_order = 4 WHERE id = 3");
        jdbcTemplate.update("UPDATE categories SET name = 'Đồ uống', display_order = 8 WHERE id = 4");
        jdbcTemplate.update("UPDATE categories SET name = 'Tráng miệng', display_order = 7 WHERE id = 5");

        Object[][] extraCats = {
                {"Salad", "Các món rau trộn tươi mát", 2},
                {"Món chính", "Thịt nướng, cá hồi áp chảo & bít tết", 5},
                {"Món ăn kèm", "Bánh mì bơ tỏi, khoai tây & rau củ nướng", 6}
        };
        for (Object[] c : extraCats) {
            Integer catExists = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM categories WHERE name = ?", Integer.class, c[0]);
            if (catExists != null && catExists == 0) {
                jdbcTemplate.update(
                        "INSERT INTO categories (name, description, display_order, is_active) VALUES (?, ?, ?, TRUE)",
                        c[0], c[1], c[2]);
            } else {
                jdbcTemplate.update(
                        "UPDATE categories SET display_order = ?, is_active = TRUE WHERE name = ?",
                        c[2], c[0]);
            }
        }

        Long catKhaiVi = jdbcTemplate.queryForObject("SELECT id FROM categories WHERE name = 'Khai vị'", Long.class);
        Long catSalad = jdbcTemplate.queryForObject("SELECT id FROM categories WHERE name = 'Salad'", Long.class);
        Long catPasta = jdbcTemplate.queryForObject("SELECT id FROM categories WHERE name = 'Mì Ý & Cơm'", Long.class);
        Long catPizza = jdbcTemplate.queryForObject("SELECT id FROM categories WHERE name = 'Pizza'", Long.class);
        Long catMain = jdbcTemplate.queryForObject("SELECT id FROM categories WHERE name = 'Món chính'", Long.class);
        Long catSide = jdbcTemplate.queryForObject("SELECT id FROM categories WHERE name = 'Món ăn kèm'", Long.class);
        Long catDessert = jdbcTemplate.queryForObject("SELECT id FROM categories WHERE name = 'Tráng miệng'", Long.class);
        Long catDrink = jdbcTemplate.queryForObject("SELECT id FROM categories WHERE name = 'Đồ uống'", Long.class);

        // Phân bổ lại các món hiện có sang danh mục mới phù hợp
        jdbcTemplate.update("UPDATE dishes SET category_id = ? WHERE name IN ('Salad Phô Mai Burrata Tươi', 'Salad Caesar Gà Nướng', 'Salad lườn ngỗng hun khói')", catSalad);
        jdbcTemplate.update("UPDATE dishes SET category_id = ? WHERE name IN ('Khoai tây chiên lắc phô mai', 'Bánh Mì Bơ Tỏi Nướng Phô Mai', 'Khoai Tây Nghiền Phô Mai Đút Lò')", catSide);
        jdbcTemplate.update("UPDATE dishes SET category_id = ? WHERE name IN ('Bò bít tết sốt tiêu đen', 'Gà chiên mắm tỏi', 'Cá Hồi Áp Chảo Sốt Chanh Dây', 'Sườn Non Nướng Sốt BBQ Mật Ong')", catMain);

        // Ẩn mềm các món không phù hợp phong cách Ý - Nhật để giữ toàn vẹn hóa đơn cũ
        jdbcTemplate.update("UPDATE dishes SET is_deleted = TRUE, is_available = FALSE WHERE name IN ('Cơm rang dưa bò giòn', 'Lẩu Thái hải sản chua cay')");

        Object[][] dishes = {
                // 1. Khai vị
                {catKhaiVi, "Mực Chiên Giòn Calamari", 115000, 8, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500",
                        "Mực ống tẩm bột chiên giòn chấm sốt tartar chanh tươi"},
                {catKhaiVi, "Súp Bí Đỏ Kem Tươi", 65000, 6, "KITCHEN_HOT", "Bát",
                        "https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?w=500",
                        "Súp bí đỏ nghiền mịn hòa quyện kem tươi béo nhẹ và hạt bí rang"},
                {catKhaiVi, "Súp Nấm Truffle & Bánh Mì Bơ Tỏi", 85000, 7, "KITCHEN_HOT", "Bát",
                        "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=500",
                        "Súp nấm rừng thơm hương dầu Truffle ăn kèm bánh mì nướng giòn"},
                {catKhaiVi, "Cá Hồi Xông Khói Cuộn Bơ", 135000, 5, "KITCHEN_COLD", "Đĩa",
                        "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500",
                        "Cá hồi Na Uy xông khói cuộn bơ sáp, nụ bạch hoa và sốt chanh"},
                {catKhaiVi, "Sò Điệp Áp Chảo Sốt Bơ Chanh", 145000, 7, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500",
                        "Sò điệp Nhật áp chảo vàng cạnh dùng kèm sốt bơ chanh thảo mộc"},
                {catKhaiVi, "Bruschetta Cà Chua & Phô Mai Tươi", 79000, 5, "KITCHEN_COLD", "Đĩa",
                        "https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=500",
                        "Bánh mì nướng giòn phủ cà chua bi ướp dầu ô liu, tỏi và húng quế"},

                // 2. Salad
                {catSalad, "Salad Phô Mai Burrata Tươi", 145000, 5, "KITCHEN_COLD", "Đĩa",
                        "https://images.unsplash.com/photo-1592417817098-8fd3d9eb14a5?w=500",
                        "Phô mai Burrata nhà làm béo mịn ăn kèm cà chua bi và sốt pesto"},
                {catSalad, "Salad Caesar Gà Nướng", 95000, 6, "KITCHEN_COLD", "Đĩa",
                        "https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=500",
                        "Xà lách giòn, ức gà áp chảo, bánh mì nướng giòn và sốt Caesar"},
                {catSalad, "Salad Cá Hồi Na Uy & Bơ Sáp", 155000, 6, "KITCHEN_COLD", "Đĩa",
                        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500",
                        "Cá hồi tươi thái lát, bơ sáp, xà lách hỗn hợp và sốt mè rang Nhật"},
                {catSalad, "Salad Rocket Thịt Nguội Parma", 149000, 5, "KITCHEN_COLD", "Đĩa",
                        "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500",
                        "Rau rocket đắng nhẹ kết hợp thịt nguội Parma, phô mai Parmesan bào và giấm Balsamic"},
                {catSalad, "Salad Bò Áp Chảo Sốt Mè Rang", 139000, 7, "KITCHEN_COLD", "Đĩa",
                        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500",
                        "Thịt bò Úc áp chảo tái vừa trên nền rau xanh giòn và cà chua bi"},

                // 3. Mì Ý & Cơm
                {catPasta, "Mì Ý Sốt Kem Cua", 195000, 12, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=500",
                        "Sợi mì Ý tươi hòa quyện sốt kem cà chua béo ngậy và thịt cua ngọt thanh"},
                {catPasta, "Mì Ý Bò Bằm Bolognese", 165000, 12, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1598866594230-a7c12756260f?w=500",
                        "Thịt bò Úc hầm chậm cùng cà chua, rượu vang đỏ và phô mai bào"},
                {catPasta, "Mì Ý Carbonara Thịt Xông Khói", 155000, 11, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=500",
                        "Mì Ý sốt kem trứng Parmesan béo ngậy cùng thịt ba chỉ xông khói"},
                {catPasta, "Mì Ý Hải Sản Sốt Cà Chua Cay", 185000, 13, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=500",
                        "Tôm sú, mực tươi và nghêu xào sốt cà chua tỏi ớt đậm đà"},
                {catPasta, "Mì Ý Pesto Húng Quế & Tôm Nướng", 175000, 12, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500",
                        "Sốt Pesto lá húng quế tươi xay cùng hạt thông và tôm sú nướng"},
                {catPasta, "Nui Bỏ Lò Phô Mai (Mac & Cheese)", 135000, 14, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1543339494-b4cd4f7ba686?w=500",
                        "Nui ống đút lò cùng 3 loại phô mai béo ngậy vàng giòn mặt"},
                {catPasta, "Cơm Ý Risotto Nấm Truffle", 215000, 16, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=500",
                        "Gạo Ý nấu chậm trong nước dùng nấm, bơ lạt và dầu Truffle"},
                {catPasta, "Cơm Ý Risotto Hải Sản Nghệ Tây", 225000, 16, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1534080564583-6be75777b70a?w=500",
                        "Cơm Ý béo mịn thơm hương nhụy hoa nghệ tây cùng tôm sú và mực tươi"},

                // 4. Pizza (10 món)
                {catPizza, "Pizza 4 Loại Phô Mai (4 Cheese)", 245000, 12, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500",
                        "Mozzarella, Parmesan, Camembert và Blue Cheese nướng lò củi rưới mật ong"},
                {catPizza, "Pizza Burrata & Thịt Nguội Parma", 285000, 12, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500",
                        "Phô mai Burrata tươi nguyên quả kết hợp thịt nguội Parma và rau rocket"},
                {catPizza, "Pizza Cá Hồi Nướng Teriyaki", 235000, 12, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500",
                        "Sự kết hợp Ý – Nhật với cá hồi áp chảo, sốt Teriyaki và rong biển"},
                {catPizza, "Pizza Margherita Cổ Điển", 175000, 10, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=500",
                        "Sốt cà chua San Marzano, phô mai Mozzarella tươi và lá húng quế"},
                {catPizza, "Pizza Xúc Xích Pepperoni Cay", 195000, 11, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500",
                        "Xúc xích Pepperoni nhập khẩu nướng giòn trên nền sốt cà chua và phô mai"},
                {catPizza, "Pizza Hải Sản Sốt Pesto", 240000, 12, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1595854341625-f33ee10dbf94?w=500",
                        "Tôm, mực tươi và sò điệp phủ sốt Pesto thơm nồng mùi húng quế"},
                {catPizza, "Pizza Nấm Truffle & Phô Mai Kem", 255000, 12, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=500",
                        "Nấm mỡ, nấm hương nướng cùng sốt kem nấm Truffle và phô mai tươi"},
                {catPizza, "Pizza Gà Nướng BBQ & Hành Tây", 185000, 11, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=500",
                        "Thịt gà xé nướng sốt BBQ đậm vị kết hợp hành tây tím và phô mai"},
                {catPizza, "Pizza Thịt Nguội & Dứa Hawaii", 180000, 11, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=500",
                        "Thịt nguội Jambon mặn mà cân bằng cùng vị chua ngọt của dứa tươi"},
                {catPizza, "Pizza Bò Bằm & Ngô Ngọt", 190000, 11, "KITCHEN_HOT", "Chiếc",
                        "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=500",
                        "Thịt bò bằm xào thơm cùng bắp ngọt Mỹ và phô mai Mozzarella"},

                // 5. Món chính
                {catMain, "Cá Hồi Áp Chảo Sốt Chanh Dây", 225000, 15, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=500",
                        "Phi-lê cá hồi áp chảo da giòn ăn kèm măng tây và sốt chanh dây"},
                {catMain, "Sườn Non Nướng Sốt BBQ Mật Ong", 245000, 18, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1544025162-d76694265947?w=500",
                        "Sườn heo nướng chậm mềm rục phủ sốt BBQ mật ong thơm lừng"},
                {catMain, "Đùi Gà Nướng Thảo Mộc & Khoai Tây", 165000, 15, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=500",
                        "Đùi gà góc tư ướp hương thảo nướng giòn da kèm khoai tây bi"},
                {catMain, "Ức Vịt Áp Chảo Sốt Cam Mật Ong", 235000, 16, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1518492104633-130d0cc84637?w=500",
                        "Ức vịt Pháp áp chảo hồng đào quyện sốt cam mật ong chua ngọt"},
                {catMain, "Thăn Bò Úc Nướng Sốt Vang Đỏ", 295000, 18, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1558030006-450675393462?w=500",
                        "Thăn nội bò Úc nướng theo độ chín yêu cầu dùng kèm sốt rượu vang đỏ"},

                // 6. Món ăn kèm
                {catSide, "Bánh Mì Bơ Tỏi Nướng Phô Mai", 55000, 6, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=500",
                        "Bánh mì baguette phủ bơ tỏi thơm lừng và phô mai kéo sợi"},
                {catSide, "Khoai Tây Nghiền Phô Mai Đút Lò", 75000, 8, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1568901346375-23c9452c58cd?w=500",
                        "Khoai tây nghiền mịn phủ phô mai Mozzarella nướng vàng ruộm"},
                {catSide, "Măng Tây Xào Bơ Tỏi", 69000, 5, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1515516969-d4008cc6241a?w=500",
                        "Măng tây xanh giòn ngọt áp chảo nhanh với bơ lạt và tỏi thơm"},
                {catSide, "Rau Củ Địa Trung Hải Nướng Lò", 75000, 7, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500",
                        "Bí ngòi, ớt chuông, nấm và cà tím nướng dầu ô liu thảo mộc"},
                {catSide, "Ngô Ngọt Nướng Bơ Phô Mai", 59000, 6, "KITCHEN_HOT", "Đĩa",
                        "https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=500",
                        "Bắp Mỹ nướng thơm lừng phết bơ tỏi và rắc phô mai Parmesan"},

                // 7. Tráng miệng
                {catDessert, "Bánh Tiramisu Cổ Điển", 75000, 3, "KITCHEN_COLD", "Phần",
                        "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=500",
                        "Bánh tiramisu mềm mịn vị cà phê Espresso và kem Mascarpone"},
                {catDessert, "Panna Cotta Sốt Dâu Rừng", 65000, 3, "KITCHEN_COLD", "Phần",
                        "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=500",
                        "Pudding kem tươi Ý tan chảy phủ sốt dâu tây chua ngọt"},
                {catDessert, "Bánh Phô Mai Nướng Basque (Cheesecake)", 85000, 3, "KITCHEN_COLD", "Phần",
                        "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500",
                        "Cheesecake cháy cạnh thơm mùi caramen, bên trong béo mịn"},
                {catDessert, "Bánh Sô-cô-la Tan Chảy (Lava Cake)", 89000, 8, "KITCHEN_HOT", "Phần",
                        "https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=500",
                        "Bánh sô-cô-la nướng nóng nhân chảy dùng kèm 1 viên kem Vani"},
                {catDessert, "Kem Gelato Vani & Hạt Dẻ Cười", 65000, 2, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500",
                        "Kem Ý ít béo vị Vani Madagascar và hạt dẻ cười bùi thơm"},
                {catDessert, "Kem Gelato Matcha Nhật Bản", 65000, 2, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=500",
                        "Bột trà xanh Uji Matcha nguyên chất vị thanh chát nhẹ"},
                {catDessert, "Bánh Crème Brûlée Đường Cháy", 75000, 4, "KITCHEN_COLD", "Phần",
                        "https://images.unsplash.com/photo-1470324161839-ce2bb6fa6bc3?w=500",
                        "Kem trứng vani nướng với lớp đường caramen giòn rụm trên mặt"},
                {catDessert, "Sữa Chua Hy Lạp & Trái Cây Tươi", 58000, 3, "KITCHEN_COLD", "Phần",
                        "https://images.unsplash.com/photo-1488477304112-4944851de03d?w=500",
                        "Sữa chua Hy Lạp dẻo mịn ăn kèm granola giòn và dâu việt quất"},
                {catDessert, "Đĩa Hoa Quả Tươi Theo Mùa", 79000, 4, "KITCHEN_COLD", "Đĩa",
                        "https://images.unsplash.com/photo-1519996529931-28324d5a630e?w=500",
                        "Dưa hấu, dứa, kiwi, nho và táo tươi ướp lạnh mát lành"},

                // 8. Đồ uống
                {catDrink, "Trà Yuzu Mật Ong", 45000, 3, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500",
                        "Thanh mát vị thanh yên Nhật Bản kết hợp mật ong rừng"},
                {catDrink, "Bia Thủ Công Craft IPA", 75000, 2, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=500",
                        "Bia thủ công ủ hoa bia thơm nồng hương cam chanh"},
                {catDrink, "Nước Ép Cam Tươi", 45000, 3, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1613478223719-2ab802602423?w=500",
                        "Cam vàng vắt tươi nguyên chất không đường, giàu vitamin C"},
                {catDrink, "Nước Ép Dưa Hấu Bạc Hà", 42000, 3, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=500",
                        "Dưa hấu đỏ ép lạnh giải nhiệt cùng lá bạc hà thơm mát"},
                {catDrink, "Soda Chanh Dây Tươi", 40000, 2, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500",
                        "Chanh dây tươi sủi bọt ga mát lạnh sảng khoái"},
                {catDrink, "Soda Việt Quất & Bạc Hà", 45000, 2, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500",
                        "Mứt việt quất chua ngọt kết hợp soda và chanh tươi"},
                {catDrink, "Trà Vải Hoa Hồng", 48000, 3, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500",
                        "Trà ô long ủ lạnh cùng vải thiều mọng nước và hương hoa hồng"},
                {catDrink, "Cà Phê Latte Nóng / Đá", 49000, 3, "BAR", "Ly",
                        "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=500",
                        "Espresso đậm đà hòa quyện cùng sữa tươi thanh trùng béo mịn"}
        };

        for (Object[] d : dishes) {
            Integer exists = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM dishes WHERE name = ?", Integer.class, d[1]);
            if (exists != null && exists == 0) {
                jdbcTemplate.update(
                        "INSERT INTO dishes (category_id, name, price, preparation_time, station, unit, image_url, description, is_available, status, is_deleted) " +
                                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, 'AVAILABLE', FALSE)",
                        d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7]);
            }
        }
    }
}


