import { Component, OnInit, HostListener, ViewEncapsulation, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  FormControl,
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatExpansionModule } from '@angular/material/expansion';
import {
  EventService,
  EventFilters,
} from '../../../core/services/event.service';
import { AuthService } from '../../../core/services/auth.service';
import { Event } from '../../../core/models/event.model';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { MatBadgeModule } from '@angular/material/badge';
import { EventCardSkeletonComponent } from '../../../shared/components/event-card-skeleton/event-card-skeleton.component';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';
import { CityAutocompleteComponent } from '../../../shared/city-autocomplete/city-autocomplete.component';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

@Component({
  selector: 'app-event-list',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatToolbarModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatExpansionModule,
    EventCardSkeletonComponent,
    MatBadgeModule,
    NavbarComponent,
    CityAutocompleteComponent,
    DatePipe,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  templateUrl: './event-list.component.html',
  styleUrls: ['./event-list.component.scss'],
})
export class EventListComponent implements OnInit {
  events: Event[] = [];
  filteredEvents: Event[] = [];
  cities: string[] = [];
  loading = false;
  pageSize = 8;
  currentPage = 0;
  displayedEvents: Event[] = [];
  filterForm: FormGroup;
  today = new Date();

  constructor(
    private readonly eventService: EventService,
    private readonly authService: AuthService,
    private readonly notificationService: NotificationService,
    private readonly router: Router,
    private readonly fb: FormBuilder,
    private readonly cdr: ChangeDetectorRef,
  ) {
    this.filterForm = this.fb.group({
      search: [''],
      city: [''],
      startDate: [null],
      endDate: [null],
    });
  }

  unreadCount$ = this.notificationService.unreadCount$;

  ngOnInit(): void {
    this.loadCities();
    this.loadEvents();
    this.setupFilters();

    if (this.isAuthenticated()) {
      this.notificationService.refreshUnreadCount();
    }

    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((value) => {
        this.filterForm.patchValue({ search: value });
      });
  }

  loadCities(): void {
    this.eventService.getCities().subscribe((cities) => (this.cities = cities));
  }

  loadEvents(): void {
    this.loading = true;
    const filters = this.getFilters();

    this.eventService.getEvents(filters).subscribe({
      next: (events) => {
        this.events = events;
        this.updateDisplayedEvents();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading events:', err);
        this.loading = false;
      },
    });
  }

  updateDisplayedEvents(): void {
    const start = this.currentPage * this.pageSize;
    const end = start + this.pageSize;
    this.displayedEvents = this.events.slice(start, end);
  }

  nextPage(): void {
    if ((this.currentPage + 1) * this.pageSize < this.events.length) {
      this.currentPage++;
      this.updateDisplayedEvents();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.updateDisplayedEvents();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  setupFilters(): void {
    this.filterForm.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => {
        this.loadEvents();
      });
  }

  getFilters(): EventFilters {
    const formValue = this.filterForm.value;
    const filters: EventFilters = {};

    if (formValue.search) filters.search = formValue.search;
    if (formValue.city) filters.city = formValue.city;
    if (formValue.startDate) {
      const d =
        formValue.startDate instanceof Date
          ? `${formValue.startDate.getFullYear()}-${String(formValue.startDate.getMonth() + 1).padStart(2, '0')}-${String(formValue.startDate.getDate()).padStart(2, '0')}`
          : formValue.startDate;
      filters.startDate = d;
    }
    if (formValue.endDate) filters.endDate = formValue.endDate;

    return filters;
  }

  clearFilters(): void {
    this.filterForm.reset();
  }

  viewEvent(eventId: string): void {
    this.router.navigate(['/events', eventId]);
  }

  logout(): void {
    this.authService.logout();
  }

  goToProfile(): void {
    this.router.navigate(['/profile']);
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  canCreateEvents(): boolean {
    const user = this.authService.getCurrentUser();
    return user?.role === 1 || user?.role === 2; // Local o Admin
  }

  get hasNextPage(): boolean {
    return (this.currentPage + 1) * this.pageSize < this.events.length;
  }

  get hasPreviousPage(): boolean {
    return this.currentPage > 0;
  }

  get totalPages(): number {
    return Math.ceil(this.events.length / this.pageSize);
  }

  searchControl = new FormControl('');
  activeFilter: string | null = null;
  viewMode: 'matrix' | 'timeline' = 'matrix';
  dropdownTop = 0;
  dropdownLeft = 0;

  toggleFilter(name: string, el?: HTMLElement): void {
    if (this.activeFilter === name) {
      this.activeFilter = null;
      this.cdr.detectChanges();
      return;
    }
    this.activeFilter = name;
    if (el) {
      const rect = el.getBoundingClientRect();
      const dropdownW = 320;
      const vw = window.innerWidth;
      const margin = 16;
      // Allinea a sinistra del pulsante, ma se esce a destra usa il bordo destro
      let left = rect.left;
      if (left + dropdownW > vw - margin) {
        left = vw - dropdownW - margin;
      }
      if (left < margin) left = margin;
      this.dropdownTop = rect.bottom + 1;
      this.dropdownLeft = left;
    }
    this.cdr.detectChanges();
  }

  onDateSelected(date: Date): void {
    this.filterForm.patchValue({ startDate: date });
    this.activeFilter = null;
  }

  clearDateFilter(): void {
    this.filterForm.patchValue({ startDate: null });
    this.activeFilter = null;
  }

  handleDropdownKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.activeFilter = null;
    }
  }

  hasActiveFilters(): boolean {
    const v = this.filterForm.value;
    return !!(v.city || v.startDate);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (
      !target.closest('.el-filter-wrap') &&
      !target.closest('.el-dropdown-fixed') &&
      !target.closest('.mat-datepicker-popup') &&
      !target.closest('.mat-calendar') &&
      !target.closest('.cdk-overlay-container')
    ) {
      this.activeFilter = null;
      this.cdr.detectChanges();
    }
  }
}
