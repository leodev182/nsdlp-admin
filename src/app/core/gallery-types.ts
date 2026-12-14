/** Tipos de sección de la página Galería (campo `type` de la colección `sections`). */
export type GalleryType =
  | 'galeria_carrusel'
  | 'galeria_cuadricula'
  | 'galeria_cuadrada'
  | 'galeria_mosaico'
  | 'galeria_retratos';

export interface GalleryLayout {
  value: GalleryType;
  label: string;
  hint: string;
  min: number;
  max: number;
  /** Medidas de la foto en la web, en píxeles. El recorte lo hace Cloudinary. */
  width: number;
  height: number;
}

/** Los límites también los revisa el servidor (backend/pb_hooks/lib/gallery.js): si cambian aquí, cambiarlos allá. */
export const GALLERY_TYPES: readonly GalleryLayout[] = [
  { value: 'galeria_carrusel', label: 'Carrusel', hint: 'Una foto grande a la vez', min: 3, max: 10, width: 1600, height: 900 },
  { value: 'galeria_cuadricula', label: 'Cuadrícula', hint: 'Fotos horizontales, en columnas', min: 3, max: 24, width: 1200, height: 900 },
  { value: 'galeria_cuadrada', label: 'Cuadrada', hint: 'Fotos cuadradas, como Instagram', min: 4, max: 24, width: 1080, height: 1080 },
  { value: 'galeria_mosaico', label: 'Mosaico', hint: 'Una foto grande y cuatro chicas', min: 5, max: 5, width: 1600, height: 1200 },
  { value: 'galeria_retratos', label: 'Retratos', hint: 'Fotos verticales', min: 3, max: 12, width: 900, height: 1200 },
];

/** Medidas de las fotos chicas del mosaico; la primera foto es la grande. */
const MOSAIC_SMALL = { width: 800, height: 600 };

export const MAX_TITLE_WORDS = 8;
export const MAX_SUBTITLE_WORDS = 25;

export function galleryLayout(type: string | undefined): GalleryLayout | null {
  return GALLERY_TYPES.find(t => t.value === type) ?? null;
}

export function photoSize(layout: GalleryLayout, index: number): { width: number; height: number } {
  return layout.value === 'galeria_mosaico' && index > 0 ? MOSAIC_SMALL : layout;
}

/** "3 a 10 fotos", o "5 fotos" si la cantidad es fija. */
export function photoRange({ min, max }: GalleryLayout): string {
  return min === max ? `${max} fotos` : `${min} a ${max} fotos`;
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
