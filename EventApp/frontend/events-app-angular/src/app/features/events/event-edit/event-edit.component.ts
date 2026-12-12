import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { EventService } from '../../../core/services/event.service';
import { VenueService } from '../../../core/services/venue.service';
import { Venue } from '../../../core/models/event.model';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { DialogService } from '../../../core/services/dialog.service';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';

@Component({
  selector: 'app-event-edit',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatIconModule,
    MatDialogModule,
    ImageUploadComponent,
    NavbarComponent
  ],
  templateUrl: './event-edit.component.html',
  styleUrls: ['./event-edit.component.scss'],
})
export class EventEditComponent implements OnInit {
  eventForm: FormGroup;
  venues: Venue[] = [];
  categories = [
    'Music',
    'Food & Drinks',
    'Sports',
    'Arts',
    'Technology',
    'Other',
  ];
  errorMessage = '';
  eventId: string = '';
  loading = true;

  constructor(
    private fb: FormBuilder,
    private eventService: EventService,
    private venueService: VenueService,
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private dialogService: DialogService,
  ) {
    this.eventForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(200)]],
      description: ['', [Validators.required, Validators.maxLength(2000)]],
      startDate: ['', Validators.required],
      endDate: [''],
      venueId: ['', Validators.required],
      category: [''],
      price: [0, [Validators.min(0)]],
      maxParticipants: [null, [Validators.min(1)]],
      imageUrl: [''],
      status: ['Published'],
    });
  }

  ngOnInit(): void {
    this.eventId = this.route.snapshot.paramMap.get('id') || '';
    this.loadVenues();
    this.loadEvent();
  }

  loadVenues(): void {
    this.venueService.getMyVenues().subscribe({
      next: (venues) => {
        this.venues = venues;
      },
      error: (err) => {
        console.error('Error loading venues:', err);
      },
    });
  }

  loadEvent(): void {
    this.eventService.getEventById(this.eventId).subscribe({
      next: (event: any) => {
        // Converti le date in formato datetime-local
        const startDate = new Date(event.startDate);
        const endDate = event.endDate ? new Date(event.endDate) : null;

        this.eventForm.patchValue({
          title: event.title,
          description: event.description,
          startDate: this.formatDateForInput(startDate),
          endDate: endDate ? this.formatDateForInput(endDate) : '',
          venueId: event.venueId,
          category: event.category,
          price: event.price,
          maxParticipants: event.maxParticipants,
          imageUrl: event.imageUrl,
          status: typeof event.status === 'string' ? event.status : 'Published',
        });
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading event:', err);
        this.router.navigate(['/events']);
      },
    });
  }

  formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  onSubmit(): void {
    if (this.eventForm.valid) {
      const formValue = this.cleanFormData(this.eventForm.value);

      this.eventService.updateEvent(this.eventId, formValue).subscribe({
        next: () => {
          this.router.navigate(['/events', this.eventId]);
        },
        error: (err) => {
          console.error('Error updating event:', err);
          this.errorMessage = "Errore nell'aggiornamento dell'evento. Riprova.";
        },
      });
    }
  }

  deleteEvent(): void {
    this.dialogService
      .confirm(
        'Conferma eliminazione',
        'Sei sicuro di voler eliminare questo evento?',
        'Sì',
        'No',
      )
      .subscribe((result) => {
        if (result) {
          this.eventService.deleteEvent(this.eventId).subscribe({
            next: () => {
              this.router.navigate(['/profile']);
            },
            error: (err) => {
              console.error('Error deleting event:', err);
              this.dialogService
                .error('Errore', "Errore nella cancellazione dell'evento")
                .subscribe();
            },
          });
        }
      });
  }

  cancel(): void {
    this.router.navigate(['/events', this.eventId]);
  }

  onImageUploaded(imageUrl: string): void {
    this.eventForm.patchValue({ imageUrl });
  }

  private cleanFormData(data: any): any {
    const cleaned = { ...data };

    // Converti stringhe vuote in null
    Object.keys(cleaned).forEach((key) => {
      if (
        cleaned[key] === '' ||
        (cleaned[key] === 0 && key === 'maxParticipants')
      ) {
        cleaned[key] = null;
      }
    });

    return cleaned;
  }
}
