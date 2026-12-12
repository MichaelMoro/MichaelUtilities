import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ParticipateRequest {
  eventId: string;
  status: ParticipationStatus;
}

export enum ParticipationStatus {
  Interested = 0,
  Going = 1,
  NotGoing = 2
}

export interface Participation {
  id: string;
  eventId: string;
  userId: string;
  status: ParticipationStatus;
  isCurrentUser: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ParticipationService {
  private apiUrl = `${environment.apiUrl}/participations`;

  constructor(private http: HttpClient) {}

  participate(eventId: string, status: ParticipationStatus): Observable<any> {
    return this.http.post(this.apiUrl, { eventId, status });
  }

  removeParticipation(eventId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${eventId}`);
  }

  getEventParticipations(eventId: string): Observable<Participation[]> {
    return this.http.get<Participation[]>(`${this.apiUrl}/event/${eventId}`);
  }

  getUserParticipations(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/user`);
  }
}