import { Injectable, inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

/** Avisa antes de salir de un editor con cambios sin guardar. */
@Injectable({ providedIn: 'root' })
export class UnsavedService {
  private hasChanges: (() => boolean) | null = null;

  constructor() {
    // Cerrar la pestaña o recargar: el navegador muestra su propio aviso.
    window.addEventListener('beforeunload', event => {
      if (this.hasChanges?.()) event.preventDefault();
    });
  }

  /** El editor abierto informa cómo saber si tiene cambios pendientes. */
  watch(hasChanges: () => boolean) {
    this.hasChanges = hasChanges;
  }

  clear() {
    this.hasChanges = null;
  }

  confirmLeave(): boolean {
    if (!this.hasChanges?.()) return true;
    return confirm('Tienes cambios sin guardar.\n\nSi sales ahora, se pierden. ¿Quieres salir de todas formas?');
  }
}

export const unsavedGuard: CanDeactivateFn<unknown> = () => inject(UnsavedService).confirmLeave();
