import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { SettingsStore } from '../../core/settings.store';

/** Credenciales: ticket de Mercado Público y API key de Anthropic. */
@Component({
  selector: 'app-settings-panel',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-panel.html',
})
export class SettingsPanel {
  protected readonly settings = inject(SettingsStore);
  protected readonly ticket = new FormControl('', { nonNullable: true });
  protected readonly key = new FormControl('', { nonNullable: true });
  protected readonly editandoTicket = signal(false);
  protected readonly editandoKey = signal(false);

  protected guardarTicket(): void {
    if (!this.ticket.value.trim()) return;
    this.settings.setTicketMp(this.ticket.value);
    this.ticket.reset();
    this.editandoTicket.set(false);
  }

  protected guardarKey(): void {
    if (!this.key.value.trim()) return;
    this.settings.setAnthropicKey(this.key.value);
    this.key.reset();
    this.editandoKey.set(false);
  }
}
