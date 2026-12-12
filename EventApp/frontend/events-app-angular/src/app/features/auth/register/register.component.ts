import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ValidationErrors,
  ReactiveFormsModule,
  AbstractControl,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { MatIconModule } from '@angular/material/icon';
import { MatStepperModule } from '@angular/material/stepper';
import { AuthService } from '../../../core/services/auth.service';
import { VenueService } from '../../../core/services/venue.service';
import { DialogService } from '../../../core/services/dialog.service';
import { ToastService } from '../../../core/services/toast.service';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';
import { CityAutocompleteComponent } from '../../../shared/city-autocomplete/city-autocomplete.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatRadioModule,
    MatIconModule,
    MatStepperModule,
    NavbarComponent,
    CityAutocompleteComponent,
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
})
export class RegisterComponent {
  roleForm: FormGroup;
  userForm: FormGroup;
  venueForm: FormGroup;
  errorMessage = '';
  selectedRole: 'User' | 'Local' | null = null;
  showPassword = false;
  showConfirmPassword = false;
  currentStep = 1;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private venueService: VenueService,
    private router: Router,
    private dialogService: DialogService,
    private toastService: ToastService,
  ) {
    // Step 1: Scelta ruolo
    this.roleForm = this.fb.group({
      role: ['User', Validators.required],
    });

    // Step 2: Dati utente
    this.userForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      city: ['', [Validators.required, Validators.maxLength(100)]],
    }, { validators: passwordMatchValidator });

    // Step 3: Dati locale (solo per Local)
    this.venueForm = this.fb.group({
      venueName: ['', [Validators.required, Validators.maxLength(200)]],
      venueDescription: ['', [Validators.required, Validators.maxLength(1000)]],
      address: ['', [Validators.required, Validators.maxLength(300)]],
      city: ['', [Validators.required, Validators.maxLength(100)]],
      postalCode: ['', Validators.maxLength(20)],
      latitude: [
        null,
        [Validators.required, Validators.min(-90), Validators.max(90)],
      ],
      longitude: [
        null,
        [Validators.required, Validators.min(-180), Validators.max(180)],
      ],
      phoneNumber: ['', Validators.maxLength(20)],
      website: ['', Validators.maxLength(200)],
    });

    this.selectedRole = 'User';

    // Watch role changes
    this.roleForm.get('role')?.valueChanges.subscribe((role) => {
      this.selectedRole = role;
      if (role === 'User') {
        this.venueForm.clearValidators();
        this.venueForm.reset();
      }
    });
  }

  onSubmit(): void {
    if (this.userForm.invalid) {
      this.toastService.warning('Compila tutti i campi obbligatori');
      return;
    }

    const registerData = {
      email: this.userForm.value.email,
      password: this.userForm.value.password,
      firstName: this.userForm.value.firstName,
      lastName: this.userForm.value.lastName,
      city: this.userForm.value.city,
      role: this.selectedRole ?? 'User',
    };

    this.authService.register(registerData).subscribe({
      next: () => {
        if (this.selectedRole === 'Local') {
          this.toastService.success(
            'Registrazione completata! Ora crea il tuo locale.',
          );
          this.router.navigate(['/venues/create']);
        } else {
          this.toastService.success('Registrazione completata!');
          this.router.navigate(['/events']);
        }
      },
      error: (err) => {
        this.handleRegistrationError(err);
      },
    });
  }

  private handleRegistrationError(err: any): void {
    let errorMessage = 'Registrazione fallita. Riprova piÃ¹ tardi.';

    // Errore 409 - Email giÃ  esistente
    if (err.status === 409) {
      errorMessage =
        err.error?.message ||
        "Questa email Ã¨ giÃ  registrata. Prova con un'altra email o effettua il login.";
      this.toastService.error(errorMessage);

      // Opzionale: evidenzia il campo email con errore
      this.userForm.get('email')?.setErrors({ emailExists: true });
      return;
    }

    // Errore 400 - Validazione fallita (es. password troppo debole)
    if (err.status === 400 && err.error?.errors) {
      const errors = Array.isArray(err.error.errors)
        ? err.error.errors
        : Object.values(err.error.errors).flat();

      // Mostra tutti gli errori
      errors.forEach((error: string) => {
        this.toastService.error(error);
      });
      return;
    }

    // Errore generico con messaggio dal backend
    if (err.error?.message) {
      errorMessage = err.error.message;
    }

    this.toastService.error(errorMessage);
    console.error('Registration error:', err);
  }

  // Helper per geolocalizzazione
  getCurrentLocation(): void {
    if (navigator.geolocation) {
      this.toastService.info('Rilevamento posizione in corso...');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.venueForm.patchValue({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          this.toastService.success('Posizione rilevata con successo!');
        },
        (error) => {
          this.toastService.error(
            'Impossibile rilevare la posizione automaticamente. Inserisci le coordinate manualmente.',
          );
          console.error('Geolocation error:', error);
        },
      );
    } else {
      this.toastService.warning(
        'Il tuo browser non supporta la geolocalizzazione. Inserisci le coordinate manualmente.',
      );
    }
  }

  searchCoordinatesByAddress(): void {
    const address = this.venueForm.get('address')?.value;
    const city = this.venueForm.get('city')?.value;

    if (!address || !city) {
      this.toastService.warning(
        'Inserisci indirizzo e cittÃ  prima di cercare le coordinate',
      );
      return;
    }

    const searchQuery = `${address}, ${city}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`;

    this.toastService.info('Ricerca coordinate in corso...');

    fetch(url)
      .then((response) => response.json())
      .then((data) => {
        if (data && data.length > 0) {
          this.venueForm.patchValue({
            latitude: parseFloat(data[0].lat),
            longitude: parseFloat(data[0].lon),
          });
          this.toastService.success('Coordinate trovate!');
        } else {
          this.toastService.warning(
            'Nessuna coordinata trovata per questo indirizzo. Prova a essere piÃ¹ specifico o usa il GPS.',
          );
        }
      })
      .catch((error) => {
        this.toastService.error('Errore nella ricerca delle coordinate');
        console.error('Geocoding error:', error);
      });
  }
}

function passwordMatchValidator(
  group: AbstractControl,
): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm
    ? { passwordMismatch: true }
    : null;
}
