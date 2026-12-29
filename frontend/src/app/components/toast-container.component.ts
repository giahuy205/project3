import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService, ToastItem } from '../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-viewport" aria-live="polite">
      <div
        *ngFor="let toast of toasts$ | async; trackBy: trackById"
        class="toast-card"
        [class.toast-success]="toast.type === 'success'"
        [class.toast-error]="toast.type === 'error'"
        [class.toast-warning]="toast.type === 'warning'"
        [class.toast-info]="toast.type === 'info'"
        role="alert"
      >
        <div class="toast-icon">
          <span class="material-symbols-outlined">
            {{
              toast.type === 'success' ? 'check_circle' :
              toast.type === 'error' ? 'error' :
              toast.type === 'warning' ? 'warning' : 'info'
            }}
          </span>
        </div>
        <div class="toast-body">{{ toast.message }}</div>
        <button type="button" class="toast-close" (click)="dismiss(toast.id)" title="Đóng">
          <span class="material-symbols-outlined">close</span>
        </button>
        <div class="toast-progress" [style.animationDuration.ms]="toast.duration"></div>
      </div>
    </div>
  `,
  styles: [`
    .toast-viewport {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 99999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 400px;
      width: calc(100vw - 32px);
      pointer-events: none;
    }

    .toast-card {
      position: relative;
      overflow: hidden;
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 13px 14px 15px;
      border-radius: 12px;
      background: #ffffff;
      color: #1e293b;
      border: 1px solid #e2e8f0;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.16);
      animation: toastSlideIn 0.22s ease-out;
    }

    .toast-icon {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      margin-top: 1px;
    }

    .toast-icon .material-symbols-outlined {
      font-size: 20px;
    }

    .toast-success { border-left: 4px solid #16a34a; }
    .toast-success .toast-icon { color: #16a34a; }
    .toast-success .toast-progress { background: #16a34a; }

    .toast-error { border-left: 4px solid #dc2626; }
    .toast-error .toast-icon { color: #dc2626; }
    .toast-error .toast-progress { background: #dc2626; }

    .toast-warning { border-left: 4px solid #d97706; }
    .toast-warning .toast-icon { color: #d97706; }
    .toast-warning .toast-progress { background: #d97706; }

    .toast-info { border-left: 4px solid #b4532a; }
    .toast-info .toast-icon { color: #b4532a; }
    .toast-info .toast-progress { background: #b4532a; }

    .toast-body {
      flex: 1;
      font-size: 0.88rem;
      font-weight: 600;
      line-height: 1.45;
      word-break: break-word;
    }

    .toast-close {
      flex-shrink: 0;
      background: transparent;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      padding: 2px;
      display: flex;
      align-items: center;
      border-radius: 6px;
    }
    .toast-close:hover {
      background: #f1f5f9;
      color: #334155;
    }
    .toast-close .material-symbols-outlined {
      font-size: 18px;
    }

    .toast-progress {
      position: absolute;
      left: 0;
      bottom: 0;
      height: 3px;
      width: 100%;
      transform-origin: left;
      animation: toastShrink linear forwards;
    }

    @keyframes toastSlideIn {
      from {
        opacity: 0;
        transform: translateY(-10px) scale(0.97);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    @keyframes toastShrink {
      from { transform: scaleX(1); }
      to { transform: scaleX(0); }
    }
  `]
})
export class ToastContainerComponent {
  private toastService = inject(ToastService);
  toasts$ = this.toastService.toasts$;

  dismiss(id: number): void {
    this.toastService.dismiss(id);
  }

  trackById(_: number, item: ToastItem): number {
    return item.id;
  }
}
