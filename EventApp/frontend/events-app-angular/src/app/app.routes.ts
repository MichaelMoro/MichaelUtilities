import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/events',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(
        (m) => m.LoginComponent,
      ),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then(
        (m) => m.RegisterComponent,
      ),
  },
  {
    path: 'events-map',
    loadComponent: () =>
      import('./features/events/events-map/events-map.component').then(
        (m) => m.EventsMapComponent,
      ),
  },
  {
    path: 'events',
    loadComponent: () =>
      import('./features/events/event-list/event-list.component').then(
        (m) => m.EventListComponent,
      ),
  },
  {
    path: 'events/create',
    loadComponent: () =>
      import('./features/events/event-create/event-create.component').then(
        (m) => m.EventCreateComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'events/edit/:id',
    loadComponent: () =>
      import('./features/events/event-edit/event-edit.component').then(
        (m) => m.EventEditComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'events/:id',
    loadComponent: () =>
      import('./features/events/event-detail/event-detail.component').then(
        (m) => m.EventDetailComponent,
      ),
  },
  {
    path: 'venues/create',
    loadComponent: () =>
      import('./features/venues/venue-create/venue-create.component').then(
        (m) => m.VenueCreateComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'venues/:id',
    loadComponent: () =>
      import('./features/venues/venue-detail/venue-detail.component').then(
        (m) => m.VenueDetailComponent,
      ),
  },
  {
    path: 'venues/:id/edit',
    loadComponent: () =>
      import('./features/venues/venue-edit/venue-edit.component').then(
        (m) => m.VenueEditComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'friends',
    loadComponent: () =>
      import('./features/friends/friends-list/friends-list.component').then(
        (m) => m.FriendsListComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'profile/:id',
    loadComponent: () =>
      import('./features/profile/public-profile/public-profile.component').then(
        (m) => m.PublicProfileComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./features/profile/private-profile/private-profile.component').then(
        (m) => m.ProfileComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'notifications',
    loadComponent: () =>
      import('./features/notifications/notification-list/notification-list.component').then(
        (m) => m.NotificationListComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '/events',
  },
];
