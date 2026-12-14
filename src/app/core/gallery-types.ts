/** Tipos de sección de la página Galería (campo `type` de la colección `sections`). */
export type GalleryType =
  | 'galeria_carrusel'
  | 'galeria_cuadricula'
  | 'galeria_cuadrada'
  | 'galeria_mosaico'
  | 'galeria_retratos'
  | 'galeria_panoramica'
  | 'galeria_muro'
  | 'galeria_album'
  | 'galeria_relato'
  | 'galeria_antes_despues';

/** Cómo se agrupan al elegir. */
export const GALLERY_GROUPS = ['Muchas fotos', 'Pocas fotos', 'Fotos con texto'] as const;

export interface GalleryLayout {
  value: GalleryType;
  label: string;
  hint: string;
  group: (typeof GALLERY_GROUPS)[number];
  min: number;
  max: number;
  /** Medidas de la foto en la web, en píxeles. El recorte lo hace Cloudinary; `height` 0 es sin recorte. */
  width: number;
  height: number;
  /** Palabras por foto, en los tipos que llevan texto. */
  textWords?: number;
}

/** Los límites también los revisa el servidor (backend/pb_hooks/lib/gallery.js): si cambian aquí, cambiarlos allá. */
export const GALLERY_TYPES: readonly GalleryLayout[] = [
  { value: 'galeria_carrusel', label: 'Carrusel', hint: 'Una foto grande a la vez', group: 'Muchas fotos', min: 3, max: 10, width: 1600, height: 900 },
  { value: 'galeria_cuadricula', label: 'Cuadrícula', hint: 'Fotos horizontales, en columnas', group: 'Muchas fotos', min: 3, max: 24, width: 1200, height: 900 },
  { value: 'galeria_cuadrada', label: 'Cuadrada', hint: 'Fotos cuadradas, como Instagram', group: 'Muchas fotos', min: 4, max: 24, width: 1080, height: 1080 },
  { value: 'galeria_retratos', label: 'Retratos', hint: 'Fotos verticales', group: 'Muchas fotos', min: 3, max: 12, width: 900, height: 1200 },
  { value: 'galeria_muro', label: 'Muro', hint: 'Cada foto con su forma original, encajadas', group: 'Muchas fotos', min: 4, max: 20, width: 1200, height: 0 },
  { value: 'galeria_panoramica', label: 'Panorámica', hint: 'Una foto de lado a lado de la pantalla', group: 'Pocas fotos', min: 1, max: 1, width: 2400, height: 1000 },
  { value: 'galeria_mosaico', label: 'Mosaico', hint: 'Una foto grande y cuatro chicas', group: 'Pocas fotos', min: 5, max: 5, width: 1600, height: 1200 },
  { value: 'galeria_antes_despues', label: 'Antes y después', hint: 'Dos fotos con una barra para compararlas', group: 'Pocas fotos', min: 2, max: 2, width: 1600, height: 1000 },
  { value: 'galeria_album', label: 'Álbum', hint: 'Como fotos pegadas, con su texto debajo', group: 'Fotos con texto', min: 3, max: 12, width: 1000, height: 1000, textWords: 12 },
  { value: 'galeria_relato', label: 'Relato', hint: 'Foto grande con un texto al lado', group: 'Fotos con texto', min: 2, max: 8, width: 1200, height: 900, textWords: 40 },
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

/** "3 a 10 fotos", "5 fotos" o "1 foto". */
export function photoRange({ min, max }: GalleryLayout): string {
  if (max === 1) return '1 foto';
  return min === max ? `${max} fotos` : `${min} a ${max} fotos`;
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
