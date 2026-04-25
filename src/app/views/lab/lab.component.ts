import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type Subject = 'wire' | 'resistor' | 'lamp' | 'diode';

interface Point { v: number; i: number; }

@Component({
  selector: 'cq-lab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section>
    <div class="head">
      <h1>🔬 Investigation Lab</h1>
      <p>Pick a component. Slide the voltage. Watch current change — and the V–I graph draw itself.</p>
    </div>

    <div class="row">
      <div class="picker">
        <button *ngFor="let s of subjects"
                class="ghost" [class.active]="subject()===s.key"
                (click)="choose(s.key)">
          <div class="e">{{ s.emoji }}</div>
          <div>{{ s.label }}</div>
        </button>
      </div>
    </div>

    <div class="grid">
      <div class="card pane">
        <h3>Circuit</h3>
        <svg viewBox="0 0 300 180" class="fig">
          <rect x="20" y="80" width="50" height="40" rx="6" fill="#ffd23f"/>
          <text x="45" y="105" text-anchor="middle" fill="#2a1a00" font-weight="700">{{ voltage().toFixed(1) }}V</text>

          <path d="M70,100 H110" stroke="#ffe27a" stroke-width="3" [class.flowing]="current()>0"/>
          <!-- ammeter -->
          <circle cx="130" cy="100" r="14" fill="#0e1a3a" stroke="#7cf3ff"/>
          <text x="130" y="104" text-anchor="middle" fill="#7cf3ff" font-weight="700">A</text>
          <text x="130" y="72"  text-anchor="middle" fill="#7cf3ff" font-size="11">{{ current().toFixed(3) }} A</text>
          <path d="M144,100 H180" stroke="#ffe27a" stroke-width="3" [class.flowing]="current()>0"/>
          <!-- subject -->
          <g transform="translate(210,100)">
            <ng-container [ngSwitch]="subject()">
              <g *ngSwitchCase="'wire'">
                <rect x="-24" y="-6" width="48" height="12" fill="#c0c7e0"/>
                <text x="0" y="-14" text-anchor="middle" fill="#ffd23f" font-size="10">wire</text>
              </g>
              <g *ngSwitchCase="'resistor'">
                <rect x="-24" y="-8" width="48" height="16" fill="#c07a3e"/>
                <text x="0" y="-14" text-anchor="middle" fill="#ffd23f" font-size="10">10 Ω resistor</text>
              </g>
              <g *ngSwitchCase="'lamp'">
                <circle r="18" cx="0" cy="0" fill="#ffd23f" [attr.opacity]="0.2 + Math.min(1, Math.abs(current())*4)*.8"/>
                <text x="0" y="4" text-anchor="middle" font-size="16">💡</text>
              </g>
              <g *ngSwitchCase="'diode'">
                <polygon [attr.points]="voltage()>=0 ? '-12,-10 -12,10 10,0' : '12,-10 12,10 -10,0'" fill="#7cf3ff"/>
                <line [attr.x1]="voltage()>=0 ? 10 : -10" y1="-10" [attr.x2]="voltage()>=0 ? 10 : -10" y2="10" stroke="#7cf3ff" stroke-width="2"/>
                <text x="0" y="-14" text-anchor="middle" fill="#ffd23f" font-size="10">diode</text>
              </g>
            </ng-container>
          </g>
          <path d="M234,100 H270 V140 H30 V120" stroke="#ffe27a" stroke-width="3" fill="none" [class.flowing]="current()>0"/>
          <!-- voltmeter -->
          <circle cx="210" cy="35" r="14" fill="#0e1a3a" stroke="#ff7f50"/>
          <text x="210" y="39" text-anchor="middle" fill="#ff7f50" font-weight="700">V</text>
          <text x="210" y="18" text-anchor="middle" fill="#ff7f50" font-size="10">{{ voltage().toFixed(2) }} V</text>
          <path d="M200,45 V60 M220,45 V60" stroke="#ff7f50" stroke-width="2"/>
        </svg>

        <label class="slider-row">
          <span>Voltage: <b>{{ voltage().toFixed(2) }} V</b></span>
          <input type="range" [min]="minV()" max="6" step="0.1" [(ngModel)]="voltageModel">
        </label>
        <div class="actions">
          <button (click)="sweep()">⟲ Auto-sweep</button>
          <button class="ghost" (click)="clear()">Clear points</button>
        </div>
      </div>

      <div class="card pane">
        <h3>V–I Graph</h3>
        <svg viewBox="-20 -10 340 210" class="graph">
          <!-- axes -->
          <line x1="0" y1="190" x2="300" y2="190" stroke="#888"/>
          <line x1="150" y1="0" x2="150" y2="190" stroke="#888" stroke-dasharray="2 4"/>
          <line x1="0" y1="95" x2="300" y2="95" stroke="#888" stroke-dasharray="2 4"/>
          <text x="296" y="104" fill="#aeb7e2" font-size="10">V</text>
          <text x="152" y="10"  fill="#aeb7e2" font-size="10">I</text>
          <!-- ideal curve for the chosen subject -->
          <path [attr.d]="idealPath()" stroke="#7cf3ff" stroke-width="2" fill="none" opacity=".6"/>
          <!-- points -->
          <circle *ngFor="let p of points()"
                  [attr.cx]="px(p.v)" [attr.cy]="py(p.i)" r="3" fill="#ffd23f"/>
          <!-- live point -->
          <circle [attr.cx]="px(voltage())" [attr.cy]="py(current())" r="5" fill="#ff7f50"/>
        </svg>
        <div class="coach" [innerHTML]="explain()"></div>
      </div>
    </div>
  </section>
  `,
  styles: [`
    .head h1 { margin:.2rem 0; } .head p { color: var(--ink-dim); }
    .row { margin:.6rem 0; }
    .picker { display:flex; gap:.4rem; flex-wrap: wrap; }
    .picker button { display:flex; flex-direction:column; align-items:center; padding:.5rem .8rem; min-width:100px; }
    .picker button.active { outline:2px solid var(--accent); background: rgba(255,210,63,.15); color: var(--accent); }
    .picker .e { font-size:1.3rem; }
    .grid { display:grid; grid-template-columns: 1fr 1fr; gap:.8rem; }
    @media (max-width:900px){ .grid { grid-template-columns: 1fr; } }
    .pane { padding:1rem 1.1rem; }
    .fig, .graph { width:100%; background: #141c46; border-radius:12px; }
    .slider-row { display:flex; flex-direction:column; gap:.25rem; margin:.5rem 0 .3rem; }
    .actions { display:flex; gap:.4rem; }
  `],
})
export class LabComponent {
  subjects = [
    { key: 'wire'     as Subject, emoji: '➖', label: 'Wire (metallic)' },
    { key: 'resistor' as Subject, emoji: '📏', label: 'Resistor (fixed)' },
    { key: 'lamp'     as Subject, emoji: '💡', label: 'Filament lamp' },
    { key: 'diode'    as Subject, emoji: '▶️', label: 'Diode' },
  ];

  Math = Math;

  subject = signal<Subject>('resistor');
  voltage = signal<number>(0);
  get voltageModel(): number { return this.voltage(); }
  set voltageModel(v: number) { this.voltage.set(+v); this.recordPoint(); }
  points = signal<Point[]>([]);

  minV = computed(() => this.subject() === 'diode' ? -2 : -6);

  current = computed(() => this.compute(this.voltage()));

  choose(s: Subject): void { this.subject.set(s); this.voltage.set(0); this.clear(); }

  /** Models for each subject (educational shapes). */
  compute(v: number): number {
    switch (this.subject()) {
      case 'wire':     return v / 2;            // 2 Ω, straight-line
      case 'resistor': return v / 10;           // 10 Ω, straight line
      case 'lamp': {
        // non-ohmic S-curve: current grows sub-linearly (filament heats up, R rises)
        return Math.sign(v) * 0.35 * Math.sqrt(Math.abs(v));
      }
      case 'diode':
        // off for v < 0.6, then steep rise
        return v > 0.6 ? 0.5 * (v - 0.6) : (v < -10 ? -1 : 0);
    }
  }

  recordPoint(): void {
    const v = +this.voltage().toFixed(2);
    const i = +this.current().toFixed(3);
    this.points.update(list => {
      if (list.some(p => Math.abs(p.v - v) < 0.05)) return list;
      return [...list.slice(-80), { v, i }];
    });
  }

  clear(): void { this.points.set([]); }

  sweep(): void {
    this.clear();
    const lo = this.minV(); const hi = 6;
    let t = lo;
    const id = setInterval(() => {
      this.voltage.set(+t.toFixed(2));
      this.recordPoint();
      t += 0.3;
      if (t > hi) clearInterval(id);
    }, 50);
  }

  // Graph scaling: x = V (minV..6), y = I (-0.8..0.8)
  px(v: number): number {
    const lo = this.minV(); const hi = 6;
    return ((v - lo) / (hi - lo)) * 300;
  }
  py(i: number): number {
    const lo = -0.8, hi = 0.8;
    const y = ((hi - i) / (hi - lo)) * 180;
    return y + 5;
  }

  idealPath(): string {
    const lo = this.minV(); const hi = 6;
    let d = '';
    for (let v = lo; v <= hi; v += 0.1) {
      const x = this.px(v); const y = this.py(this.compute(v));
      d += (d ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }
    return d;
  }

  explain(): string {
    switch (this.subject()) {
      case 'wire':     return '<b>Straight line through 0</b>. Doubling voltage doubles current — this is ohmic behaviour.';
      case 'resistor': return '<b>Straight line through 0</b>. For a fixed resistor at constant temperature, <em>V is proportional to I</em> (Ohm’s law).';
      case 'lamp':     return '<b>S-shaped curve</b>. As the lamp heats up, resistance grows and the line bends — non-ohmic.';
      case 'diode':    return '<b>One-sided curve</b>. Current barely flows until about 0.6 V forward, then rises steeply. In reverse, current is ~0.';
    }
  }
}
