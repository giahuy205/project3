import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import {
  ApiResponse,
  Customer,
  CustomerAuthResponse,
  CustomerHistoryResponse
} from '../models/restaurant.models';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private http = inject(HttpClient);

  getCustomerByPhone(phone: string): Observable<Customer | null> {
    return this.http.get<ApiResponse<Customer>>(`/api/customers/by-phone?phone=${phone}`).pipe(
      map(res => res.data || null)
    );
  }

  searchCustomers(keyword: string): Observable<Customer[]> {
    return this.http.get<ApiResponse<Customer[]>>(`/api/customers/search?keyword=${encodeURIComponent(keyword)}`).pipe(
      map(res => res.data || [])
    );
  }

  getCustomerById(id: number): Observable<Customer> {
    return this.http.get<ApiResponse<Customer>>(`/api/customers/${id}`).pipe(
      map(res => res.data)
    );
  }

  createOrUpdateCustomer(customer: Partial<Customer>): Observable<Customer> {
    return this.http.post<ApiResponse<Customer>>('/api/customers', customer).pipe(
      map(res => res.data)
    );
  }

  toggleActive(id: number): Observable<Customer> {
    return this.http.patch<ApiResponse<Customer>>(`/api/customers/${id}/toggle-active`, {}).pipe(
      map(res => res.data)
    );
  }

  // ==========================================
  // CỔNG KHÁCH HÀNG (CUSTOMER AUTH & PORTAL)
  // ==========================================
  registerCustomer(payload: { phone: string; fullName: string; pin: string; email?: string }): Observable<CustomerAuthResponse> {
    return this.http.post<ApiResponse<CustomerAuthResponse>>('/api/auth/customer/register', payload).pipe(
      map(res => res.data),
      tap(data => this.saveCustomerSession(data))
    );
  }

  loginCustomer(payload: { phone: string; pin: string }): Observable<CustomerAuthResponse> {
    return this.http.post<ApiResponse<CustomerAuthResponse>>('/api/auth/customer/login', payload).pipe(
      map(res => res.data),
      tap(data => this.saveCustomerSession(data))
    );
  }

  getCustomerHistory(): Observable<CustomerHistoryResponse> {
    return this.http.get<ApiResponse<CustomerHistoryResponse>>('/api/customer-portal/history').pipe(
      map(res => res.data),
      tap(history => {
        if (history?.customer) {
          localStorage.setItem('customer_profile', JSON.stringify(history.customer));
        }
      })
    );
  }

  changeCustomerPin(oldPin: string, newPin: string): Observable<void> {
    return this.http.put<ApiResponse<void>>('/api/customer-portal/change-pin', { oldPin, newPin }).pipe(
      map(() => void 0)
    );
  }

  cancelCustomerReservation(reservationId: number, reason?: string): Observable<any> {
    const query = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return this.http.post<ApiResponse<any>>(`/api/customer-portal/reservations/${reservationId}/cancel${query}`, {}).pipe(
      map(res => res.data)
    );
  }

  saveCustomerSession(data: CustomerAuthResponse): void {
    if (data?.token) {
      localStorage.setItem('customer_token', data.token);
    }
    if (data?.customer) {
      localStorage.setItem('customer_profile', JSON.stringify(data.customer));
    }
  }

  getCustomerToken(): string | null {
    return localStorage.getItem('customer_token');
  }

  getStoredCustomer(): Customer | null {
    try {
      const raw = localStorage.getItem('customer_profile');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  logoutCustomer(): void {
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_profile');
  }
}
