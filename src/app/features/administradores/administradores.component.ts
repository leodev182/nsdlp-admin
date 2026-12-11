import { Component, OnInit, signal } from '@angular/core';
import { AdminsService } from '../../core/services/admins.service';
import { AdminRecord, PbService } from '../../core/services/pb.service';

@Component({
  selector: 'app-administradores',
  standalone: true,
  templateUrl: './administradores.component.html',
  styleUrl: './administradores.component.scss',
})
export class AdministradoresComponent implements OnInit {
  admins = signal<AdminRecord[]>([]);
  loading = signal(true);

  constructor(
    private adminsService: AdminsService,
    public pb: PbService,
  ) {}

  async ngOnInit() {
    try {
      this.admins.set(await this.adminsService.getAll());
    } finally {
      this.loading.set(false);
    }
  }

  isSelf(admin: AdminRecord): boolean {
    return admin.id === this.pb.currentAdmin?.id;
  }
}
