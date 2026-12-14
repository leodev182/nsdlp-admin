import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MAX_SUBTITLE_WORDS, MAX_TITLE_WORDS, countWords, galleryLayout, photoRange, photoSize } from '../../core/gallery-types';
import { UploadedImage } from '../../core/services/media.service';
import { SectionsService, inGallery, sectionName, sectionTypeLabel } from '../../core/services/sections.service';
import { UnsavedService } from '../../core/services/unsaved.service';
import { ImageUploadComponent } from '../../shared/image-upload/image-upload.component';
import { RichTextComponent } from '../../shared/rich-text/rich-text.component';
import { SectionForm, SectionItem, galleryProblem, kindOf, newItem, problem, toContent, toForm } from './section-content';

@Component({
  selector: 'app-section-editor',
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet, ImageUploadComponent, RichTextComponent],
  templateUrl: './section-editor.component.html',
  styleUrl: './section-editor.component.scss',
})
export class SectionEditorComponent {
  /** Id de la sección, desde la ruta. */
  readonly id = input.required<string>();

  readonly section = computed(() => this.sectionsService.sections().find(s => s.id === this.id()) ?? null);
  readonly positions = computed(() => {
    const current = this.section();
    const { gallerySections, homeSections } = this.sectionsService;
    return (current && inGallery(current) ? gallerySections() : homeSections()).map(s => s.order);
  });
  readonly kind = computed(() => kindOf(this.section()?.type ?? 'texto'));
  /** Reglas del tipo de galería; null en las secciones de la portada. */
  readonly layout = computed(() => galleryLayout(this.section()?.type));
  readonly room = computed(() => Math.max(0, (this.layout()?.max ?? Infinity) - this.form().items.length));
  readonly maxTitleWords = MAX_TITLE_WORDS;
  readonly maxSubtitleWords = MAX_SUBTITLE_WORDS;
  readonly countWords = countWords;
  readonly photoRange = photoRange;
  readonly sectionName = sectionName;
  readonly sectionTypeLabel = sectionTypeLabel;

  readonly form = signal<SectionForm>(toForm(null));
  /** Lo último guardado, para saber si hay cambios pendientes. */
  private readonly savedJson = signal('');
  readonly dirty = computed(
    () => !!this.section() && JSON.stringify(toContent(this.form(), this.kind())) !== this.savedJson(),
  );

  saving = signal(false);
  saved = signal(false);
  confirmingDelete = signal(false);
  error = signal('');

  constructor(
    private sectionsService: SectionsService,
    private router: Router,
  ) {
    const unsaved = inject(UnsavedService);
    unsaved.watch(() => this.dirty());
    inject(DestroyRef).onDestroy(() => unsaved.clear());

    // Rellena el formulario al abrir otra sección, sin pisar lo escrito cuando solo cambia el puesto.
    const openId = computed(() => this.section()?.id);
    effect(() => {
      openId();
      untracked(() => {
        const form = toForm(this.section()?.content);
        this.form.set(form);
        this.savedJson.set(JSON.stringify(toContent(form, this.kind())));
        this.error.set('');
        this.saved.set(false);
        this.confirmingDelete.set(false);
      });
    });
  }

  patch(changes: Partial<SectionForm>) {
    this.form.update(f => ({ ...f, ...changes }));
    this.saved.set(false);
  }

  patchItem(key: number, changes: Partial<SectionItem>) {
    this.patch({ items: this.form().items.map(i => (i.key === key ? { ...i, ...changes } : i)) });
  }

  /** El botón es igual en la sección y en cada tarjeta: las tarjetas tienen `key`. */
  readonly patchButton = (target: SectionForm | SectionItem, changes: { button_label?: string; button_href?: string }) =>
    'key' in target ? this.patchItem(target.key, changes) : this.patch(changes);

  addItem(data: Partial<SectionItem> = {}) {
    this.patch({ items: [...this.form().items, newItem(data)] });
  }

  photoItem(image: UploadedImage): Partial<SectionItem> {
    return { image: image.publicId, width: image.width, height: image.height };
  }

  /** Proporción del recorte en la web ("4:3"); '' si se muestra completa. */
  ratio(index: number): string {
    const layout = this.layout();
    if (!layout?.height) return '';
    const { width, height } = photoSize(layout, index);
    return `${width}:${height}`;
  }

  /** Forma del recuadro de la foto: la del recorte, o la propia si no se recorta. */
  previewRatio(item: SectionItem, index: number): string | null {
    if (!this.layout()) return null;
    return this.ratio(index).replace(':', ' / ') || (item.width && item.height ? `${item.width} / ${item.height}` : null);
  }

  /** Qué lugar ocupa la foto, cuando importa el orden. */
  photoNote(index: number): string {
    switch (this.layout()?.value) {
      case 'galeria_mosaico':
        return index === 0 ? 'Esta es la foto grande.' : '';
      case 'galeria_antes_despues':
        return index === 0 ? 'Foto del antes' : 'Foto del después';
      default:
        return '';
    }
  }

  /** La foto es tan chica que habría que agrandarla mucho para llenar su espacio. */
  tooSmall(item: SectionItem, index: number): boolean {
    const layout = this.layout();
    if (!layout || !item.width || !item.height) return false;
    const { width, height } = photoSize(layout, index);
    return Math.max(width / item.width, height / item.height) > 1.5;
  }

  moveItem(index: number, delta: -1 | 1) {
    const items = [...this.form().items];
    [items[index], items[index + delta]] = [items[index + delta], items[index]];
    this.patch({ items });
  }

  removeItem(item: SectionItem, name: string) {
    const empty = !item.image && !item.title && !item.text && !item.alt;
    if (!empty && !confirm(`¿Quitar ${name}?`)) return;
    this.patch({ items: this.form().items.filter(i => i.key !== item.key) });
  }

  async save() {
    const section = this.section();
    if (!section) return;
    const message = problem(this.form(), this.kind()) || galleryProblem(this.form(), section.type, section.enabled);
    if (message) {
      this.error.set(message);
      return;
    }
    await this.run('No se pudo guardar. Revisa tu conexión e intenta de nuevo; lo que escribiste sigue aquí.', async () => {
      const content = toContent(this.form(), this.kind());
      await this.sectionsService.updateContent(this.id(), content);
      this.savedJson.set(JSON.stringify(content));
      this.saved.set(true);
    });
  }

  async toggle(enabled: boolean) {
    const section = this.section();
    if (enabled && section && inGallery(section)) {
      // Se muestra lo que está guardado, no lo que falta guardar.
      const message = this.dirty() ? 'Guarda los cambios antes de mostrarla en la web.' : galleryProblem(this.form(), section.type, true);
      if (message) {
        this.error.set(message);
        return;
      }
    }
    await this.run('No se pudo cambiar. Intenta de nuevo.', () => this.sectionsService.toggle(this.id(), enabled));
  }

  async move(select: HTMLSelectElement) {
    await this.run('No se pudo cambiar el puesto. Intenta de nuevo.', () =>
      this.sectionsService.move(this.id(), Number(select.value)),
    );
    // Si falló, el selector vuelve al puesto real.
    select.value = String(this.section()?.order ?? '');
  }

  async remove() {
    await this.run('No se pudo eliminar. Intenta de nuevo.', async () => {
      await this.sectionsService.remove(this.id());
      await this.router.navigate(['/admin']);
    });
  }

  private async run(errorMessage: string, action: () => Promise<void>) {
    this.saving.set(true);
    this.error.set('');
    try {
      await action();
    } catch {
      this.error.set(errorMessage);
    } finally {
      this.saving.set(false);
    }
  }
}
