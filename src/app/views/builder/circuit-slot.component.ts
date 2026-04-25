import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CircuitComponent, ComponentResult } from '../../services/circuit-engine';

/**
 * Renders a single slot's SVG contents inside an existing <svg>. Host is a <g>,
 * so its template contents are kept in SVG namespace.
 */
@Component({
  selector: 'g[cqSlot]',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg:rect x="-40" y="-30" width="80" height="60" rx="10"
      [attr.fill]="comp.kind === 'wire' ? '#222a5c' : '#111844'"
      stroke="#ffd23f" stroke-dasharray="4 4" opacity=".95"/>
    <svg:text x="0" y="-34" text-anchor="middle" fill="#ffd23f" font-size="10">slot {{ idx + 1 }}</svg:text>

    <ng-container [ngSwitch]="comp.kind">
      <svg:text *ngSwitchCase="'wire'" x="0" y="5" text-anchor="middle" fill="#aeb7e2" font-size="11">empty</svg:text>

      <svg:g *ngSwitchCase="'bulb'">
        <svg:circle r="22" cx="0" cy="0" fill="#fff7cc" [attr.opacity]="0.25 + ((r.glow ?? 0) * 0.7)"/>
        <svg:circle r="12" cx="0" cy="0" fill="#ffd23f" [attr.opacity]="0.25 + ((r.glow ?? 0) * 0.75)"/>
        <svg:text x="0" y="4" text-anchor="middle" font-size="16">💡</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'lamp'">
        <svg:rect x="-18" y="-14" width="36" height="28" rx="4" fill="#2a3673"/>
        <svg:text x="0" y="6" text-anchor="middle" font-size="18">🪔</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'led'">
        <svg:circle r="14" cx="0" cy="0"
          [attr.fill]="(r.glow ?? 0) > 0.05 ? '#ff5a5a' : '#3a2a4a'"
          [attr.opacity]="0.5 + (r.glow ?? 0) * 0.5"/>
        <svg:text x="0" y="4" text-anchor="middle" font-size="11" [attr.fill]="comp.forward ? '#fff' : '#ffb3c2'">
          {{ comp.forward ? '▶ LED' : '◀ LED' }}
        </svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'diode'">
        <svg:polygon [attr.points]="comp.forward ? '-12,-10 -12,10 10,0' : '12,-10 12,10 -10,0'" fill="#7cf3ff"/>
        <svg:line [attr.x1]="comp.forward ? 10 : -10" y1="-10" [attr.x2]="comp.forward ? 10 : -10" y2="10" stroke="#7cf3ff" stroke-width="2"/>
      </svg:g>

      <svg:g *ngSwitchCase="'resistor'">
        <svg:rect x="-22" y="-8" width="44" height="16" fill="#c07a3e"/>
        <svg:text x="0" y="-14" text-anchor="middle" fill="#ffd27a" font-size="10">{{ comp.resistance }} Ω</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'var-resistor'">
        <svg:rect x="-22" y="-8" width="44" height="16" fill="#c07a3e"/>
        <svg:line x1="-14" y1="-16" x2="14" y2="8" stroke="#fff" stroke-width="2"/>
        <svg:text x="0" y="22" text-anchor="middle" fill="#ffd27a" font-size="10">{{ (comp.resistance ?? 0) * (comp.setting ?? 0.5) | number:'1.0-0' }} Ω</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'switch'">
        <svg:circle cx="-14" cy="0" r="3" fill="#fff"/>
        <svg:circle cx="14"  cy="0" r="3" fill="#fff"/>
        <svg:line x1="-14" y1="0" [attr.x2]="comp.closed ? 14 : 10" [attr.y2]="comp.closed ? 0 : -14" stroke="#fff" stroke-width="3"/>
        <svg:text x="0" y="22" text-anchor="middle" fill="#aeb7e2" font-size="10">{{ comp.closed ? 'closed' : 'open' }}</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'ammeter'">
        <svg:circle r="16" cx="0" cy="0" fill="#0e1a3a" stroke="#7cf3ff"/>
        <svg:text x="0" y="4" text-anchor="middle" fill="#7cf3ff" font-size="13" font-weight="700">A</svg:text>
        <svg:text x="0" y="26" text-anchor="middle" fill="#7cf3ff" font-size="10">{{ fmt(r.current) }} A</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'voltmeter'">
        <svg:circle r="16" cx="0" cy="0" fill="#0e1a3a" stroke="#ff7f50"/>
        <svg:text x="0" y="4" text-anchor="middle" fill="#ff7f50" font-size="13" font-weight="700">V</svg:text>
        <svg:text x="0" y="26" text-anchor="middle" fill="#ffb497" font-size="9">in series!</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'fuse'">
        <svg:rect x="-20" y="-8" width="40" height="16" fill="#333" stroke="#ffd23f"/>
        <svg:line *ngIf="!r.blown" x1="-18" y1="0" x2="18" y2="0" stroke="#ffd23f" stroke-width="2"/>
        <svg:text x="0" y="-14" text-anchor="middle" fill="#ffd23f" font-size="10">{{ comp.fuseRating }} A</svg:text>
        <svg:text *ngIf="r.blown" x="0" y="22" text-anchor="middle" fill="#ff6b8b" font-size="11">BLOWN</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'breaker'">
        <svg:rect x="-22" y="-12" width="44" height="24" fill="#2a3673" stroke="#ff7f50"/>
        <svg:text x="0" y="4" text-anchor="middle" fill="#ff7f50" font-size="11">CB {{ comp.fuseRating }}A</svg:text>
        <svg:text *ngIf="r.tripped" x="0" y="22" text-anchor="middle" fill="#ff6b8b" font-size="10">TRIPPED</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'ldr'">
        <svg:circle r="16" cx="0" cy="0" fill="#2a3673" stroke="#ffd23f"/>
        <svg:text x="0" y="5" text-anchor="middle" font-size="14">🌞</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'thermistor'">
        <svg:circle r="16" cx="0" cy="0" fill="#2a3673" stroke="#ff7f50"/>
        <svg:text x="0" y="5" text-anchor="middle" font-size="14">🌡️</svg:text>
      </svg:g>

      <svg:g *ngSwitchCase="'heater'">
        <svg:rect x="-22" y="-10" width="44" height="20" fill="#8a2a2a" stroke="#ff7f50"/>
        <svg:text x="0" y="5" text-anchor="middle" font-size="14">🔥</svg:text>
      </svg:g>
    </ng-container>
  `,
})
export class CircuitSlotComponent {
  @Input({ required: true }) comp!: CircuitComponent;
  @Input({ required: true }) idx!: number;
  @Input({ required: true }) r!: ComponentResult;
  fmt(v: number): string { return v < 0.01 ? v.toExponential(2) : v.toFixed(3); }
}
