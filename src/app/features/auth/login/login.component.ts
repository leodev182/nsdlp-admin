import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ClientResponseError } from 'pocketbase';
import { PbService } from '../../../core/services/pb.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  email = '';
  name = '';
  /** Ya entró, pero la cuenta no tiene nombre. */
  askName = signal(false);
  password = '';
  loading = signal(false);
  error = signal('');

  constructor(private pb: PbService, private router: Router) {
    if (this.pb.isLoggedIn()) {
      if (this.pb.needsName()) this.askName.set(true);
      else this.router.navigate(['/admin']);
    }
  }

  async submit() {
    if (!this.email || !this.password) return;
    this.loading.set(true);
    this.error.set('');
    try {
      await this.pb.login(this.email, this.password);
      if (this.pb.needsName()) this.askName.set(true);
      else this.router.navigate(['/admin']);
    } catch (err: unknown) {
      this.error.set(this.errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  async submitName() {
    if (!this.name.trim()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      await this.pb.saveName(this.name);
      this.router.navigate(['/admin']);
    } catch {
      this.error.set('No se pudo guardar tu nombre. Revisa tu conexión e intenta de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }

  /** Solo un 400 significa credenciales malas; lo demás es conexión o servidor. */
  private errorMessage(err: unknown): string {
    const status = err instanceof ClientResponseError ? err.status : -1;
    if (status === 400) return 'Correo o contraseña incorrectos.';
    if (status === 429) return 'Demasiados intentos. Espera un momento y prueba de nuevo.';
    if (status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';
    return 'El servidor no está respondiendo bien. Intenta de nuevo en unos minutos.';
  }
}
