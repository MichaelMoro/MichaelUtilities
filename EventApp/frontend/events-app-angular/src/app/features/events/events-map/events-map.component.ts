import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LeafletModule } from '@asymmetrik/ngx-leaflet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { EventService } from '../../../core/services/event.service';
import { Event } from '../../../core/models/event.model';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';

@Component({
  selector: 'app-events-map',
  standalone: true,
  imports: [
    CommonModule,
    LeafletModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatSlideToggleModule,
    FormsModule,
    NavbarComponent
  ],
  templateUrl: './events-map.component.html',
  styleUrls: ['./events-map.component.scss']
})
export class EventsMapComponent implements OnInit {
  events: Event[] = [];
  loading = true;
  selectedEvent: Event | null = null;
  showMyLocation = false;

  map!: L.Map;
  markers: L.Marker[] = [];
  userMarker: L.Marker | null = null;

  // Opzioni mappa
  options: L.MapOptions = {
    layers: [
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© OpenStreetMap contributors'
      })
    ],
    zoom: 12,
    center: L.latLng(45.4642, 9.1900) // Milano default
  };

  constructor(
    private eventService: EventService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadEvents();
  }

  onMapReady(map: L.Map): void {
    this.map = map;

    // Fix per i marker icon di Leaflet
    const iconRetinaUrl = 'assets/marker-icon-2x.png';
    const iconUrl = 'assets/marker-icon.png';
    const shadowUrl = 'assets/marker-shadow.png';
    const iconDefault = L.icon({
      iconRetinaUrl,
      iconUrl,
      shadowUrl,
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      tooltipAnchor: [16, -28],
      shadowSize: [41, 41]
    });
    L.Marker.prototype.options.icon = iconDefault;

    this.getUserLocation();
  }

  loadEvents(): void {
    this.loading = true;
    this.eventService.getEvents().subscribe({
      next: (events) => {
        this.events = events;
        this.createMarkers();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading events:', err);
        this.loading = false;
      }
    });
  }

  createMarkers(): void {
    if (!this.map) return;

    // Rimuovi marker esistenti
    this.markers.forEach(m => m.remove());
    this.markers = [];

    // Crea marker per ogni evento
    this.events.forEach(event => {
      if (event.venue) {
        const marker = L.marker([event.venue.latitude, event.venue.longitude], {
          icon: L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
          })
        });

        marker.on('click', () => {
          this.selectedEvent = event;
          if (event.venue?.latitude && event.venue?.longitude) {
  this.map.setView([event.venue.latitude, event.venue.longitude], 15);
}
        });

        marker.addTo(this.map);
        this.markers.push(marker);
      }
    });

    // Centra la mappa se ci sono eventi
    if (this.events.length > 0 && this.events[0].venue) {
      this.map.setView([this.events[0].venue.latitude, this.events[0].venue.longitude], 12);
    }
  }

  getUserLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (this.map) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            this.userMarker = L.marker([lat, lng], {
              icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
              })
            });
          }
        },
        (error) => {
          console.log('Geolocation error:', error);
        }
      );
    }
  }

  toggleMyLocation(): void {
    if (this.showMyLocation && this.userMarker && this.map) {
      this.userMarker.addTo(this.map);
      const latLng = this.userMarker.getLatLng();
      this.map.setView(latLng, 14);
    } else if (this.userMarker && this.map) {
      this.userMarker.remove();
    }
  }

  goToEvent(eventId: string): void {
    this.router.navigate(['/events', eventId]);
  }

  closeEventCard(): void {
    this.selectedEvent = null;
  }

  goBack(): void {
    this.router.navigate(['/events']);
  }

  get venueDisplay(): string {
  if (!this.selectedEvent?.venue) return 'Luogo non specificato';
  return `${this.selectedEvent.venue.name} - ${this.selectedEvent.venue.city}`;
}
}