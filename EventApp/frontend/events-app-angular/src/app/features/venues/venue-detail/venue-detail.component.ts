import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';
import { VenueService } from '../../../core/services/venue.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-venue-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    NavbarComponent
  ],
  templateUrl: './venue-detail.component.html',
  styleUrls: ['./venue-detail.component.scss']
})
export class VenueDetailComponent implements OnInit {
  venue: any = null;
  loading = true;
  isOwner = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private venueService: VenueService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.router.navigate(['/events']); return; }
    this.loadVenue(id);
  }

  loadVenue(id: string): void {
    this.venueService.getVenueById(id).subscribe({
      next: (venue) => {
        this.venue = venue;
        const currentUser = this.authService.getCurrentUser();
        this.isOwner = currentUser?.id === venue.ownerId;
        this.loading = false;
      },
      error: () => this.router.navigate(['/events'])
    });
  }

  goToEdit(): void {
    this.router.navigate(['/venues', this.venue.id, 'edit']);
  }

  goToEvent(eventId: string): void {
    this.router.navigate(['/events', eventId]);
  }

  goBack(): void {
    window.history.back();
  }
}