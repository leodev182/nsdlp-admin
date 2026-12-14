import { Injectable, computed, signal } from '@angular/core';
import { PbService } from './pb.service';
import { RecordModel } from 'pocketbase';
import { GalleryType, galleryLayout } from '../gallery-types';

export type SectionType =
  | 'texto'
  | 'texto_imagen'
  | 'tarjetas_verticales'
  | 'tarjetas_horizontales'
  | 'galeria'
  | 'carrusel'
  | GalleryType;

/** Tipos de la portada (debe coincidir con el campo `type` de la colección `sections`). */
export const SECTION_TYPES: readonly { value: SectionType; label: string; hint: string }[] = [
  { value: 'texto', label: 'Texto', hint: 'Título y párrafos' },
  { value: 'texto_imagen', label: 'Texto + imagen', hint: 'Texto con una imagen al lado' },
  { value: 'tarjetas_verticales', label: 'Tarjetas verticales', hint: 'Imagen arriba y texto abajo, en columnas' },
  { value: 'tarjetas_horizontales', label: 'Tarjetas horizontales', hint: 'Imagen al lado del texto, una bajo otra' },
  { value: 'galeria', label: 'Galería', hint: 'Cuadrícula de fotos' },
  { value: 'carrusel', label: 'Carrusel', hint: 'Fotos que se deslizan de a una' },
];

export interface Section extends RecordModel {
  type: SectionType;
  enabled: boolean;
  /** Puesto en la página: 1..N, único y sin huecos (lo mantiene el servidor). */
  order: number;
  content: Record<string, unknown>;
}

/** Las secciones no tienen nombre propio: se llaman según su puesto. */
export function sectionName(section: Section): string {
  return `Sección ${section.order}`;
}

export function sectionTypeLabel(section: Section): string {
  return (SECTION_TYPES.find(t => t.value === section.type) ?? galleryLayout(section.type))?.label ?? section.type;
}

/** El tipo define la página: Galería o portada. */
export function inGallery(section: Section): boolean {
  return !!galleryLayout(section.type);
}

@Injectable({ providedIn: 'root' })
export class SectionsService {
  private readonly _sections = signal<Section[]>([]);
  /** Lista ordenada por puesto, compartida por el menú y los editores. */
  readonly sections = this._sections.asReadonly();
  /** Cada página numera sus secciones por separado. */
  readonly homeSections = computed(() => this._sections().filter(s => !inGallery(s)));
  readonly gallerySections = computed(() => this._sections().filter(inGallery));

  constructor(private pb: PbService) {}

  async load(): Promise<void> {
    this._sections.set(
      await this.pb.pb.collection('sections').getFullList<Section>({ sort: 'order', requestKey: null }),
    );
  }

  /** Crea la sección en `position`; si está ocupado, el servidor corre las siguientes. */
  async create(type: SectionType, position: number): Promise<Section> {
    const created = await this.pb.pb.send<Section>('/api/nsdlp/sections', {
      method: 'POST',
      body: { type, position },
    });
    await this.load();
    return created;
  }

  async move(id: string, position: number): Promise<void> {
    await this.pb.pb.send(`/api/nsdlp/sections/${id}/move`, { method: 'POST', body: { position } });
    await this.load();
  }

  async remove(id: string): Promise<void> {
    await this.pb.pb.send(`/api/nsdlp/sections/${id}`, { method: 'DELETE' });
    await this.load();
  }

  async toggle(id: string, enabled: boolean): Promise<void> {
    this.replace(await this.pb.pb.collection('sections').update<Section>(id, { enabled }));
  }

  /** Guarda el contenido y, con `show`, además la muestra en la web. */
  async updateContent(id: string, content: Record<string, unknown>, show = false): Promise<void> {
    this.replace(await this.pb.pb.collection('sections').update<Section>(id, show ? { content, enabled: true } : { content }));
  }

  private replace(section: Section) {
    this._sections.update(list => list.map(s => (s.id === section.id ? section : s)));
  }
}
