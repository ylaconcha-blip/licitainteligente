import { TestBed } from '@angular/core/testing';
import { SettingsStore } from './settings.store';

describe('SettingsStore', () => {
  it('borra la clave de Anthropic que versiones anteriores guardaban en el navegador', () => {
    localStorage.setItem('li2.anthropicKey', 'sk-ant-vieja');
    localStorage.setItem('li2.ticketMp', 'TICKET');
    const settings = TestBed.inject(SettingsStore);
    expect(localStorage.getItem('li2.anthropicKey')).toBeNull();
    expect(settings.ticketMp()).toBe('TICKET');
  });

  it('fuera de GitHub Pages usa el mismo origen, sin importar el puerto', () => {
    localStorage.removeItem('li2.servidorLocal');
    expect(TestBed.inject(SettingsStore).servidorLocal()).toBe('');
  });
});
