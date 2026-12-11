import { Injectable } from '@angular/core';
import { RecordModel } from 'pocketbase';
import { PbService } from './pb.service';

export interface InfoBarItem {
  label: string;
  value: string;
}

export interface HeroData {
  image_public_id: string;
  image_alt: string;
  location_tag: string;
  title: string;
  subtitle: string;
  cta_primary_label: string;
  cta_primary_href: string;
  cta_secondary_label: string;
  cta_secondary_href: string;
  info_bar: InfoBarItem[] | null;
}

export type Hero = RecordModel & HeroData;

/** Hero de la portada: un único registro (no se crea ni se borra desde el admin). */
@Injectable({ providedIn: 'root' })
export class HeroService {
  constructor(private pb: PbService) {}

  async get(): Promise<Hero> {
    return this.pb.pb.collection('hero').getFirstListItem<Hero>('');
  }

  async update(id: string, data: Partial<HeroData>): Promise<Hero> {
    return this.pb.pb.collection('hero').update<Hero>(id, data);
  }
}
