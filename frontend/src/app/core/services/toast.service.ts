import { Injectable, NgZone, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private ngZone = inject(NgZone);
  private nextId = 1;
  private toastsSubject = new BehaviorSubject<ToastItem[]>([]);
  toasts$ = this.toastsSubject.asObservable();

  show(message: string, type: ToastType = 'info', duration = 5000): void {
    const cleanMsg = (message || '').trim();
    if (!cleanMsg) return;

    this.ngZone.run(() => {
      const id = this.nextId++;
      const item: ToastItem = { id, message: cleanMsg, type, duration };
      this.toastsSubject.next([...this.toastsSubject.value, item]);

      if (duration > 0) {
        setTimeout(() => this.dismiss(id), duration);
      }
    });
  }

  success(message: string, duration = 5000): void {
    this.show(message, 'success', duration);
  }

  error(message: string, duration = 5000): void {
    this.show(message, 'error', duration);
  }

  warning(message: string, duration = 5000): void {
    this.show(message, 'warning', duration);
  }

  showFromAlert(message: string, duration = 5000): void {
    const lower = (message || '').toLowerCase();
    let type: ToastType = 'info';

    if (
      lower.includes('lỗi') ||
      lower.includes('thất bại') ||
      lower.includes('không thể') ||
      lower.includes('không hợp lệ') ||
      lower.includes('không đúng') ||
      lower.includes('không được')
    ) {
      type = 'error';
    } else if (
      lower.includes('vui lòng') ||
      lower.includes('tạm ngưng') ||
      lower.includes('hết hàng') ||
      lower.includes('chưa ') ||
      lower.includes('cảnh báo')
    ) {
      type = 'warning';
    } else if (
      lower.includes('thành công') ||
      lower.startsWith('đã ')
    ) {
      type = 'success';
    }

    this.show(message, type, duration);
  }

  dismiss(id: number): void {
    this.ngZone.run(() => {
      this.toastsSubject.next(this.toastsSubject.value.filter(t => t.id !== id));
    });
  }
}
