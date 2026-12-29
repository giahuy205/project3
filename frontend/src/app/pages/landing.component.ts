import { Component, OnInit, HostListener, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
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

type CustomerPortalTab = 'HOME' | 'MENU' | 'BOOKING' | 'POINTS' | 'AUTH';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="customer-shell">
      <!-- Backdrop when Sidebar Drawer is Open -->
      <div class="sidebar-backdrop" *ngIf="isSidebarOpen" (click)="isSidebarOpen = false"></div>

      <!-- Dedicated Customer Sidebar Drawer (Closed by default) -->
      <aside class="cust-sidebar" [class.open]="isSidebarOpen">
        <div class="cs-brand" (click)="switchTab('HOME')">
          <div>
            <span class="cs-logo-serif">NOM NOM</span>
            <small>ẨM THỰC &amp; TRẢI NGHIỆM</small>
          </div>
          <button type="button" class="btn-close-sidebar" (click)="$event.stopPropagation(); isSidebarOpen = false" title="Đóng menu">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <nav class="cs-nav">
          <button type="button" [class.active]="activeTab === 'HOME'" (click)="switchTab('HOME')">
            <span class="material-symbols-outlined">home</span>
            <span>Trang chủ</span>
          </button>
          <button type="button" [class.active]="activeTab === 'MENU'" (click)="switchTab('MENU')">
            <span class="material-symbols-outlined">restaurant_menu</span>
            <span>Thực đơn</span>
          </button>
          <button type="button" [class.active]="activeTab === 'BOOKING'" (click)="switchTab('BOOKING')">
            <span class="material-symbols-outlined">event_available</span>
            <span>Đặt bàn</span>
          </button>
          <button type="button" [class.active]="activeTab === 'POINTS'" (click)="switchTab('POINTS')">
            <span class="material-symbols-outlined">loyalty</span>
            <span>Điểm thưởng</span>
            <span class="lock-dot" *ngIf="!customer" title="Cần đăng nhập">
              <span class="material-symbols-outlined">lock</span>
            </span>
          </button>
        </nav>

        <div class="cs-footer">
          <div *ngIf="customer" class="cs-member-mini" (click)="switchTab('POINTS')">
            <div class="mini-avatar">{{ customer.fullName.charAt(0).toUpperCase() }}</div>
            <div class="mini-meta">
              <strong>{{ customer.fullName }}</strong>
              <span>{{ (customer.points || 0) | number:'1.0-0' }} điểm</span>
            </div>
          </div>

          <a *ngIf="!customer" routerLink="/login" class="cs-staff-link">
            <span class="material-symbols-outlined">badge</span>
            <span>Cổng Nhân Viên</span>
          </a>
        </div>
      </aside>

      <!-- Main Area -->
      <div class="cust-workspace">
        <!-- Top Header -->
        <header class="cust-topbar">
          <div class="topbar-inner">
            <div class="topbar-left">
              <button type="button" class="btn-menu-toggle" (click)="isSidebarOpen = !isSidebarOpen" title="Mở / Đóng danh mục">
                <span class="material-symbols-outlined">menu</span>
              </button>
              <a (click)="switchTab('HOME')" class="topbar-brand-mini" style="cursor: pointer;">NOM NOM</a>
            </div>

            <div class="topbar-right">
              <button *ngIf="!customer && activeTab !== 'AUTH'" type="button" class="btn-top-login" (click)="openAuth('LOGIN')">
                <span class="material-symbols-outlined">person</span>
                <span>Đăng nhập / Đăng ký</span>
              </button>

              <button *ngIf="!customer && activeTab === 'AUTH'" type="button" class="btn-top-login" (click)="switchTab('HOME')">
                <span class="material-symbols-outlined">home</span>
                <span>Trang chủ</span>
              </button>

              <div *ngIf="customer" class="logged-pill-group">
                <button type="button" class="btn-top-member" (click)="switchTab('POINTS')">
                  <span class="material-symbols-outlined">stars</span>
                  <span>{{ customer.fullName }} • {{ (customer.points || 0) | number:'1.0-0' }}đ</span>
                </button>
                <button type="button" class="btn-top-logout" (click)="logout()" title="Đăng xuất">
                  <span class="material-symbols-outlined">logout</span>
                </button>
              </div>

              <a *ngIf="!customer" routerLink="/login" class="btn-top-staff">
                <span class="material-symbols-outlined">badge</span>
                <span>Nhân viên</span>
              </a>
            </div>
          </div>
        </header>

        <!-- Content Body -->
        <main class="cust-content">
          <!-- ===================================== -->
          <!-- TAB 1: TRANG CHỦ (HOME)               -->
          <!-- ===================================== -->
          <div *ngIf="activeTab === 'HOME'" class="home-view">
            <section class="hero-banner">
              <div class="hero-scrim"></div>
              <div class="hero-inner">
                <p class="hero-eyebrow">DELIVERING WOW, SHARING HAPPINESS</p>
                <h1>Hương Vị Tinh Tế,<br /><em>Khoảnh Khắc Trọn Vẹn</em></h1>
                <p class="hero-lead">
                  Trải nghiệm ẩm thực hiện đại kết hợp giữa nguyên liệu tươi ngon mỗi ngày,
                  không gian ấm cúng và phong cách phục vụ tận tâm cho mọi cuộc gặp gỡ.
                </p>
                <div class="hero-actions">
                  <button type="button" class="btn-hero-solid" (click)="switchTab('BOOKING')">
                    <span>Đặt Bàn Ngay</span>
                    <span class="material-symbols-outlined">arrow_forward</span>
                  </button>
                  <button type="button" class="btn-hero-ghost" (click)="switchTab('MENU')">
                    <span>Khám Phá Thực Đơn</span>
                  </button>
                </div>
              </div>
            </section>

            <section class="home-section">
              <div class="home-container">
                <div class="editorial-head">
                  <span class="eyebrow">CÂU CHUYỆN THƯƠNG HIỆU</span>
                  <h2>Tâm Huyết Trong Từng Trải Nghiệm</h2>
                  <p>Sự hòa quyện giữa nguyên liệu tươi sạch, chế biến chỉn chu và dịch vụ tận tâm.</p>
                </div>

                <div class="three-col-grid">
                  <article class="info-card">
                    <div class="card-num">01</div>
                    <h3>Nguyên Liệu Tuyển Chọn</h3>
                    <p>Nguồn nguyên liệu tươi mới được chọn lọc kỹ lưỡng mỗi sáng, giữ trọn hương vị tự nhiên trong từng món ăn.</p>
                  </article>
                  <article class="info-card">
                    <div class="card-num">02</div>
                    <h3>Chế Biến Tận Tâm</h3>
                    <p>Thực đơn đa dạng từ khai vị, món chính đến đồ uống và tráng miệng, chế biến nóng hổi ngay khi khách gọi.</p>
                  </article>
                  <article class="info-card">
                    <div class="card-num">03</div>
                    <h3>Tích Điểm Thành Viên</h3>
                    <p>Chỉ cần Số điện thoại để đăng ký thành viên, theo dõi lịch sử dùng bữa và đổi điểm giảm giá trực tiếp tại bàn.</p>
                  </article>
                </div>
              </div>
            </section>

            <section class="home-section sand-bg">
              <div class="home-container">
                <div class="editorial-head">
                  <span class="eyebrow">KHÔNG GIAN &amp; TRẢI NGHIỆM</span>
                  <h2>Ấm Cúng Cho Mọi Cuộc Gặp Gỡ</h2>
                </div>

                <div class="three-col-grid">
                  <div class="info-card">
                    <span class="space-tag">KHÔNG GIAN CHUNG</span>
                    <h3>Ấm Cúng &amp; Gần Gũi</h3>
                    <p>Ánh sáng vàng dịu nhẹ và bàn ghế sắp xếp hài hòa, phù hợp cho cặp đôi và những buổi hẹn thân mật.</p>
                  </div>
                  <div class="info-card">
                    <span class="space-tag">KHÔNG GIAN RIÊNG</span>
                    <h3>Tiệc &amp; Gặp Gỡ</h3>
                    <p>Khu vực yên tĩnh, rộng rãi dành cho tiệc gia đình, sinh nhật hay những buổi tiếp khách riêng tư.</p>
                  </div>
                  <div class="info-card">
                    <span class="space-tag">KHU VỰC MỞ</span>
                    <h3>Thoáng Đãng &amp; Thư Thái</h3>
                    <p>Thiết kế mở gần gũi thiên nhiên, mang lại cảm giác nhẹ nhàng và thoải mái suốt bữa ăn.</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- ===================================== -->
          <!-- TAB 2: THỰC ĐƠN (KHÁCH KHÔNG CẦN LOGIN)-->
          <!-- ===================================== -->
          <div *ngIf="activeTab === 'MENU'" class="page-pad">
            <div class="section-top-row">
              <div>
                <h1 class="serif-title">Thực Đơn Nhà Hàng</h1>
              </div>
              <button type="button" class="btn-primary-rounded" (click)="switchTab('BOOKING')">
                <span class="material-symbols-outlined">event_available</span>
                <span>Đặt Bàn Ngay</span>
              </button>
            </div>

            <div class="menu-toolbar sticky-menu-bar">
              <div class="search-box">
                <span class="material-symbols-outlined">search</span>
                <input type="text" [(ngModel)]="menuSearch" placeholder="Tìm món ăn bạn thích..." />
              </div>

              <div class="cat-pills">
                <button
                  type="button"
                  *ngFor="let g of groupedMenuSections"
                  [class.active]="activeScrollCategoryId === g.category.id"
                  (click)="scrollToCategory(g.category.id)"
                >
                  {{ g.category.name }}
                </button>
              </div>
            </div>

            <div *ngIf="groupedMenuSections.length === 0" class="empty-card">
              <span class="material-symbols-outlined">restaurant</span>
              <p>Không tìm thấy món ăn nào phù hợp.</p>
            </div>

            <div *ngFor="let g of groupedMenuSections" [id]="'menu-cat-' + g.category.id" class="menu-cat-section">
              <div class="menu-cat-heading">
                <h2>{{ g.category.name }}</h2>
              </div>

              <div class="menu-grid">
                <div class="dish-card" *ngFor="let dish of g.dishes">
                  <div class="dish-img">
                    <img
                      [src]="dish.imageUrl || 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600'"
                      [alt]="dish.name"
                      loading="lazy"
                    />
                  </div>
                  <div class="dish-body">
                    <div class="dish-head">
                      <h3>{{ dish.name }}</h3>
                      <span class="dish-price">{{ dish.price | number:'1.0-0' }}đ</span>
                    </div>
                    <p>{{ dish.description || 'Chế biến tươi mới từ nguyên liệu tuyển chọn mỗi ngày.' }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ===================================== -->
          <!-- TAB 3: ĐẶT BÀN (CÔNG KHAI + LỊCH CỦA TÔI) -->
          <!-- ===================================== -->
          <div *ngIf="activeTab === 'BOOKING'" class="page-pad booking-page-pad">
            <div class="section-top-row booking-top-row">
              <div>
                <h1 class="serif-title">Đặt Bàn Trước</h1>
              </div>
            </div>

            <div class="booking-grid">
              <div class="panel-card compact-card">
                <h3>Thông Tin Đặt Bàn</h3>
                <p class="panel-sub compact-sub">Giữ chỗ nhanh trong 30 giây, nhà hàng sẽ xác nhận ngay.</p>

                <form (ngSubmit)="submitBooking()" class="portal-form">
                  <div class="form-row-3">
                    <div class="form-group">
                      <label>Họ và tên <span class="req">*</span></label>
                      <input type="text" [(ngModel)]="bookingForm.customerName" name="bName" placeholder="Ví dụ: Anh Minh" required />
                    </div>
                    <div class="form-group">
                      <label>Số điện thoại <span class="req">*</span></label>
                      <input type="tel" [(ngModel)]="bookingForm.phone" name="bPhone" placeholder="09xxxxxxxx" maxlength="10" required />
                    </div>
                    <div class="form-group">
                      <label>Số khách <span class="req">*</span></label>
                      <input type="number" [(ngModel)]="bookingForm.guestCount" name="bGuests" min="1" max="50" required />
                    </div>
                  </div>

                  <div class="form-group">
                    <label>Chọn Ngày &amp; Giờ Đến <span class="req">*</span></label>
                    <div class="datetime-picker-box">
                      <!-- Lịch hiện sẵn -->
                      <div class="inline-calendar">
                        <div class="cal-header">
                          <button type="button" class="cal-nav" (click)="changeCalendarMonth(-1)" [disabled]="!canGoPrevMonth()">
                            <span class="material-symbols-outlined">chevron_left</span>
                          </button>
                          <strong>Tháng {{ calendarMonth + 1 }} / {{ calendarYear }}</strong>
                          <button type="button" class="cal-nav" (click)="changeCalendarMonth(1)">
                            <span class="material-symbols-outlined">chevron_right</span>
                          </button>
                        </div>
                        <div class="cal-weekdays">
                          <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span>
                        </div>
                        <div class="cal-days">
                          <button
                            type="button"
                            *ngFor="let cell of calendarCells"
                            class="cal-day"
                            [class.empty]="!cell.dateStr"
                            [class.disabled]="cell.isPast"
                            [class.selected]="cell.dateStr === selectedDate"
                            [class.today]="cell.isToday"
                            [disabled]="!cell.dateStr || cell.isPast"
                            (click)="selectCalendarDate(cell.dateStr)"
                          >
                            {{ cell.day || '' }}
                          </button>
                        </div>
                      </div>

                      <!-- Bảng nhiều ô khung giờ từ 10:00 đến 21:00 (cách 30 phút, không cần cuộn) -->
                      <div class="time-slots-col">
                        <div class="time-slots-grid">
                          <button
                            type="button"
                            *ngFor="let slot of timeSlots"
                            class="time-slot-btn"
                            [class.selected]="slot === selectedTimeSlot"
                            [disabled]="isTimeSlotDisabled(slot)"
                            (click)="selectedTimeSlot = slot"
                          >
                            {{ slot }}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="form-group">
                    <label>Ghi chú thêm</label>
                    <textarea [(ngModel)]="bookingForm.notes" name="bNotes" rows="1" placeholder="Ghế trẻ em, bàn yên tĩnh, sinh nhật..."></textarea>
                  </div>

                  <div *ngIf="bookingMsg" class="alert-success">{{ bookingMsg }}</div>
                  <div *ngIf="bookingErr" class="alert-error">{{ bookingErr }}</div>

                  <button type="submit" class="btn-submit" [disabled]="isBookingSubmitting">
                    {{ isBookingSubmitting ? 'Đang gửi yêu cầu...' : 'Xác Nhận Đặt Bàn' }}
                  </button>
                </form>
              </div>

              <!-- Lịch đặt bàn của thành viên (hoặc lời mời đăng nhập) -->
              <div class="panel-card compact-card res-history-card">
                <div class="panel-head">
                  <h3>Lịch Đặt Bàn Của Bạn</h3>
                  <span class="count-pill" *ngIf="customer">{{ reservations.length }} lịch</span>
                </div>

                <div *ngIf="!customer" class="gate-box-inline">
                  <span class="material-symbols-outlined">event_note</span>
                  <p>Đăng nhập bằng Số điện thoại để theo dõi trạng thái lịch đặt bàn (Chờ duyệt / Đã xác nhận) và tự hủy lịch khi cần.</p>
                  <button type="button" class="btn-outline-rounded" (click)="openAuth('LOGIN')">
                    Đăng nhập bằng SĐT
                  </button>
                </div>

                <div *ngIf="customer && reservations.length === 0" class="empty-inline">
                  Bạn chưa có lịch đặt bàn nào.
                </div>

                <div class="list-stack" *ngIf="customer && reservations.length > 0">
                  <div class="res-row" *ngFor="let r of reservations">
                    <div class="res-top">
                      <strong>{{ r.reservationTime | date:'dd/MM/yyyy • HH:mm' }}</strong>
                      <span class="res-badge" [ngClass]="'st-' + r.status">{{ getResStatusLabel(r.status) }}</span>
                    </div>
                    <div class="res-meta">
                      <span>{{ r.guestCount }} khách</span>
                      <span *ngIf="r.tableNumber && r.tableNumber !== 'Chưa gán bàn'">• Bàn {{ r.tableNumber }}</span>
                      <span *ngIf="r.notes">• {{ r.notes }}</span>
                    </div>
                    <div class="res-actions" *ngIf="r.status === 'PENDING' || r.status === 'CONFIRMED'">
                      <button type="button" class="btn-cancel-res" (click)="cancelReservation(r)">Hủy lịch</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ===================================== -->
          <!-- TAB 4: ĐIỂM THƯỞNG (CẦN ĐĂNG NHẬP)    -->
          <!-- ===================================== -->
          <div *ngIf="activeTab === 'POINTS'" class="page-pad">
            <!-- Nếu CHƯA đăng nhập -> Hiện màn chắn thân thiện dẫn tới Đăng ký / Đăng nhập -->
            <div *ngIf="!customer" class="points-gate">
              <div class="gate-card">
                <div class="gate-icon">
                  <span class="material-symbols-outlined">loyalty</span>
                </div>
                <span class="eyebrow">CHƯƠNG TRÌNH THÀNH VIÊN</span>
                <h2>Dành Cho Khách Hàng Đã Đăng Ký</h2>
                <p>
                  Đăng nhập hoặc đăng ký nhanh chỉ bằng <strong>Số điện thoại</strong> để xem tổng điểm tích lũy,
                  chi tiết điểm thưởng cho từng giao dịch và lịch sử các lần dùng bữa tại Nom Nom.
                </p>
                <div class="gate-actions">
                  <button type="button" class="btn-primary-rounded" (click)="openAuth('LOGIN')">
                    <span class="material-symbols-outlined">login</span>
                    <span>Đăng Nhập Bằng SĐT</span>
                  </button>
                  <button type="button" class="btn-outline-rounded" (click)="openAuth('REGISTER')">
                    <span class="material-symbols-outlined">person_add</span>
                    <span>Đăng Ký Thành Viên Mới</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Nếu ĐÃ đăng nhập -> Hiện Điểm thưởng & Lịch sử giao dịch -->
            <div *ngIf="customer">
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

              <div class="two-col-grid">
                <div class="panel-card">
                  <div class="panel-head">
                    <h3>Lịch Sử Giao Dịch</h3>
                    <span class="count-pill">{{ bills.length }} đơn</span>
                  </div>

                  <div *ngIf="isLoadingHistory" class="empty-inline">Đang tải dữ liệu...</div>
                  <div *ngIf="!isLoadingHistory && bills.length === 0" class="empty-inline">
                    Bạn chưa có giao dịch nào tại nhà hàng.
                  </div>

                  <div class="list-stack" *ngIf="bills.length > 0">
                    <div class="bill-row" *ngFor="let bill of bills" (click)="selectedBill = bill">
                      <div>
                        <div class="bill-code">{{ bill.billCode }}</div>
                        <div class="bill-meta">
                          <span>{{ bill.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                          <span>• {{ bill.tableName || 'Tại quán' }}</span>
                        </div>
                        <div class="bill-points-tags">
                          <span class="pt-earn" *ngIf="getEarnedPointsForBill(bill) > 0">+{{ getEarnedPointsForBill(bill) }} điểm</span>
                          <span class="pt-redeem" *ngIf="bill.pointsUsed > 0">-{{ bill.pointsUsed }} điểm</span>
                        </div>
                      </div>
                      <div class="bill-right">
                        <strong>{{ bill.finalAmount | number:'1.0-0' }}đ</strong>
                        <span class="view-detail">Xem món →</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="panel-card">
                  <div class="panel-head">
                    <h3>Điểm Thưởng Từng Giao Dịch</h3>
                    <span class="count-pill">{{ pointTransactions.length }} lượt</span>
                  </div>

                  <div *ngIf="pointTransactions.length === 0" class="empty-inline">
                    Chưa có biến động điểm thưởng.
                  </div>

                  <div class="list-stack" *ngIf="pointTransactions.length > 0">
                    <div class="tx-row" *ngFor="let tx of pointTransactions">
                      <div>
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
            </div>
          </div>

          <!-- ===================================== -->
          <!-- TAB 5: ĐĂNG NHẬP / ĐĂNG KÝ KHÁCH HÀNG -->
          <!-- ===================================== -->
          <div *ngIf="activeTab === 'AUTH'" class="page-pad">
            <div class="auth-wrapper">
              <div class="auth-card">
                <div class="auth-tabs">
                  <button type="button" [class.active]="authMode === 'LOGIN'" (click)="authMode = 'LOGIN'; authError = ''">
                    Đăng Nhập
                  </button>
                  <button type="button" [class.active]="authMode === 'REGISTER'" (click)="authMode = 'REGISTER'; authError = ''">
                    Đăng Ký Mới
                  </button>
                </div>

                <form *ngIf="authMode === 'LOGIN'" (ngSubmit)="submitLogin()" class="auth-form">
                  <h2>Đăng Nhập Thành Viên</h2>
                  <p class="auth-sub">Nhập SĐT &amp; Mã PIN để xem điểm thưởng và lịch sử dùng bữa.</p>

                  <div class="form-group">
                    <label>Số điện thoại</label>
                    <input type="tel" [(ngModel)]="loginForm.phone" name="custLoginPhone" placeholder="Ví dụ: 0988111222" maxlength="10" autocomplete="off" required />
                  </div>

                  <div class="form-group">
                    <label>Mã PIN (6 chữ số)</label>
                    <input type="password" [(ngModel)]="loginForm.pin" name="custLoginPin" placeholder="Nhập mã PIN 6 số" maxlength="6" minlength="6" inputmode="numeric" autocomplete="new-password" required />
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

                <form *ngIf="authMode === 'REGISTER'" (ngSubmit)="submitRegister()" class="auth-form">
                  <h2>Đăng Ký Thành Viên</h2>
                  <p class="auth-sub">Tích điểm tự động mỗi khi thanh toán tại nhà hàng.</p>

                  <div class="form-group">
                    <label>Họ và tên <span class="req">*</span></label>
                    <input type="text" [(ngModel)]="registerForm.fullName" name="regName" placeholder="Ví dụ: Nguyễn Văn An" required />
                  </div>

                  <div class="form-group">
                    <label>Số điện thoại <span class="req">*</span></label>
                    <input type="tel" [(ngModel)]="registerForm.phone" name="regPhone" placeholder="10 chữ số, bắt đầu bằng 0" maxlength="10" required />
                  </div>

                  <div class="form-group">
                    <label>Tạo mã PIN (6 chữ số) <span class="req">*</span></label>
                    <input type="password" [(ngModel)]="registerForm.pin" name="regPin" placeholder="Ví dụ: 123456" maxlength="6" minlength="6" inputmode="numeric" required />
                  </div>

                  <div class="form-group">
                    <label>Email (tùy chọn)</label>
                    <input type="email" [(ngModel)]="registerForm.email" name="regEmail" placeholder="email@example.com" />
                  </div>

                  <div *ngIf="authError" class="alert-error">{{ authError }}</div>

                  <button type="submit" class="btn-submit" [disabled]="isAuthSubmitting">
                    {{ isAuthSubmitting ? 'Đang tạo tài khoản...' : 'Đăng Ký Ngay' }}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </main>

        <!-- Shared Footer across all Customer Tabs -->
        <footer class="p4p-footer">
          <div class="footer-grid">
            <div>
              <div class="footer-logo">NOM NOM</div>
              <p class="footer-addr">Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội</p>
            </div>
            <div class="footer-meta-cols">
              <div class="fm-item">
                <span class="material-symbols-outlined">schedule</span>
                <div>
                  <small>GIỜ MỞ CỬA</small>
                  <span>10:00 – 22:30 (Nhận đặt bàn đến 21:00)</span>
                </div>
              </div>
              <div class="fm-item">
                <span class="material-symbols-outlined">call</span>
                <div>
                  <small>HOTLINE ĐẶT BÀN</small>
                  <span>1900 6868</span>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>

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
              <label>Mã PIN mới (6 chữ số)</label>
              <input type="password" [(ngModel)]="pinForm.newPin" name="newPin" maxlength="6" minlength="6" inputmode="numeric" required />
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

    h1, h2, h3, .cs-logo-serif, .footer-logo, .serif-title {
      font-family: 'Playfair Display', Georgia, serif;
    }

    .customer-shell {
      display: flex;
      min-height: 100vh;
    }

    /* Customer Sidebar Drawer (Closed by default) */
    .sidebar-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(34, 29, 26, 0.4);
      z-index: 55;
    }

    .cust-sidebar {
      width: 240px;
      background: #ffffff;
      border-right: 1px solid #e6dfd3;
      display: flex;
      flex-direction: column;
      position: fixed;
      left: -260px;
      top: 0;
      bottom: 0;
      height: 100vh;
      z-index: 60;
      transition: left 0.25s ease;
      box-shadow: 4px 0 24px rgba(34, 29, 26, 0.12);
    }

    .cust-sidebar.open {
      left: 0;
    }

    .cs-brand {
      padding: 18px;
      border-bottom: 1px solid #f3ede2;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }

    .btn-close-sidebar {
      border: none;
      background: #f3ede2;
      color: #5c534c;
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .btn-close-sidebar:hover { background: #e6dfd3; color: #221d1a; }

    .cs-logo-serif {
      display: block;
      font-size: 1.4rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #221d1a;
    }

    .cs-brand small {
      display: block;
      font-size: 0.62rem;
      letter-spacing: 0.16em;
      color: #7c7067;
      margin-top: 4px;
      font-weight: 600;
    }

    .cs-nav {
      padding: 16px 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }

    .cs-nav button {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 11px 14px;
      border: none;
      background: transparent;
      color: #5c534c;
      font-size: 0.92rem;
      font-weight: 600;
      border-radius: 10px;
      cursor: pointer;
      text-align: left;
      transition: all 0.15s;
    }

    .cs-nav button:hover {
      background: #f3ede2;
      color: #221d1a;
    }

    .cs-nav button.active {
      background: #faece5;
      color: #b4532a;
      font-weight: 700;
    }

    .lock-dot {
      margin-left: auto;
      color: #93887f;
      display: inline-flex;
    }
    .lock-dot .material-symbols-outlined { font-size: 15px; }

    .cs-footer {
      padding: 14px 12px;
      border-top: 1px solid #f3ede2;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .cs-member-mini {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 10px;
      background: #fbf8f3;
      border: 1px solid #e6dfd3;
      cursor: pointer;
    }

    .mini-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #b4532a;
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      flex-shrink: 0;
    }

    .mini-meta strong { display: block; font-size: 0.84rem; color: #221d1a; }
    .mini-meta span { display: block; font-size: 0.76rem; color: #b4532a; font-weight: 700; }

    .cs-staff-link {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 12px;
      border-radius: 10px;
      text-decoration: none;
      font-size: 0.84rem;
      font-weight: 600;
      color: #5c534c;
      background: #f3ede2;
    }
    .cs-staff-link:hover { color: #221d1a; }

    /* Workspace & Topbar */
    .cust-workspace {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .cust-content {
      flex: 1;
    }

    .cust-topbar {
      height: 62px;
      background: rgba(251, 248, 243, 0.94);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid #e6dfd3;
      position: sticky;
      top: 0;
      z-index: 40;
    }

    .topbar-inner {
      max-width: 1160px;
      height: 100%;
      margin: 0 auto;
      padding: 0 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .topbar-left { display: flex; align-items: center; gap: 10px; }
    .btn-menu-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: 1px solid #e6dfd3;
      border-radius: 8px;
      background: #ffffff;
      cursor: pointer;
      color: #221d1a;
    }
    .btn-menu-toggle:hover { background: #f3ede2; }
    .topbar-brand-mini {
      font-family: 'Playfair Display', Georgia, serif;
      font-weight: 700;
      font-size: 1.05rem;
      letter-spacing: 0.1em;
      color: #221d1a;
      text-decoration: none;
    }
    .topbar-sep { color: #c7bdb0; }
    .topbar-breadcrumb { font-weight: 600; font-size: 0.9rem; color: #5c534c; }

    .topbar-right { display: flex; align-items: center; gap: 10px; }

    .btn-top-login, .btn-top-member, .btn-top-staff, .btn-top-logout {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 10px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      border: 1px solid transparent;
    }

    .btn-top-login { background: #b4532a; color: #fff; }
    .btn-top-login:hover { background: #96411e; }
    .btn-top-member { background: #faece5; color: #b4532a; border-color: #e7c2b0; }
    .btn-top-logout { background: #fef2f2; color: #dc2626; border-color: #fecaca; padding: 8px 10px; }
    .btn-top-staff { background: #f3ede2; color: #5c534c; border-color: #e6dfd3; }
    .logged-pill-group { display: flex; gap: 6px; align-items: center; }

    .material-symbols-outlined { font-size: 18px; }

    /* Hero */
    .hero-inner { position: relative; z-index: 2; max-width: 1160px; width: 100%; margin: 0 auto; padding: 0 28px; }
    .hero-banner {
      position: relative;
      min-height: 460px;
      background: url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600') center/cover no-repeat;
      display: flex;
      align-items: center;
      padding: 56px 0;
      color: #fbf8f3;
    }
    .hero-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(95deg, rgba(24, 19, 16, 0.88) 0%, rgba(24, 19, 16, 0.62) 55%, rgba(24, 19, 16, 0.35) 100%);
    }
    .hero-eyebrow { font-size: 0.76rem; font-weight: 700; letter-spacing: 0.22em; color: #e6b89c; margin: 0 0 14px; }
    .hero-inner h1 { font-size: clamp(2.1rem, 4vw, 3.2rem); margin: 0 0 16px; line-height: 1.14; }
    .hero-inner h1 em { font-style: italic; font-weight: 500; color: #f3d5c0; }
    .hero-lead { font-size: 1rem; line-height: 1.65; color: #e6dfd3; margin: 0 0 26px; max-width: 540px; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 12px; }

    .btn-hero-solid, .btn-hero-ghost {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 24px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 0.92rem;
      cursor: pointer;
      border: none;
    }
    .btn-hero-solid { background: #b4532a; color: #fff; }
    .btn-hero-ghost { background: rgba(251, 248, 243, 0.14); color: #fff; border: 1px solid rgba(251, 248, 243, 0.45); }

    .home-section { padding: 56px 0; }
    .home-container { max-width: 1160px; margin: 0 auto; padding: 0 28px; }
    .sand-bg { background: #f3ede2; }
    .editorial-head { text-align: center; max-width: 600px; margin: 0 auto 36px; }
    .eyebrow { display: inline-block; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.18em; color: #b4532a; margin-bottom: 8px; }
    .editorial-head h2 { font-size: 1.9rem; margin: 0 0 10px; }
    .editorial-head p { margin: 0; color: #5c534c; }

    .three-col-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; }
    .info-card {
      background: #fff;
      border: 1px solid #e6dfd3;
      border-radius: 16px;
      padding: 24px;
    }
    .card-num { font-family: 'Playfair Display', serif; font-size: 1.7rem; font-weight: 700; color: #b4532a; margin-bottom: 10px; }
    .space-tag { display: inline-block; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.14em; color: #4d5d48; margin-bottom: 8px; }
    .info-card h3 { margin: 0 0 8px; font-size: 1.15rem; }
    .info-card p { margin: 0; color: #5c534c; font-size: 0.9rem; line-height: 1.55; }

    .p4p-footer { background: #221d1a; color: #d6cec4; padding: 28px 0; }
    .footer-grid { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 24px; max-width: 1160px; margin: 0 auto; padding: 0 28px; }
    .footer-logo { font-size: 1.35rem; letter-spacing: 0.16em; color: #fbf8f3; margin-bottom: 6px; }
    .footer-addr { margin: 0; font-size: 0.86rem; color: #b5aba0; }
    .footer-meta-cols { display: flex; flex-wrap: wrap; gap: 28px; }
    .fm-item { display: flex; align-items: center; gap: 10px; }
    .fm-item .material-symbols-outlined { color: #e6b89c; font-size: 20px; }
    .fm-item small { display: block; font-size: 0.68rem; letter-spacing: 0.12em; color: #b5aba0; font-weight: 700; margin-bottom: 2px; }
    .fm-item span { font-size: 0.9rem; color: #fbf8f3; font-weight: 500; }

    /* Shared Page Pad (Unified 1160px container & 28px side margins across Menu, Booking, Points, Auth) */
    .page-pad { padding: 24px 28px 48px; max-width: 1160px; width: 100%; margin: 0 auto; }
    .section-top-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 20px; }
    .serif-title { margin: 0; font-size: 1.75rem; color: #221d1a; }

    .btn-primary-rounded, .btn-outline-rounded {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 18px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 0.9rem;
      cursor: pointer;
    }
    .btn-primary-rounded { background: #b4532a; color: #fff; border: none; }
    .btn-outline-rounded { background: #fff; color: #221d1a; border: 1px solid #d5cbbd; }

    /* Menu */
    .menu-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 24px; }
    .sticky-menu-bar {
      position: sticky;
      top: 62px;
      z-index: 35;
      background: rgba(251, 248, 243, 0.96);
      backdrop-filter: blur(8px);
      padding: 12px 0;
      border-bottom: 1px solid #e6dfd3;
    }
    .menu-cat-section { margin-bottom: 34px; scroll-margin-top: 145px; }
    .menu-cat-heading {
      display: flex; align-items: baseline; gap: 10px;
      margin-bottom: 14px; padding-bottom: 8px; border-bottom: 1px solid #e6dfd3;
    }
    .menu-cat-heading h2 { margin: 0; font-size: 1.4rem; color: #221d1a; }
    .menu-cat-heading span { font-size: 0.82rem; font-weight: 700; color: #b4532a; }
    .search-box {
      display: flex; align-items: center; gap: 8px;
      background: #fff; border: 1px solid #d5cbbd; border-radius: 10px; padding: 8px 14px; min-width: 260px;
    }
    .search-box input { border: none; outline: none; width: 100%; font-size: 0.92rem; }
    .cat-pills { display: flex; flex-wrap: wrap; gap: 6px; }
    .cat-pills button {
      border: 1px solid #d5cbbd; background: #fff; color: #5c534c;
      padding: 6px 13px; border-radius: 999px; font-weight: 600; font-size: 0.82rem; cursor: pointer;
    }
    .cat-pills button.active { background: #221d1a; color: #fff; border-color: #221d1a; }

    .menu-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(245px, 1fr)); gap: 18px; }
    .dish-card {
      background: #fff; border: 1px solid #e6dfd3; border-radius: 14px; overflow: hidden;
      display: flex; flex-direction: column;
    }
    .dish-img { position: relative; height: 170px; background: #f3ede2; }
    .dish-img img { width: 100%; height: 100%; object-fit: cover; }
    .dish-cat-pill {
      position: absolute; bottom: 10px; left: 10px;
      background: rgba(34, 29, 26, 0.82); color: #fff;
      font-size: 0.72rem; font-weight: 600; padding: 4px 10px; border-radius: 999px;
    }
    .dish-body { padding: 14px 16px; }
    .dish-head { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; margin-bottom: 6px; }
    .dish-head h3 { margin: 0; font-size: 1rem; }
    .dish-price { color: #b4532a; font-weight: 800; white-space: nowrap; }
    .dish-body p { margin: 0; font-size: 0.84rem; color: #5c534c; line-height: 1.45; }

    /* Booking & Points Panels */
    .booking-page-pad { padding: 18px 28px 24px; max-width: 1160px; }
    .booking-top-row { margin-bottom: 14px; }
    .booking-grid { display: grid; grid-template-columns: 1.85fr 1fr; gap: 20px; align-items: start; }
    .compact-card { padding: 16px 18px; }
    .compact-sub { margin-bottom: 12px !important; font-size: 0.84rem !important; }
    .form-row-3 { display: grid; grid-template-columns: 1.2fr 1fr 0.7fr; gap: 10px; }
    .booking-grid .form-group { margin-bottom: 10px; }
    .booking-grid .form-group input, .booking-grid .form-group textarea { padding: 8px 10px; font-size: 0.9rem; }
    .res-history-card { max-height: 495px; overflow-y: auto; }

    .two-col-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 20px; }
    .panel-card { background: #fff; border: 1px solid #e6dfd3; border-radius: 16px; padding: 22px; }
    .panel-card h3 { margin: 0 0 6px; font-size: 1.2rem; }
    .panel-sub { margin: 0 0 18px; font-size: 0.88rem; color: #5c534c; }
    .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .count-pill { background: #f3ede2; color: #5c534c; font-size: 0.78rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; }

    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .form-group { margin-bottom: 14px; }
    .form-group label { display: block; font-size: 0.84rem; font-weight: 600; margin-bottom: 6px; color: #352d28; }
    .req { color: #dc2626; }
    .form-group input, .form-group textarea {
      width: 100%; padding: 10px 12px; border: 1px solid #d5cbbd; border-radius: 10px;
      font-size: 0.94rem; background: #fbf8f3; box-sizing: border-box;
    }
    .form-group input:focus, .form-group textarea:focus { outline: none; border-color: #b4532a; background: #fff; }

    .btn-submit {
      width: 100%; padding: 12px; border: none; border-radius: 10px;
      background: #b4532a; color: #fff; font-weight: 700; font-size: 0.95rem; cursor: pointer;
    }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }

    /* Inline Calendar & Scrollable Time Slots */
    .datetime-picker-box {
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      gap: 12px;
      background: #fbf8f3;
      border: 1px solid #d5cbbd;
      border-radius: 12px;
      padding: 12px;
    }
    .inline-calendar {
      background: #ffffff;
      border: 1px solid #e6dfd3;
      border-radius: 10px;
      padding: 10px;
    }
    .cal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      font-size: 0.88rem;
      color: #221d1a;
    }
    .cal-nav {
      border: 1px solid #e6dfd3;
      background: #fbf8f3;
      border-radius: 8px;
      width: 28px;
      height: 28px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: #221d1a;
    }
    .cal-nav:disabled { opacity: 0.35; cursor: not-allowed; }
    .cal-weekdays, .cal-days {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 3px;
      text-align: center;
    }
    .cal-weekdays span {
      font-size: 0.72rem;
      font-weight: 700;
      color: #7c7067;
      padding: 4px 0;
    }
    .cal-day {
      border: none;
      background: transparent;
      border-radius: 8px;
      height: 25px;
      font-size: 0.8rem;
      font-weight: 600;
      color: #221d1a;
      cursor: pointer;
    }
    .cal-day:hover:not(:disabled) { background: #f3ede2; }
    .cal-day.today { border: 1px solid #b4532a; color: #b4532a; }
    .cal-day.selected { background: #b4532a; color: #ffffff; font-weight: 700; }
    .cal-day.disabled { color: #c7bdb0; cursor: not-allowed; }
    .cal-day.empty { cursor: default; }

    .time-slots-col {
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: #ffffff;
      border: 1px solid #e6dfd3;
      border-radius: 10px;
      padding: 10px;
    }
    .time-slots-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 5px;
    }
    .time-slot-btn {
      padding: 6px 4px;
      border: 1px solid #e6dfd3;
      border-radius: 7px;
      background: #fbf8f3;
      color: #221d1a;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
    }
    .time-slot-btn:hover:not(:disabled) { border-color: #b4532a; background: #faece5; }
    .time-slot-btn.selected { background: #b4532a; color: #ffffff; border-color: #b4532a; }
    .time-slot-btn:disabled { opacity: 0.35; cursor: not-allowed; text-decoration: line-through; }

    @media (max-width: 900px) {
      .booking-grid { grid-template-columns: 1fr; }
      .form-row-3 { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .datetime-picker-box { grid-template-columns: 1fr; }
    }

    .alert-error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 10px 12px; border-radius: 10px; font-size: 0.85rem; margin-bottom: 12px; }
    .alert-success { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 10px 12px; border-radius: 10px; font-size: 0.85rem; margin-bottom: 12px; }

    /* Points Gate */
    .points-gate { display: flex; justify-content: center; padding: 36px 0; }
    .gate-card {
      max-width: 520px; width: 100%; background: #fff; border: 1px solid #e6dfd3;
      border-radius: 16px; padding: 36px 28px; text-align: center;
      box-shadow: 0 14px 30px rgba(34, 29, 26, 0.06);
    }
    .gate-icon {
      width: 60px; height: 60px; border-radius: 50%; background: #faece5; color: #b4532a;
      display: flex; align-items: center; justify-content: center; margin: 0 auto 14px;
    }
    .gate-icon .material-symbols-outlined { font-size: 30px; }
    .gate-card h2 { margin: 0 0 10px; font-size: 1.5rem; }
    .gate-card p { margin: 0 0 24px; color: #5c534c; line-height: 1.6; font-size: 0.94rem; }
    .gate-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }

    .gate-box-inline {
      text-align: center; padding: 28px 16px; color: #5c534c;
      display: flex; flex-direction: column; align-items: center; gap: 12px;
    }
    .gate-box-inline .material-symbols-outlined { font-size: 36px; color: #b4532a; }
    .empty-inline, .empty-card { text-align: center; padding: 28px 16px; color: #93887f; }

    /* Member Banner */
    .member-banner {
      background: linear-gradient(135deg, #221d1a 0%, #352d28 100%);
      color: #fff; border-radius: 16px; padding: 24px;
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 20px; margin-bottom: 22px;
    }
    .member-info { display: flex; align-items: center; gap: 16px; }
    .member-avatar {
      width: 54px; height: 54px; border-radius: 50%; background: #b4532a;
      display: flex; align-items: center; justify-content: center; font-size: 1.4rem; font-weight: 800;
    }
    .member-name-row { display: flex; align-items: center; gap: 10px; }
    .member-name-row h1 { margin: 0; font-size: 1.4rem; }
    .tier-pill { background: rgba(180, 83, 42, 0.3); border: 1px solid #e6b89c; color: #f3d5c0; font-size: 0.74rem; padding: 3px 10px; border-radius: 999px; }
    .member-phone { display: flex; align-items: center; gap: 6px; margin: 6px 0 0; color: #d6cec4; font-size: 0.9rem; }
    .member-stats { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .stat-box { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); padding: 12px 16px; border-radius: 12px; }
    .stat-box.highlight { background: rgba(180, 83, 42, 0.25); border-color: rgba(230, 184, 156, 0.5); }
    .stat-label { display: block; font-size: 0.74rem; color: #d6cec4; }
    .stat-value { display: block; font-size: 1.2rem; margin: 2px 0; }
    .stat-box small { font-size: 0.74rem; color: #f3d5c0; }
    .btn-change-pin {
      display: inline-flex; align-items: center; gap: 6px; padding: 10px 14px; border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.28); background: rgba(255,255,255,0.1); color: #fff; font-weight: 600; cursor: pointer;
    }

    /* Lists */
    .list-stack { display: flex; flex-direction: column; gap: 10px; }
    .bill-row, .tx-row, .res-row { border: 1px solid #e6dfd3; border-radius: 12px; padding: 12px 14px; }
    .bill-row { display: flex; justify-content: space-between; align-items: center; cursor: pointer; }
    .bill-row:hover { border-color: #b4532a; background: #fbf8f3; }
    .bill-code { font-weight: 700; }
    .bill-meta { font-size: 0.8rem; color: #7c7067; margin-top: 2px; }
    .bill-points-tags { display: flex; gap: 6px; margin-top: 6px; }
    .pt-earn { background: #ecfdf5; color: #059669; font-size: 0.75rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
    .pt-redeem { background: #fef2f2; color: #dc2626; font-size: 0.75rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
    .bill-right { text-align: right; }
    .view-detail { display: block; font-size: 0.78rem; color: #b4532a; font-weight: 600; }

    .tx-row { display: flex; justify-content: space-between; align-items: center; }
    .tx-desc { font-weight: 600; font-size: 0.9rem; }
    .tx-date { font-size: 0.78rem; color: #7c7067; }
    .tx-points { font-weight: 800; }
    .tx-points.plus { color: #059669; }
    .tx-points.minus { color: #dc2626; }

    .res-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
    .res-meta { font-size: 0.84rem; color: #5c534c; }
    .res-badge { font-size: 0.75rem; font-weight: 700; padding: 3px 10px; border-radius: 999px; }
    .st-PENDING { background: #fef3c7; color: #b45309; }
    .st-CONFIRMED { background: #dbeafe; color: #1d4ed8; }
    .st-COMPLETED { background: #dcfce7; color: #15803d; }
    .st-CANCELLED { background: #f3ede2; color: #7c7067; }
    .res-actions { margin-top: 8px; }
    .btn-cancel-res { border: 1px solid #fecaca; background: #fef2f2; color: #dc2626; padding: 5px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; cursor: pointer; }

    /* Auth Card (Rounded matching Staff Login) */
    .auth-wrapper { display: flex; justify-content: center; padding: 20px 0; }
    .auth-card {
      width: 100%; max-width: 440px; background: #fff; border-radius: 16px;
      border: 1px solid #e6dfd3; box-shadow: 0 14px 32px rgba(34, 29, 26, 0.08); overflow: hidden;
    }
    .auth-tabs { display: grid; grid-template-columns: 1fr 1fr; background: #f3ede2; padding: 6px; gap: 6px; }
    .auth-tabs button { border: none; padding: 10px; border-radius: 10px; font-weight: 700; cursor: pointer; background: transparent; color: #5c534c; }
    .auth-tabs button.active { background: #fff; color: #b4532a; box-shadow: 0 2px 6px rgba(34, 29, 26, 0.06); }
    .auth-form { padding: 26px; }
    .auth-form h2 { margin: 0 0 6px; font-size: 1.45rem; }
    .auth-sub { margin: 0 0 18px; font-size: 0.88rem; color: #5c534c; }
    .pin-hint {
      display: flex; gap: 8px; align-items: flex-start; background: #faece5;
      border: 1px solid #e7c2b0; color: #7c3518; padding: 10px 12px; border-radius: 10px; font-size: 0.82rem; margin-bottom: 16px;
    }

    /* Modals */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(34, 29, 26, 0.55); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 200; }
    .modal-box { background: #fff; border-radius: 16px; width: 100%; max-width: 440px; overflow: hidden; }
    .modal-head { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-bottom: 1px solid #e6dfd3; }
    .modal-head h3 { margin: 0; font-size: 1.05rem; }
    .modal-head button { border: none; background: none; font-size: 1.1rem; cursor: pointer; }
    .modal-body { padding: 18px; }
    .modal-meta { margin: 0 0 12px; font-size: 0.84rem; color: #7c7067; }
    .bill-items-list { border-top: 1px dashed #d5cbbd; border-bottom: 1px dashed #d5cbbd; padding: 10px 0; margin-bottom: 12px; }
    .bi-row { display: flex; justify-content: space-between; font-size: 0.9rem; padding: 4px 0; }
    .bill-summary > div { display: flex; justify-content: space-between; font-size: 0.88rem; padding: 3px 0; color: #5c534c; }
    .bill-summary .total-line { font-size: 1rem; color: #221d1a; border-top: 1px solid #e6dfd3; margin-top: 6px; padding-top: 8px; }

    @media (max-width: 860px) {
      .topbar-sep, .topbar-breadcrumb { display: none; }
      .btn-top-staff span:last-child { display: none; }
    }
  `]
})
export class LandingComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private customerService = inject(CustomerService);
  private reservationService = inject(ReservationService);
  private cdr = inject(ChangeDetectorRef);

  activeTab: CustomerPortalTab = 'HOME';
  isSidebarOpen = false;

  // Menu
  categories: Category[] = [];
  dishes: Dish[] = [];
  selectedCategoryId: number | null = null;
  activeScrollCategoryId: number | null = null;
  menuSearch = '';

  // Customer Auth & History
  customer: Customer | null = null;
  authMode: 'LOGIN' | 'REGISTER' = 'LOGIN';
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
  selectedDate = '';
  selectedTimeSlot = '';
  calendarYear = new Date().getFullYear();
  calendarMonth = new Date().getMonth();
  calendarCells: { day: number | null; dateStr: string; isPast: boolean; isToday: boolean }[] = [];
  timeSlots: string[] = [];
  isBookingSubmitting = false;
  bookingMsg = '';
  bookingErr = '';

  // Change PIN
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
      this.bookingForm.customerName = stored.fullName;
      this.bookingForm.phone = stored.phone || '';
      this.loadHistory();
    }

    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    const path = this.route.snapshot.routeConfig?.path || '';
    if (path === 'customer' || tabParam === 'POINTS') {
      this.activeTab = 'POINTS';
    } else if (tabParam === 'MENU') {
      this.activeTab = 'MENU';
    } else if (tabParam === 'BOOKING') {
      this.activeTab = 'BOOKING';
    }
  }

  switchTab(tab: CustomerPortalTab): void {
    this.activeTab = tab;
    this.isSidebarOpen = false;
  }

  openAuth(mode: 'LOGIN' | 'REGISTER'): void {
    this.authMode = mode;
    this.authError = '';
    this.activeTab = 'AUTH';
    this.isSidebarOpen = false;
  }

  getTabTitle(): string {
    switch (this.activeTab) {
      case 'HOME': return 'Trang Chủ • Nhà Hàng Nom Nom';
      case 'MENU': return 'Thực Đơn Nhà Hàng';
      case 'BOOKING': return 'Đặt Bàn Trước';
      case 'POINTS': return 'Điểm Thưởng & Lịch Sử';
      case 'AUTH': return this.authMode === 'LOGIN' ? 'Đăng Nhập Thành Viên' : 'Đăng Ký Thành Viên';
    }
  }

  private initDateTime(): void {
    // Tạo danh sách khung giờ nhận đặt bàn từ 10:00 đến 21:00 cách nhau 30 phút
    this.timeSlots = [];
    for (let h = 10; h <= 21; h++) {
      const hh = h < 10 ? '0' + h : '' + h;
      this.timeSlots.push(`${hh}:00`);
      if (h < 21) {
        this.timeSlots.push(`${hh}:30`);
      }
    }

    const now = new Date();
    const pad = (n: number) => n < 10 ? '0' + n : '' + n;
    this.selectedDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    this.calendarYear = now.getFullYear();
    this.calendarMonth = now.getMonth();
    this.buildCalendar();

    // Chọn khung giờ hợp lệ đầu tiên của hôm nay; nếu đã quá 22:00 thì chọn ngày mai 18:00
    const firstValid = this.timeSlots.find(s => !this.isTimeSlotDisabled(s));
    if (firstValid) {
      this.selectedTimeSlot = firstValid;
    } else {
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      this.selectedDate = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`;
      this.calendarYear = tomorrow.getFullYear();
      this.calendarMonth = tomorrow.getMonth();
      this.buildCalendar();
      this.selectedTimeSlot = '18:00';
    }
  }

  buildCalendar(): void {
    const now = new Date();
    const todayStr = this.formatDateStr(now.getFullYear(), now.getMonth(), now.getDate());
    const firstDay = new Date(this.calendarYear, this.calendarMonth, 1);
    const daysInMonth = new Date(this.calendarYear, this.calendarMonth + 1, 0).getDate();
    // Thứ 2 = 0 ... Chủ nhật = 6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: { day: number | null; dateStr: string; isPast: boolean; isToday: boolean }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, dateStr: '', isPast: true, isToday: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = this.formatDateStr(this.calendarYear, this.calendarMonth, d);
      cells.push({
        day: d,
        dateStr,
        isPast: dateStr < todayStr,
        isToday: dateStr === todayStr
      });
    }
    this.calendarCells = cells;
  }

  private formatDateStr(y: number, m: number, d: number): string {
    const pad = (n: number) => n < 10 ? '0' + n : '' + n;
    return `${y}-${pad(m + 1)}-${pad(d)}`;
  }

  canGoPrevMonth(): boolean {
    const now = new Date();
    return this.calendarYear > now.getFullYear() ||
      (this.calendarYear === now.getFullYear() && this.calendarMonth > now.getMonth());
  }

  changeCalendarMonth(delta: number): void {
    const d = new Date(this.calendarYear, this.calendarMonth + delta, 1);
    this.calendarYear = d.getFullYear();
    this.calendarMonth = d.getMonth();
    this.buildCalendar();
  }

  selectCalendarDate(dateStr: string): void {
    if (!dateStr) return;
    this.selectedDate = dateStr;
    if (this.isTimeSlotDisabled(this.selectedTimeSlot)) {
      const firstValid = this.timeSlots.find(s => !this.isTimeSlotDisabled(s));
      this.selectedTimeSlot = firstValid || '18:00';
    }
  }

  isTimeSlotDisabled(slot: string): boolean {
    const now = new Date();
    const todayStr = this.formatDateStr(now.getFullYear(), now.getMonth(), now.getDate());
    if (this.selectedDate !== todayStr) return false;
    const [hh, mm] = slot.split(':').map(Number);
    const slotMins = hh * 60 + mm;
    const nowMins = now.getHours() * 60 + now.getMinutes();
    return slotMins <= nowMins + 15;
  }

  loadPublicMenu(): void {
    this.http.get<ApiResponse<Category[]>>('/api/public/categories').subscribe({
      next: (res) => {
        const cats = (res.data || []).slice();
        cats.sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
        this.categories = cats;
        if (cats.length > 0 && this.activeScrollCategoryId === null) {
          this.activeScrollCategoryId = cats[0].id;
        }
        this.cdr.detectChanges();
      }
    });
    this.http.get<ApiResponse<Dish[]>>('/api/public/dishes').subscribe({
      next: (res) => {
        this.dishes = res.data || [];
        this.cdr.detectChanges();
      }
    });
  }

  get groupedMenuSections(): { category: Category; dishes: Dish[] }[] {
    const kw = this.menuSearch.trim().toLowerCase();
    return this.categories
      .map(cat => {
        const catDishes = this.dishes.filter(d =>
          d.categoryId === cat.id && (!kw || d.name.toLowerCase().includes(kw))
        );
        return { category: cat, dishes: catDishes };
      })
      .filter(g => g.dishes.length > 0);
  }

  scrollToCategory(catId: number): void {
    this.activeScrollCategoryId = catId;
    const el = document.getElementById('menu-cat-' + catId);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 140;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (this.activeTab !== 'MENU') return;
    const sections = this.groupedMenuSections;
    if (sections.length === 0) return;

    let currentId = sections[0].category.id;
    for (const g of sections) {
      const el = document.getElementById('menu-cat-' + g.category.id);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= 175) {
          currentId = g.category.id;
        }
      }
    }
    if (this.activeScrollCategoryId !== currentId) {
      this.activeScrollCategoryId = currentId;
    }
  }

  submitLogin(): void {
    this.authError = '';
    if (!/^\d{6}$/.test(this.loginForm.pin || '')) {
      this.authError = 'Mã PIN phải gồm đúng 6 chữ số!';
      return;
    }
    this.isAuthSubmitting = true;
    this.customerService.loginCustomer(this.loginForm).subscribe({
      next: (res) => {
        this.isAuthSubmitting = false;
        this.customer = res.customer;
        this.bookingForm.customerName = res.customer.fullName;
        this.bookingForm.phone = res.customer.phone || '';
        this.activeTab = 'POINTS';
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
    if (!/^\d{6}$/.test(this.registerForm.pin || '')) {
      this.authError = 'Mã PIN phải gồm đúng 6 chữ số!';
      return;
    }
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
        this.bookingForm.customerName = res.customer.fullName;
        this.bookingForm.phone = res.customer.phone || '';
        this.activeTab = 'POINTS';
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

  submitBooking(): void {
    if (!this.bookingForm.customerName.trim() || !this.bookingForm.phone.trim()) {
      this.bookingErr = 'Vui lòng nhập đầy đủ Họ tên và Số điện thoại!';
      return;
    }
    this.bookingMsg = '';
    this.bookingErr = '';
    this.isBookingSubmitting = true;

    if (!this.selectedDate || !this.selectedTimeSlot) {
      this.bookingErr = 'Vui lòng chọn Ngày và Giờ đến!';
      return;
    }

    const payload: CreateReservationDto = {
      customerName: this.bookingForm.customerName.trim(),
      phone: this.bookingForm.phone.trim(),
      guestCount: this.bookingForm.guestCount,
      reservationTime: `${this.selectedDate}T${this.selectedTimeSlot}:00+07:00`,
      notes: this.bookingForm.notes,
      branchId: 1
    };

    this.reservationService.publicBooking(payload).subscribe({
      next: () => {
        this.isBookingSubmitting = false;
        this.bookingMsg = 'Gửi yêu cầu đặt bàn thành công! Nhà hàng sẽ sớm xác nhận.';
        this.bookingForm.notes = '';
        if (this.customer) {
          this.loadHistory();
        }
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
      next: () => this.loadHistory(),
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

  openPinModal(): void {
    this.pinForm = { oldPin: '', newPin: '' };
    this.pinMsg = '';
    this.pinErr = '';
    this.showPinModal = true;
  }

  submitChangePin(): void {
    this.pinMsg = '';
    this.pinErr = '';
    if (!/^\d{6}$/.test(this.pinForm.newPin || '')) {
      this.pinErr = 'Mã PIN mới phải gồm đúng 6 chữ số!';
      return;
    }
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
    this.bookingForm.customerName = '';
    this.bookingForm.phone = '';
    this.bookingForm.notes = '';
    this.bookingMsg = '';
    this.bookingErr = '';
    this.loginForm = { phone: '', pin: '' };
    this.registerForm = { fullName: '', phone: '', pin: '', email: '' };
    if (this.activeTab === 'POINTS') {
      this.activeTab = 'HOME';
    }
  }
}
