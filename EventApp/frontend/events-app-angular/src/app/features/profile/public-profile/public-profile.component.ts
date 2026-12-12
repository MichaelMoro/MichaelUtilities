import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-public-profile',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    NavbarComponent
  ],
  templateUrl: './public-profile.component.html',
  styleUrls: ['./public-profile.component.scss']
})
export class PublicProfileComponent implements OnInit {
  profile: any = null;
  participations: any = null;
  loading = true;
  isLocal = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.router.navigate(['/events']); return; }

    // Se è il proprio profilo redirect
    const currentUser = this.authService.getCurrentUser();
    if (currentUser?.id === id) {
      this.router.navigate(['/profile']);
      return;
    }

    this.loadProfile(id);
  }

  loadProfile(id: string): void {
    this.userService.getPublicProfile(id).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.isLocal = profile.roles?.includes('Local');
        this.loadParticipations(id);
      },
      error: () => this.router.navigate(['/events'])
    });
  }

  loadParticipations(id: string): void {
    this.userService.getUserParticipations(id).subscribe({
      next: (data) => {
        this.participations = data;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  goToEvent(eventId: string): void {
    this.router.navigate(['/events', eventId]);
  }

  goBack(): void {
    window.history.back();
  }

  getInitials(): string {
    const f = this.profile?.firstName?.[0] || '';
    const l = this.profile?.lastName?.[0] || '';
    return (f + l).toUpperCase() || '?';
  }
}