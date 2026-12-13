import { SectionType } from '../../core/services/sections.service';
import { toHref } from '../../shared/links';

/** Una tarjeta, o una foto de galería/carrusel (que solo usa `image` y `alt`). */
export interface SectionItem {
  /** Solo para la pantalla: identifica la fila al reordenar. No se guarda. */
  key: number;
  image: string;
  alt: string;
  title: string;
  text: string;
  button_label: string;
  button_href: string;
}

export interface SectionForm {
  title: string;
  /** HTML del editor de texto. */
  text: string;
  image: string;
  alt: string;
  image_side: 'left' | 'right';
  button_label: string;
  button_href: string;
  items: SectionItem[];
}

export type SectionKind = 'texto' | 'texto_imagen' | 'tarjetas' | 'fotos';

export function kindOf(type: SectionType): SectionKind {
  if (type === 'tarjetas_verticales' || type === 'tarjetas_horizontales') return 'tarjetas';
  if (type === 'galeria' || type === 'carrusel') return 'fotos';
  return type;
}

let nextKey = 1;
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

export function newItem(data: Record<string, unknown> = {}): SectionItem {
  return {
    key: nextKey++,
    image: str(data['image']),
    alt: str(data['alt']),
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

function buttonProblem(b: WithButton, name: string): string {
  const label = b.button_label.trim();
  const href = toHref(b.button_href);
  if (href === null) return `No se entiende el enlace en ${name}. Escribe algo como www.iglesia.cl, un correo o un teléfono.`;
  if (label && !href) return `Falta indicar a dónde lleva ${name}.`;
  if (!label && href) return `Falta el texto que muestra ${name}.`;
  return '';
}
