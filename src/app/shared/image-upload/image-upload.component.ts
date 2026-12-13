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
  /** Permite elegir varias fotos a la vez (sin vista previa); emite una vez por cada una. */
  multiple = input(false);
  /** Muestra el botón para dejar el campo sin imagen. */
  removable = input(false);
  removed = output<void>();
  /** Emite el public_id de la imagen recién subida. */
  uploaded = output<string>();

  uploading = signal(false);
  progress = signal('');
  error = signal('');
  readonly maxMb = MAX_IMAGE_MB;

  constructor(private media: MediaService) {}

  previewUrl(): string {
    return this.publicId() ? this.media.imageUrl(this.publicId(), 900) : '';
  }

  async onFile(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const files = [...(inputEl.files ?? [])];
    inputEl.value = '';
    if (!files.length) return;

    this.uploading.set(true);
    this.error.set('');
    const errors: string[] = [];
    for (const [i, file] of files.entries()) {
      this.progress.set(files.length > 1 ? `Subiendo foto ${i + 1} de ${files.length}…` : 'Subiendo…');
      try {
        const img = await this.media.uploadImage(file);
        this.uploaded.emit(img.publicId);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'No se pudo subir la imagen.';
        errors.push(files.length > 1 ? `${file.name}: ${message}` : message);
      }
    }
    this.error.set(errors.join(' '));
    this.uploading.set(false);
  }
}
