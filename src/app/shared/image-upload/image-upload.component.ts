import { Component, input, output, signal } from '@angular/core';
import { MediaService, MAX_IMAGE_MB, UploadedImage } from '../../core/services/media.service';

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
  /** Con `multiple`, cuántas fotos caben todavía. */
  room = input(Infinity);
  /** Proporción del recorte en la web, p. ej. "4:3"; '' muestra la foto completa. */
  ratio = input('');
  /** Recorta al centro en vez de buscar las caras. */
  centered = input(false);
  /** Etiqueta con la que se guarda en Cloudinary. */
  tag = input('');
  /** Muestra el botón para dejar el campo sin imagen. */
  removable = input(false);
  removed = output<void>();
  /** Emite el public_id de la imagen recién subida. */
  uploaded = output<string>();
  /** Lo mismo, con las medidas de la foto. */
  uploadedImage = output<UploadedImage>();

  uploading = signal(false);
  progress = signal('');
  error = signal('');
  readonly maxMb = MAX_IMAGE_MB;

  constructor(private media: MediaService) {}

  previewUrl(): string {
    return this.publicId() ? this.media.imageUrl(this.publicId(), 900, this.ratio(), this.centered()) : '';
  }

  async onFile(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const chosen = [...(inputEl.files ?? [])];
    const files = chosen.slice(0, this.room());
    inputEl.value = '';
    if (!chosen.length) return;

    this.uploading.set(true);
    this.error.set('');
    const errors: string[] = [];
    const left = chosen.length - files.length;
    if (left) errors.push(`Se llegó al máximo de fotos: ${left === 1 ? 'quedó 1 sin subir' : `quedaron ${left} sin subir`}.`);
    for (const [i, file] of files.entries()) {
      this.progress.set(files.length > 1 ? `Subiendo foto ${i + 1} de ${files.length}…` : 'Subiendo…');
      try {
        const img = await this.media.uploadImage(file, this.tag());
        this.uploaded.emit(img.publicId);
        this.uploadedImage.emit(img);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'No se pudo subir la imagen.';
        errors.push(files.length > 1 ? `${file.name}: ${message}` : message);
      }
    }
    this.error.set(errors.join(' '));
    this.uploading.set(false);
  }
}
