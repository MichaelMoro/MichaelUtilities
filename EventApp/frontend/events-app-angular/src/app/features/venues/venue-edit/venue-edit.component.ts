import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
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
  selector: 'app-venue-edit',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ImageUploadComponent,
    NavbarComponent,
    CityAutocompleteComponent
  ],
  templateUrl: './venue-edit.component.html',
  styleUrls: ['./venue-edit.component.scss']
})
export class VenueEditComponent implements OnInit {
  venueForm: FormGroup;
  venueId = '';
  errorMessage = '';
  loading = true;

  constructor(
    private fb: FormBuilder,
    private venueService: VenueService,
    private router: Router,
    private route: ActivatedRoute,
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

  ngOnInit(): void {
    this.venueId = this.route.snapshot.paramMap.get('id') || '';
    if (!this.venueId) { this.router.navigate(['/profile']); return; }
    this.loadVenue();
  }

  loadVenue(): void {
    this.venueService.getVenueById(this.venueId).subscribe({
      next: (venue) => {
        this.venueForm.patchValue({
          name: venue.name,
          description: venue.description,
          address: venue.address,
          city: venue.city,
          postalCode: venue.postalCode,
          latitude: venue.latitude,
          longitude: venue.longitude,
          phoneNumber: venue.phoneNumber,
          website: venue.website,
          logoUrl: venue.logoUrl
        });
        this.loading = false;
      },
      error: () => this.router.navigate(['/profile'])
    });
  }

  onSubmit(): void {
    if (this.venueForm.valid) {
      this.venueService.updateVenue(this.venueId, this.venueForm.value).subscribe({
        next: () => {
          this.toastService.success('Locale aggiornato con successo!');
          this.router.navigate(['/venues', this.venueId]);
        },
        error: () => {
          this.errorMessage = 'Errore nell\'aggiornamento del locale. Riprova.';
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/venues', this.venueId]);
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
        () => this.toastService.error('Impossibile rilevare la posizione.')
      );
    }
  }

  searchCoordinatesByAddress(): void {
    const address = this.venueForm.get('address')?.value;
    const city = this.venueForm.get('city')?.value;
    if (!address || !city) {
      this.toastService.warning('Inserisci indirizzo e città prima di cercare');
      return;
    }
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(`${address}, ${city}`)}`;
    this.toastService.info('Ricerca coordinate...');
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data?.length > 0) {
          this.venueForm.patchValue({
            latitude: parseFloat(data[0].lat),
            longitude: parseFloat(data[0].lon)
          });
          this.toastService.success('Coordinate trovate!');
        } else {
          this.toastService.warning('Nessuna coordinata trovata.');
        }
      })
      .catch(() => this.toastService.error('Errore nella ricerca'));
  }
}