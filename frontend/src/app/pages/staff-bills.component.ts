import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BillService, BillResponse } from '../core/services/bill.service';

@Component({
  selector: 'app-staff-bills',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="staff-bills-shell">
      <div class="pinned-header-wrapper">
        <div class="control-header">
          <div class="header-left-group">
            <span class="tab-head-title">
              <span class="material-symbols-outlined">receipt_long</span>
              <span>Hóa Đơn Trong Ngày</span>
            </span>
          </div>
          <div class="header-right-group">
            <span class="pill-count-badge"><b>{{ filteredBills.length }}</b> hóa đơn</span>
            <div class="pill-search-wrap">
              <span class="material-symbols-outlined">search</span>
              <input type="text" [(ngModel)]="searchKeyword" placeholder="Tìm mã HĐ, bàn, khách, SĐT..." />
            </div>
            <button type="button" class="btn-refresh-pill" (click)="loadBills()" [disabled]="isLoading" title="Làm mới">
              <span class="material-symbols-outlined icon-nano" [class.spin]="isLoading">refresh</span>
            </button>
          </div>
        </div>
      </div>

      <div class="staff-bills-page">

      <div *ngIf="isLoading" class="loading-state">
        <div class="spinner"></div>
        <span>Đang tải danh sách hóa đơn hôm nay...</span>
      </div>

      <div *ngIf="!isLoading" class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Mã HĐ</th>
              <th>Thời gian</th>
              <th>Bàn</th>
              <th>Khách hàng</th>
              <th>Thu ngân</th>
              <th class="text-center">Thanh toán</th>
              <th class="text-right">Tổng tiền</th>
              <th class="text-center">Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let b of filteredBills">
              <td class="font-mono font-bold text-navy">{{ b.billCode }}</td>
              <td class="text-muted">{{ b.createdAt | date:'HH:mm · dd/MM' }}</td>
              <td class="font-bold">{{ b.tableName }}</td>
              <td>
                <span>{{ b.customerName || 'Khách vãng lai' }}</span>
                <small *ngIf="b.customerPhone" class="text-muted" style="display: block; font-size: 0.74rem;">{{ b.customerPhone }}</small>
              </td>
              <td>{{ b.cashierName || '—' }}</td>
              <td class="text-center">
                <span class="badge-station">{{ getPaymentLabel(b.paymentMethod) }}</span>
              </td>
              <td class="text-right font-bold text-primary">{{ b.finalAmount | number:'1.0-0' }} đ</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-xs btn-icon-action"
                  (click)="selectedBill = b"
                  title="Xem chi tiết & In hóa đơn K80"
                >
                  <span class="material-symbols-outlined icon-nano">receipt_long</span>
                </button>
              </td>
            </tr>
            <tr *ngIf="filteredBills.length === 0">
              <td colspan="8" class="text-center text-muted" style="padding: 28px;">
                Chưa có hóa đơn nào trong ngày hôm nay.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Bill Detail Modal -->
      <div class="modal-backdrop" *ngIf="selectedBill" (click)="selectedBill = null">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Hóa Đơn {{ selectedBill.billCode }}</h3>
            <button type="button" class="btn-close-modal" (click)="selectedBill = null">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>
          <div class="modal-body" id="staff-bill-print-area">
            <div style="text-align: center; margin-bottom: 10px;">
              <b style="font-size: 1rem;">NHÀ HÀNG NOM NOM</b>
              <div style="font-size: 0.76rem; color: #64748b;">Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội</div>
            </div>
            <div style="border-top: 1px dashed #cbd5e1; border-bottom: 1px dashed #cbd5e1; padding: 8px 0; margin-bottom: 10px; font-size: 0.8rem;">
              <div><b>Mã HĐ:</b> {{ selectedBill.billCode }} · <b>Bàn:</b> {{ selectedBill.tableName }}</div>
              <div><b>Thời gian:</b> {{ selectedBill.createdAt | date:'dd/MM/yyyy HH:mm' }}</div>
              <div><b>Thu ngân:</b> {{ selectedBill.cashierName }} · <b>Khách:</b> {{ selectedBill.customerName || 'Khách vãng lai' }}</div>
            </div>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 0.82rem;">
              <thead>
                <tr style="border-bottom: 1px solid #e2e8f0; text-align: left;">
                  <th style="padding: 4px 0;">Món</th>
                  <th style="padding: 4px 6px; text-align: center;">SL</th>
                  <th style="padding: 4px 0; text-align: right;">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let it of selectedBill.items || []" style="border-bottom: 1px dashed #f1f5f9;">
                  <td style="padding: 5px 0;">{{ it.dishName }}</td>
                  <td style="padding: 5px 6px; text-align: center;">{{ it.quantity }}</td>
                  <td style="padding: 5px 0; text-align: right;">{{ it.totalPrice | number:'1.0-0' }} đ</td>
                </tr>
              </tbody>
            </table>
            <div style="display: flex; flex-direction: column; gap: 4px; border-top: 1px dashed #cbd5e1; padding-top: 8px; font-size: 0.84rem;">
              <div style="display: flex; justify-content: space-between;">
                <span>Tạm tính:</span><span>{{ selectedBill.subtotal | number:'1.0-0' }} đ</span>
              </div>
              <div *ngIf="selectedBill.discountAmount > 0" style="display: flex; justify-content: space-between; color: #16a34a;">
                <span>Giảm giá:</span><span>-{{ selectedBill.discountAmount | number:'1.0-0' }} đ</span>
              </div>
              <div *ngIf="selectedBill.pointsDiscount > 0" style="display: flex; justify-content: space-between; color: #16a34a;">
                <span>Đổi điểm ({{ selectedBill.pointsUsed }}đ):</span><span>-{{ selectedBill.pointsDiscount | number:'1.0-0' }} đ</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>VAT ({{ selectedBill.vatRate || 10 }}%):</span><span>{{ selectedBill.vatAmount | number:'1.0-0' }} đ</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 1rem; font-weight: 800; color: var(--primary); margin-top: 4px;">
                <span>Tổng thanh toán:</span><span>{{ selectedBill.finalAmount | number:'1.0-0' }} đ</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" (click)="selectedBill = null">Đóng</button>
            <button type="button" class="btn btn-primary" (click)="printBill()">
              <span class="material-symbols-outlined icon-nano">print</span>
              <span>In Hóa Đơn (K80)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
    </div>
  `,
  styles: [`
    .staff-bills-shell {
      display: flex;
      flex-direction: column;
      min-height: calc(100vh - 52px);
      background: var(--bg-app);
    }
    .pinned-header-wrapper {
      flex-shrink: 0;
      width: 100%;
      background: #ffffff;
      border-bottom: 1px solid var(--border-light);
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
      color: var(--navy);
    }
    .tab-head-title .material-symbols-outlined { font-size: 20px; color: var(--primary); }
    .pill-count-badge {
      font-size: 0.8rem;
      color: var(--text-secondary);
      background: #fbf8f3;
      border: 1px solid var(--border-light);
      padding: 4px 11px;
      border-radius: 999px;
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
    .pill-search-wrap:focus-within { border-color: var(--primary); }
    .pill-search-wrap .material-symbols-outlined { font-size: 17px; color: var(--text-muted); }
    .pill-search-wrap input { border: none; outline: none; width: 100%; font-size: 0.82rem; background: transparent; }
    .btn-refresh-pill {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid #d5cbbd;
      background: #ffffff;
      color: var(--navy);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .btn-refresh-pill:hover { background: #fbf8f3; border-color: var(--primary); color: var(--primary); }

    .staff-bills-page { padding: 16px 24px; }
    .table-container {
      background: #fff; border: 1px solid var(--border-light); border-radius: 14px;
      box-shadow: var(--shadow-sm); overflow-x: auto;
    }
    .data-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem; }
    .data-table th {
      background: #fbf8f3; padding: 11px 12px; font-weight: 700; color: var(--text-secondary);
      border-bottom: 1px solid var(--border-light); white-space: nowrap;
    }
    .data-table td {
      padding: 11px 12px; border-bottom: 1px solid #f3ede2; vertical-align: middle; white-space: nowrap;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .font-mono { font-family: 'JetBrains Mono', monospace; font-size: 0.8125rem; }
    .font-bold { font-weight: 700; }
    .text-navy { color: var(--navy); }
    .text-primary { color: var(--primary); }
    .text-muted { color: var(--text-muted); }
    .badge-station {
      background: #f3ede2; color: #334155; padding: 3px 9px; border-radius: 6px;
      font-size: 0.75rem; font-weight: 700;
    }
    .btn-icon-action {
      display: inline-flex; align-items: center; justify-content: center; padding: 6px 10px;
      border-radius: 8px; border: 1px solid var(--border-light); background: #fbf8f3;
      color: var(--navy); cursor: pointer; margin: 0 auto;
    }
    .btn-icon-action:hover { background: #f3ede2; border-color: var(--primary); color: var(--primary); }
    .icon-nano { font-size: 16px; }
    .loading-state { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 40px; color: var(--text-muted); }
    .spinner { width: 22px; height: 22px; border: 3px solid #e2e8f0; border-top-color: var(--primary); border-radius: 50%; animation: spin 0.7s linear infinite; }
    .spin { animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); z-index: 9999;
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-box {
      background: #fff; border-radius: 14px; width: 100%; max-width: 460px;
      box-shadow: 0 24px 48px rgba(15, 23, 42, 0.2); overflow: hidden;
    }
    .modal-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 14px 18px; border-bottom: 1px solid var(--border-light);
    }
    .modal-header h3 { margin: 0; font-size: 1rem; }
    .btn-close-modal { background: transparent; border: none; cursor: pointer; color: #64748b; }
    .modal-body { padding: 16px 18px; max-height: 70vh; overflow-y: auto; }
    .modal-footer {
      display: flex; justify-content: flex-end; gap: 8px; padding: 12px 18px;
      border-top: 1px solid var(--border-light); background: #fbf8f3;
    }
  `]
})
export class StaffBillsComponent implements OnInit {
  private billService = inject(BillService);
  private cdr = inject(ChangeDetectorRef);

  bills: BillResponse[] = [];
  isLoading = false;
  searchKeyword = '';
  selectedBill: BillResponse | null = null;

  ngOnInit(): void {
    this.loadBills();
  }

  loadBills(): void {
    this.isLoading = true;
    this.billService.getRecentTodayBills().subscribe({
      next: (list) => {
        this.isLoading = false;
        this.bills = list || [];
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        this.cdr.markForCheck();
        alert(err.error?.message || 'Lỗi khi tải hóa đơn hôm nay!');
      }
    });
  }

  get filteredBills(): BillResponse[] {
    const kw = (this.searchKeyword || '').trim().toLowerCase();
    if (!kw) return this.bills;
    return this.bills.filter(b =>
      (b.billCode || '').toLowerCase().includes(kw) ||
      (b.tableName || '').toLowerCase().includes(kw) ||
      (b.customerName || '').toLowerCase().includes(kw) ||
      (b.customerPhone || '').toLowerCase().includes(kw)
    );
  }

  getPaymentLabel(method?: string): string {
    switch (method) {
      case 'CASH': return 'Tiền mặt';
      case 'TRANSFER': return 'Chuyển khoản / QR';
      case 'POS': return 'Quẹt thẻ (POS)';
      default: return method || 'Khác';
    }
  }

  printBill(): void {
    const el = document.getElementById('staff-bill-print-area');
    if (!el) return;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`
      <html><head><title>In Hóa Đơn</title>
      <style>@page { size: 80mm auto; margin: 4mm; } body { font-family: Arial, sans-serif; width: 72mm; margin: 0 auto; color: #000; }</style>
      </head><body>${el.innerHTML}</body></html>
    `);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => { if (iframe.parentNode) iframe.parentNode.removeChild(iframe); }, 1500);
    }, 100);
  }
}
