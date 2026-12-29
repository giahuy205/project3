import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ReservationService,
  Reservation,
  ReservationStatus,
  CreateReservationDto
} from '../core/services/reservation.service';
import { TableService, AreaWithTables } from '../core/services/table.service';
import { DiningTable } from '../core/models/restaurant.models';

interface SuggestedTableOption {
  table: DiningTable;
  areaName: string;
  isRecommended: boolean;
  fitDiff: number;
}

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="reservations-shell">
      <!-- Pinned White Headbar (Matching Sơ đồ bàn) -->
      <div class="pinned-header-wrapper">
        <div class="control-header">
          <div class="header-left-group">
            <span class="tab-head-title">
              <span class="material-symbols-outlined">event_available</span>
              <span>Đặt Bàn Trước</span>
            </span>
          </div>

          <div class="header-right-group">
            <div class="stats-strip">
              <button type="button" class="stat-pill all" [class.stat-active]="selectedStatus === 'ALL'" (click)="selectedStatus = 'ALL'" title="Hiện tất cả trạng thái">
                <span class="dot"></span>
                <span>Tất cả: <b>{{ dateFilteredReservations.length }}</b></span>
              </button>
              <button type="button" class="stat-pill pending" [class.stat-active]="selectedStatus === 'PENDING'" (click)="selectedStatus = 'PENDING'" title="Lọc đơn chờ duyệt">
                <span class="dot"></span>
                <span>Chờ duyệt: <b>{{ datePendingCount }}</b></span>
              </button>
              <button type="button" class="stat-pill confirmed" [class.stat-active]="selectedStatus === 'CONFIRMED'" (click)="selectedStatus = 'CONFIRMED'" title="Lọc đơn đã xác nhận">
                <span class="dot"></span>
                <span>Đã xác nhận: <b>{{ dateConfirmedCount }}</b></span>
              </button>
              <button type="button" class="stat-pill completed" [class.stat-active]="selectedStatus === 'COMPLETED'" (click)="selectedStatus = 'COMPLETED'" title="Lọc đơn đã nhận bàn">
                <span class="dot"></span>
                <span>Đã nhận bàn: <b>{{ dateCompletedCount }}</b></span>
              </button>
              <button type="button" class="stat-pill cancelled" [class.stat-active]="selectedStatus === 'CANCELLED'" (click)="selectedStatus = 'CANCELLED'" title="Lọc đơn đã hủy">
                <span class="dot"></span>
                <span>Đã hủy: <b>{{ dateCancelledCount }}</b></span>
              </button>
            </div>

            <button type="button" class="btn btn-primary btn-pill-act" (click)="openCreateModal()">
              <span class="material-symbols-outlined">add</span>
              <span>Tạo mới</span>
            </button>
            <button type="button" class="btn-refresh-pill" (click)="loadReservations()" [disabled]="isLoading" title="Làm mới">
              <span class="material-symbols-outlined" [class.spin]="isLoading">refresh</span>
            </button>
          </div>
        </div>

        <div class="sub-filter-row">
          <div class="date-pills">
            <button type="button" [class.active]="dateFilterMode === 'TODAY'" (click)="setDatePreset('TODAY')">Hôm nay</button>
            <button type="button" [class.active]="dateFilterMode === 'TOMORROW'" (click)="setDatePreset('TOMORROW')">Ngày mai</button>
            <button type="button" [class.active]="dateFilterMode === 'WEEK'" (click)="setDatePreset('WEEK')">7 ngày tới</button>
            <button type="button" [class.active]="dateFilterMode === 'HISTORY'" (click)="setDatePreset('HISTORY')">Lịch sử</button>
            <div class="pill-date-group">
              <span class="date-lbl">Ngày</span>
              <input
                type="date"
                [(ngModel)]="selectedDate"
                (change)="onCustomDateChange()"
                class="pill-date-bare"
                title="Chọn ngày xem lịch đặt bàn"
              />
            </div>
          </div>

          <div class="pill-search-wrap">
            <span class="material-symbols-outlined">search</span>
            <input
              type="text"
              [(ngModel)]="searchKeyword"
              placeholder="Tìm theo tên khách hoặc SĐT..."
            />
          </div>
        </div>
      </div>

      <div class="reservations-workspace">

      <!-- Reservations Table -->
      <div class="table-card">
        <div *ngIf="isLoading && reservations.length === 0" class="empty-box">
          Đang tải danh sách đặt bàn...
        </div>

        <div *ngIf="!isLoading && filteredReservations.length === 0" class="empty-box">
          <span class="material-symbols-outlined">event_busy</span>
          <p>Không có đơn đặt bàn nào phù hợp với bộ lọc hiện tại.</p>
        </div>

        <div class="table-responsive" *ngIf="filteredReservations.length > 0">
          <table class="res-table">
            <thead>
              <tr>
                <th>Thời gian đến</th>
                <th>Khách hàng</th>
                <th>Số khách</th>
                <th>Bàn được gán</th>
                <th>Ghi chú</th>
                <th>Trạng thái</th>
                <th class="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of filteredReservations">
                <td>
                  <div class="time-main">{{ r.reservationTime | date:'HH:mm' }}</div>
                  <div class="time-sub">{{ r.reservationTime | date:'dd/MM/yyyy' }}</div>
                </td>
                <td>
                  <div class="cust-name">{{ r.customerName }}</div>
                  <div class="cust-phone">{{ r.phone }}</div>
                </td>
                <td>
                  <span class="guest-chip">
                    <span class="material-symbols-outlined">group</span>
                    <span>{{ r.guestCount }} khách</span>
                  </span>
                </td>
                <td>
                  <span *ngIf="r.tableId" class="table-assigned">
                    {{ r.tableNumber }}
                    <small *ngIf="r.areaName">({{ r.areaName }})</small>
                  </span>
                  <span *ngIf="!r.tableId" class="table-unassigned">Chưa gán bàn</span>
                </td>
                <td class="notes-col">{{ r.notes || '—' }}</td>
                <td>
                  <span class="status-badge" [ngClass]="'st-' + r.status">
                    {{ getStatusLabel(r.status) }}
                  </span>
                </td>
                <td class="text-right">
                  <div class="actions-cell">
                    <!-- PENDING: Duyệt & Gán Bàn -->
                    <button
                      *ngIf="r.status === 'PENDING'"
                      type="button"
                      class="btn-sm btn-confirm"
                      (click)="openAssignModal(r)"
                    >
                      <span class="material-symbols-outlined">check_circle</span>
                      <span>Duyệt & Gán Bàn</span>
                    </button>

                    <!-- CONFIRMED: Check-in hoặc Gán/Đổi bàn -->
                    <button
                      *ngIf="r.status === 'CONFIRMED' && r.tableId"
                      type="button"
                      class="btn-sm btn-checkin"
                      (click)="checkIn(r)"
                      [disabled]="isProcessingId === r.id"
                    >
                      <span class="material-symbols-outlined">how_to_reg</span>
                      <span>{{ isProcessingId === r.id ? 'Đang mở bàn...' : 'Check-in Vào Bàn' }}</span>
                    </button>

                    <button
                      *ngIf="r.status === 'CONFIRMED'"
                      type="button"
                      class="btn-sm btn-outline-sm"
                      (click)="openAssignModal(r)"
                      [title]="r.tableId ? 'Đổi sang bàn khác' : 'Gán bàn cho khách'"
                    >
                      <span class="material-symbols-outlined">table_restaurant</span>
                      <span>{{ r.tableId ? 'Đổi bàn' : 'Gán bàn' }}</span>
                    </button>

                    <!-- PENDING or CONFIRMED: Hủy -->
                    <button
                      *ngIf="r.status === 'PENDING' || r.status === 'CONFIRMED'"
                      type="button"
                      class="btn-sm btn-cancel"
                      (click)="cancelReservation(r)"
                      [disabled]="isProcessingId === r.id"
                    >
                      <span>Hủy</span>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL 1: DUYỆT & GÁN BÀN THÔNG MINH -->
      <div class="modal-backdrop" *ngIf="assignModalReservation" (click)="closeAssignModal()">
        <div class="modal-box modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <div>
              <h3>{{ assignModalReservation.status === 'PENDING' ? 'Duyệt Đơn & Gán Bàn' : 'Chọn / Đổi Bàn Đặt Trước' }}</h3>
              <p class="modal-sub">
                Khách: <b>{{ assignModalReservation.customerName }}</b> ({{ assignModalReservation.guestCount }} khách)
                • Đến lúc {{ assignModalReservation.reservationTime | date:'HH:mm dd/MM' }}
              </p>
            </div>
            <button type="button" class="btn-close" (click)="closeAssignModal()">✕</button>
          </div>

          <div class="modal-body">
            <div class="hint-banner">
              <span class="material-symbols-outlined">auto_awesome</span>
              <span>Hệ thống tự động ưu tiên xếp các <b>bàn trống có sức chứa ≥ {{ assignModalReservation.guestCount }} người</b> lên đầu để bạn chọn nhanh.</span>
            </div>

            <div *ngIf="isLoadingTables" class="empty-box">Đang tải danh sách bàn trống...</div>

            <div *ngIf="!isLoadingTables && suggestedTables.length === 0" class="empty-box">
              Hiện tại không có bàn nào đang trống để gán. Bạn vẫn có thể xác nhận đơn trước và gán bàn sau.
            </div>

            <div class="tables-pick-grid" *ngIf="!isLoadingTables && suggestedTables.length > 0">
              <button
                type="button"
                *ngFor="let opt of suggestedTables"
                class="table-pick-card"
                [class.selected]="selectedTableId === opt.table.id"
                [class.recommended]="opt.isRecommended"
                (click)="selectedTableId = opt.table.id"
              >
                <div class="tp-top">
                  <strong>{{ opt.table.tableNumber }}</strong>
                  <span *ngIf="opt.isRecommended" class="rec-tag">Phù hợp</span>
                </div>
                <div class="tp-meta">{{ opt.areaName }} • {{ opt.table.capacity }} chỗ</div>
              </button>
            </div>
          </div>

          <div class="modal-foot">
            <button type="button" class="btn btn-outline" (click)="closeAssignModal()" [disabled]="isConfirming">
              Đóng
            </button>
            <button
              type="button"
              class="btn btn-outline"
              *ngIf="assignModalReservation.status === 'PENDING' && !selectedTableId"
              (click)="confirmAssign(false)"
              [disabled]="isConfirming"
            >
              Xác nhận chưa gán bàn
            </button>
            <button
              type="button"
              class="btn btn-primary"
              (click)="confirmAssign(true)"
              [disabled]="isConfirming || !selectedTableId"
            >
              {{ isConfirming ? 'Đang xử lý...' : 'Xác Nhận & Gán Bàn' }}
            </button>
          </div>
        </div>
      </div>

      <!-- MODAL 2: TẠO ĐẶT BÀN MỚI TẠI QUẦY -->
      <div class="modal-backdrop" *ngIf="showCreateModal" (click)="closeCreateModal()">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <h3>Tạo Đơn Đặt Bàn Mới</h3>
            <button type="button" class="btn-close" (click)="closeCreateModal()">✕</button>
          </div>

          <form (ngSubmit)="submitCreateReservation()" class="modal-body">
            <div class="form-group">
              <label>Tên khách hàng <span class="req">*</span></label>
              <input
                type="text"
                [(ngModel)]="createForm.customerName"
                name="cName"
                placeholder="Ví dụ: Anh Minh"
                [disabled]="isCreating"
                required
              />
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label>Số điện thoại <span class="req">*</span></label>
                <input
                  type="tel"
                  [(ngModel)]="createForm.phone"
                  name="cPhone"
                  placeholder="09xxxxxxxx"
                  maxlength="10"
                  [disabled]="isCreating"
                  required
                />
              </div>

              <div class="form-group">
                <label>Số khách <span class="req">*</span></label>
                <input
                  type="number"
                  [(ngModel)]="createForm.guestCount"
                  name="cGuests"
                  min="1"
                  max="50"
                  [disabled]="isCreating"
                  required
                />
              </div>
            </div>

            <div class="form-group">
              <label>Thời gian đến <span class="req">*</span></label>
              <input
                type="datetime-local"
                [(ngModel)]="createDateTime"
                name="cTime"
                [min]="minDateTime"
                [disabled]="isCreating"
                required
              />
            </div>

            <div class="form-group">
              <label>Ghi chú</label>
              <textarea
                [(ngModel)]="createForm.notes"
                name="cNotes"
                rows="2"
                placeholder="Yêu cầu khu vực, ghế trẻ em..."
                [disabled]="isCreating"
              ></textarea>
            </div>

            <div *ngIf="createError" class="alert-error">{{ createError }}</div>

            <div class="modal-foot" style="padding: 12px 0 0; border-top: none;">
              <button type="button" class="btn btn-outline" (click)="closeCreateModal()" [disabled]="isCreating">
                Hủy
              </button>
              <button type="submit" class="btn btn-primary" [disabled]="isCreating">
                {{ isCreating ? 'Đang lưu...' : 'Lưu Đặt Bàn' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
    </div>
  `,
  styles: [`
    .reservations-shell {
      display: flex;
      flex-direction: column;
      min-height: calc(100vh - 52px);
      background: var(--bg-app, #fbf8f3);
    }
    .pinned-header-wrapper {
      flex-shrink: 0;
      width: 100%;
      background: #ffffff;
      border-bottom: 1px solid #e6dfd3;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
    }
    .control-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 24px;
      gap: 12px;
      flex-wrap: wrap;
    }
    .header-left-group, .header-right-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .tab-head-title {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 0.95rem;
      font-weight: 800;
      color: #221d1a;
      white-space: nowrap;
    }
    .tab-head-title .material-symbols-outlined { font-size: 20px; color: #b4532a; }
    .sub-filter-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 8px 24px;
      background: #fbf8f3;
      border-top: 1px solid #f0e9dd;
    }
    .pill-date-group {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 34px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid #d5cbbd;
      background: #ffffff;
      box-sizing: border-box;
    }
    .date-lbl {
      font-size: 0.78rem;
      font-weight: 700;
      color: #64748b;
    }
    .pill-date-bare {
      border: none;
      outline: none;
      background: transparent;
      font-size: 0.82rem;
      font-weight: 600;
      color: #221d1a;
      cursor: pointer;
    }
    .pill-search-wrap {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 34px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid #d5cbbd;
      background: #ffffff;
      min-width: 240px;
      box-sizing: border-box;
    }
    .pill-search-wrap:focus-within { border-color: #b4532a; }
    .pill-search-wrap .material-symbols-outlined { font-size: 17px; color: #94a3b8; }
    .pill-search-wrap input { border: none; outline: none; width: 100%; font-size: 0.82rem; background: transparent; }
    .btn-pill-act { height: 34px; padding: 0 14px !important; border-radius: 999px !important; font-size: 0.82rem !important; }
    .btn-refresh-pill {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid #d5cbbd;
      background: #ffffff;
      color: #221d1a;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .btn-refresh-pill:hover { background: #fbf8f3; border-color: #b4532a; color: #b4532a; }

    .reservations-workspace {
      padding: 16px 24px 36px;
    }

    .page-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 18px;
    }

    .header-left h1 { margin: 0 0 4px; font-size: 1.4rem; font-weight: 800; color: #221d1a; }
    .header-left p { margin: 0; font-size: 0.875rem; color: #64748b; }

    .header-right { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }

    .stats-strip { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      background: transparent;
      border: 1px solid transparent;
      font-size: 0.8rem;
      color: #334155;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .stat-pill:hover {
      background: #ffffff;
      border-color: #e6dfd3;
    }
    .stat-pill.stat-active {
      background: #fff7ed;
      border-color: #b4532a;
      color: #221d1a;
      box-shadow: 0 1px 3px rgba(180, 83, 42, 0.15);
    }
    .stat-pill .dot { width: 8px; height: 8px; border-radius: 50%; }
    .stat-pill.all .dot { background: #64748b; }
    .stat-pill.pending .dot { background: #f59e0b; }
    .stat-pill.confirmed .dot { background: #3b82f6; }
    .stat-pill.completed .dot { background: #10b981; }
    .stat-pill.cancelled .dot { background: #ef4444; }
    .date-filter-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 16px;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.875rem;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .btn-primary { background: #b4532a; color: #fff; }
    .btn-primary:hover { background: #c2410c; }
    .btn-outline { background: #fff; border-color: #cbd5e1; color: #334155; }
    .btn-outline:hover { background: #f1f5f9; }
    .btn-icon { width: 38px; height: 38px; padding: 0; justify-content: center; border-radius: 10px; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .material-symbols-outlined { font-size: 18px; }
    .spin { animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .toolbar-card {
      background: #fff;
      border: 1px solid #e6dfd3;
      border-radius: 14px;
      padding: 10px 14px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
    }

    .status-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    .status-tabs button {
      border: 1px solid #e6dfd3;
      background: #fbf8f3;
      color: #475569;
      padding: 6px 13px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 0.82rem;
      cursor: pointer;
    }
    .status-tabs button.active { background: #b4532a; color: #fff; border-color: #b4532a; }

    .search-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 7px 12px;
      min-width: 240px;
    }
    .search-wrap input { border: none; outline: none; width: 100%; font-size: 0.88rem; }

    .table-card {
      background: #fff;
      border: 1px solid #e6dfd3;
      border-radius: 12px;
      overflow: hidden;
    }

    .table-responsive { overflow-x: auto; }

    .res-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    .res-table th {
      background: #fbf8f3;
      padding: 11px 12px;
      font-size: 0.8125rem;
      font-weight: 700;
      color: #475569;
      border-bottom: 1px solid #e6dfd3;
      white-space: nowrap;
    }
    .res-table td {
      padding: 11px 12px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
      font-size: 0.875rem;
    }
    .res-table tr:hover td { background: #fafafa; }

    .time-main { font-weight: 800; color: #221d1a; font-size: 1rem; }
    .time-sub { font-size: 0.78rem; color: #64748b; }
    .cust-name { font-weight: 700; color: #221d1a; }
    .cust-phone { font-size: 0.82rem; color: #64748b; font-family: monospace; }

    .guest-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #f1f5f9;
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 0.82rem;
    }

    .table-assigned {
      font-weight: 700;
      color: #1d4ed8;
      background: #eff6ff;
      padding: 4px 10px;
      border-radius: 6px;
      display: inline-block;
    }
    .table-assigned small { font-weight: 500; color: #64748b; }
    .table-unassigned { color: #94a3b8; font-style: italic; font-size: 0.85rem; }
    .notes-col { max-width: 220px; color: #475569; font-size: 0.85rem; }

    .status-badge {
      font-size: 0.76rem;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      display: inline-block;
    }
    .st-PENDING { background: #fef3c7; color: #b45309; }
    .st-CONFIRMED { background: #dbeafe; color: #1d4ed8; }
    .st-COMPLETED { background: #dcfce7; color: #15803d; }
    .st-CANCELLED { background: #f1f5f9; color: #64748b; }

    .text-right { text-align: right; }
    .actions-cell { display: inline-flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }

    .btn-sm {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .btn-sm .material-symbols-outlined { font-size: 16px; }
    .btn-confirm { background: #b4532a; color: #fff; }
    .btn-checkin { background: #10b981; color: #fff; }
    .btn-outline-sm { background: #fff; border-color: #cbd5e1; color: #334155; }
    .btn-cancel { background: #fef2f2; border-color: #fecaca; color: #dc2626; }

    .empty-box {
      text-align: center;
      padding: 40px 20px;
      color: #64748b;
    }
    .empty-box .material-symbols-outlined { font-size: 40px; color: #94a3b8; margin-bottom: 8px; }

    /* Modals */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 1000;
    }
    .modal-box {
      background: #fff;
      border-radius: 14px;
      width: 100%;
      max-width: 480px;
      overflow: hidden;
      box-shadow: 0 20px 40px rgba(0,0,0,0.2);
    }
    .modal-box.modal-lg { max-width: 680px; }

    .modal-head {
      padding: 16px 20px;
      border-bottom: 1px solid #e6dfd3;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .modal-head h3 { margin: 0; font-size: 1.1rem; }
    .modal-sub { margin: 4px 0 0; font-size: 0.85rem; color: #64748b; }
    .btn-close { border: none; background: none; font-size: 1.15rem; cursor: pointer; color: #64748b; }

    .modal-body { padding: 18px 20px; max-height: 65vh; overflow-y: auto; }
    .modal-foot {
      padding: 14px 20px;
      border-top: 1px solid #e6dfd3;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .hint-banner {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #fff7ed;
      border: 1px solid #fed7aa;
      color: #9a3412;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 0.84rem;
      margin-bottom: 14px;
    }

    .tables-pick-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 10px;
    }

    .table-pick-card {
      border: 1.5px solid #e6dfd3;
      background: #fff;
      border-radius: 10px;
      padding: 12px;
      text-align: left;
      cursor: pointer;
      transition: all 0.15s;
    }
    .table-pick-card.recommended {
      border-color: #93c5fd;
      background: #f0f9ff;
    }
    .table-pick-card.selected {
      border-color: #b4532a;
      background: #fff7ed;
      box-shadow: 0 0 0 2px rgba(234, 88, 12, 0.2);
    }

    .tp-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; margin-bottom: 4px; }
    .tp-top strong { font-size: 0.98rem; color: #221d1a; }
    .rec-tag {
      background: #2563eb;
      color: #fff;
      font-size: 0.68rem;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 999px;
    }
    .tp-meta { font-size: 0.78rem; color: #64748b; }

    .form-group { margin-bottom: 12px; }
    .form-group label { display: block; font-size: 0.84rem; font-weight: 600; margin-bottom: 5px; }
    .req { color: #dc2626; }
    .form-group input, .form-group textarea {
      width: 100%;
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.92rem;
      box-sizing: border-box;
    }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .date-filter-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      width: 100%;
      padding-bottom: 10px;
      margin-bottom: 10px;
      border-bottom: 1px dashed #e2e8f0;
    }
    .date-pills { display: flex; flex-wrap: wrap; gap: 6px; }
    .date-pills button {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #475569;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
    }
    .date-pills button.active {
      background: #b4532a;
      color: #ffffff;
      border-color: #b4532a;
    }
    .date-input {
      padding: 6px 10px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.84rem;
      background: #ffffff;
    }
    .toolbar-bottom-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      width: 100%;
    }
    .alert-error {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
      padding: 9px 12px;
      border-radius: 8px;
      font-size: 0.84rem;
    }
  `]
})
export class ReservationsComponent implements OnInit {
  private reservationService = inject(ReservationService);
  private tableService = inject(TableService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  reservations: Reservation[] = [];
  selectedStatus: 'ALL' | ReservationStatus = 'ALL';
  dateFilterMode: 'TODAY' | 'TOMORROW' | 'WEEK' | 'HISTORY' | 'CUSTOM' = 'TODAY';
  selectedDate = this.formatDateKey(new Date());
  searchKeyword = '';
  isLoading = false;
  isProcessingId: number | null = null;

  // Smart Table Assignment Modal
  assignModalReservation: Reservation | null = null;
  suggestedTables: SuggestedTableOption[] = [];
  selectedTableId: number | null = null;
  isLoadingTables = false;
  isConfirming = false;

  // Create Modal
  showCreateModal = false;
  createForm: CreateReservationDto = {
    customerName: '',
    phone: '',
    guestCount: 2,
    reservationTime: '',
    notes: '',
    branchId: 1
  };
  createDateTime = '';
  minDateTime = '';
  isCreating = false;
  createError = '';

  ngOnInit(): void {
    this.loadReservations();
  }

  loadReservations(): void {
    this.isLoading = true;
    this.reservationService.getReservations().subscribe({
      next: (list) => {
        this.isLoading = false;
        this.reservations = list || [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  get pendingCount(): number {
    return this.reservations.filter(r => r.status === 'PENDING').length;
  }

  get confirmedCount(): number {
    return this.reservations.filter(r => r.status === 'CONFIRMED').length;
  }

  get completedCount(): number {
    return this.reservations.filter(r => r.status === 'COMPLETED').length;
  }

  private formatDateKey(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  setDatePreset(mode: 'TODAY' | 'TOMORROW' | 'WEEK' | 'HISTORY'): void {
    this.dateFilterMode = mode;
    if (mode === 'WEEK' || mode === 'HISTORY') {
      this.selectedDate = '';
      return;
    }
    const d = new Date();
    if (mode === 'TOMORROW') d.setDate(d.getDate() + 1);
    this.selectedDate = this.formatDateKey(d);
  }

  onCustomDateChange(): void {
    this.dateFilterMode = this.selectedDate ? 'CUSTOM' : 'TODAY';
    if (!this.selectedDate) {
      this.selectedDate = this.formatDateKey(new Date());
    }
  }

  get dateFilteredReservations(): Reservation[] {
    const todayKey = this.formatDateKey(new Date());
    const weekEnd = new Date();
    weekEnd.setDate(weekEnd.getDate() + 6);
    const weekEndKey = this.formatDateKey(weekEnd);

    return this.reservations.filter(r => {
      if (!r.reservationTime) return false;
      const localDate = this.formatDateKey(new Date(r.reservationTime));
      if (this.dateFilterMode === 'WEEK') {
        return localDate >= todayKey && localDate <= weekEndKey;
      }
      if (this.dateFilterMode === 'HISTORY') {
        return localDate < todayKey;
      }
      if (!this.selectedDate) return true;
      return localDate === this.selectedDate;
    });
  }

  get datePendingCount(): number {
    return this.dateFilteredReservations.filter(r => r.status === 'PENDING').length;
  }

  get dateConfirmedCount(): number {
    return this.dateFilteredReservations.filter(r => r.status === 'CONFIRMED').length;
  }

  get dateCompletedCount(): number {
    return this.dateFilteredReservations.filter(r => r.status === 'COMPLETED').length;
  }

  get dateCancelledCount(): number {
    return this.dateFilteredReservations.filter(r => r.status === 'CANCELLED').length;
  }

  get filteredReservations(): Reservation[] {
    const kw = this.searchKeyword.trim().toLowerCase();
    return this.dateFilteredReservations.filter(r => {
      const matchStatus = this.selectedStatus === 'ALL' || r.status === this.selectedStatus;
      const matchSearch = !kw ||
        r.customerName.toLowerCase().includes(kw) ||
        r.phone.toLowerCase().includes(kw);
      return matchStatus && matchSearch;
    });
  }

  getStatusLabel(status: ReservationStatus): string {
    switch (status) {
      case 'PENDING': return 'Chờ duyệt';
      case 'CONFIRMED': return 'Đã xác nhận';
      case 'COMPLETED': return 'Đã nhận bàn';
      case 'CANCELLED': return 'Đã hủy';
      default: return status;
    }
  }

  openAssignModal(r: Reservation): void {
    this.assignModalReservation = r;
    this.selectedTableId = r.tableId || null;
    this.suggestedTables = [];
    this.isLoadingTables = true;

    this.tableService.getAreasWithTables(1, true).subscribe({
      next: (areas: AreaWithTables[]) => {
        this.isLoadingTables = false;
        const options: SuggestedTableOption[] = [];
        for (const area of areas) {
          for (const t of area.tables) {
            const isAvailableForThisRes = t.status === 'EMPTY' || t.id === r.tableId;
            if (isAvailableForThisRes) {
              const diff = t.capacity - r.guestCount;
              options.push({
                table: t,
                areaName: area.name,
                isRecommended: diff >= 0,
                fitDiff: diff >= 0 ? diff : 1000 + Math.abs(diff)
              });
            }
          }
        }
        // Sắp xếp bàn trống có sức chứa >= số khách lên đầu (ưu tiên vừa vặn nhất)
        options.sort((a, b) => a.fitDiff - b.fitDiff);
        this.suggestedTables = options;

        if (!this.selectedTableId && options.length > 0 && options[0].isRecommended) {
          this.selectedTableId = options[0].table.id;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoadingTables = false;
        this.cdr.detectChanges();
      }
    });
  }

  closeAssignModal(): void {
    this.assignModalReservation = null;
    this.selectedTableId = null;
  }

  confirmAssign(withTable: boolean): void {
    if (!this.assignModalReservation) return;
    this.isConfirming = true;
    const tableId = withTable ? (this.selectedTableId || undefined) : undefined;

    this.reservationService.confirmReservation(this.assignModalReservation.id, tableId).subscribe({
      next: () => {
        this.isConfirming = false;
        this.closeAssignModal();
        this.tableService.clearCache();
        this.loadReservations();
      },
      error: (err) => {
        this.isConfirming = false;
        alert(err.error?.message || 'Lỗi khi xác nhận đặt bàn!');
      }
    });
  }

  checkIn(r: Reservation): void {
    if (!confirm(`Xác nhận khách "${r.customerName}" đã đến và mở ${r.tableNumber}?`)) return;
    this.isProcessingId = r.id;
    this.reservationService.checkInReservation(r.id).subscribe({
      next: () => {
        this.isProcessingId = null;
        this.tableService.clearCache();
        this.router.navigate(['/waiter']);
      },
      error: (err) => {
        this.isProcessingId = null;
        alert(err.error?.message || 'Lỗi khi Check-in nhận bàn!');
      }
    });
  }

  cancelReservation(r: Reservation): void {
    const reason = prompt(`Nhập lý do hủy đặt bàn của khách "${r.customerName}" (có thể bỏ trống):`, 'Khách báo hủy');
    if (reason === null) return;

    this.isProcessingId = r.id;
    this.reservationService.cancelReservation(r.id, reason).subscribe({
      next: () => {
        this.isProcessingId = null;
        this.tableService.clearCache();
        this.loadReservations();
      },
      error: (err) => {
        this.isProcessingId = null;
        alert(err.error?.message || 'Lỗi khi hủy đặt bàn!');
      }
    });
  }

  openCreateModal(): void {
    const now = new Date();
    const def = new Date(now.getTime() + 60 * 60 * 1000);
    const pad = (n: number) => n < 10 ? '0' + n : '' + n;
    const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    this.minDateTime = fmt(now);
    this.createDateTime = fmt(def);
    this.createForm = {
      customerName: '',
      phone: '',
      guestCount: 2,
      reservationTime: '',
      notes: '',
      branchId: 1
    };
    this.createError = '';
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  submitCreateReservation(): void {
    if (!this.createForm.customerName.trim() || !this.createForm.phone.trim()) {
      this.createError = 'Vui lòng nhập đầy đủ Tên khách và Số điện thoại!';
      return;
    }

    this.isCreating = true;
    this.createError = '';
    const payload: CreateReservationDto = {
      ...this.createForm,
      customerName: this.createForm.customerName.trim(),
      phone: this.createForm.phone.trim(),
      reservationTime: this.createDateTime + ':00+07:00'
    };

    this.reservationService.createReservation(payload).subscribe({
      next: () => {
        this.isCreating = false;
        this.closeCreateModal();
        this.loadReservations();
      },
      error: (err) => {
        this.isCreating = false;
        this.createError = err.error?.message || 'Không thể tạo đặt bàn!';
      }
    });
  }
}
