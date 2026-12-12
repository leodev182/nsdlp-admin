import { Component, computed, effect, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SectionsService, sectionName, sectionTypeLabel } from '../../core/services/sections.service';

@Component({
  selector: 'app-section-editor',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './section-editor.component.html',
  styleUrl: './section-editor.component.scss',
})
export class SectionEditorComponent {
  /** Id de la sección, desde la ruta. */
  readonly id = input.required<string>();

  readonly section = computed(() => this.sectionsService.sections().find(s => s.id === this.id()) ?? null);
  readonly positions = computed(() => this.sectionsService.sections().map(s => s.order));
  readonly sectionName = sectionName;
  readonly sectionTypeLabel = sectionTypeLabel;

  contentJson = signal('');
  saving = signal(false);
  saved = signal(false);
  confirmingDelete = signal(false);
  error = signal('');
  jsonError = signal('');

  constructor(
    private sectionsService: SectionsService,
    private router: Router,
  ) {
    // Rellena el editor al abrir otra sección, sin pisar lo escrito cuando solo cambia el puesto.
    const openId = computed(() => this.section()?.id);
    effect(() => {
      openId();
      untracked(() => {
        this.contentJson.set(JSON.stringify(this.section()?.content ?? {}, null, 2));
        this.jsonError.set('');
        this.error.set('');
        this.saved.set(false);
        this.confirmingDelete.set(false);
      });
    });
  }

  validateJson(value: string) {
    try {
      JSON.parse(value);
      this.jsonError.set('');
    } catch {
      this.jsonError.set('JSON inválido');
    }
  }

  async save() {
    if (this.jsonError()) return;
    await this.run('Error al guardar. Intenta de nuevo.', async () => {
      await this.sectionsService.updateContent(this.id(), JSON.parse(this.contentJson()));
      this.saved.set(true);
      setTimeout(() => this.saved.set(false), 2500);
    });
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
