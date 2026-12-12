import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { EventService } from '../../../core/services/event.service';
import { AuthService } from '../../../core/services/auth.service';
import { Event } from '../../../core/models/event.model';
import {
  ParticipationService,
  ParticipationStatus,
} from '../../../core/services/participation.service';
import {
  ReviewService,
  EventReviews,
  Review,
} from '../../../core/services/review.service';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DialogService } from '../../../core/services/dialog.service';
import { ToastService } from '../../../core/services/toast.service';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    NavbarComponent,
  ],
  templateUrl: './event-detail.component.html',
  styleUrls: ['./event-detail.component.scss'],
})
export class EventDetailComponent implements OnInit {
  event: Event | null = null;
  loading = true;
  isParticipating = false;
  eventStats: any = null;
  participants: any[] = [];
  showParticipants = false;
  reviewData: EventReviews | null = null;
  showReviewForm = false;
  reviewForm: FormGroup;
  Math = Math;
  editingReviewId: string | null = null;
  editReviewForm: FormGroup;
  currentUserReview: Review | null = null;
  participationStatus: number | null = null; // 0 = Interested, 1 = Going

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    private authService: AuthService,
    private participationService: ParticipationService,
    private reviewService: ReviewService,
    private dialogService: DialogService,
    private fb: FormBuilder,
    private toastService: ToastService,
    private dialog: MatDialog,
  ) {
    this.reviewForm = this.fb.group({
      rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: ['', Validators.maxLength(500)],
    });
    this.editReviewForm = this.fb.group({
      rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: ['', Validators.maxLength(500)],
    });
  }

  ngOnInit(): void {
    const eventId = this.route.snapshot.paramMap.get('id');
    if (eventId) {
      this.loadEvent(eventId);
      this.loadEventStats(eventId);
      this.loadReviews(eventId);
    }
  }

  loadEvent(id: string): void {
    this.loading = true;
    this.eventService.getEventById(id).subscribe({
      next: (event) => {
        this.event = event;
        this.checkUserParticipation(id);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading event:', err);
        this.loading = false;
        this.router.navigate(['/events']);
      },
    });
  }

  loadEventStats(eventId: string): void {
    this.eventService.getEventStats(eventId).subscribe({
      next: (stats) => {
        this.eventStats = stats;
      },
      error: (err) => {
        console.error('Error loading stats:', err);
      },
    });
  }

  loadReviews(eventId: string): void {
    this.reviewService.getEventReviews(eventId).subscribe({
      next: (data) => {
        this.reviewData = data;
        this.checkUserReview();
      },
      error: (err) => {
        console.error('Error loading reviews:', err);
      },
    });
  }

  checkUserReview(): void {
    const currentUserId = this.authService.getCurrentUser()?.id;
    if (currentUserId && this.reviewData) {
      this.currentUserReview =
        this.reviewData.reviews.find((r) => r.user.userId === currentUserId) ||
        null;
    }
  }

  canEditReview(review: Review): boolean {
    const currentUserId = this.authService.getCurrentUser()?.id;
    return review.user.userId === currentUserId;
  }

  editReview(review: Review): void {
    this.editingReviewId = review.id;
    this.editReviewForm.patchValue({
      rating: review.rating,
      comment: review.comment || '',
    });
    this.showReviewForm = false;
  }

  updateReview(reviewId: string): void {
    if (this.editReviewForm.valid) {
      const { rating, comment } = this.editReviewForm.value;
      this.reviewService.updateReview(reviewId, rating, comment).subscribe({
        next: () => {
          this.loadReviews(this.event!.id);
          this.editingReviewId = null;
          this.editReviewForm.reset({ rating: 5 });
          this.toastService.success('Recensione aggiornata!');
        },
        error: (err) => {
          console.error('Error updating review:', err);
          this.toastService.error("Errore nell'aggiornamento della recensione");
        },
      });
    }
  }

  deleteReview(reviewId: string): void {
    this.dialogService
      .confirm(
        'Elimina recensione',
        'Sei sicuro di voler eliminare questa recensione?',
        'Elimina',
        'Annulla',
      )
      .subscribe((result) => {
        if (result) {
          this.reviewService.deleteReview(reviewId).subscribe({
            next: () => {
              this.loadReviews(this.event!.id);
              this.currentUserReview = null;
              this.toastService.success('Recensione eliminata');
            },
            error: (err) => {
              console.error('Error deleting review:', err);
              this.toastService.error(
                "Errore nell'eliminazione della recensione",
              );
            },
          });
        }
      });
  }

  cancelEdit(): void {
    this.editingReviewId = null;
    this.editReviewForm.reset({ rating: 5 });
  }

  loadParticipants(): void {
    if (!this.event) return;

    this.eventService.getEventParticipants(this.event.id).subscribe({
      next: (participants) => {
        this.participants = participants;
        this.showParticipants = true;
      },
      error: (err) => {
        console.error('Error loading participants:', err);
      },
    });
  }

  toggleParticipants(): void {
    if (this.showParticipants) {
      this.showParticipants = false;
    } else {
      this.loadParticipants();
    }
  }

  toggleReviewForm(): void {
    if (this.currentUserReview) {
      this.toastService.info('Hai già recensito questo evento');
      return;
    }
    this.showReviewForm = !this.showReviewForm;
  }

  getStatusLabel(status: number): string {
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

  getStatusColor(status: number): string {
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

  goBack(): void {
    this.router.navigate(['/events']);
  }

  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  participate(status: number): void {
    if (!this.authService.isAuthenticated()) {
      this.dialogService
        .info(
          'Login richiesto',
          'Devi effettuare il login per partecipare agli eventi',
        )
        .subscribe(() => {
          this.router.navigate(['/login']);
        });
      return;
    }

    if (!this.event) return;

    this.participationService.participate(this.event.id, status).subscribe({
      next: () => {
        this.isParticipating = true;
        this.participationStatus = status;

        const statusLabel = status === 1 ? 'partecipante' : 'interessato';
        this.toastService.success(`Sei ${statusLabel}! 🎉`);
        this.loadEventStats(this.event!.id);
      },
      error: (err) => {
        console.error('Error participating:', err);
        this.toastService.error('Impossibile registrare la partecipazione');
      },
    });
  }

  shareEvent(): void {
    if (navigator.share) {
      navigator.share({
        title: this.event?.title,
        text: this.event?.description,
        url: window.location.href,
      });
    } else {
      // Fallback: copia URL
      navigator.clipboard.writeText(window.location.href);
      alert('Link copiato negli appunti!');
    }
  }

  submitReview(): void {
    if (this.reviewForm.valid && this.event) {
      const { rating, comment } = this.reviewForm.value;
      this.reviewService
        .createReview(this.event.id, rating, comment)
        .subscribe({
          next: () => {
            this.loadReviews(this.event!.id);
            this.reviewForm.reset({ rating: 5 });
            this.showReviewForm = false;
            this.toastService.success('Recensione pubblicata!');
          },
          error: (err) => {
            console.error('Error creating review:', err);
            this.toastService.error(
              'Errore nella pubblicazione della recensione',
            );
          },
        });
    }
  }

  getStarArray(rating: number): boolean[] {
    return Array(5)
      .fill(false)
      .map((_, i) => i < rating);
  }

  openMap(): void {
    if (this.event?.venue) {
      const url = `https://www.google.com/maps/search/?api=1&query=${this.event.venue.latitude},${this.event.venue.longitude}`;
      window.open(url, '_blank');
    }
  }

  checkUserParticipation(eventId: string): void {
    this.participationService.getEventParticipations(eventId).subscribe({
      next: (participations) => {
        const currentUserId = this.authService.getCurrentUser()?.id;
        const userParticipation = participations.find(
          (p) => p.userId === currentUserId,
        );

        if (userParticipation) {
          this.isParticipating = true;
          this.participationStatus = userParticipation.status;
        } else {
          this.isParticipating = false;
          this.participationStatus = null;
        }
      },
      error: (err) => {
        console.error('Error checking participation:', err);
      },
    });
  }

  goToUserProfile(userId: string): void {
    this.router.navigate(['/profile', userId]);
  }

  removeParticipation(): void {
    if (!this.event) return;

    this.dialogService
      .confirm(
        'Rimuovi partecipazione',
        'Sei sicuro di voler annullare la tua partecipazione a questo evento?',
        'Rimuovi',
        'Annulla',
      )
      .subscribe((result) => {
        if (result && this.event) {
          this.participationService
            .removeParticipation(this.event.id)
            .subscribe({
              next: () => {
                this.isParticipating = false;
                this.participationStatus = null;
                this.toastService.success('Partecipazione rimossa');
                this.loadEventStats(this.event!.id);
              },
              error: (err) => {
                if (err.status === 400) {
                  this.toastService.error(
                    err.error?.message ||
                      'Non puoi rimuovere la partecipazione a un evento concluso',
                  );
                } else {
                  this.toastService.error('Errore nella rimozione');
                }
              },
            });
        }
      });
  }

  isEventPast(): boolean {
    if (!this.event?.startDate) return false;
    return new Date(this.event.startDate) < new Date();
  }

  goToVenue(venueId: string): void {
    this.router.navigate(['/venues', venueId]);
  }
}
