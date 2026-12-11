import { Component, input, output, signal } from '@angular/core';
import { MediaService, MAX_IMAGE_MB } from '../../core/services/media.service';

/**
 * Selector de imagen reutilizable (hero, carrusel, galería, tarjetas…).
 * Muestra la imagen actual, sube una nueva a Cloudinary y emite su public_id.
 */
@Component({
  selector: 'app-image-upload',
  standalone: true,
  templateUrl: './image-upload.component.html',
  styleUrl: './image-upload.component.scss',
})
export class ImageUploadComponent {
  /** public_id actual en Cloudinary ('' si no hay imagen). */
  publicId = input<string>('');
  /** Texto alternativo, solo para la vista previa. */
  alt = input<string>('');
  /** Emite el public_id de la imagen recién subida. */
  uploaded = output<string>();

  uploading = signal(false);
  error = signal('');
  readonly maxMb = MAX_IMAGE_MB;

  constructor(private media: MediaService) {}

  previewUrl(): string {
    return this.publicId() ? this.media.imageUrl(this.publicId(), 900) : '';
  }

  async onFile(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;

    this.uploading.set(true);
    this.error.set('');
    try {
      const img = await this.media.uploadImage(file);
      this.uploaded.emit(img.publicId);
    } catch (err: unknown) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo subir la imagen.');
    } finally {
      this.uploading.set(false);
    }
  }
}
