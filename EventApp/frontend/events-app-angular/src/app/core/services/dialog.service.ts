import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { ConfirmDialogComponent, DialogData } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Injectable({
  providedIn: 'root',
})
export class DialogService {
  constructor(private dialog: MatDialog) {}

  /**
   * Mostra dialog di conferma (con pulsante Annulla)
   */
  confirm(title: string, message: string, confirmText = 'Conferma', cancelText = 'Annulla'): Observable<boolean> {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        type: 'confirm',
        title,
        message,
        confirmText,
        cancelText,
        showCancel: true,
      } as DialogData,
      panelClass: 'modern-dialog',
      backdropClass: 'modern-dialog-backdrop',
      disableClose: false,
      hasBackdrop: true,
    });

    return dialogRef.afterClosed();
  }

  /**
   * Mostra dialog di successo (solo OK)
   */
  success(title: string, message: string, confirmText = 'OK'): Observable<boolean> {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        type: 'success',
        title,
        message,
        confirmText,
        showCancel: false,
      } as DialogData,
      panelClass: 'modern-dialog',
      backdropClass: 'modern-dialog-backdrop',
      disableClose: false,
      hasBackdrop: true,
    });

    return dialogRef.afterClosed();
  }

  /**
   * Mostra dialog di errore (solo OK)
   */
  error(title: string, message: string, confirmText = 'OK'): Observable<boolean> {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        type: 'error',
        title,
        message,
        confirmText,
        showCancel: false,
      } as DialogData,
      panelClass: 'modern-dialog',
      backdropClass: 'modern-dialog-backdrop',
      disableClose: false,
      hasBackdrop: true,
    });

    return dialogRef.afterClosed();
  }

  /**
   * Mostra dialog di warning (con pulsante Annulla)
   */
  warning(title: string, message: string, confirmText = 'Continua', cancelText = 'Annulla'): Observable<boolean> {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        type: 'warning',
        title,
        message,
        confirmText,
        cancelText,
        showCancel: true,
      } as DialogData,
      panelClass: 'modern-dialog',
      backdropClass: 'modern-dialog-backdrop',
      disableClose: false,
      hasBackdrop: true,
    });

    return dialogRef.afterClosed();
  }

  /**
   * Mostra dialog informativo (solo OK)
   */
  info(title: string, message: string, confirmText = 'OK'): Observable<boolean> {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        type: 'info',
        title,
        message,
        confirmText,
        showCancel: false,
      } as DialogData,
      panelClass: 'modern-dialog',
      backdropClass: 'modern-dialog-backdrop',
      disableClose: false,
      hasBackdrop: true,
    });

    return dialogRef.afterClosed();
  }
}