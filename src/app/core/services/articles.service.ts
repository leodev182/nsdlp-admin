import { Injectable } from '@angular/core';
import { RecordModel } from 'pocketbase';
import { PbService } from './pb.service';

/** Páginas de texto con fotos; los registros los crea una migración del backend. */
export const ARTICLES = [
  { slug: 'historia', label: 'Historia', icon: '📖' },
  { slug: 'mision-y-valores', label: 'Misión y valores', icon: '🕊️' },
  { slug: 'parroco', label: 'Párroco', icon: '⛪' },
  { slug: 'equipo-pastoral', label: 'Equipo pastoral', icon: '👥' },
] as const;

/** Secciones de la página Sacramentos: su nombre es fijo, no se edita. */
export const SACRAMENTS = [
  { slug: 'bautismo', label: 'Bautismo' },
  { slug: 'confirmacion', label: 'Confirmación' },
  { slug: 'matrimonio', label: 'Matrimonio' },
  { slug: 'penitencia', label: 'Penitencia' },
] as const;

// Los mismos límites que el servidor (backend/pb_hooks/lib/article.js).
export const MAX_PHOTOS = 3;
export const MAX_TITLE = 80;

export interface ArticlePhoto {
  image: string;
  caption: string;
  width: number;
  height: number;
}

export interface ArticleData {
  title: string;
  /** HTML del editor de texto. */
  text: string;
  photos: ArticlePhoto[];
}

export type Article = RecordModel & ArticleData & { slug: string; enabled: boolean };

@Injectable({ providedIn: 'root' })
export class ArticlesService {
  constructor(private pb: PbService) {}

  async get(slug: string): Promise<Article> {
    return this.pb.pb.collection('articles').getFirstListItem<Article>(this.pb.pb.filter('slug = {:slug}', { slug }), { requestKey: null });
  }

  async update(id: string, data: Partial<ArticleData> & { enabled?: boolean }): Promise<Article> {
    return this.pb.pb.collection('articles').update<Article>(id, data);
  }
}
