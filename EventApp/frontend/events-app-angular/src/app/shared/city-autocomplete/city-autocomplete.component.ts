import { Component, forwardRef, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';
import { ComuniService } from '../../core/services/comuni.service';
import { debounceTime, distinctUntilChanged, switchMap, Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-city-autocomplete',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatIconModule
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CityAutocompleteComponent),
      multi: true
    }
  ],
  template: `
    <mat-form-field appearance="outline" class="full-width">
      <mat-label>Città</mat-label>
      <input
        matInput
        [formControl]="inputControl"
        [matAutocomplete]="auto"
        placeholder="Inizia a scrivere..."
      />
      <mat-icon matPrefix>location_city</mat-icon>
      <mat-autocomplete
        #auto="matAutocomplete"
        (optionSelected)="onOptionSelected($event.option.value)"
      >
        <mat-option *ngFor="let city of filteredCities" [value]="city">
          {{ city }}
        </mat-option>
      </mat-autocomplete>
    </mat-form-field>
  `,
  styles: [`.full-width { width: 100%; }`]
})
export class CityAutocompleteComponent implements ControlValueAccessor, OnInit, OnDestroy {
  inputControl = new FormControl('');
  filteredCities: string[] = [];
  private destroy$ = new Subject<void>();

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private comuniService: ComuniService) {}

  ngOnInit(): void {
    this.inputControl.valueChanges.pipe(
      debounceTime(200),
      distinctUntilChanged(),
      switchMap(value => {
        if (!value || value.length < 2) return [];
        return this.comuniService.filterComuni(value);
      }),
      takeUntil(this.destroy$)
    ).subscribe(cities => {
      this.filteredCities = cities;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onOptionSelected(value: string): void {
    this.onChange(value);
    this.onTouched();
  }

  // ControlValueAccessor
  writeValue(value: string): void {
    this.inputControl.setValue(value, { emitEvent: false });
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    isDisabled ? this.inputControl.disable() : this.inputControl.enable();
  }
}