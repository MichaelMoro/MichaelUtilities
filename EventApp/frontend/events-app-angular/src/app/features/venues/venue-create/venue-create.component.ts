import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { VenueService } from '../../../core/services/venue.service';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';
import { CityAutocompleteComponent } from '../../../shared/city-autocomplete/city-autocomplete.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-venue-create',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ImageUploadComponent,
    NavbarComponent,
    CityAutocompleteComponent
  ],
  templateUrl: './venue-create.component.html',
  styleUrls: ['./venue-create.component.scss']
})
export class VenueCreateComponent {
  venueForm: FormGroup;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private venueService: VenueService,
    private router: Router,
    private toastService: ToastService
  ) {
    this.venueForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(200)]],
      description: ['', [Validators.required, Validators.maxLength(1000)]],
      address: ['', [Validators.required, Validators.maxLength(300)]],
      city: ['', [Validators.required, Validators.maxLength(100)]],
      postalCode: ['', Validators.maxLength(20)],
      latitude: [null, [Validators.required, Validators.min(-90), Validators.max(90)]],
      longitude: [null, [Validators.required, Validators.min(-180), Validators.max(180)]],
      phoneNumber: ['', Validators.maxLength(20)],
      website: ['', Validators.maxLength(200)],
      logoUrl: ['']
    });
  }

  onSubmit(): void {
    if (this.venueForm.valid) {
      this.venueService.createVenue(this.venueForm.value).subscribe({
        next: () => {
          this.toastService.success('Locale creato con successo!');
          this.router.navigate(['/profile']);
        },
        error: (err) => {
          console.error('Error creating venue:', err);
          this.errorMessage = 'Errore nella creazione del locale. Riprova.';
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/profile']);
  }

  onImageUploaded(imageUrl: string): void {
    this.venueForm.patchValue({ logoUrl: imageUrl });
  }

  getCurrentLocation(): void {
    if (navigator.geolocation) {
      this.toastService.info('Rilevamento posizione in corso...');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.venueForm.patchValue({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          this.toastService.success('Posizione rilevata!');
        },
        () => {
          this.toastService.error('Impossibile rilevare la posizione. Inserisci le coordinate manualmente.');
        }
      );
    } else {
      this.toastService.warning('Il tuo browser non supporta la geolocalizzazione.');
    }
  }

  searchCoordinatesByAddress(): void {
    const address = this.venueForm.get('address')?.value;
    const city = this.venueForm.get('city')?.value;

    if (!address || !city) {
      this.toastService.warning('Inserisci indirizzo e città prima di cercare le coordinate');
      return;
    }

    const searchQuery = `${address}, ${city}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`;

    this.toastService.info('Ricerca coordinate in corso...');

    fetch(url)
      .then(response => response.json())
      .then(data => {
        if (data && data.length > 0) {
          this.venueForm.patchValue({
            latitude: parseFloat(data[0].lat),
            longitude: parseFloat(data[0].lon)
          });
          this.toastService.success('Coordinate trovate!');
        } else {
          this.toastService.warning('Nessuna coordinata trovata. Prova a essere più specifico o usa il GPS.');
        }
      })
      .catch(() => {
        this.toastService.error('Errore nella ricerca delle coordinate');
      });
  }
}