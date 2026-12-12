import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Review {
  id: string;
  rating: number;
  comment?: string;
  createdAt: Date;
  user: {
    userId: string;
    email: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}

export interface EventReviews {
  reviews: Review[];
  averageRating: number;
  totalReviews: number;
}

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  private apiUrl = `${environment.apiUrl}/reviews`;

  constructor(private http: HttpClient) {}

  getEventReviews(eventId: string): Observable<EventReviews> {
    return this.http.get<EventReviews>(`${this.apiUrl}/event/${eventId}`);
  }

  createReview(eventId: string, rating: number, comment?: string): Observable<any> {
    return this.http.post(this.apiUrl, { eventId, rating, comment });
  }

  updateReview(reviewId: string, rating: number, comment?: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${reviewId}`, { rating, comment });
  }

  deleteReview(reviewId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${reviewId}`);
  }
}