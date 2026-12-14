import { MAX_SUBTITLE_WORDS, MAX_TITLE_WORDS, countWords, galleryLayout } from '../../core/gallery-types';
import { SectionType } from '../../core/services/sections.service';
import { toHref } from '../../shared/links';

/** Una tarjeta, o una foto de galería/carrusel (que solo usa `image` y `alt`). */
export interface SectionItem {
  /** Solo para la pantalla: identifica la fila al reordenar. No se guarda. */
  key: number;
  image: string;
  alt: string;
  /** Medidas de la foto original; solo en Galería (0 si no se conocen). */
  width: number;
  height: number;
  title: string;
  text: string;
  button_label: string;
  button_href: string;
}

export interface SectionForm {
  title: string;
  /** Solo en Galería. */
  subtitle: string;
  /** HTML del editor de texto. */
  text: string;
  image: string;
  alt: string;
  image_side: 'left' | 'right';
  button_label: string;
  button_href: string;
  items: SectionItem[];
}

export type SectionKind = 'texto' | 'texto_imagen' | 'tarjetas' | 'fotos' | 'galeria';

export function kindOf(type: SectionType): SectionKind {
  if (type === 'tarjetas_verticales' || type === 'tarjetas_horizontales') return 'tarjetas';
  if (galleryLayout(type)) return 'galeria';
  if (type === 'galeria' || type === 'carrusel') return 'fotos';
  return type as SectionKind;
}

let nextKey = 1;
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const num = (value: unknown): number => (typeof value === 'number' ? value : 0);

export function newItem(data: Record<string, unknown> = {}): SectionItem {
  return {
    key: nextKey++,
    image: str(data['image']),
    alt: str(data['alt']),
    width: num(data['width']),
    height: num(data['height']),
    title: str(data['title']),
    text: str(data['text']),
    button_label: str(data['button_label']),
    button_href: str(data['button_href']),
  };
}

/** De lo guardado al formulario; tolera contenido vacío o incompleto. */
export function toForm(content: Record<string, unknown> | null | undefined): SectionForm {
  const c = content ?? {};
  const items = Array.isArray(c['items']) ? c['items'] : [];
  return {
    title: str(c['title']),
    subtitle: str(c['subtitle']),
    text: str(c['text']),
    image: str(c['image']),
    alt: str(c['alt']),
    image_side: c['image_side'] === 'left' ? 'left' : 'right',
    button_label: str(c['button_label']),
    button_href: str(c['button_href']),
    items: items.map(i => newItem(i ?? {})),
  };
}

/** Del formulario a lo que se guarda: solo los campos que usa cada tipo. */
export function toContent(form: SectionForm, kind: SectionKind): Record<string, unknown> {
  const title = form.title.trim();
  switch (kind) {
    case 'texto':
      return { title, text: form.text };
    case 'texto_imagen':
      return {
        title,
        text: form.text,
        image: form.image,
        alt: form.alt.trim(),
        image_side: form.image_side,
        ...button(form),
      };
    case 'tarjetas':
      return {
        title,
        items: form.items.map(i => ({ image: i.image, title: i.title.trim(), text: i.text, ...button(i) })),
      };
    case 'fotos':
      return { title, items: form.items.map(i => ({ image: i.image, alt: i.alt.trim() })) };
    case 'galeria':
      return {
        title,
        subtitle: form.subtitle.trim(),
        items: form.items.map(i => ({ image: i.image, alt: i.alt.trim(), text: i.text.trim(), width: i.width, height: i.height })),
      };
  }
}

interface WithButton {
  button_label: string;
  button_href: string;
}

function button(b: WithButton): WithButton {
  return { button_label: b.button_label.trim(), button_href: toHref(b.button_href) ?? b.button_href.trim() };
}

/** Explica qué falta, o devuelve '' si se puede guardar. */
export function problem(form: SectionForm, kind: SectionKind): string {
  if (kind === 'texto_imagen') return buttonProblem(form, 'el botón');
  if (kind === 'tarjetas') {
    for (const [i, item] of form.items.entries()) {
      const message = buttonProblem(item, `el botón de la tarjeta ${i + 1}`);
      if (message) return message;
    }
  }
  return '';
}

/** Qué falta en una sección de Galería, o ''. Oculta puede quedar a medias; visible, no. */
export function galleryProblem(form: SectionForm, type: SectionType, visible: boolean): string {
  const layout = galleryLayout(type);
  if (!layout) return '';
  if (countWords(form.title) > MAX_TITLE_WORDS) return `El título puede tener hasta ${MAX_TITLE_WORDS} palabras.`;
  if (countWords(form.subtitle) > MAX_SUBTITLE_WORDS) return `El subtítulo puede tener hasta ${MAX_SUBTITLE_WORDS} palabras.`;
  const maxWords = layout.textWords ?? 0;
  const long = form.items.findIndex(i => countWords(i.text) > maxWords);
  if (long >= 0) return `El texto de la foto ${long + 1} puede tener hasta ${maxWords} palabras.`;
  if (!visible) return '';
  if (!form.title.trim()) return 'Para que se vea en la web le falta el título.';
  const missing = layout.min - form.items.length;
  if (missing > 0) return `Para que se vea en la web ${missing === 1 ? 'falta 1 foto' : `faltan ${missing} fotos`}.`;
  return '';
}

function buttonProblem(b: WithButton, name: string): string {
  const label = b.button_label.trim();
  const href = toHref(b.button_href);
  if (href === null) return `No se entiende el enlace en ${name}. Escribe algo como www.iglesia.cl, un correo o un teléfono.`;
  if (label && !href) return `Falta indicar a dónde lleva ${name}.`;
  if (!label && href) return `Falta el texto que muestra ${name}.`;
  return '';
}
