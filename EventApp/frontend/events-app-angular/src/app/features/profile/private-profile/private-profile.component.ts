import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { AuthService } from '../../../core/services/auth.service';
import { EventService } from '../../../core/services/event.service';
import { User } from '../../../core/models/user.model';
import { Event } from '../../../core/models/event.model';
import { ParticipationService } from '../../../core/services/participation.service';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { UploadService } from '../../../core/services/upload.service';
import { DialogService } from '../../../core/services/dialog.service';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';
import { CityAutocompleteComponent } from '../../../shared/city-autocomplete/city-autocomplete.component';
import { VenueService } from 'src/app/core/services/venue.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatChipsModule,
    ImageUploadComponent,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    NavbarComponent,
    RouterLink,
    CityAutocompleteComponent,
  ],
  templateUrl: './private-profile.component.html',
  styleUrls: ['./private-profile.component.scss'],
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  myEvents: Event[] = [];
  myPastEvents: Event[] = [];
  showPastEvents = false;
  participatingEvents: Event[] = [];
  pastParticipatingEvents: Event[] = [];
  loading = true;
  editingProfile = false;
  profileForm: FormGroup;
  myVenue: any = null;

  constructor(
    private authService: AuthService,
    private eventService: EventService,
    private participationService: ParticipationService,
    private uploadService: UploadService,
    public router: Router,
    private dialogService: DialogService,
    private fb: FormBuilder,
    private venueService: VenueService,
  ) {
    this.profileForm = this.fb.group({
      firstName: [''],
      lastName: [''],
      city: [''],
    });
  }

  editingAvatar = false;

  ngOnInit(): void {
    this.loadUserProfile();
  }

  loadUserEvents(): void {
    this.loading = true;

    if (this.isLocal()) {
      this.eventService.getMyEvents().subscribe({
        next: (events) => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          // Separa futuri e passati
          this.myEvents = events.filter((e) => new Date(e.startDate) >= today);
          this.myPastEvents = events
            .filter((e) => new Date(e.startDate) < today)
            .sort(
              (a, b) =>
                new Date(b.startDate).getTime() -
                new Date(a.startDate).getTime(),
            );

          this.loading = false;

          if (this.isLocal()) {
            this.venueService.getMyVenues().subscribe({
              next: (venues) => {
                this.myVenue = venues.length > 0 ? venues[0] : null;
              },
            });
          }
        },
        error: (err) => {
          console.error('Error loading my events:', err);
          this.loading = false;
        },
      });
    } else {
      this.participationService.getUserParticipations().subscribe({
        next: (participations) => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const allEvents = participations.map((p) => p.event);

          this.participatingEvents = allEvents
            .filter((e) => new Date(e.startDate) >= today)
            .sort(
              (a, b) =>
                new Date(a.startDate).getTime() -
                new Date(b.startDate).getTime(),
            );

          this.pastParticipatingEvents = allEvents
            .filter((e) => new Date(e.startDate) < today)
            .sort(
              (a, b) =>
                new Date(b.startDate).getTime() -
                new Date(a.startDate).getTime(),
            );

          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading participations:', err);
          this.loading = false;
        },
      });
    }
  }

  editEvent(eventId: string, event: any): void {
    event.stopPropagation();
    this.router.navigate(['/events/edit', eventId]);
  }

  logout(): void {
    this.authService.logout();
  }

  goToEvent(eventId: string): void {
    this.router.navigate(['/events', eventId]);
  }

  goToCreateEvent(): void {
    this.router.navigate(['/events/create']);
  }

  goBack(): void {
    this.router.navigate(['/events']);
  }

  getRoleBadge(): string {
    switch (this.user?.role) {
      case 0:
        return 'Utente';
      case 1:
        return 'Locale';
      case 2:
        return 'Admin';
      default:
        return 'Utente';
    }
  }

  getRoleColor(): string {
    switch (this.user?.role) {
      case 0:
        return 'primary';
      case 1:
        return 'accent';
      case 2:
        return 'warn';
      default:
        return 'primary';
    }
  }

  isLocal(): boolean {
    return this.user?.role === 1; // Local
  }

  isUser(): boolean {
    return this.user?.role === 0; // User
  }

  toggleAvatarEdit(): void {
    this.editingAvatar = !this.editingAvatar;
  }

  togglePastEvents(): void {
    this.showPastEvents = !this.showPastEvents;
  }

  onAvatarUploaded(imageUrl: string): void {
    this.authService.updateProfile({ profileImageUrl: imageUrl }).subscribe({
      next: () => {
        this.editingAvatar = false;
        if (this.user) {
          this.user.profileImageUrl = imageUrl;
        }
        this.dialogService
          .success(
            'Avatar aggiornato!',
            'La tua immagine profilo è stata salvata con successo',
          )
          .subscribe();
      },
      error: (err) => {
        console.error('Error updating avatar:', err);
        this.dialogService
          .error('Errore', "Impossibile aggiornare l'avatar. Riprova.")
          .subscribe();
      },
    });
  }

  toggleProfileEdit(): void {
    if (!this.editingProfile && this.user) {
      this.profileForm.patchValue({
        firstName: this.user.firstName || '',
        lastName: this.user.lastName || '',
        city: this.user.city || '',
      });
    }
    this.editingProfile = !this.editingProfile;
  }

  saveProfile(): void {
    if (this.profileForm.valid) {
      this.authService.updateProfile(this.profileForm.value).subscribe({
        next: () => {
          this.editingProfile = false;
          if (this.user) {
            this.user.firstName = this.profileForm.value.firstName;
            this.user.lastName = this.profileForm.value.lastName;
            this.user.city = this.profileForm.value.city;
          }
          this.dialogService
            .success(
              'Profilo aggiornato!',
              'Le tue informazioni sono state salvate',
            )
            .subscribe();
        },
        error: (err) => {
          console.error('Error updating profile:', err);
          this.dialogService
            .error('Errore', 'Impossibile aggiornare il profilo')
            .subscribe();
        },
      });
    }
  }

  loadUserProfile(): void {
    this.authService.getUserProfile().subscribe({
      next: (user) => {
        this.user = user;
        if (user) {
          this.loadUserEvents();
        }
      },
      error: (err) => {
        console.error('Error loading user profile:', err);
      },
    });
  }

  goToVenueEdit(venueId: string, event: MouseEvent): void {
    event.stopPropagation();
    this.router.navigate(['/venues', venueId, 'edit']);
  }

  goToVenueDetail(venueId: string): void {
    this.router.navigate(['/venues', venueId]);
  }
}
