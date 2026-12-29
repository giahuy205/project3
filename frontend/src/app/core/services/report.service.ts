import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ApiResponse } from '../models/restaurant.models';

export interface DailyRevenueItem {
  date: string;
  label: string;
  revenue: number;
  billCount: number;
}

export interface TopDishItem {
  dishId: number;
  dishName: string;
  categoryName: string;
  quantity: number;
  revenue: number;
}

export interface PaymentBreakdownItem {
  method: string;
  label: string;
  count: number;
  amount: number;
  percentage: number;
}

export interface ReportSummary {
  fromDate: string;
  toDate: string;
  totalRevenue: number;
  totalBills: number;
  averageBillValue: number;
  totalGuests: number;
  dailyRevenue: DailyRevenueItem[];
  topDishes: TopDishItem[];
  paymentBreakdown: PaymentBreakdownItem[];
}

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private http = inject(HttpClient);

  getSummary(from?: string, to?: string): Observable<ReportSummary> {
    let params = new HttpParams();
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<ApiResponse<ReportSummary>>('/api/reports/summary', { params }).pipe(
      map(res => res.data)
    );
  }
}
