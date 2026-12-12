import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTabsModule } from '@angular/material/tabs';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import {
  FriendshipService,
  Friend,
  FriendRequest,
  FriendEvent,
} from '../../../core/services/friendship.service';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { DialogService } from '../../../core/services/dialog.service';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';

@Component({
  selector: 'app-friends-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTabsModule,
    MatBadgeModule,
    MatDividerModule,
    MatChipsModule,
    NavbarComponent,
  ],
  templateUrl: './friends-list.component.html',
  styleUrls: ['./friends-list.component.scss'],
})
export class FriendsListComponent implements OnInit {
  friends: Friend[] = [];
  pendingRequests: FriendRequest[] = [];
  friendsEvents: FriendEvent[] = [];
  searchResults: any[] = [];
  searchControl = new FormControl('');
  loading = false;
  friendsPageSize = 8;
  friendsPage = 0;

  constructor(
    private friendshipService: FriendshipService,
    private router: Router,
    private dialogService: DialogService,
  ) {}

  ngOnInit(): void {
    this.loadFriends();
    this.loadPendingRequests();
    this.loadFriendsEvents();
    this.setupSearch();
  }

  setupSearch(): void {
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((email) => {
        if (email && email.length >= 3) {
          this.searchUsers(email);
        } else {
          this.searchResults = [];
        }
      });
  }

  searchUsers(email: string): void {
    this.friendshipService.searchUsers(email).subscribe({
      next: (results) => {
        this.searchResults = results;
      },
      error: (err) => {
        console.error('Error searching users:', err);
      },
    });
  }

  loadFriends(): void {
    this.friendshipService.getMyFriends().subscribe({
      next: (friends) => {
        this.friends = friends;
      },
      error: (err) => {
        console.error('Error loading friends:', err);
      },
    });
  }

  loadPendingRequests(): void {
    this.friendshipService.getPendingRequests().subscribe({
      next: (requests) => {
        this.pendingRequests = requests;
      },
      error: (err) => {
        console.error('Error loading pending requests:', err);
      },
    });
  }

  loadFriendsEvents(): void {
    this.friendshipService.getFriendsEvents().subscribe({
      next: (events) => {
        this.friendsEvents = events;
      },
      error: (err) => {
        console.error('Error loading friends events:', err);
      },
    });
  }

  sendFriendRequest(userId: string): void {
    this.friendshipService.sendFriendRequest(userId).subscribe({
      next: () => {
        this.dialogService
          .success(
            'Richiesta inviata',
            'La tua richiesta di amicizia è stata inviata con successo',
          )
          .subscribe();
        this.searchControl.setValue('');
        this.searchResults = [];
      },
      error: (err) => {
        console.error('Error sending friend request:', err);
        this.dialogService
          .error('Errore', "Errore nell'invio della richiesta")
          .subscribe();
      },
    });
  }

  acceptRequest(requestId: string): void {
    this.friendshipService.acceptFriendRequest(requestId).subscribe({
      next: () => {
        this.loadFriends();
        this.loadPendingRequests();
        this.dialogService
          .success('Accettata', 'Richiesta accettata')
          .subscribe();
      },
      error: (err) => {
        console.error('Error accepting request:', err);
        this.dialogService
          .error('Errore', "Errore nell'accettazione della richiesta")
          .subscribe();
      },
    });
  }

  rejectRequest(requestId: string): void {
    this.friendshipService.removeFriendship(requestId).subscribe({
      next: () => {
        this.loadPendingRequests();
        this.dialogService
          .success('Rifiutata', 'Richiesta rifiutata')
          .subscribe();
      },
      error: (err) => {
        console.error('Error rejecting request:', err);
        this.dialogService
          .error('Errore', 'Errore nel rifiuto della richiesta')
          .subscribe();
      },
    });
  }

  removeFriend(friend: Friend, event: any): void {
    event.stopPropagation();

    this.dialogService
      .confirm(
        'Conferma eliminazione',
        'Sei sicuro di voler rimuovere questo amico?',
        'Sì',
        'No',
      )
      .subscribe((result) => {
        if (result) {
          this.friendshipService
            .removeFriendship(friend.friendshipId)
            .subscribe({
              next: () => {
                this.loadFriends();
                this.dialogService
                  .success('Rimosso', 'Amico rimosso')
                  .subscribe();
              },
              error: (err) => {
                console.error('Error removing friend:', err);
                this.dialogService
                  .error('Errore', "Errore nella rimozione dell'amico")
                  .subscribe();
              },
            });
        }
      });
  }

  goToEvent(eventId: string): void {
    this.router.navigate(['/events', eventId]);
  }

  goBack(): void {
    this.router.navigate(['/events']);
  }

  getFriendshipStatus(user: any): string {
    if (!user.friendshipStatus) return 'none';
    if (user.friendshipStatus.isAccepted) return 'friends';
    if (user.friendshipStatus.isSentByMe) return 'pending-sent';
    return 'pending-received';
  }

  getStatusLabel(user: any): string {
    const status = this.getFriendshipStatus(user);
    switch (status) {
      case 'friends':
        return 'Amici';
      case 'pending-sent':
        return 'Richiesta inviata';
      case 'pending-received':
        return 'Richiesta ricevuta';
      default:
        return '';
    }
  }

  canSendRequest(user: any): boolean {
    return this.getFriendshipStatus(user) === 'none';
  }

  getParticipationStatus(status: number): string {
    switch (status) {
      case 0:
        return 'Interessato';
      case 1:
        return 'Partecipa';
      case 2:
        return 'Non partecipa';
      default:
        return '';
    }
  }

  getParticipationColor(status: number): string {
    switch (status) {
      case 0:
        return 'accent';
      case 1:
        return 'primary';
      case 2:
        return 'warn';
      default:
        return '';
    }
  }

  goToUserProfile(userId: string): void {
    this.router.navigate(['/profile', userId]);
  }

  get displayedFriends() {
    const start = this.friendsPage * this.friendsPageSize;
    return this.friends.slice(start, start + this.friendsPageSize);
  }

  get friendsTotalPages() {
    return Math.ceil(this.friends.length / this.friendsPageSize);
  }

  get hasFriendsNextPage() {
    return (this.friendsPage + 1) * this.friendsPageSize < this.friends.length;
  }

  get hasFriendsPrevPage() {
    return this.friendsPage > 0;
  }

  friendsNextPage() {
    this.friendsPage++;
  }
  friendsPrevPage() {
    this.friendsPage--;
  }
}
