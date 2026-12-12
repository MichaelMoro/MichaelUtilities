import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { UploadService } from '../../../core/services/upload.service';
import { DialogService } from '../../../core/services/dialog.service';

@Component({
  selector: 'app-image-upload',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './image-upload.component.html',
  styleUrls: ['./image-upload.component.scss'],
})
export class ImageUploadComponent {
  @Input() currentImageUrl?: string;
  @Input() uploadType: 'event' | 'venue' | 'user' = 'event';
  @Output() imageUploaded = new EventEmitter<string>();

  uploading = false;
  previewUrl?: string;
  selectedFile?: File;

  constructor(
    private uploadService: UploadService,
    private dialogService: DialogService,
  ) {}

  ngOnInit(): void {
    if (this.currentImageUrl) {
      this.previewUrl = this.currentImageUrl;
    }
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validazione
      if (file.size > 5 * 1024 * 1024) {
        this.dialogService
          .error('Errore', 'Il file è troppo grande. Massimo 5MB')
          .subscribe();
        return;
      }

      if (!file.type.startsWith('image/')) {
        this.dialogService
          .error('Errore', 'Solo file immagine sono permessi')
          .subscribe();
        return;
      }

      this.selectedFile = file;

      // Preview
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.previewUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  uploadImage(): void {
    if (!this.selectedFile) return;

    this.uploading = true;
    let uploadObservable;

    switch (this.uploadType) {
      case 'event':
        uploadObservable = this.uploadService.uploadEventImage(
          this.selectedFile,
        );
        break;
      case 'venue':
        uploadObservable = this.uploadService.uploadVenueImage(
          this.selectedFile,
        );
        break;
      case 'user':
        uploadObservable = this.uploadService.uploadUserImage(
          this.selectedFile,
        );
        break;
    }

    uploadObservable.subscribe({
      next: (response) => {
        this.imageUploaded.emit(response.imageUrl);
        this.uploading = false;
        this.dialogService
          .success('Caricata', 'Immagine caricata con successo!')
          .subscribe();
      },
      error: (err) => {
        console.error('Upload error:', err);
        this.uploading = false;
        this.dialogService
          .error('Errore', "Errore nel caricamento dell'immagine")
          .subscribe();
      },
    });
  }

  removeImage(): void {
    this.previewUrl = undefined;
    this.selectedFile = undefined;
    this.imageUploaded.emit('');
  }
}
