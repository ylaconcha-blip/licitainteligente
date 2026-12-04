import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import {
  ETIQUETAS_ESTADO,
  EstadoGuardada,
  Guardada,
  Urgencia,
  diasHasta,
  urgencia,
} from '../../domain/guardada';
import { APP_CONFIG } from '../../core/config/app-config';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { GuardadasStore } from '../../state/guardadas.store';

@Component({
  selector: 'app-guardadas-page',
  imports: [DatePipe, ClpPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './guardadas-page.html',
})
export class GuardadasPage implements OnInit {
  protected readonly store = inject(GuardadasStore);
  protected readonly conServidor = inject(APP_CONFIG).conServidor;
  protected readonly estados = Object.entries(ETIQUETAS_ESTADO) as [EstadoGuardada, string][];

  ngOnInit(): void {
    this.store.refrescarHora();
    void this.store.sincronizar();
  }

  protected urgencia(g: Guardada): Urgencia {
    return urgencia(g, this.store.ahora());
  }

  protected plazo(fecha: string): string {
    const d = diasHasta(fecha, this.store.ahora());
    if (d === null) return '';
    if (d < 0) return 'cerrada';
    const horas = Math.round(d * 24);
    return horas < 24 ? `en ${horas} h` : `en ${Math.floor(d)} días`;
  }

  protected claseTag(u: Urgencia): string {
    return (
      { urgente: 'tag-risk', pronto: 'tag-alert', normal: 'tag-ok' }[u as string] ?? 'tag-gray'
    );
  }

  protected cambiarEstado(id: string, evento: Event): void {
    this.store.cambiarEstado(id, (evento.target as HTMLSelectElement).value as EstadoGuardada);
  }

  protected cambiarNota(id: string, evento: Event): void {
    this.store.cambiarNota(id, (evento.target as HTMLTextAreaElement).value);
  }

  protected cambiarFiltro(evento: Event): void {
    this.store.filtro.set((evento.target as HTMLSelectElement).value as 'pendientes' | 'todas');
  }
}
