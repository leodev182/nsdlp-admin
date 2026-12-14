import { Injectable } from '@angular/core';
import { PbService } from './pb.service';
import { environment } from '../../../environments/environment';

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  folder: string;
  /** Etiqueta en Cloudinary; '' si no lleva. */
  tags?: string;
  timestamp: number;
  signature: string;
}

export interface UploadedImage {
  publicId: string;
  url: string;
  width: number;
  height: number;
}

export const MAX_IMAGE_MB = 10;

/**
 * Subida de imágenes a Cloudinary (decisión 0005):
 * 1. pide una firma al backend (solo admins), 2. sube directo a Cloudinary.
 * El API secret nunca pasa por el navegador.
 */
@Injectable({ providedIn: 'root' })
export class MediaService {
  constructor(private pb: PbService) {}

  async uploadImage(file: File, tag = ''): Promise<UploadedImage> {
    if (!file.type.startsWith('image/')) {
      throw new Error('El archivo no es una imagen.');
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      throw new Error(`La imagen pesa más de ${MAX_IMAGE_MB} MB.`);
    }

    const sig = await this.pb.pb.send<UploadSignature>('/api/nsdlp/cloudinary-signature', {
      method: 'POST',
      body: { tag },
    });

    const form = new FormData();
    form.append('file', file);
    form.append('api_key', sig.apiKey);
    form.append('timestamp', String(sig.timestamp));
    form.append('folder', sig.folder);
    if (sig.tags) form.append('tags', sig.tags);
    form.append('signature', sig.signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
      method: 'POST',
      body: form,
    });
    const data = await res.json();
    if (!res.ok || !data.public_id) {
      throw new Error(data?.error?.message ?? 'No se pudo subir la imagen.');
    }
    return { publicId: data.public_id, url: data.secure_url, ...((await this.measure(file)) ?? { width: data.width, height: data.height }) };
  }

  /**
   * Medidas de la foto ya derecha. Las del celular suelen venir "acostadas" con una marca de giro,
   * y Cloudinary informa las medidas sin girar. Null si el navegador no sabe abrir el formato.
   */
  private async measure(file: File): Promise<{ width: number; height: number } | null> {
    try {
      const bitmap = await createImageBitmap(file);
      const { width, height } = bitmap;
      bitmap.close();
      return { width, height };
    } catch {
      return null;
    }
  }

  /** URL optimizada para vista previa. Con `ratio` ("4:3") muestra el mismo recorte que la web. */
  imageUrl(publicId: string, width = 800, ratio = '', centered = false): string {
    const crop = ratio ? `c_fill,${centered ? 'g_center' : 'g_auto'},ar_${ratio}` : 'c_limit';
    return `https://res.cloudinary.com/${environment.cloudinaryCloudName}/image/upload/f_auto,q_auto,${crop},w_${width}/${publicId}`;
  }
}
