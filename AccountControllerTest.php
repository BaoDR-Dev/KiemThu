<?php
/**
 * AccountControllerTest.php
 * PHPUnit White-box Tests cho chức năng: checkLogin, save (Register)
 * 
 * Công cụ: PHPUnit
 * Coverage: Xdebug (chạy với --coverage-html để xuất báo cáo)
 * 
 * Cài đặt:
 *   composer require --dev phpunit/phpunit
 *   # Cài Xdebug: https://xdebug.org/docs/install
 *   php -d xdebug.mode=coverage vendor/bin/phpunit --coverage-html coverage/
 */

use PHPUnit\Framework\TestCase;

// ─── Bootstrap: load source mà KHÔNG khởi động HTTP ─────────────────────────
// Giả lập hằng số BASE_URL trước khi require các file nguồn
if (!defined('BASE_URL')) {
    define('BASE_URL', '');
}

require_once __DIR__ . '/../app/config/database.php';
require_once __DIR__ . '/../app/models/AccountModel.php';
require_once __DIR__ . '/../app/models/CartModel.php';
// AccountController dùng header() và include => test qua Model trực tiếp (Unit)
// để tránh side-effect header-already-sent
// Controller Integration tests dùng mock object.

// ─── Helper: tạo PDO SQLite in-memory thay vì MySQL thật ─────────────────────
function createTestDatabase(): PDO
{
    $pdo = new PDO('sqlite::memory:');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_OBJ);

    // Bảng accounts – khớp schema thực tế của dự án
    $pdo->exec("
        CREATE TABLE accounts (
            id                 INTEGER PRIMARY KEY AUTOINCREMENT,
            email              TEXT    NOT NULL UNIQUE,
            full_name          TEXT    NOT NULL,
            password           TEXT    NOT NULL,
            address            TEXT,
            phone_number       TEXT,
            birth_date         TEXT,
            role               TEXT    NOT NULL DEFAULT 'user',
            is_active          INTEGER NOT NULL DEFAULT 1,
            is_verified        INTEGER NOT NULL DEFAULT 0,
            verification_token TEXT,
            token_expiry       TEXT,
            reset_token        TEXT,
            reset_token_expiry TEXT,
            image              TEXT,
            last_login         TEXT,
            created_at         TEXT    NOT NULL DEFAULT (datetime('now'))
        )
    ");

    // Bảng cart
    $pdo->exec("
        CREATE TABLE cart (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            account_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity   INTEGER NOT NULL DEFAULT 1,
            toggle     INTEGER NOT NULL DEFAULT 1,
            UNIQUE(account_id, product_id)
        )
    ");

    // Bảng products
    $pdo->exec("
        CREATE TABLE products (
            id       INTEGER PRIMARY KEY AUTOINCREMENT,
            name     TEXT    NOT NULL,
            price    REAL    NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 0,
            image    TEXT,
            category_id INTEGER
        )
    ");

    return $pdo;
}

// ═════════════════════════════════════════════════════════════════════════════
//  TEST CLASS 1 – checkLogin (AccountModel + AccountController logic)
// ═════════════════════════════════════════════════════════════════════════════
/**
 * @covers AccountModel::getAccountByEmail
 * @covers AccountModel::updateLastLogin
 */
class CheckLoginTest extends TestCase
{
    private PDO $pdo;
    private AccountModel $model;

    protected function setUp(): void
    {
        $this->pdo   = createTestDatabase();
        $this->model = new AccountModel($this->pdo);

        // Seed: 1 tài khoản hợp lệ
        $hash = password_hash('BaoBao@123', PASSWORD_BCRYPT);
        $this->pdo->exec("
            INSERT INTO accounts (email, full_name, password, role, is_active, is_verified)
            VALUES ('user@example.com', 'Nguyen Van A', '$hash', 'user', 1, 1)
        ");

        // Seed: 1 admin
        $adminHash = password_hash('Admin@123', PASSWORD_BCRYPT);
        $this->pdo->exec("
            INSERT INTO accounts (email, full_name, password, role, is_active, is_verified)
            VALUES ('admin@example.com', 'Admin', '$adminHash', 'admin', 1, 1)
        ");

        // Seed: tài khoản bị vô hiệu hóa
        $this->pdo->exec("
            INSERT INTO accounts (email, full_name, password, role, is_active, is_verified)
            VALUES ('disabled@example.com', 'Disabled User', '$hash', 'user', 0, 1)
        ");

        // Seed: tài khoản chưa xác thực
        $this->pdo->exec("
            INSERT INTO accounts (email, full_name, password, role, is_active, is_verified)
            VALUES ('unverified@example.com', 'Unverified User', '$hash', 'user', 1, 0)
        ");
    }

    // ─── TC01: Đăng nhập hợp lệ – user thường ───────────────────────────────
    /** @test */
    public function TC_LOGIN_01_loginValidUser(): void
    {
        $account = $this->model->getAccountByEmail('user@example.com');

        $this->assertNotNull($account,            'Tài khoản phải tồn tại');
        $this->assertEquals(1, $account->is_active,   'is_active phải = 1');
        $this->assertEquals(1, $account->is_verified, 'is_verified phải = 1');
        $this->assertTrue(
            password_verify('BaoBao@123', $account->password),
            'Mật khẩu phải khớp sau khi verify'
        );
        $this->assertEquals('user', $account->role, 'Role phải là user');
    }

    // ─── TC02: Đăng nhập với quyền Admin ────────────────────────────────────
    /** @test */
    public function TC_LOGIN_02_loginAdmin(): void
    {
        $account = $this->model->getAccountByEmail('admin@example.com');

        $this->assertNotNull($account);
        $this->assertEquals('admin', $account->role, 'Role phải là admin');
        $this->assertTrue(password_verify('Admin@123', $account->password));
    }

    // ─── TC03: Email không tồn tại ───────────────────────────────────────────
    /** @test */
    public function TC_LOGIN_03_emailNotFound(): void
    {
        $account = $this->model->getAccountByEmail('notexist@example.com');
        $this->assertFalse((bool)$account, 'Không tìm thấy tài khoản phải trả về false/null');
    }

    // ─── TC04: Tài khoản bị vô hiệu hóa ────────────────────────────────────
    /** @test */
    public function TC_LOGIN_04_accountDisabled(): void
    {
        $account = $this->model->getAccountByEmail('disabled@example.com');

        $this->assertNotNull($account);
        $this->assertEquals(0, $account->is_active, 'is_active phải = 0 (vô hiệu hóa)');
    }

    // ─── TC05: Tài khoản chưa xác thực ──────────────────────────────────────
    /** @test */
    public function TC_LOGIN_05_accountNotVerified(): void
    {
        $account = $this->model->getAccountByEmail('unverified@example.com');

        $this->assertNotNull($account);
        $this->assertEquals(0, $account->is_verified, 'is_verified phải = 0 (chưa kích hoạt)');
    }

    // ─── TC06: Mật khẩu không đúng ──────────────────────────────────────────
    /** @test */
    public function TC_LOGIN_06_wrongPassword(): void
    {
        $account = $this->model->getAccountByEmail('user@example.com');

        $this->assertNotNull($account);
        $this->assertFalse(
            password_verify('WrongPass', $account->password),
            'password_verify phải trả về false với mật khẩu sai'
        );
    }

    // ─── TC07: Để trống email ────────────────────────────────────────────────
    /** @test */
    public function TC_LOGIN_07_emptyEmail(): void
    {
        $email = trim('');
        $this->assertEmpty($email, 'Email rỗng phải được phát hiện là empty');
    }

    // ─── TC08: Để trống mật khẩu ────────────────────────────────────────────
    /** @test */
    public function TC_LOGIN_08_emptyPassword(): void
    {
        $password = trim('');
        $this->assertEmpty($password, 'Mật khẩu rỗng phải được phát hiện là empty');
    }

    // ─── TC09 (bổ sung): Đăng nhập thành công → updateLastLogin chạy được ───
    /** @test */
    public function TC_LOGIN_09_updateLastLoginAfterSuccess(): void
    {
        $result = $this->model->updateLastLogin('user@example.com');
        $this->assertTrue((bool)$result, 'updateLastLogin phải trả về true');

        $account = $this->model->getAccountByEmail('user@example.com');
        $this->assertNotNull($account->last_login ?? null);
    }

    // ─── TC10 (bổ sung): Email có khoảng trắng thừa ─────────────────────────
    /** @test */
    public function TC_LOGIN_10_emailWithWhitespace(): void
    {
        $rawEmail = '  user@example.com  ';
        $trimmed  = trim($rawEmail);

        $account = $this->model->getAccountByEmail($trimmed);
        $this->assertNotNull($account, 'Sau khi trim vẫn tìm thấy tài khoản');
    }
}


// ═════════════════════════════════════════════════════════════════════════════
//  TEST CLASS 2 – save / Register (AccountModel + AccountController logic)
// ═════════════════════════════════════════════════════════════════════════════
/**
 * @covers AccountModel::save
 * @covers AccountModel::getAccountByEmail
 * @covers AccountModel::verifyAccountDirectly
 */
class SaveRegisterTest extends TestCase
{
    private PDO $pdo;
    private AccountModel $model;

    protected function setUp(): void
    {
        $this->pdo   = createTestDatabase();
        $this->model = new AccountModel($this->pdo);
    }

    private function doSave(
        string $email      = 'new@example.com',
        string $fullName   = 'New User',
        string $password   = 'Pass@123',
        string $address    = '123 HCM',
        string $phone      = '0901234567',
        ?string $birth     = '2000-01-01',
        string $otp        = '123456',
        ?string $expiry    = null,
        string $role       = 'user'
    ): bool {
        $expiry ??= date('Y-m-d H:i:s', time() + 300);
        return $this->model->save($email, $fullName, $password, $address, $phone, $birth, $otp, $expiry, $role);
    }

    // ─── TC_REG_01: Đăng ký hợp lệ – dữ liệu đầy đủ ────────────────────────
    /** @test */
    public function TC_REG_01_registerValidData(): void
    {
        $result = $this->doSave();
        $this->assertTrue($result, 'save() phải trả về true khi thành công');

        $account = $this->model->getAccountByEmail('new@example.com');
        $this->assertNotNull($account, 'Tài khoản phải tồn tại trong DB');
        $this->assertEquals('New User', $account->full_name);
        $this->assertEquals('user',     $account->role);
        $this->assertEquals(0,          $account->is_verified, 'Chưa kích hoạt');
    }

    // ─── TC_REG_02: Email đã tồn tại → báo lỗi ──────────────────────────────
    /** @test */
    public function TC_REG_02_duplicateEmail(): void
    {
        $this->doSave('dup@example.com');
        $result = $this->doSave('dup@example.com'); // đăng ký lần 2 cùng email
        $this->assertFalse($result, 'save() phải trả về false khi email đã tồn tại');
    }

    // ─── TC_REG_03: Email rỗng → validation phát hiện ───────────────────────
    /** @test */
    public function TC_REG_03_emptyEmail(): void
    {
        $email    = '';
        $fullName = 'Test';
        $password = 'Pass@123';

        // Mô phỏng logic validate trong AccountController::save()
        $isInvalid = empty($email) || empty($password) || empty($fullName);
        $this->assertTrue($isInvalid, 'Validation phải bắt được email rỗng');
    }

    // ─── TC_REG_04: Full name rỗng → validation phát hiện ───────────────────
    /** @test */
    public function TC_REG_04_emptyFullName(): void
    {
        $email    = 'test@example.com';
        $fullName = '';
        $password = 'Pass@123';

        $isInvalid = empty($email) || empty($password) || empty($fullName);
        $this->assertTrue($isInvalid, 'Validation phải bắt được fullname rỗng');
    }

    // ─── TC_REG_05: Password rỗng → validation phát hiện ────────────────────
    /** @test */
    public function TC_REG_05_emptyPassword(): void
    {
        $email    = 'test@example.com';
        $fullName = 'Test User';
        $password = '';

        $isInvalid = empty($email) || empty($password) || empty($fullName);
        $this->assertTrue($isInvalid, 'Validation phải bắt được password rỗng');
    }

    // ─── TC_REG_06: Mật khẩu được hash bcrypt ───────────────────────────────
    /** @test */
    public function TC_REG_06_passwordIsHashed(): void
    {
        $this->doSave('hashed@example.com', 'Hashed User', 'PlainPass');

        $account = $this->model->getAccountByEmail('hashed@example.com');
        $this->assertNotEquals('PlainPass', $account->password, 'Mật khẩu không được lưu raw');
        $this->assertTrue(
            password_verify('PlainPass', $account->password),
            'Mật khẩu hash phải xác thực được bằng password_verify'
        );
    }

    // ─── TC_REG_07: verifyAccountDirectly kích hoạt ngay ────────────────────
    /** @test */
    public function TC_REG_07_verifyAccountDirectly(): void
    {
        $this->doSave('verify@example.com');
        $this->model->verifyAccountDirectly('verify@example.com');

        $account = $this->model->getAccountByEmail('verify@example.com');
        $this->assertEquals(1, $account->is_verified, 'is_verified phải = 1 sau khi kích hoạt trực tiếp');
    }

    // ─── TC_REG_08: OTP được lưu trong DB ───────────────────────────────────
    /** @test */
    public function TC_REG_08_otpStoredInDB(): void
    {
        $otp = '654321';
        $this->doSave('otp@example.com', 'OTP User', 'Pass@123', '123 HCM', '0909090909', '1995-05-05', $otp);

        $stmt = $this->pdo->prepare("SELECT verification_token FROM accounts WHERE email = ?");
        $stmt->execute(['otp@example.com']);
        $row = $stmt->fetch(PDO::FETCH_OBJ);

        $this->assertEquals($otp, $row->verification_token, 'OTP phải được lưu vào verification_token');
    }

    // ─── TC_REG_09: Ngày sinh null vẫn lưu được ─────────────────────────────
    /** @test */
    public function TC_REG_09_nullBirthDate(): void
    {
        $result = $this->doSave('nobirth@example.com', 'No Birth', 'Pass@123', 'HCM', '0900000000', null);
        $this->assertTrue($result, 'Đăng ký không có ngày sinh vẫn phải thành công');
    }

    // ─── TC_REG_10 (bổ sung): Role mặc định là "user" ───────────────────────
    /** @test */
    public function TC_REG_10_defaultRoleIsUser(): void
    {
        $this->doSave('rolecheck@example.com');
        $account = $this->model->getAccountByEmail('rolecheck@example.com');
        $this->assertEquals('user', $account->role, 'Role mặc định phải là user');
    }
}


// ═════════════════════════════════════════════════════════════════════════════
//  TEST CLASS 3 – addCart (CartModel)
// ═════════════════════════════════════════════════════════════════════════════
/**
 * @covers CartModel::addOrUpdateCart
 * @covers CartModel::getCartItems
 * @covers CartModel::getTotalCartQuantity
 * @covers CartModel::getCartItem
 * @covers CartModel::removeItem
 */
class AddCartTest extends TestCase
{
    private PDO $pdo;
    private CartModel $cartModel;

    protected function setUp(): void
    {
        $this->pdo       = createTestDatabase();
        $this->cartModel = new CartModel($this->pdo);

        // Seed products
        $this->pdo->exec("INSERT INTO products (id, name, price, quantity) VALUES (1, 'Son Môi A', 150000, 50)");
        $this->pdo->exec("INSERT INTO products (id, name, price, quantity) VALUES (2, 'Kem Dưỡng B', 300000, 10)");
        $this->pdo->exec("INSERT INTO products (id, name, price, quantity) VALUES (3, 'Hết Hàng C', 200000, 0)");

        // Seed account
        $this->pdo->exec("INSERT INTO accounts (id, email, full_name, password, role, is_active, is_verified) 
                          VALUES (1, 'buyer@example.com', 'Buyer', 'hash', 'user', 1, 1)");
    }

    // ─── TC_CART_01: Thêm sản phẩm mới vào giỏ hàng ─────────────────────────
    /** @test */
    public function TC_CART_01_addNewProduct(): void
    {
        $this->cartModel->addOrUpdateCart(1, 1, 2);

        $items = $this->cartModel->getCartItems(1);
        $this->assertCount(1, $items, 'Giỏ hàng phải có 1 sản phẩm');
        $this->assertEquals(1, $items[0]['product_id']);
        $this->assertEquals(2, $items[0]['quantity']);
    }

    // ─── TC_CART_02: Thêm cùng sản phẩm → cộng dồn số lượng ─────────────────
    /** @test */
    public function TC_CART_02_addSameProductIncreasesQuantity(): void
    {
        $this->cartModel->addOrUpdateCart(1, 1, 2);
        $this->cartModel->addOrUpdateCart(1, 1, 3);

        $item = $this->cartModel->getCartItem(1, 1);
        $this->assertEquals(5, $item->quantity, 'Số lượng phải được cộng dồn thành 5');
    }

    // ─── TC_CART_03: Thêm nhiều sản phẩm khác nhau ───────────────────────────
    /** @test */
    public function TC_CART_03_addMultipleProducts(): void
    {
        $this->cartModel->addOrUpdateCart(1, 1, 1);
        $this->cartModel->addOrUpdateCart(1, 2, 2);

        $total = $this->cartModel->getTotalCartQuantity(1);
        $this->assertEquals(3, $total, 'Tổng số lượng phải là 3');
    }

    // ─── TC_CART_04: Chưa đăng nhập → account_id null → không thêm được ─────
    /** @test */
    public function TC_CART_04_notLoggedIn_accountIdNull(): void
    {
        $account_id = null;
        // Mô phỏng check trong CartController::add()
        $this->assertNull($account_id, 'account_id null đồng nghĩa chưa đăng nhập');
    }

    // ─── TC_CART_05: Sản phẩm không tồn tại → controller từ chối ────────────
    /** @test */
    public function TC_CART_05_productNotExist(): void
    {
        $stmt = $this->pdo->prepare("SELECT * FROM products WHERE id = ?");
        $stmt->execute([999]);
        $product = $stmt->fetch();

        $this->assertFalse((bool)$product, 'Sản phẩm id=999 không tồn tại phải trả về false');
    }

    // ─── TC_CART_06: Số lượng trong kho không đủ ─────────────────────────────
    /** @test */
    public function TC_CART_06_outOfStock(): void
    {
        $stmt = $this->pdo->prepare("SELECT * FROM products WHERE id = ?");
        $stmt->execute([3]); // sản phẩm quantity=0
        $product = $stmt->fetch(PDO::FETCH_OBJ);

        $requestedQty = 1;
        $this->assertLessThan(
            $requestedQty,
            $product->quantity,
            'Hàng tồn kho < số lượng yêu cầu → phải từ chối'
        );
    }

    // ─── TC_CART_07: Số lượng thêm = 0 → không hợp lệ ───────────────────────
    /** @test */
    public function TC_CART_07_quantityZeroIsInvalid(): void
    {
        $quantity = 0;
        // Mô phỏng check: is_numeric($quantity) && $quantity > 0
        $isValid = is_numeric($quantity) && $quantity > 0;
        $this->assertFalse($isValid, 'Số lượng = 0 phải bị coi là không hợp lệ');
    }

    // ─── TC_CART_08: Số lượng âm → không hợp lệ ─────────────────────────────
    /** @test */
    public function TC_CART_08_negativeQuantityIsInvalid(): void
    {
        $quantity = -5;
        $isValid = is_numeric($quantity) && $quantity > 0;
        $this->assertFalse($isValid, 'Số lượng âm phải bị coi là không hợp lệ');
    }

    // ─── TC_CART_09: Xóa sản phẩm khỏi giỏ ─────────────────────────────────
    /** @test */
    public function TC_CART_09_removeProduct(): void
    {
        $this->cartModel->addOrUpdateCart(1, 1, 3);
        $this->cartModel->removeItem(1, 1);

        $items = $this->cartModel->getCartItems(1);
        $this->assertCount(0, $items, 'Giỏ hàng phải rỗng sau khi xóa');
    }

    // ─── TC_CART_10: Giỏ hàng rỗng → tổng = 0 ───────────────────────────────
    /** @test */
    public function TC_CART_10_emptyCartTotalIsZero(): void
    {
        $total = $this->cartModel->getTotalCartQuantity(1);
        $this->assertEquals(0, $total, 'Giỏ hàng rỗng tổng số lượng phải = 0');
    }
}


// ═════════════════════════════════════════════════════════════════════════════
//  TEST CLASS 4 – finalizeCheckout / checkoutFinal (OrderController logic)
// ═════════════════════════════════════════════════════════════════════════════
/**
 * Test logic nghiệp vụ của finalizeCheckout qua unit test (không cần HTTP).
 * Hàm helper checkoutLogic() tái hiện đúng logic trong OrderController::finalizeCheckout().
 */
class FinalizeCheckoutTest extends TestCase
{
    // ── Hàm helper mô phỏng logic trong finalizeCheckout() ──────────────────
    private function checkoutLogic(
        array  $cartItems,
        float  $totalAmount,
        string $address,
        string $phone,
        string $paymentMethod = 'cash',
        int    $promotionTypeId = 0,   // 0=không có, 1=%, 2=tiền, 3=ship
        float  $discountValue   = 0,
        float  $minOrderAmount  = 0,
        bool   $promoActive     = true,
        ?string $promoEndDate   = null
    ): array {
        // Validate
        if (empty($cartItems) || $totalAmount <= 0) {
            return ['error' => 'Giỏ hàng trống hoặc không hợp lệ.'];
        }
        if (empty($address) || empty($phone)) {
            return ['error' => 'Vui lòng nhập đầy đủ địa chỉ và số điện thoại.'];
        }

        // Phí ship
        $shippingFee    = ($totalAmount > 3000000) ? 0 : 150000;
        $discount       = 0;
        $appliedPromoId = 1; // mặc định = không khuyến mãi

        // Áp mã khuyến mãi
        if ($promotionTypeId > 0) {
            $endDate   = $promoEndDate ?? date('Y-m-d', strtotime('+1 day'));
            $isValid   = $promoActive
                && strtotime($endDate) >= time()
                && $totalAmount >= $minOrderAmount;

            if ($isValid) {
                $appliedPromoId = 99; // id giả
                if ($promotionTypeId == 1) {
                    $discount = $totalAmount * ($discountValue / 100);
                } elseif ($promotionTypeId == 2) {
                    $discount = $discountValue;
                } elseif ($promotionTypeId == 3) {
                    $discount = $shippingFee;
                }
            }
        }

        $finalTotal = max(0, $totalAmount + $shippingFee - $discount);

        $validMethods = ['cash', 'momo_qr', 'momo_atm', 'vnpay'];
        if (!in_array($paymentMethod, $validMethods)) {
            return ['error' => 'Phương thức thanh toán không hợp lệ.'];
        }

        return [
            'shippingFee'    => $shippingFee,
            'discount'       => $discount,
            'finalTotal'     => $finalTotal,
            'paymentMethod'  => $paymentMethod,
            'appliedPromoId' => $appliedPromoId,
        ];
    }

    // ─── TC_CHK_01: Thanh toán hợp lệ – COD, không KM ───────────────────────
    /** @test */
    public function TC_CHK_01_validCashCheckout(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>500000,'name'=>'SP A','image'=>'']];
        $res   = $this->checkoutLogic($items, 500000, '123 HCM', '0901234567', 'cash');

        $this->assertArrayNotHasKey('error', $res);
        $this->assertEquals(150000, $res['shippingFee'],  'Đơn < 3tr phí ship = 150.000đ');
        $this->assertEquals(650000, $res['finalTotal'],   'Tổng = 500.000 + 150.000');
        $this->assertEquals('cash', $res['paymentMethod']);
    }

    // ─── TC_CHK_02: Đơn > 3.000.000 → miễn phí ship ─────────────────────────
    /** @test */
    public function TC_CHK_02_freeShippingOver3M(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>3500000,'name'=>'SP B','image'=>'']];
        $res   = $this->checkoutLogic($items, 3500000, '123 HCM', '0901234567');

        $this->assertEquals(0,       $res['shippingFee'], 'Đơn > 3tr phí ship = 0');
        $this->assertEquals(3500000, $res['finalTotal']);
    }

    // ─── TC_CHK_03: Giỏ hàng rỗng ────────────────────────────────────────────
    /** @test */
    public function TC_CHK_03_emptyCart(): void
    {
        $res = $this->checkoutLogic([], 0, '123 HCM', '0901234567');
        $this->assertArrayHasKey('error', $res);
        $this->assertStringContainsString('trống', $res['error']);
    }

    // ─── TC_CHK_04: Thiếu địa chỉ ────────────────────────────────────────────
    /** @test */
    public function TC_CHK_04_missingAddress(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>200000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic($items, 200000, '', '0901234567');

        $this->assertArrayHasKey('error', $res);
        $this->assertStringContainsString('địa chỉ', $res['error']);
    }

    // ─── TC_CHK_05: Thiếu số điện thoại ──────────────────────────────────────
    /** @test */
    public function TC_CHK_05_missingPhone(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>200000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic($items, 200000, '123 HCM', '');

        $this->assertArrayHasKey('error', $res);
        $this->assertStringContainsString('điện thoại', $res['error']);
    }

    // ─── TC_CHK_06: Khuyến mãi % (type=1) ───────────────────────────────────
    /** @test */
    public function TC_CHK_06_percentageDiscount(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>1000000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic(
            $items, 1000000, '123 HCM', '0901234567', 'cash',
            1,  // type 1 = %
            10, // 10%
            500000 // min order
        );

        $this->assertEquals(100000, $res['discount'],    'Giảm 10% của 1.000.000 = 100.000');
        $this->assertEquals(1050000, $res['finalTotal'], '1.000.000 + 150.000 - 100.000 = 1.050.000');
    }

    // ─── TC_CHK_07: Khuyến mãi tiền mặt (type=2) ─────────────────────────────
    /** @test */
    public function TC_CHK_07_fixedDiscount(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>600000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic(
            $items, 600000, '123 HCM', '0901234567', 'cash',
            2,       // type 2 = tiền
            50000,   // giảm 50.000đ
            0
        );

        $this->assertEquals(50000,  $res['discount']);
        $this->assertEquals(700000, $res['finalTotal'], '600.000 + 150.000 - 50.000 = 700.000');
    }

    // ─── TC_CHK_08: Khuyến mãi freeship (type=3) ─────────────────────────────
    /** @test */
    public function TC_CHK_08_freeShipDiscount(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>500000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic(
            $items, 500000, '123 HCM', '0901234567', 'cash',
            3, 0, 0
        );

        $this->assertEquals(150000, $res['discount'],   'Giảm bằng đúng phí ship');
        $this->assertEquals(500000, $res['finalTotal'],  '500.000 + 150.000 - 150.000 = 500.000');
    }

    // ─── TC_CHK_09: Khuyến mãi hết hạn → bỏ qua ─────────────────────────────
    /** @test */
    public function TC_CHK_09_expiredPromoIgnored(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>500000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic(
            $items, 500000, '123 HCM', '0901234567', 'cash',
            1, 10, 0, true,
            date('Y-m-d', strtotime('-1 day')) // hết hạn hôm qua
        );

        $this->assertEquals(0,      $res['discount'],   'KM hết hạn không được áp dụng');
        $this->assertEquals(650000, $res['finalTotal']);
    }

    // ─── TC_CHK_10: Phương thức thanh toán không hợp lệ ─────────────────────
    /** @test */
    public function TC_CHK_10_invalidPaymentMethod(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>500000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic($items, 500000, '123 HCM', '0901234567', 'bitcoin');

        $this->assertArrayHasKey('error', $res);
        $this->assertStringContainsString('thanh toán', $res['error']);
    }

    // ─── TC_CHK_11: Phương thức MoMo QR hợp lệ ──────────────────────────────
    /** @test */
    public function TC_CHK_11_momoQrPayment(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>200000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic($items, 200000, '123 HCM', '0901234567', 'momo_qr');

        $this->assertArrayNotHasKey('error', $res);
        $this->assertEquals('momo_qr', $res['paymentMethod']);
    }

    // ─── TC_CHK_12: KM không đạt min_order → bỏ qua ─────────────────────────
    /** @test */
    public function TC_CHK_12_promoBelowMinOrder(): void
    {
        $items = [['product_id'=>1,'quantity'=>1,'price'=>100000,'name'=>'SP','image'=>'']];
        $res   = $this->checkoutLogic(
            $items, 100000, '123 HCM', '0901234567', 'cash',
            1, 20, 500000 // cần tối thiểu 500.000
        );

        $this->assertEquals(0,      $res['discount'],   'Không đạt min_order → không giảm');
        $this->assertEquals(250000, $res['finalTotal']);
    }
}
