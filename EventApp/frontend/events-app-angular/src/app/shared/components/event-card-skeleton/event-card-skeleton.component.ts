import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { SkeletonLoaderComponent } from '../skeleton-loader/skeleton-loader.component';

@Component({
  selector: 'app-event-card-skeleton',
  standalone: true,
  imports: [CommonModule, MatCardModule, SkeletonLoaderComponent],
  template: `
    <mat-card class="skeleton-card">
      <app-skeleton-loader type="card" height="200px"></app-skeleton-loader>
      <mat-card-content>
        <app-skeleton-loader type="title" width="80%"></app-skeleton-loader>
        <app-skeleton-loader type="text" width="60%"></app-skeleton-loader>
        <app-skeleton-loader type="text" width="40%"></app-skeleton-loader>
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .skeleton-card {
      margin-bottom: 16px;
    }
    mat-card-content {
      padding: 16px;
    }
  `]
})
export class EventCardSkeletonComponent {}