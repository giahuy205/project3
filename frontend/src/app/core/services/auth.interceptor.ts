import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const isCustomerPortal = req.url.includes('/api/customer-portal');
  const token = isCustomerPortal
    ? localStorage.getItem('customer_token')
    : authService.getToken();

  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: any) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401) {
          if (isCustomerPortal) {
            localStorage.removeItem('customer_token');
            localStorage.removeItem('customer_profile');
          } else {
            authService.logout();
          }
        }
      }
      return throwError(() => error);
    })
  );
};

