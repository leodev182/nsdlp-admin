import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ARTICLES, Article, ArticleData, ArticlePhoto, ArticlesService, MAX_PHOTOS, MAX_TITLE, SACRAMENTS } from '../../core/services/articles.service';
import { UploadedImage } from '../../core/services/media.service';
import { UnsavedService } from '../../core/services/unsaved.service';
import { ImageUploadComponent } from '../../shared/image-upload/image-upload.component';
import { RichTextComponent } from '../../shared/rich-text/rich-text.component';

const EMPTY: ArticleData = { title: '', text: '', photos: [] };

/** Editor de una página de texto con fotos (Historia, Misión y valores). */
@Component({
  selector: 'app-article-editor',
  standalone: true,
  imports: [FormsModule, ImageUploadComponent, RichTextComponent],
  templateUrl: './article-editor.component.html',
  // Mismo aspecto que el editor de secciones.
  styleUrl: '../sections/section-editor.component.scss',
})
export class ArticleEditorComponent {
  /** Página que se edita, desde la ruta. */
  readonly slug = input.required<string>();
  readonly name = computed(() => [...ARTICLES, ...SACRAMENTS].find(a => a.slug === this.slug())?.label ?? 'Página');
  /** Los sacramentos llevan siempre su nombre como título. */
  readonly fixedTitle = computed(() => SACRAMENTS.some(a => a.slug === this.slug()));
  readonly maxPhotos = MAX_PHOTOS;
  readonly maxTitle = MAX_TITLE;

  readonly article = signal<Article | null>(null);
  readonly form = signal<ArticleData>(EMPTY);
  readonly room = computed(() => MAX_PHOTOS - this.form().photos.length);
  /** Lo último guardado, para saber si hay cambios pendientes. */
  private readonly savedJson = signal('');
  readonly dirty = computed(() => !!this.article() && JSON.stringify(this.form()) !== this.savedJson());

  saving = signal(false);
  saved = signal(false);
  error = signal('');
  loadFailed = signal(false);

  constructor(private articles: ArticlesService) {
    const unsaved = inject(UnsavedService);
    unsaved.watch(() => this.dirty());
    inject(DestroyRef).onDestroy(() => unsaved.clear());

    effect(() => {
      const slug = this.slug();
      untracked(() => this.load(slug));
    });
  }

  private async load(slug: string) {
    this.article.set(null);
    this.loadFailed.set(false);
    this.saved.set(false);
    this.error.set('');
    try {
      const article = await this.articles.get(slug);
      // Mientras cargaba se pudo abrir la otra página.
      if (slug === this.slug()) this.show(article);
    } catch {
      if (slug === this.slug()) this.loadFailed.set(true);
    }
  }

  private show(article: Article) {
    const { title, text, photos } = article;
    const form = { title, text, photos: photos ?? [] };
    this.form.set(form);
    this.savedJson.set(JSON.stringify(form));
    this.article.set(article);
  }

  patch(changes: Partial<ArticleData>) {
    this.form.update(f => ({ ...f, ...changes }));
    this.saved.set(false);
    this.error.set('');
  }

  patchPhoto(index: number, changes: Partial<ArticlePhoto>) {
    this.patch({ photos: this.form().photos.map((p, i) => (i === index ? { ...p, ...changes } : p)) });
  }

  toPhoto({ publicId, width, height }: UploadedImage) {
    return { image: publicId, width, height };
  }

  addPhoto(image: UploadedImage) {
    this.patch({ photos: [...this.form().photos, { ...this.toPhoto(image), caption: '' }] });
  }

  movePhoto(index: number, delta: -1 | 1) {
    const photos = [...this.form().photos];
    [photos[index], photos[index + delta]] = [photos[index + delta], photos[index]];
    this.patch({ photos });
  }

  removePhoto(index: number) {
    if (!confirm(`¿Quitar la foto ${index + 1}?`)) return;
    this.patch({ photos: this.form().photos.filter((_, i) => i !== index) });
  }

  /** Dónde queda la foto en la web (misma regla que web/src/lib/article.ts). */
  photoNote(index: number): string {
    const photo = this.form().photos[index];
    return index === 0 && photo.width / photo.height > 1.2 ? 'Va grande, arriba del texto.' : 'Va al lado del texto.';
  }

  private problem(visible: boolean): string {
    const { title, text } = this.form();
    if (title.trim().length > MAX_TITLE) return `El título puede tener hasta ${MAX_TITLE} letras.`;
    if (!visible) return '';
    if (!title.trim()) return 'Para que se vea en la web le falta el título.';
    if (!text.replace(/<[^>]*>|&nbsp;|\s/g, '')) return 'Para que se vea en la web le falta el texto.';
    return '';
  }

  /** Guarda; con `show`, además la muestra en la web si tiene todo lo necesario. */
  async save(show = false) {
    const article = this.article();
    if (!article) return;
    const message = this.problem(show || article.enabled);
    if (message) {
      this.error.set(message);
      return;
    }
    const form = this.form();
    const sent = JSON.stringify(form);
    await this.run('No se pudo guardar. Revisa tu conexión e intenta de nuevo; lo que escribiste sigue aquí.', async () => {
      this.article.set(await this.articles.update(article.id, show ? { ...form, enabled: true } : form));
      this.savedJson.set(sent);
      this.saved.set(true);
    });
  }

  async hide() {
    const article = this.article();
    if (!article) return;
    await this.run('No se pudo ocultar. Intenta de nuevo.', async () => {
      this.article.set(await this.articles.update(article.id, { enabled: false }));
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
