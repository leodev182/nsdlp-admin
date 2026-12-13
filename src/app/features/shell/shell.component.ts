import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { PbService } from '../../core/services/pb.service';
import { SectionsService, Section, sectionName, sectionTypeLabel } from '../../core/services/sections.service';
import { UnsavedService } from '../../core/services/unsaved.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnInit {
  loading = signal(true);
  sidebarOpen = signal(false);

  readonly sectionName = sectionName;
  readonly sectionTypeLabel = sectionTypeLabel;

  readonly navLinks = [
    { label: 'Portada (Hero)', icon: '🖼️', route: '/admin/portada' },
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
    } finally {
      this.loading.set(false);
    }
  }

  async toggleSection(section: Section) {
    await this.sectionsService.toggle(section.id, !section.enabled);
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
