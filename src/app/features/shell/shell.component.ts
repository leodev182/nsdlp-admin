import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { ClientResponseError } from 'pocketbase';
import { ARTICLES, SACRAMENTS, SACRAMENT_GROUPS } from '../../core/services/articles.service';
import { PbService } from '../../core/services/pb.service';
import { SectionsService, Section, sectionName, sectionTypeLabel } from '../../core/services/sections.service';
import { UnsavedService } from '../../core/services/unsaved.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterModule, NgTemplateOutlet],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnInit {
  loading = signal(true);
  sidebarOpen = signal(false);

  readonly sectionName = sectionName;
  readonly sectionTypeLabel = sectionTypeLabel;

  readonly pages;
  readonly articles = ARTICLES;
  readonly sacramentGroups = SACRAMENT_GROUPS;
  readonly sacramentsOpen = signal(false);

  readonly navLinks = [
    { label: 'Administradores', icon: '👤', route: '/admin/administradores' },
  ];

  constructor(
    public pb: PbService,
    public sectionsService: SectionsService,
    private router: Router,
    private unsaved: UnsavedService,
  ) {
    this.pages = [
      { id: 'inicio', label: 'Página principal', icon: '🏠', create: '/admin/sections/nueva', sections: sectionsService.homeSections, open: signal(true) },
      { id: 'galeria', label: 'Galería', icon: '📷', create: '/admin/galeria/nueva', sections: sectionsService.gallerySections, open: signal(false) },
    ];
  }

  async ngOnInit() {
    try {
      await this.sectionsService.load();
      // Al entrar directo a algo de la Galería, se abre su menú en vez del de la página principal.
      const url = this.router.url;
      this.sacramentsOpen.set(SACRAMENTS.some(s => url.endsWith('/pagina/' + s.slug)));
      const inGallery = url.includes('/galeria/') || this.sectionsService.gallerySections().some(s => url.includes(s.id));
      for (const page of this.pages) page.open.set((page.id === 'galeria') === inGallery);
    } finally {
      this.loading.set(false);
    }
  }

  async toggleSection(section: Section) {
    try {
      await this.sectionsService.toggle(section.id, !section.enabled);
    } catch (e) {
      // El servidor explica qué le falta a la sección (p. ej. más fotos).
      const reason = e instanceof ClientResponseError && e.status === 400 ? e.response['message'] : '';
      alert(reason || 'No se pudo cambiar. Intenta de nuevo.');
    }
  }

  logout() {
    if (!this.unsaved.confirmLeave()) return;
    this.unsaved.clear();
    this.pb.logout();
    this.router.navigate(['/login']);
  }

  navigateToSection(id: string) {
    this.router.navigate(['/admin/sections', id]);
    this.sidebarOpen.set(false);
  }
}
