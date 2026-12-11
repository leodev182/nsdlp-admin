import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HeroService, HeroData, InfoBarItem } from '../../core/services/hero.service';
import { ImageUploadComponent } from '../../shared/image-upload/image-upload.component';

/** Editor de la portada (hero): imagen, textos, botones y franja de información. */
@Component({
  selector: 'app-hero-editor',
  standalone: true,
  imports: [FormsModule, ImageUploadComponent],
  templateUrl: './hero-editor.component.html',
  styleUrl: './hero-editor.component.scss',
})
export class HeroEditorComponent implements OnInit {
  loading = signal(true);
  saving = signal(false);
  saved = signal(false);
  error = signal('');

  private id = '';
  form: HeroData = {
    image_public_id: '',
    image_alt: '',
    location_tag: '',
    title: '',
    subtitle: '',
    cta_primary_label: '',
    cta_primary_href: '',
    cta_secondary_label: '',
    cta_secondary_href: '',
    info_bar: [],
  };

  constructor(private heroService: HeroService) {}

  async ngOnInit() {
    try {
      const hero = await this.heroService.get();
      this.id = hero.id;
      this.form = {
        image_public_id: hero.image_public_id ?? '',
        image_alt: hero.image_alt ?? '',
        location_tag: hero.location_tag ?? '',
        title: hero.title ?? '',
        subtitle: hero.subtitle ?? '',
        cta_primary_label: hero.cta_primary_label ?? '',
        cta_primary_href: hero.cta_primary_href ?? '',
        cta_secondary_label: hero.cta_secondary_label ?? '',
        cta_secondary_href: hero.cta_secondary_href ?? '',
        info_bar: (hero.info_bar ?? []).map(i => ({ ...i })),
      };
    } catch {
      this.error.set('No se pudo cargar la portada.');
    } finally {
      this.loading.set(false);
    }
  }

  get infoBar(): InfoBarItem[] {
    return this.form.info_bar ?? [];
  }

  onImage(publicId: string) {
    this.form.image_public_id = publicId;
  }

  addInfo() {
    this.form.info_bar = [...this.infoBar, { label: '', value: '' }];
  }

  removeInfo(index: number) {
    this.form.info_bar = this.infoBar.filter((_, i) => i !== index);
  }

  moveInfo(index: number, delta: -1 | 1) {
    const list = [...this.infoBar];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    this.form.info_bar = list;
  }

  async save() {
    if (!this.id || !this.form.title.trim()) {
      this.error.set('El título es obligatorio.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    try {
      const data: HeroData = {
        ...this.form,
        info_bar: this.infoBar.filter(i => i.label.trim() || i.value.trim()),
      };
      await this.heroService.update(this.id, data);
      this.form.info_bar = data.info_bar;
      this.saved.set(true);
      setTimeout(() => this.saved.set(false), 2500);
    } catch {
      this.error.set('Error al guardar. Intenta de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }
}
