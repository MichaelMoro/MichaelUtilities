import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { NotificationService, Notification } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    NavbarComponent
  ],
  templateUrl: './notification-list.component.html',
  styleUrls: ['./notification-list.component.scss']
})
export class NotificationListComponent implements OnInit {
  notifications: Notification[] = [];
  loading = true;

  constructor(
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.loading = true;
    this.notificationService.getNotifications().subscribe({
      next: (notifications) => {
        this.notifications = notifications;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading notifications:', err);
        this.loading = false;
      }
    });
  }

  markAsRead(notification: Notification): void {
    if (!notification.isRead) {
      this.notificationService.markAsRead(notification.id).subscribe({
        next: () => {
          notification.isRead = true;
          this.notificationService.refreshUnreadCount();
          this.handleNotificationClick(notification);
        }
      });
    } else {
      this.handleNotificationClick(notification);
    }
  }

  handleNotificationClick(notification: Notification): void {
    if (notification.relatedEntityType === 'Event' && notification.relatedEntityId) {
      this.router.navigate(['/events', notification.relatedEntityId]);
    } else if (notification.relatedEntityType === 'Friendship') {
      this.router.navigate(['/friends']);
    }
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.forEach(n => n.isRead = true);
        this.notificationService.refreshUnreadCount();
      }
    });
  }

  deleteNotification(notificationId: string, event: Event): void {
    event.stopPropagation();
    this.notificationService.deleteNotification(notificationId).subscribe({
      next: () => {
        this.notifications = this.notifications.filter(n => n.id !== notificationId);
        this.notificationService.refreshUnreadCount();
      }
    });
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'FriendRequest': return 'person_add';
      case 'FriendRequestAccepted': return 'check_circle';
      case 'FriendEventParticipation': return 'event';
      case 'NewEvent': return 'new_releases';
      case 'EventUpdate': return 'update';
      default: return 'notifications';
    }
  }

  getNotificationColor(type: string): string {
    switch (type) {
      case 'FriendRequest': return 'primary';
      case 'FriendRequestAccepted': return 'accent';
      case 'FriendEventParticipation': return 'primary';
      default: return '';
    }
  }

  goBack(): void {
    this.router.navigate(['/events']);
  }
}