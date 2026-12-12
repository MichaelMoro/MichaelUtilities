import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, map } from 'rxjs';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../../environments/environment';
import {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
} from '../models/auth.model';
import { User, UserRole } from '../models/user.model';

interface JwtPayload {
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': string;
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': string;
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname'?: string;
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname'?: string;
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role':
    | string
    | string[];
  exp: number;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {
    this.loadUserFromToken();
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(
        tap((response) => {
          this.handleAuthResponse(response);
          this.loadFullProfile();
        }),
      );
  }

  register(data: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, data)
      .pipe(
        tap((response) => {
          this.handleAuthResponse(response);
          this.loadFullProfile();
        }),
      );
  }

  logout(): void {
    // Chiama revoke se hai un token valido
    const token = this.getToken();
    if (token) {
      this.http.post(`${environment.apiUrl}/auth/revoke`, {}).subscribe({
        error: () => {}, // ignora errori — pulisci comunque
      });
    }

    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const decoded: JwtPayload = jwtDecode(token);
      const isExpired = decoded.exp * 1000 < Date.now();
      return !isExpired;
    } catch {
      return false;
    }
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  updateProfile(profileData: {
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  }): Observable<any> {
    return this.http
      .put(`${environment.apiUrl}/auth/profile`, profileData)
      .pipe(
        tap(() => {
          // Aggiorna l'utente corrente nel BehaviorSubject
          const currentUser = this.currentUserSubject.value;
          if (currentUser) {
            this.currentUserSubject.next({
              ...currentUser,
              firstName: profileData.firstName || currentUser.firstName,
              lastName: profileData.lastName || currentUser.lastName,
              profileImageUrl:
                profileData.profileImageUrl || currentUser.profileImageUrl,
            });
          }
        }),
      );
  }

  private handleAuthResponse(response: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, response.token);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, response.refreshToken);

    const roleMap: { [key: string]: UserRole } = {
      User: UserRole.User,
      Local: UserRole.Local,
      Admin: UserRole.Admin,
    };

    const user: User = {
      id: response.user.id,
      email: response.user.email,
      firstName: response.user.firstName,
      lastName: response.user.lastName,
      role: roleMap[response.user.roles[0]] || UserRole.User,
    };
    this.currentUserSubject.next(user);
  }

  private loadUserFromToken(): void {
    const token = this.getToken();
    if (token && this.isAuthenticated()) {
      const user = this.decodeUserFromToken(token);
      this.currentUserSubject.next(user);
      this.loadFullProfile();
    }
  }

  private decodeUserFromToken(token: string): User {
    const decoded: JwtPayload = jwtDecode(token);

    const roles = Array.isArray(
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
    )
      ? decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
      : [
          decoded[
            'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
          ],
        ];

    const roleMap: { [key: string]: UserRole } = {
      User: UserRole.User,
      Local: UserRole.Local,
      Admin: UserRole.Admin,
    };

    return {
      id: decoded[
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'
      ],
      email:
        decoded[
          'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'
        ],
      firstName:
        decoded[
          'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname'
        ],
      lastName:
        decoded[
          'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname'
        ],
      role: roleMap[roles[0]] || UserRole.User,
    };
  }

  private loadFullProfile(): void {
    this.http.get<any>(`${environment.apiUrl}/auth/profile`).subscribe({
      next: (profile) => {
        const currentUser = this.currentUserSubject.value;
        if (currentUser) {
          this.currentUserSubject.next({
            ...currentUser,
            firstName: profile.firstName,
            lastName: profile.lastName,
            profileImageUrl: profile.profileImageUrl,
            city: profile.city,
          });
        }
      },
      error: (err) => {
        console.error('Error loading profile:', err);
      },
    });
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  refreshToken(): Observable<any> {
    const refreshToken = this.getRefreshToken();
    return this.http
      .post<any>(`${environment.apiUrl}/auth/refresh`, { refreshToken })
      .pipe(
        tap((response) => {
          localStorage.setItem(this.TOKEN_KEY, response.token);
          localStorage.setItem(this.REFRESH_TOKEN_KEY, response.refreshToken);
        }),
      );
  }

  getUserProfile(): Observable<User> {
    return this.http.get<any>(`${environment.apiUrl}/auth/profile`).pipe(
      tap((profile) => {
        const roleMap: { [key: string]: UserRole } = {
          User: UserRole.User,
          Local: UserRole.Local,
          Admin: UserRole.Admin,
        };

        const user: User = {
          id: profile.id,
          email: profile.email,
          firstName: profile.firstName,
          lastName: profile.lastName,
          city: profile.city,
          profileImageUrl: profile.profileImageUrl,
          role: roleMap[profile.roles[0]] || UserRole.User,
        };

        this.currentUserSubject.next(user);
      }),
      map((profile) => {
        const roleMap: { [key: string]: UserRole } = {
          User: UserRole.User,
          Local: UserRole.Local,
          Admin: UserRole.Admin,
        };

        return {
          id: profile.id,
          email: profile.email,
          firstName: profile.firstName,
          lastName: profile.lastName,
          city: profile.city,
          profileImageUrl: profile.profileImageUrl,
          role: roleMap[profile.roles[0]] || UserRole.User,
        };
      }),
    );
  }
}
