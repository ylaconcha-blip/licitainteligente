import { TestBed } from '@angular/core/testing';
import { PartialMatchRouteSnapshot, Router, UrlTree } from '@angular/router';
import { APP_CONFIG, DEFAULT_APP_CONFIG } from './app-config';
import { soloConServidor } from './solo-con-servidor.guard';

describe('soloConServidor', () => {
  const evaluar = (conServidor: boolean) => {
    TestBed.configureTestingModule({
      providers: [{ provide: APP_CONFIG, useValue: { ...DEFAULT_APP_CONFIG, conServidor } }],
    });
    return TestBed.runInInjectionContext(() =>
      soloConServidor({}, [], {} as PartialMatchRouteSnapshot),
    );
  };

  it('deja pasar con servidor', () => {
    expect(evaluar(true)).toBe(true);
  });

  it('sin servidor lleva al Top', () => {
    const r = evaluar(false);
    expect(r).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(r as UrlTree)).toBe('/top');
  });
});
