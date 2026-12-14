import { Component, computed, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ClientResponseError } from 'pocketbase';
import { GALLERY_GROUPS, GALLERY_TYPES, GalleryLayout, photoRange } from '../../core/gallery-types';
import {
  SECTION_TYPES,
  SectionType,
  SectionsService,
  sectionTypeLabel,
} from '../../core/services/sections.service';

/** Crear sección: primero el tipo, después el puesto. */
@Component({
  selector: 'app-section-create',
  standalone: true,
  templateUrl: './section-create.component.html',
  styleUrl: './section-create.component.scss',
})
export class SectionCreateComponent {
  /** Desde la ruta: crea en la página Galería en vez de la portada. */
  readonly gallery = input(false);
  /** La portada tiene un solo grupo, sin nombre. */
  readonly groups = computed<{ name: string; types: readonly { value: SectionType; label: string; hint: string }[] }[]>(() =>
    this.gallery()
      ? GALLERY_GROUPS.map(name => ({ name, types: GALLERY_TYPES.filter(t => t.group === name) }))
      : [{ name: '', types: SECTION_TYPES }],
  );
  private readonly siblings = computed(() =>
    this.gallery() ? this.sectionsService.gallerySections() : this.sectionsService.homeSections(),
  );

  type = signal<SectionType | null>(null);
  /** Puesto elegido a mano; si no se elige, va al final. */
  private chosen = signal<number | null>(null);
  saving = signal(false);
  error = signal('');

  readonly last = computed(() => this.siblings().length + 1);
  readonly position = computed(() => Math.min(this.chosen() ?? this.last(), this.last()));
  readonly positions = computed(() => {
    const taken = this.siblings().map(s => ({
      value: s.order,
      label: `${s.order} — hoy: ${sectionTypeLabel(s)}`,
    }));
    return [...taken, { value: this.last(), label: `${this.last()} — al final` }];
  });

  constructor(
    private sectionsService: SectionsService,
    private router: Router,
  ) {}

  /** "3 a 10 fotos de 1600 × 900", solo en Galería. */
  specs(type: unknown): string {
    const layout = type as GalleryLayout;
    if (!this.gallery()) return '';
    return photoRange(layout) + (layout.height ? ` de ${layout.width} × ${layout.height}` : ', sin recorte');
  }

  choosePosition(value: string) {
    this.chosen.set(Number(value));
  }

  async create() {
    const type = this.type();
    if (!type) return;
    this.saving.set(true);
    this.error.set('');
    try {
      const created = await this.sectionsService.create(type, this.position());
      await this.router.navigate(['/admin/sections', created.id]);
    } catch (e) {
      this.error.set(
        e instanceof ClientResponseError && e.status === 0
          ? 'No se pudo conectar con el servidor. Intenta de nuevo.'
          : 'No se pudo crear la sección. Recarga la página e intenta de nuevo.',
      );
    } finally {
      this.saving.set(false);
    }
  }
}
