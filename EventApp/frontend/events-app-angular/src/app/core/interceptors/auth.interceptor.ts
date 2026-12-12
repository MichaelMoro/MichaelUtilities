import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpErrorResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  // Aggiungi il token alla request
  const authReq = addToken(req, authService.getToken());

  return next(authReq).pipe(
    catchError((error) => {
      // Se non è 401 o è una chiamata di refresh/login, propaga l'errore
      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        req.url.includes('/auth/refresh') ||
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/register') ||
        req.url.includes('/notifications')
      ) {
        return throwError(() => error);
      }

      // Prova il refresh
      return authService.refreshToken().pipe(
        switchMap((response) => {
          // Refresh riuscito — riprova la request originale con il nuovo token
          return next(addToken(req, response.token));
        }),
        catchError((refreshError) => {
          // Refresh fallito — sessione scaduta, logout
          authService.logout();
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};

function addToken(
  req: HttpRequest<any>,
  token: string | null,
): HttpRequest<any> {
  if (!token) return req;
  return req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });
}
