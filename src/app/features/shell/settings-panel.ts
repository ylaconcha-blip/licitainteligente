import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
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
  protected readonly formTicket = new FormGroup({
    ticket: new FormControl('', { nonNullable: true }),
  });
  protected readonly formKey = new FormGroup({ key: new FormControl('', { nonNullable: true }) });
  protected readonly editandoTicket = signal(false);
  protected readonly editandoKey = signal(false);

  protected guardarTicket(): void {
    const ticket = this.formTicket.controls.ticket;
    if (!ticket.value.trim()) return;
    this.settings.setTicketMp(ticket.value);
    ticket.reset();
    this.editandoTicket.set(false);
  }

  protected guardarKey(): void {
    const key = this.formKey.controls.key;
    if (!key.value.trim()) return;
    this.settings.setAnthropicKey(key.value);
    key.reset();
    this.editandoKey.set(false);
  }
}
