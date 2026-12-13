import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SectionsService, sectionName, sectionTypeLabel } from '../../core/services/sections.service';
import { UnsavedService } from '../../core/services/unsaved.service';
import { ImageUploadComponent } from '../../shared/image-upload/image-upload.component';
import { RichTextComponent } from '../../shared/rich-text/rich-text.component';
import { SectionForm, SectionItem, kindOf, newItem, problem, toContent, toForm } from './section-content';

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
  readonly positions = computed(() => this.sectionsService.sections().map(s => s.order));
  readonly kind = computed(() => kindOf(this.section()?.type ?? 'texto'));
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
    const message = problem(this.form(), this.kind());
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
