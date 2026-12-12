import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ValidationErrors,
  ValidatorFn,
  ReactiveFormsModule,
  AbstractControl,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { EventService } from '../../../core/services/event.service';
import { VenueService } from '../../../core/services/venue.service';
import { Venue } from '../../../core/models/event.model';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { DialogService } from '../../../core/services/dialog.service';
import { ToastService } from '../../../core/services/toast.service';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';

@Component({
  selector: 'app-event-create',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    ImageUploadComponent,
    RouterLink,
    MatIconModule,
    NavbarComponent,
  ],
  templateUrl: './event-create.component.html',
  styleUrls: ['./event-create.component.scss'],
})
export class EventCreateComponent implements OnInit {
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

  constructor(
    private fb: FormBuilder,
    private eventService: EventService,
    private venueService: VenueService,
    private router: Router,
    private dialogService: DialogService,
    private toastService: ToastService,
  ) {
    this.eventForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(200)]],
      description: ['', [Validators.required, Validators.maxLength(2000)]],
      startDate: ['', [Validators.required, futureDateValidator()]],
      endDate: [''],
      venueId: ['', Validators.required],
      category: [''],
      price: [0, [Validators.min(0)]],
      maxParticipants: [null, [Validators.min(1)]],
      imageUrl: [''],
    });
  }

  minDate = new Date().toISOString().slice(0, 16); // formato datetime-local

  ngOnInit(): void {
    this.loadVenues();
  }

  loadVenues(): void {
    // Carica solo i propri locali invece di tutti
    this.venueService.getMyVenues().subscribe({
      next: (venues) => {
        this.venues = venues;

        // Se ha un solo locale, selezionalo automaticamente
        if (venues.length === 1) {
          this.eventForm.patchValue({ venueId: venues[0].id });
        }

        // Se non ha locali, mostra messaggio
        if (venues.length === 0) {
          this.dialogService
            .info(
              'Nessun locale trovato',
              'Devi prima creare un locale per poter creare eventi',
            )
            .subscribe(() => {
              this.router.navigate(['/venues/create']);
            });
        }
      },
      error: (err) => {
        console.error('Error loading venues:', err);
        this.toastService.error('Errore nel caricamento dei locali');
      },
    });
  }

  onSubmit(): void {
    if (this.eventForm.valid) {
      const formValue = this.cleanFormData(this.eventForm.value);

      this.eventService.createEvent(formValue).subscribe({
        next: (response: any) => {
          this.router.navigate(['/events', response.id]);
        },
        error: (err) => {
          console.error('Error creating event:', err);
          this.errorMessage = "Errore nella creazione dell'evento. Riprova.";
        },
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/events']);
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

// Validator — data futura
export function futureDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const selected = new Date(control.value);
    const now = new Date();
    return selected <= now ? { pastDate: true } : null;
  };
}
