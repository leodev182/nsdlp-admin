import { Injectable } from '@angular/core';
import { PbService, AdminRecord } from './pb.service';

// Decisión 0002: el alta y la baja de administradores las hace solo el superusuario
// desde el panel de PocketBase. Aquí solo se listan.
@Injectable({ providedIn: 'root' })
export class AdminsService {
  constructor(private pb: PbService) {}

  async getAll(): Promise<AdminRecord[]> {
    return this.pb.pb.collection('admins').getFullList<AdminRecord>({ sort: 'created' });
  }
}
