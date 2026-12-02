import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Barra de progreso coloreada según el puntaje (verde ≥70, ámbar ≥50, rojo). */
@Component({
  selector: 'app-score-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="progress-bar">
    <div class="progress-fill" [style.width.%]="valor()" [style.background]="colorFinal()"></div>
  </div>`,
})
export class ScoreBar {
  readonly valor = input.required<number>();
  readonly color = input<string | null>(null);
  protected readonly colorFinal = computed(() => this.color() ?? colorScore(this.valor()));
}

export function colorScore(s: number): string {
  return s >= 70 ? '#639922' : s >= 50 ? '#BA7517' : '#E24B4A';
}

export function claseScore(s: number): 'sh' | 'sm' | 'sl' {
  return s >= 70 ? 'sh' : s >= 50 ? 'sm' : 'sl';
}
