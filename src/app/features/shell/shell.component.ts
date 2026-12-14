import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { ClientResponseError } from 'pocketbase';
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
  galleryOpen = signal(false);

  readonly sectionName = sectionName;
  readonly sectionTypeLabel = sectionTypeLabel;

  readonly navLinks = [
    { label: 'Administradores', icon: '👤', route: '/admin/administradores' },
  ];

  constructor(
    public pb: PbService,
    public sectionsService: SectionsService,
    private router: Router,
    private unsaved: UnsavedService,
  ) {}

  async ngOnInit() {
    try {
      await this.sectionsService.load();
      // Al entrar directo a algo de la Galería, su menú aparece abierto.
      const url = this.router.url;
      this.galleryOpen.set(url.includes('/galeria/') || this.sectionsService.gallerySections().some(s => url.includes(s.id)));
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
