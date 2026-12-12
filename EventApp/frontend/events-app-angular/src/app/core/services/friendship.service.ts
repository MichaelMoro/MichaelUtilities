import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Friend {
  friendshipId: string;
  friendId: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}

export interface FriendRequest {
  id: string;
  requester: {
    requesterId: string;
    email: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
  createdAt: Date;
}

export interface FriendEvent {
  eventId: string;
  event: any;
  friend: {
    userId: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
  status: number;
}

@Injectable({
  providedIn: 'root',
})
export class FriendshipService {
  private apiUrl = `${environment.apiUrl}/friendships`;

  constructor(private http: HttpClient) {}

  sendFriendRequest(addresseeId: string): Observable<any> {
    return this.http.post(this.apiUrl, { addresseeId });
  }

  acceptFriendRequest(friendshipId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${friendshipId}/accept`, {});
  }

  removeFriendship(friendshipId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${friendshipId}`);
  }

  getMyFriends(): Observable<Friend[]> {
    return this.http.get<Friend[]>(`${this.apiUrl}/my-friends`);
  }

  getPendingRequests(): Observable<FriendRequest[]> {
    return this.http.get<FriendRequest[]>(`${this.apiUrl}/pending-requests`);
  }

  getFriendsEvents(): Observable<FriendEvent[]> {
    return this.http.get<FriendEvent[]>(`${this.apiUrl}/friends-events`);
  }

  searchUsers(name: string): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/search?name=${encodeURIComponent(name)}`,
    );
  }
}
