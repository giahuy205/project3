import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CustomerService } from '../core/services/customer.service';
import { ReservationService, CreateReservationDto } from '../core/services/reservation.service';
import {
  ApiResponse,
  Category,
  Customer,
  CustomerHistoryResponse,
  Dish,
  PointTransaction
} from '../core/models/restaurant.models';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="customer-page">
      <!-- Top Bar -->
      <header class="cust-header">
        <div class="header-inner">
          <a routerLink="/" class="brand-link">
            <span class="brand-title-serif">NOM NOM</span>
            <small>CỔNG THÀNH VIÊN</small>
          </a>

          <div class="header-actions">
            <a routerLink="/" class="btn-ghost">
              <span class="material-symbols-outlined">home</span>
              <span>Trang chủ</span>
            </a>
            <button *ngIf="customer" type="button" class="btn-logout" (click)="logout()">
              <span class="material-symbols-outlined">logout</span>
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main class="cust-main">
        <!-- CASE 1: CHƯA ĐĂNG NHẬP -->
        <div *ngIf="!customer" class="auth-wrapper">
          <div class="auth-card">
            <div class="auth-tabs">
              <button type="button" [class.active]="authMode === 'LOGIN'" (click)="authMode = 'LOGIN'; authError = ''">
                Đăng Nhập
              </button>
              <button type="button" [class.active]="authMode === 'REGISTER'" (click)="authMode = 'REGISTER'; authError = ''">
                Đăng Ký Mới
              </button>
            </div>

            <!-- Đăng nhập -->
            <form *ngIf="authMode === 'LOGIN'" (ngSubmit)="submitLogin()" class="auth-form">
              <h2>Chào Mừng Trở Lại</h2>
              <p class="auth-sub">Nhập SĐT & Mã PIN để xem điểm thưởng, lịch sử và đặt bàn.</p>

              <div class="form-group">
                <label>Số điện thoại</label>
                <input
                  type="tel"
                  [(ngModel)]="loginForm.phone"
                  name="loginPhone"
                  placeholder="Ví dụ: 0988111222"
                  maxlength="10"
                  required
                />
              </div>

              <div class="form-group">
                <label>Mã PIN (4–6 số)</label>
                <input
                  type="password"
                  [(ngModel)]="loginForm.pin"
                  name="loginPin"
                  placeholder="Nhập mã PIN"
                  maxlength="6"
                  inputmode="numeric"
                  required
                />
              </div>

              <div class="pin-hint">
                <span class="material-symbols-outlined">info</span>
                <span>Nếu nhân viên đã tạo thẻ giúp bạn tại quầy, mã PIN mặc định là <strong>000000</strong>.</span>
              </div>

              <div *ngIf="authError" class="alert-error">{{ authError }}</div>

              <button type="submit" class="btn-submit" [disabled]="isAuthSubmitting">
                {{ isAuthSubmitting ? 'Đang đăng nhập...' : 'Đăng Nhập' }}
              </button>
            </form>

            <!-- Đăng ký -->
            <form *ngIf="authMode === 'REGISTER'" (ngSubmit)="submitRegister()" class="auth-form">
              <h2>Đăng Ký Thành Viên</h2>
              <p class="auth-sub">Tích điểm tự động mỗi khi thanh toán tại nhà hàng.</p>

              <div class="form-group">
                <label>Họ và tên <span class="req">*</span></label>
                <input
                  type="text"
                  [(ngModel)]="registerForm.fullName"
                  name="regName"
                  placeholder="Ví dụ: Nguyễn Văn An"
                  required
                />
              </div>

              <div class="form-group">
                <label>Số điện thoại <span class="req">*</span></label>
                <input
                  type="tel"
                  [(ngModel)]="registerForm.phone"
                  name="regPhone"
                  placeholder="10 chữ số, bắt đầu bằng 0"
                  maxlength="10"
                  required
                />
              </div>

              <div class="form-group">
                <label>Tạo mã PIN (4–6 chữ số) <span class="req">*</span></label>
                <input
                  type="password"
                  [(ngModel)]="registerForm.pin"
                  name="regPin"
                  placeholder="Ví dụ: 123456"
                  maxlength="6"
                  inputmode="numeric"
                  required
                />
              </div>

              <div class="form-group">
                <label>Email (tùy chọn)</label>
                <input
                  type="email"
                  [(ngModel)]="registerForm.email"
                  name="regEmail"
                  placeholder="email@example.com"
                />
              </div>

              <div *ngIf="authError" class="alert-error">{{ authError }}</div>

              <button type="submit" class="btn-submit" [disabled]="isAuthSubmitting">
                {{ isAuthSubmitting ? 'Đang tạo tài khoản...' : 'Đăng Ký Ngay' }}
              </button>
            </form>
          </div>
        </div>

        <!-- CASE 2: ĐÃ ĐĂNG NHẬP -->
        <div *ngIf="customer" class="portal-container">
          <!-- Thẻ Thành Viên Tổng Quan -->
          <section class="member-banner">
            <div class="member-info">
              <div class="member-avatar">{{ customer.fullName.charAt(0).toUpperCase() }}</div>
              <div>
                <div class="member-name-row">
                  <h1>{{ customer.fullName }}</h1>
                  <span class="tier-pill">Thành viên</span>
                </div>
                <p class="member-phone">
                  <span class="material-symbols-outlined">call</span>
                  <span>{{ customer.phone }}</span>
                </p>
              </div>
            </div>

            <div class="member-stats">
              <div class="stat-box highlight">
                <span class="stat-label">Tổng Điểm Thưởng</span>
                <strong class="stat-value">{{ (customer.points || 0) | number:'1.0-0' }} điểm</strong>
                <small>Quy đổi: {{ ((customer.points || 0) * 1000) | number:'1.0-0' }}đ (1đ = 1.000đ)</small>
              </div>
              <div class="stat-box">
                <span class="stat-label">Tổng Chi Tiêu</span>
                <strong class="stat-value">{{ (customer.totalSpent || 0) | number:'1.0-0' }}đ</strong>
                <small>{{ bills.length }} hóa đơn đã thanh toán</small>
              </div>
              <button type="button" class="btn-change-pin" (click)="openPinModal()">
                <span class="material-symbols-outlined">pin</span>
                <span>Đổi mã PIN</span>
              </button>
            </div>
          </section>

          <!-- Navigation Tabs (3 tabs đơn giản, dễ nhìn) -->
          <div class="portal-tabs">
            <button type="button" [class.active]="activeTab === 'HISTORY'" (click)="activeTab = 'HISTORY'">
              <span class="material-symbols-outlined">receipt_long</span>
              <span>Điểm & Lịch Sử</span>
            </button>
            <button type="button" [class.active]="activeTab === 'BOOKING'" (click)="activeTab = 'BOOKING'">
              <span class="material-symbols-outlined">event_available</span>
              <span>Đặt Bàn ({{ reservations.length }})</span>
            </button>
            <button type="button" [class.active]="activeTab === 'MENU'" (click)="activeTab = 'MENU'">
              <span class="material-symbols-outlined">restaurant_menu</span>
              <span>Xem Thực Đơn</span>
            </button>
          </div>

          <!-- TAB 1: ĐIỂM THƯỞNG & LỊCH SỬ GIAO DỊCH -->
          <section *ngIf="activeTab === 'HISTORY'" class="tab-content">
            <div class="two-col-grid">
              <!-- Lịch sử hóa đơn -->
              <div class="panel-card">
                <div class="panel-head">
                  <h3>Lịch Sử Giao Dịch</h3>
                  <span class="count-pill">{{ bills.length }} đơn</span>
                </div>

                <div *ngIf="isLoadingHistory" class="empty-state">Đang tải dữ liệu...</div>
                <div *ngIf="!isLoadingHistory && bills.length === 0" class="empty-state">
                  <span class="material-symbols-outlined">receipt</span>
                  <p>Bạn chưa có giao dịch nào tại nhà hàng.</p>
                </div>

                <div class="list-stack" *ngIf="bills.length > 0">
                  <div class="bill-row" *ngFor="let bill of bills" (click)="selectedBill = bill">
                    <div class="bill-left">
                      <div class="bill-code">{{ bill.billCode }}</div>
                      <div class="bill-meta">
                        <span>{{ bill.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                        <span>• {{ bill.tableName || 'Tại quán' }}</span>
                      </div>
                      <div class="bill-points-tags">
                        <span class="pt-earn" *ngIf="getEarnedPointsForBill(bill) > 0">
                          +{{ getEarnedPointsForBill(bill) }} điểm
                        </span>
                        <span class="pt-redeem" *ngIf="bill.pointsUsed > 0">
                          -{{ bill.pointsUsed }} điểm
                        </span>
                      </div>
                    </div>
                    <div class="bill-right">
                      <strong>{{ bill.finalAmount | number:'1.0-0' }}đ</strong>
                      <span class="view-detail">Xem món →</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Biến động điểm từng giao dịch -->
              <div class="panel-card">
                <div class="panel-head">
                  <h3>Lịch Sử Điểm Thưởng</h3>
                  <span class="count-pill">{{ pointTransactions.length }} lượt</span>
                </div>

                <div *ngIf="pointTransactions.length === 0" class="empty-state">
                  <span class="material-symbols-outlined">stars</span>
                  <p>Chưa có biến động điểm thưởng.</p>
                </div>

                <div class="list-stack" *ngIf="pointTransactions.length > 0">
                  <div class="tx-row" *ngFor="let tx of pointTransactions">
                    <div class="tx-left">
                      <div class="tx-desc">{{ tx.description || (tx.pointsChange > 0 ? 'Tích điểm hóa đơn' : 'Đổi điểm giảm giá') }}</div>
                      <div class="tx-date">{{ tx.createdAt | date:'dd/MM/yyyy HH:mm' }}</div>
                    </div>
                    <div class="tx-points" [class.plus]="tx.pointsChange > 0" [class.minus]="tx.pointsChange < 0">
                      {{ tx.pointsChange > 0 ? '+' : '' }}{{ tx.pointsChange }} điểm
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- TAB 2: ĐẶT BÀN & LỊCH ĐẶT BÀN CỦA TÔI -->
          <section *ngIf="activeTab === 'BOOKING'" class="tab-content">
            <div class="two-col-grid">
              <!-- Form đặt bàn nhanh -->
              <div class="panel-card">
                <div class="panel-head">
                  <h3>Đặt Bàn Trước</h3>
                </div>

                <form (ngSubmit)="submitQuickBooking()" class="booking-form">
                  <div class="form-row-2">
                    <div class="form-group">
                      <label>Số lượng khách</label>
                      <input type="number" [(ngModel)]="bookingForm.guestCount" name="guestCount" min="1" max="50" required />
                    </div>
                    <div class="form-group">
                      <label>Thời gian đến</label>
                      <input type="datetime-local" [(ngModel)]="bookingDateTime" name="bookingDateTime" [min]="minDateTime" required />
                    </div>
                  </div>

                  <div class="form-group">
                    <label>Ghi chú (khu vực, trẻ nhỏ, sinh nhật...)</label>
                    <textarea [(ngModel)]="bookingForm.notes" name="bookingNotes" rows="3" placeholder="Ví dụ: Bàn gần cửa sổ, có ghế trẻ em"></textarea>
                  </div>

                  <div *ngIf="bookingMsg" class="alert-success">{{ bookingMsg }}</div>
                  <div *ngIf="bookingErr" class="alert-error">{{ bookingErr }}</div>

                  <button type="submit" class="btn-submit" [disabled]="isBookingSubmitting">
                    {{ isBookingSubmitting ? 'Đang gửi yêu cầu...' : 'Xác Nhận Đặt Bàn' }}
                  </button>
                </form>
              </div>

              <!-- Danh sách đặt bàn đã gửi -->
              <div class="panel-card">
                <div class="panel-head">
                  <h3>Lịch Đặt Bàn Của Bạn</h3>
                  <span class="count-pill">{{ reservations.length }} lịch</span>
                </div>

                <div *ngIf="reservations.length === 0" class="empty-state">
                  <span class="material-symbols-outlined">event_busy</span>
                  <p>Bạn chưa có lịch đặt bàn nào.</p>
                </div>

                <div class="list-stack" *ngIf="reservations.length > 0">
                  <div class="res-row" *ngFor="let r of reservations">
                    <div class="res-top">
                      <strong>{{ r.reservationTime | date:'dd/MM/yyyy • HH:mm' }}</strong>
                      <span class="res-badge" [ngClass]="'st-' + r.status">{{ getResStatusLabel(r.status) }}</span>
                    </div>
                    <div class="res-meta">
                      <span>{{ r.guestCount }} khách</span>
                      <span *ngIf="r.tableNumber && r.tableNumber !== 'Chưa gán bàn'">• {{ r.tableNumber }}</span>
                      <span *ngIf="r.notes">• {{ r.notes }}</span>
                    </div>
                    <div class="res-actions" *ngIf="r.status === 'PENDING' || r.status === 'CONFIRMED'">
                      <button type="button" class="btn-cancel-res" (click)="cancelReservation(r)">
                        Hủy lịch đặt
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- TAB 3: XEM THỰC ĐƠN -->
          <section *ngIf="activeTab === 'MENU'" class="tab-content">
            <div class="panel-card">
              <div class="menu-toolbar">
                <div class="search-box">
                  <span class="material-symbols-outlined">search</span>
                  <input type="text" [(ngModel)]="menuSearch" placeholder="Tìm món ăn bạn thích..." />
                </div>
                <div class="cat-pills">
                  <button type="button" [class.active]="selectedCategoryId === null" (click)="selectedCategoryId = null">Tất cả</button>
                  <button type="button" *ngFor="let c of categories" [class.active]="selectedCategoryId === c.id" (click)="selectedCategoryId = c.id">
                    {{ c.name }}
                  </button>
                </div>
              </div>

              <div class="menu-grid">
                <ng-container *ngFor="let d of filteredMenuDishes; let i = index">
                  <div *ngIf="shouldShowMenuCategoryDivider(i)" class="menu-cat-divider">
                    <span>{{ d.categoryName }}</span>
                  </div>
                  <div class="menu-item-card">
                    <img [src]="d.imageUrl || 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400'" [alt]="d.name" loading="lazy" />
                    <div class="menu-item-body">
                      <div class="menu-item-top">
                        <h4>{{ d.name }}</h4>
                        <span class="price">{{ d.price | number:'1.0-0' }}đ</span>
                      </div>
                      <p>{{ d.description || 'Đặc sản tại Nom Nom Hub' }}</p>
                      <span class="cat-label">{{ d.categoryName }}</span>
                    </div>
                  </div>
                </ng-container>
              </div>
            </div>
          </section>
        </div>
      </main>

      <!-- MODAL CHI TIẾT HÓA ĐƠN -->
      <div class="modal-backdrop" *ngIf="selectedBill" (click)="selectedBill = null">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <h3>Chi Tiết Hóa Đơn {{ selectedBill.billCode }}</h3>
            <button type="button" (click)="selectedBill = null">✕</button>
          </div>
          <div class="modal-body">
            <p class="modal-meta">{{ selectedBill.createdAt | date:'dd/MM/yyyy HH:mm' }} • {{ selectedBill.tableName }}</p>
            <div class="bill-items-list">
              <div class="bi-row" *ngFor="let item of selectedBill.items">
                <span>{{ item.quantity }}x {{ item.dishName }}</span>
                <strong>{{ (item.totalPrice || item.priceAtOrder * item.quantity) | number:'1.0-0' }}đ</strong>
              </div>
            </div>
            <div class="bill-summary">
              <div><span>Tạm tính:</span><span>{{ selectedBill.subtotal | number:'1.0-0' }}đ</span></div>
              <div *ngIf="selectedBill.discountAmount > 0"><span>Giảm Voucher:</span><span>-{{ selectedBill.discountAmount | number:'1.0-0' }}đ</span></div>
              <div *ngIf="selectedBill.pointsDiscount > 0"><span>Đổi {{ selectedBill.pointsUsed }} điểm:</span><span>-{{ selectedBill.pointsDiscount | number:'1.0-0' }}đ</span></div>
              <div><span>VAT ({{ selectedBill.vatRate }}%):</span><span>{{ selectedBill.vatAmount | number:'1.0-0' }}đ</span></div>
              <div class="total-line"><strong>Tổng thanh toán:</strong><strong>{{ selectedBill.finalAmount | number:'1.0-0' }}đ</strong></div>
            </div>
          </div>
        </div>
      </div>

      <!-- MODAL ĐỔI MÃ PIN -->
      <div class="modal-backdrop" *ngIf="showPinModal" (click)="showPinModal = false">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <h3>Đổi Mã PIN Đăng Nhập</h3>
            <button type="button" (click)="showPinModal = false">✕</button>
          </div>
          <form (ngSubmit)="submitChangePin()" class="modal-body">
            <div class="form-group">
              <label>Mã PIN hiện tại</label>
              <input type="password" [(ngModel)]="pinForm.oldPin" name="oldPin" maxlength="6" inputmode="numeric" required />
            </div>
            <div class="form-group">
              <label>Mã PIN mới (4–6 chữ số)</label>
              <input type="password" [(ngModel)]="pinForm.newPin" name="newPin" maxlength="6" inputmode="numeric" required />
            </div>
            <div *ngIf="pinMsg" class="alert-success">{{ pinMsg }}</div>
            <div *ngIf="pinErr" class="alert-error">{{ pinErr }}</div>
            <button type="submit" class="btn-submit" [disabled]="isChangingPin">
              {{ isChangingPin ? 'Đang cập nhật...' : 'Lưu Mã PIN Mới' }}
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      background: #fbf8f3;
      color: #221d1a;
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
    }

    h1, h2, h3, h4, .brand-title-serif {
      font-family: 'Playfair Display', Georgia, serif;
    }

    .cust-header {
      background: rgba(251, 248, 243, 0.95);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid #e6dfd3;
      position: sticky;
      top: 0;
      z-index: 50;
    }

    .header-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 14px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .brand-link {
      display: flex;
      flex-direction: column;
      text-decoration: none;
      color: #221d1a;
    }

    .brand-title-serif {
      font-size: 1.35rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      line-height: 1;
    }

    .brand-link small {
      display: block;
      font-size: 0.65rem;
      letter-spacing: 0.18em;
      color: #7c7067;
      margin-top: 4px;
      font-weight: 600;
    }

    .header-actions { display: flex; gap: 10px; }

    .btn-ghost, .btn-logout {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid #d5cbbd;
      background: #fbf8f3;
      color: #221d1a;
    }
    .btn-ghost:hover { background: #f3ede2; }

    .btn-logout { color: #b91c1c; border-color: #fecaca; background: #fef2f2; }
    .material-symbols-outlined { font-size: 18px; }

    .cust-main {
      max-width: 1120px;
      margin: 0 auto;
      padding: 32px 20px 64px;
    }

    /* Auth Card */
    .auth-wrapper {
      display: flex;
      justify-content: center;
      padding: 24px 0;
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border-radius: 16px;
      border: 1px solid #e6dfd3;
      box-shadow: 0 14px 32px rgba(34, 29, 26, 0.07);
      overflow: hidden;
    }

    .auth-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: #f3ede2;
      padding: 6px;
      gap: 6px;
    }

    .auth-tabs button {
      border: none;
      padding: 10px;
      border-radius: 10px;
      font-weight: 700;
      cursor: pointer;
      background: transparent;
      color: #5c534c;
    }

    .auth-tabs button.active {
      background: #ffffff;
      color: #b4532a;
      box-shadow: 0 2px 6px rgba(34, 29, 26, 0.06);
    }

    .auth-form {
      padding: 26px;
    }

    .auth-form h2 { margin: 0 0 6px; font-size: 1.5rem; color: #221d1a; }
    .auth-sub { margin: 0 0 20px; font-size: 0.88rem; color: #5c534c; }

    .form-group { margin-bottom: 14px; }
    .form-group label { display: block; font-size: 0.84rem; font-weight: 600; margin-bottom: 6px; color: #352d28; }
    .req { color: #dc2626; }

    .form-group input, .form-group textarea {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #d5cbbd;
      border-radius: 10px;
      font-size: 0.95rem;
      background: #fbf8f3;
      color: #221d1a;
      box-sizing: border-box;
    }

    .form-group input:focus, .form-group textarea:focus {
      outline: none;
      border-color: #b4532a;
      background: #ffffff;
    }

    .pin-hint {
      display: flex;
      gap: 8px;
      align-items: flex-start;
      background: #faece5;
      border: 1px solid #e7c2b0;
      color: #7c3518;
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 0.82rem;
      margin-bottom: 16px;
    }

    .btn-submit {
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: 10px;
      background: #b4532a;
      color: #fff;
      font-weight: 700;
      font-size: 0.95rem;
      letter-spacing: 0.02em;
      cursor: pointer;
    }
    .btn-submit:hover { background: #96411e; }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }

    .alert-error {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 0.85rem;
      margin-bottom: 12px;
    }

    .alert-success {
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 0.85rem;
      margin-bottom: 12px;
    }

    /* Member Banner */
    .member-banner {
      background: linear-gradient(135deg, #221d1a 0%, #1e293b 100%);
      color: #fff;
      border-radius: 16px;
      padding: 24px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      margin-bottom: 20px;
    }

    .member-info { display: flex; align-items: center; gap: 16px; }
    .member-avatar {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #c46238, #b4532a);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
      font-weight: 800;
    }

    .member-name-row { display: flex; align-items: center; gap: 10px; }
    .member-name-row h1 { margin: 0; font-size: 1.4rem; }
    .tier-pill {
      background: rgba(251, 146, 60, 0.2);
      border: 1px solid rgba(251, 146, 60, 0.5);
      color: #fed7aa;
      font-size: 0.75rem;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
    }

    .member-phone { display: flex; align-items: center; gap: 6px; margin: 6px 0 0; color: #cbd5e1; font-size: 0.9rem; }

    .member-stats { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
    .stat-box {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      padding: 12px 18px;
      border-radius: 12px;
    }
    .stat-box.highlight {
      background: rgba(249, 115, 22, 0.18);
      border-color: rgba(251, 146, 60, 0.5);
    }
    .stat-label { display: block; font-size: 0.75rem; color: #cbd5e1; }
    .stat-value { display: block; font-size: 1.25rem; color: #fff; margin: 2px 0; }
    .stat-box small { font-size: 0.75rem; color: #fdba74; }

    .btn-change-pin {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 10px 14px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.25);
      background: rgba(255,255,255,0.1);
      color: #fff;
      font-weight: 600;
      cursor: pointer;
    }

    /* Portal Tabs */
    .portal-tabs {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }

    .portal-tabs button {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 11px 18px;
      border-radius: 10px;
      border: 1px solid #e6dfd3;
      background: #fff;
      color: #475569;
      font-weight: 700;
      cursor: pointer;
    }

    .portal-tabs button.active {
      background: #b4532a;
      color: #fff;
      border-color: #b4532a;
    }

    .two-col-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
      gap: 20px;
    }

    .panel-card {
      background: #fff;
      border: 1px solid #e6dfd3;
      border-radius: 14px;
      padding: 20px;
    }

    .panel-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .panel-head h3 { margin: 0; font-size: 1.1rem; }
    .count-pill {
      background: #f1f5f9;
      color: #475569;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
    }

    .empty-state {
      text-align: center;
      padding: 32px 16px;
      color: #94a3b8;
    }
    .empty-state .material-symbols-outlined { font-size: 36px; margin-bottom: 6px; }

    .list-stack { display: flex; flex-direction: column; gap: 10px; }

    .bill-row, .tx-row, .res-row {
      border: 1px solid #e6dfd3;
      border-radius: 10px;
      padding: 12px 14px;
    }

    .bill-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
      transition: border-color 0.15s;
    }
    .bill-row:hover { border-color: #b4532a; background: #fffaf5; }
    .bill-code { font-weight: 700; font-size: 0.95rem; }
    .bill-meta { font-size: 0.8rem; color: #64748b; margin-top: 2px; }
    .bill-points-tags { display: flex; gap: 6px; margin-top: 6px; }
    .pt-earn { background: #ecfdf5; color: #059669; font-size: 0.75rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
    .pt-redeem { background: #fef2f2; color: #dc2626; font-size: 0.75rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
    .bill-right { text-align: right; }
    .bill-right strong { display: block; font-size: 1rem; color: #221d1a; }
    .view-detail { font-size: 0.78rem; color: #b4532a; font-weight: 600; }

    .tx-row { display: flex; justify-content: space-between; align-items: center; }
    .tx-desc { font-weight: 600; font-size: 0.9rem; }
    .tx-date { font-size: 0.78rem; color: #64748b; }
    .tx-points { font-weight: 800; font-size: 0.95rem; }
    .tx-points.plus { color: #059669; }
    .tx-points.minus { color: #dc2626; }

    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

    .res-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
    .res-meta { font-size: 0.84rem; color: #64748b; }
    .res-badge { font-size: 0.75rem; font-weight: 700; padding: 3px 10px; border-radius: 999px; }
    .st-PENDING { background: #fef3c7; color: #b45309; }
    .st-CONFIRMED { background: #dbeafe; color: #1d4ed8; }
    .st-COMPLETED { background: #dcfce7; color: #15803d; }
    .st-CANCELLED { background: #f1f5f9; color: #64748b; }
    .res-actions { margin-top: 8px; }
    .btn-cancel-res {
      border: 1px solid #fecaca;
      background: #fef2f2;
      color: #dc2626;
      padding: 5px 12px;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }

    /* Menu */
    .menu-toolbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 20px;
    }
    .search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 8px 12px;
      min-width: 260px;
    }
    .search-box input { border: none; outline: none; width: 100%; font-size: 0.92rem; }
    .cat-pills { display: flex; flex-wrap: wrap; gap: 6px; }
    .cat-pills button {
      border: 1px solid #e6dfd3;
      background: #fbf8f3;
      padding: 6px 13px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 0.82rem;
      cursor: pointer;
    }
    .cat-pills button.active { background: #b4532a; color: #fff; border-color: #b4532a; }

    .menu-cat-divider {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 8px 0 2px;
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #b4532a;
    }
    .menu-cat-divider:first-child { margin-top: 0; }
    .menu-cat-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: #e6dfd3;
    }

    .menu-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 16px;
    }
    .menu-item-card {
      border: 1px solid #e6dfd3;
      border-radius: 12px;
      overflow: hidden;
      background: #fff;
    }
    .menu-item-card img { width: 100%; height: 145px; object-fit: cover; }
    .menu-item-body { padding: 12px; }
    .menu-item-top { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; margin-bottom: 6px; }
    .menu-item-top h4 { margin: 0; font-size: 0.95rem; }
    .price { color: #b4532a; font-weight: 800; white-space: nowrap; }
    .menu-item-body p { margin: 0 0 8px; font-size: 0.8rem; color: #64748b; }
    .cat-label { font-size: 0.72rem; background: #f1f5f9; color: #475569; padding: 3px 8px; border-radius: 999px; font-weight: 600; }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 200;
    }
    .modal-box {
      background: #fff;
      border-radius: 14px;
      width: 100%;
      max-width: 440px;
      overflow: hidden;
    }
    .modal-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 18px;
      border-bottom: 1px solid #e6dfd3;
    }
    .modal-head h3 { margin: 0; font-size: 1.05rem; }
    .modal-head button { border: none; background: none; font-size: 1.1rem; cursor: pointer; }
    .modal-body { padding: 18px; }
    .modal-meta { margin: 0 0 12px; font-size: 0.84rem; color: #64748b; }
    .bill-items-list { border-top: 1px dashed #cbd5e1; border-bottom: 1px dashed #cbd5e1; padding: 10px 0; margin-bottom: 12px; }
    .bi-row { display: flex; justify-content: space-between; font-size: 0.9rem; padding: 4px 0; }
    .bill-summary > div { display: flex; justify-content: space-between; font-size: 0.88rem; padding: 3px 0; color: #475569; }
    .bill-summary .total-line { font-size: 1rem; color: #221d1a; border-top: 1px solid #e6dfd3; margin-top: 6px; padding-top: 8px; }
  `]
})
export class CustomerComponent implements OnInit {
  private customerService = inject(CustomerService);
  private reservationService = inject(ReservationService);
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  customer: Customer | null = null;
  authMode: 'LOGIN' | 'REGISTER' = 'LOGIN';
  activeTab: 'HISTORY' | 'BOOKING' | 'MENU' = 'HISTORY';

  loginForm = { phone: '', pin: '' };
  registerForm = { fullName: '', phone: '', pin: '', email: '' };
  isAuthSubmitting = false;
  authError = '';

  bills: any[] = [];
  pointTransactions: PointTransaction[] = [];
  reservations: any[] = [];
  isLoadingHistory = false;
  selectedBill: any = null;

  // Booking
  bookingForm: CreateReservationDto = {
    customerName: '',
    phone: '',
    guestCount: 2,
    reservationTime: '',
    notes: '',
    branchId: 1
  };
  bookingDateTime = '';
  minDateTime = '';
  isBookingSubmitting = false;
  bookingMsg = '';
  bookingErr = '';

  // Menu
  categories: Category[] = [];
  dishes: Dish[] = [];
  selectedCategoryId: number | null = null;
  menuSearch = '';

  // Change PIN modal
  showPinModal = false;
  pinForm = { oldPin: '', newPin: '' };
  isChangingPin = false;
  pinMsg = '';
  pinErr = '';

  ngOnInit(): void {
    this.initDateTime();
    this.loadPublicMenu();
    const stored = this.customerService.getStoredCustomer();
    const token = this.customerService.getCustomerToken();
    if (stored && token) {
      this.customer = stored;
      this.loadHistory();
    }
  }

  private initDateTime(): void {
    const now = new Date();
    const def = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const pad = (n: number) => n < 10 ? '0' + n : '' + n;
    const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    this.minDateTime = fmt(now);
    this.bookingDateTime = fmt(def);
  }

  submitLogin(): void {
    this.authError = '';
    this.isAuthSubmitting = true;
    this.customerService.loginCustomer(this.loginForm).subscribe({
      next: (res) => {
        this.isAuthSubmitting = false;
        this.customer = res.customer;
        this.loadHistory();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isAuthSubmitting = false;
        this.authError = err.error?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra SĐT và mã PIN!';
        this.cdr.detectChanges();
      }
    });
  }

  submitRegister(): void {
    this.authError = '';
    this.isAuthSubmitting = true;
    this.customerService.registerCustomer({
      fullName: this.registerForm.fullName,
      phone: this.registerForm.phone,
      pin: this.registerForm.pin,
      email: this.registerForm.email || undefined
    }).subscribe({
      next: (res) => {
        this.isAuthSubmitting = false;
        this.customer = res.customer;
        this.loadHistory();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isAuthSubmitting = false;
        this.authError = err.error?.message || 'Đăng ký thất bại!';
        this.cdr.detectChanges();
      }
    });
  }

  loadHistory(): void {
    this.isLoadingHistory = true;
    this.customerService.getCustomerHistory().subscribe({
      next: (data: CustomerHistoryResponse) => {
        this.isLoadingHistory = false;
        this.customer = data.customer;
        this.bills = data.bills || [];
        this.pointTransactions = data.pointTransactions || [];
        this.reservations = data.reservations || [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoadingHistory = false;
        this.logout();
      }
    });
  }

  getEarnedPointsForBill(bill: any): number {
    const match = this.pointTransactions.find(tx => tx.orderId === bill.orderId && tx.type === 'EARN');
    return match ? match.pointsChange : 0;
  }

  submitQuickBooking(): void {
    if (!this.customer) return;
    this.bookingMsg = '';
    this.bookingErr = '';
    this.isBookingSubmitting = true;

    const payload: CreateReservationDto = {
      customerName: this.customer.fullName,
      phone: this.customer.phone || '',
      guestCount: this.bookingForm.guestCount,
      reservationTime: this.bookingDateTime + ':00+07:00',
      notes: this.bookingForm.notes,
      branchId: 1
    };

    this.reservationService.publicBooking(payload).subscribe({
      next: () => {
        this.isBookingSubmitting = false;
        this.bookingMsg = 'Gửi yêu cầu đặt bàn thành công! Nhà hàng sẽ sớm xác nhận.';
        this.bookingForm.notes = '';
        this.loadHistory();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isBookingSubmitting = false;
        this.bookingErr = err.error?.message || 'Không thể đặt bàn, vui lòng thử lại!';
        this.cdr.detectChanges();
      }
    });
  }

  cancelReservation(r: any): void {
    if (!confirm('Bạn có chắc muốn hủy lịch đặt bàn này?')) return;
    this.customerService.cancelCustomerReservation(r.id).subscribe({
      next: () => {
        this.loadHistory();
      },
      error: (err) => alert(err.error?.message || 'Không thể hủy lịch đặt bàn!')
    });
  }

  getResStatusLabel(status: string): string {
    switch (status) {
      case 'PENDING': return 'Chờ duyệt';
      case 'CONFIRMED': return 'Đã xác nhận';
      case 'COMPLETED': return 'Đã nhận bàn';
      case 'CANCELLED': return 'Đã hủy';
      default: return status;
    }
  }

  loadPublicMenu(): void {
    this.http.get<ApiResponse<Category[]>>('/api/public/categories').subscribe({
      next: res => {
        const cats = (res.data || []).slice();
        cats.sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
        this.categories = cats;
        this.cdr.detectChanges();
      }
    });
    this.http.get<ApiResponse<Dish[]>>('/api/public/dishes').subscribe({
      next: res => {
        this.dishes = res.data || [];
        this.cdr.detectChanges();
      }
    });
  }

  get filteredMenuDishes(): Dish[] {
    const catOrder = new Map(this.categories.map((c, idx) => [c.id, c.displayOrder ?? idx + 1]));
    return this.dishes
      .filter(d => {
        const matchCat = this.selectedCategoryId === null || d.categoryId === this.selectedCategoryId;
        const kw = this.menuSearch.trim().toLowerCase();
        const matchSearch = !kw || d.name.toLowerCase().includes(kw);
        return matchCat && matchSearch;
      })
      .sort((a, b) => {
        const oa = catOrder.get(a.categoryId) ?? 99;
        const ob = catOrder.get(b.categoryId) ?? 99;
        if (oa !== ob) return oa - ob;
        return (a.id || 0) - (b.id || 0);
      });
  }

  shouldShowMenuCategoryDivider(index: number): boolean {
    if (this.selectedCategoryId !== null) return false;
    const list = this.filteredMenuDishes;
    if (index === 0) return list.length > 0;
    return list[index].categoryId !== list[index - 1].categoryId;
  }

  openPinModal(): void {
    this.pinForm = { oldPin: '', newPin: '' };
    this.pinMsg = '';
    this.pinErr = '';
    this.showPinModal = true;
  }

  submitChangePin(): void {
    this.pinMsg = '';
    this.pinErr = '';
    this.isChangingPin = true;
    this.customerService.changeCustomerPin(this.pinForm.oldPin, this.pinForm.newPin).subscribe({
      next: () => {
        this.isChangingPin = false;
        this.pinMsg = 'Đổi mã PIN thành công!';
        setTimeout(() => { this.showPinModal = false; this.cdr.detectChanges(); }, 1000);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isChangingPin = false;
        this.pinErr = err.error?.message || 'Đổi mã PIN thất bại!';
        this.cdr.detectChanges();
      }
    });
  }

  logout(): void {
    this.customerService.logoutCustomer();
    this.customer = null;
    this.bills = [];
    this.pointTransactions = [];
    this.reservations = [];
  }
}
