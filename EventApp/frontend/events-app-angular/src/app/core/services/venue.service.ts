import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Venue } from '../models/event.model';

@Injectable({
  providedIn: 'root',
})
export class VenueService {
  private apiUrl = `${environment.apiUrl}/venues`;

  constructor(private http: HttpClient) {}

  getVenues(): Observable<Venue[]> {
    return this.http.get<Venue[]>(this.apiUrl);
  }

  getMyVenues(): Observable<Venue[]> {
    return this.http.get<Venue[]>(`${this.apiUrl}/my-venues`);
  }

  createVenue(venue: Partial<Venue>): Observable<any> {
    return this.http.post(this.apiUrl, venue);
  }

  deleteVenue(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  getVenueById(id: string): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/venues/${id}`);
  }

  updateVenue(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${environment.apiUrl}/venues/${id}`, data);
  }
}
