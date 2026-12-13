import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { toHref } from '../links';

/**
 * Cuadro de texto con formato simple (negrita, cursiva, listas y enlaces).
 * Recibe y emite HTML; la web lo vuelve a limpiar antes de mostrarlo.
 */
@Component({
  selector: 'app-rich-text',
  standalone: true,
  templateUrl: './rich-text.component.html',
  styleUrl: './rich-text.component.scss',
})
export class RichTextComponent {
  readonly value = input<string>('');
  /** Nombre del campo para lectores de pantalla. */
  readonly label = input<string>('Texto');
  readonly changed = output<string>();

  readonly active = signal({ bold: false, italic: false, bullet: false, ordered: false, link: false, undo: false, redo: false });
  readonly linkOpen = signal(false);
  readonly linkError = signal('');

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly linkInput = viewChild<ElementRef<HTMLInputElement>>('linkInput');
  private editor?: Editor;
  private html = '';

  constructor() {
    afterNextRender(() => this.createEditor());
    inject(DestroyRef).onDestroy(() => this.editor?.destroy());

    // Cambios que vienen de afuera (p. ej. abrir otra sección); lo escrito aquí no se vuelve a cargar.
    effect(() => {
      const value = this.value();
      if (this.editor && value !== this.html) {
        this.html = value;
        this.editor.commands.setContent(value, { emitUpdate: false });
      }
    });

    effect(() => this.linkInput()?.nativeElement.focus());
  }

  private createEditor() {
    this.html = this.value();
    this.editor = new Editor({
      element: this.host().nativeElement,
      content: this.html,
      extensions: [
        StarterKit.configure({
          heading: false,
          blockquote: false,
          code: false,
          codeBlock: false,
          horizontalRule: false,
          strike: false,
          underline: false,
          link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
        }),
      ],
      editorProps: {
        attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': this.label() },
      },
      onUpdate: ({ editor }) => {
        this.html = editor.isEmpty ? '' : editor.getHTML();
        this.changed.emit(this.html);
      },
      onTransaction: ({ editor }) => this.refresh(editor),
    });
  }

  private refresh(editor: Editor) {
    this.active.set({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      bullet: editor.isActive('bulletList'),
      ordered: editor.isActive('orderedList'),
      link: editor.isActive('link'),
      undo: editor.can().undo(),
      redo: editor.can().redo(),
    });
  }

  bold() { this.editor?.chain().focus().toggleBold().run(); }
  italic() { this.editor?.chain().focus().toggleItalic().run(); }
  bulletList() { this.editor?.chain().focus().toggleBulletList().run(); }
  orderedList() { this.editor?.chain().focus().toggleOrderedList().run(); }
  undo() { this.editor?.chain().focus().undo().run(); }
  redo() { this.editor?.chain().focus().redo().run(); }

  currentLink(): string {
    return (this.editor?.getAttributes('link')['href'] as string | undefined) ?? '';
  }

  toggleLink() {
    this.linkError.set('');
    this.linkOpen.update(open => !open);
  }

  applyLink(raw: string) {
    const href = toHref(raw);
    if (!href) {
      this.linkError.set('Escribe una dirección, por ejemplo www.iglesia.cl');
      return;
    }
    const chain = this.editor!.chain().focus().extendMarkRange('link');
    if (this.editor!.state.selection.empty && !this.active().link) {
      // Sin texto marcado: se inserta la dirección como texto del enlace.
      chain.insertContent({ type: 'text', text: raw.trim(), marks: [{ type: 'link', attrs: { href } }] }).run();
    } else {
      chain.setLink({ href }).run();
    }
    this.linkOpen.set(false);
  }

  removeLink() {
    this.editor?.chain().focus().extendMarkRange('link').unsetLink().run();
    this.linkOpen.set(false);
  }
}
