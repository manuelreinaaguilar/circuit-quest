import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Concept {
  id: string;
  emoji: string;
  title: string;
  simple: string;
  sciLabel: string;   // gentle intro of scientific term
  sciFull: string;    // formal explanation
  misconception?: string;
  /** which animation to show */
  anim: 'flow' | 'electrons' | 'energy' | 'heat' | 'acdc' | 'parallel' | 'series' | 'resistance';
}

const CONCEPTS: Concept[] = [
  {
    id: 'flow', emoji: '🌊', anim: 'flow',
    title: 'Current is the flow of charge',
    simple: 'Think of a water slide. Water rushing past = current. In a wire, tiny charged particles rush past — that’s electric current.',
    sciLabel: 'Current (I)',
    sciFull: 'Electric current I is the rate of flow of charge Q: I = Q ÷ t. Its unit is the ampere (A). 1 A = 1 coulomb per second.',
    misconception: 'Does current get used up as it goes round? No! The same number of charges per second comes back. It’s energy that gets transferred, not charge.',
  },
  {
    id: 'electrons', emoji: '🔻', anim: 'electrons',
    title: 'In metals, current = moving electrons',
    simple: 'Metals are packed with free electrons. When you connect a battery, those electrons drift through the wire.',
    sciLabel: 'Electrons (negatively charged)',
    sciFull: 'In metallic conductors, current is a flow of negatively charged electrons. They drift from the negative terminal to the positive terminal, but conventional current is drawn from + to −.',
    misconception: 'Electrons and conventional current go in opposite directions. Both conventions describe the same physical process.',
  },
  {
    id: 'voltage', emoji: '⚡', anim: 'energy',
    title: 'Voltage is energy per charge',
    simple: 'A battery gives each charge a “push”. A bigger voltage = a bigger push = more energy delivered by every bit of charge.',
    sciLabel: 'Voltage (V) = energy ÷ charge',
    sciFull: 'Voltage (potential difference) is the energy transferred per unit charge: V = E ÷ Q. The volt is a joule per coulomb (1 V = 1 J/C).',
    misconception: 'A voltmeter doesn’t measure current — it measures the push (energy transferred per charge) across a component.',
  },
  {
    id: 'heat', emoji: '🔥', anim: 'heat',
    title: 'Resistors heat up',
    simple: 'When charges bump through a resistor, they lose energy — that energy becomes heat. Kettles and heaters use this on purpose!',
    sciLabel: 'Heating effect',
    sciFull: 'A resistor transfers electrical energy to thermal energy in its surroundings. This is used in heaters, ovens, filament lamps and fuses (which melt when overloaded).',
  },
  {
    id: 'acdc', emoji: '🔁', anim: 'acdc',
    title: 'a.c. vs d.c.',
    simple: 'd.c. = direct current, always flows one way (like a battery). a.c. = alternating current, flows back and forth (like the wall socket).',
    sciLabel: 'Alternating vs direct current',
    sciFull: 'A battery/cell is a direct current (d.c.) source — charge flows one way. UK mains is alternating current (a.c.) at 50 Hz, ~230 V — charge oscillates back and forth.',
    misconception: 'An LED/diode only conducts one way, so on a.c. it “flickers”. At 50 Hz your eyes see steady light, but it isn’t.',
  },
  {
    id: 'parallel', emoji: '🪢', anim: 'parallel',
    title: 'Parallel branches share the SAME voltage',
    simple: 'Two lamps in parallel each feel the full battery push. One can turn off without turning off the other.',
    sciLabel: 'Voltage across parallel components',
    sciFull: 'Components in parallel are connected across the same two points, so they have the same voltage. Current splits between branches and recombines (conservation at a junction).',
  },
  {
    id: 'series', emoji: '🚂', anim: 'series',
    title: 'Series — same current, shared voltage',
    simple: 'In a line (series), the same current goes through every part. The battery voltage is shared between components.',
    sciLabel: 'Series circuits',
    sciFull: 'In series, current is the same everywhere. The supply voltage is shared across components in proportion to their resistance: V_total = V1 + V2. Two series resistors add: R_total = R1 + R2.',
  },
  {
    id: 'resistance', emoji: '📏', anim: 'resistance',
    title: 'More resistance = less current',
    simple: 'Bigger “traffic jam” in the wire means slower flow. Double the resistance, halve the current (if voltage stays the same).',
    sciLabel: 'Ohm’s law region: V = I × R',
    sciFull: 'For a metallic conductor at constant temperature, current is proportional to voltage: V = IR. Non-ohmic components (filament lamps, diodes) have curved V–I graphs.',
    misconception: 'A bigger battery doesn’t always mean a brighter bulb — if the resistance rises (hot filament), the current grows less than you expect.',
  },
];

@Component({
  selector: 'cq-concepts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section>
    <div class="head">
      <h1>📘 Learn the big ideas</h1>
      <p>Short, friendly explanations with animations. Tap any card to dive in.</p>
    </div>

    <div class="grid">
      <button class="card tile" *ngFor="let c of concepts" (click)="open.set(c.id)">
        <div class="emoji">{{ c.emoji }}</div>
        <div class="title">{{ c.title }}</div>
        <div class="sub">{{ c.simple }}</div>
      </button>
    </div>

    <div class="detail card" *ngIf="active() as c">
      <div class="detail-head">
        <h2>{{ c.emoji }} {{ c.title }}</h2>
        <button class="ghost" (click)="open.set(null)">Close</button>
      </div>

      <div class="split">
        <div>
          <div class="coach">
            <span class="bot">🗣️</span>
            <div><strong>In simple words:</strong> {{ c.simple }}</div>
          </div>
          <h3 style="margin-top:.8rem">{{ c.sciLabel }}</h3>
          <p>{{ c.sciFull }}</p>
          <div class="coach warn" *ngIf="c.misconception">
            <span class="bot">🤔</span>
            <div><strong>Watch out:</strong> {{ c.misconception }}</div>
          </div>
        </div>

        <!-- Animations -->
        <div class="anim">
          <svg viewBox="0 0 320 220" class="fig">
            <ng-container [ngSwitch]="c.anim">
              <!-- flow: charges moving along a wire -->
              <g *ngSwitchCase="'flow'">
                <rect x="20" y="90" width="280" height="40" rx="20" fill="#2a3673" stroke="#ffd23f"/>
                <circle *ngFor="let e of six; let i=index" [attr.cx]="30 + ((tick()*2 + i*50) % 260)" cy="110" r="7" fill="#7cf3ff"/>
                <text x="160" y="60" text-anchor="middle" fill="#ffd23f" font-size="14">Charge flow = current</text>
              </g>
              <!-- electrons -->
              <g *ngSwitchCase="'electrons'">
                <rect x="20" y="60" width="280" height="100" fill="#1c2456" stroke="#ffd23f"/>
                <!-- lattice ions -->
                <g>
                  <circle *ngFor="let r of ionsRows" [attr.cx]="r.x" [attr.cy]="r.y" r="8" fill="#ff7f50"/>
                </g>
                <!-- drifting electrons (right-to-left visually, representing − to + drift) -->
                <circle *ngFor="let e of eight; let i=index"
                        [attr.cx]="280 - ((tick()*1.5 + i*34) % 260)"
                        [attr.cy]="80 + (i%3)*25" r="4" fill="#7cf3ff"/>
                <text x="160" y="200" text-anchor="middle" fill="#ffd23f" font-size="12">Electrons drift through the metal lattice</text>
              </g>
              <!-- energy -->
              <g *ngSwitchCase="'energy'">
                <!-- battery -->
                <rect x="20" y="90" width="40" height="40" fill="#ffd23f"/>
                <text x="40" y="115" text-anchor="middle" font-size="12" fill="#2a1a00" font-weight="700">+</text>
                <!-- lamp -->
                <circle cx="270" cy="110" r="30" fill="#fff7cc" [attr.opacity]="0.2 + pulse()"/>
                <circle cx="270" cy="110" r="14" fill="#ffd23f"/>
                <!-- energy packets -->
                <g *ngFor="let i of six; let idx=index">
                  <circle [attr.cx]="70 + ((tick()*2 + idx*40) % 200)" cy="70" r="6" fill="#7cf3ff"/>
                  <text [attr.x]="70 + ((tick()*2 + idx*40) % 200)" y="74" text-anchor="middle" font-size="10" fill="#002233">E</text>
                </g>
                <text x="160" y="190" text-anchor="middle" fill="#ffd23f" font-size="12">Each charge carries energy = voltage × charge</text>
              </g>
              <!-- heat -->
              <g *ngSwitchCase="'heat'">
                <rect x="50" y="90" width="220" height="40" fill="#c07a3e"/>
                <text x="160" y="82" text-anchor="middle" fill="#ffd27a" font-size="12">Resistor</text>
                <!-- squiggles = heat -->
                <g *ngFor="let i of six; let idx=index">
                  <path [attr.d]="'M' + (80 + idx*30) + ',80 q 4 -10 0 -20 q -4 -10 0 -20'"
                        stroke="#ff7f50" stroke-width="2" fill="none"
                        [attr.opacity]="0.3 + ((tick() + idx*20) % 60)/100"/>
                </g>
                <text x="160" y="160" text-anchor="middle" fill="#ffd23f" font-size="12">Electrical energy → thermal energy</text>
              </g>
              <!-- acdc -->
              <g *ngSwitchCase="'acdc'">
                <!-- d.c. line -->
                <text x="20" y="60" fill="#ffd23f" font-size="12">d.c.</text>
                <line x1="20" y1="80" x2="300" y2="80" stroke="#5be38f" stroke-width="3"/>
                <!-- a.c. wave -->
                <text x="20" y="130" fill="#ffd23f" font-size="12">a.c.</text>
                <path [attr.d]="acPath()" stroke="#7cf3ff" stroke-width="3" fill="none"/>
              </g>
              <!-- parallel -->
              <g *ngSwitchCase="'parallel'">
                <rect x="30" y="60" width="260" height="120" fill="none" stroke="#ffd23f"/>
                <line x1="160" y1="60" x2="160" y2="180" stroke="#ffd23f"/>
                <circle cx="95"  cy="120" r="18" fill="#ffd23f" opacity=".7"/>
                <circle cx="225" cy="120" r="18" fill="#ffd23f" opacity=".7"/>
                <text x="160" y="210" text-anchor="middle" fill="#ffd23f" font-size="12">Each branch sees the full supply voltage</text>
              </g>
              <g *ngSwitchCase="'series'">
                <rect x="30" y="90" width="260" height="40" fill="none" stroke="#ffd23f"/>
                <circle cx="90"  cy="110" r="18" fill="#ffd23f" opacity=".7"/>
                <circle cx="160" cy="110" r="18" fill="#ffd23f" opacity=".35"/>
                <circle cx="230" cy="110" r="18" fill="#ffd23f" opacity=".15"/>
                <text x="160" y="160" text-anchor="middle" fill="#ffd23f" font-size="12">Same current; voltage shared between lamps</text>
              </g>
              <g *ngSwitchCase="'resistance'">
                <rect x="30" y="80" width="260" height="40" fill="#2a3673"/>
                <rect x="30" y="80" [attr.width]="260 * resSlider()" height="40" fill="#c07a3e"/>
                <text x="160" y="70" text-anchor="middle" fill="#ffd23f" font-size="12">Resistance → {{ (resSlider()*100).toFixed(0) }}%</text>
                <text x="160" y="150" text-anchor="middle" fill="#ffd23f" font-size="12">Current drops as resistance grows</text>
              </g>
            </ng-container>
          </svg>
          <label *ngIf="c.anim==='resistance'" class="slider-row">
            <span>Try it:</span>
            <input type="range" min="0.1" max="1" step="0.01" [(ngModel)]="resSliderModel">
          </label>
        </div>
      </div>
    </div>
  </section>
  `,
  styles: [`
    .head h1 { margin:.2rem 0; } .head p { color: var(--ink-dim); }
    .grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:.7rem; margin: 1rem 0; }
    .tile { text-align:left; padding:1rem; cursor:pointer; color:var(--ink); background:var(--panel); }
    .tile .emoji { font-size: 1.8rem; }
    .tile .title { font-weight:700; margin-top:.3rem; }
    .tile .sub { color:var(--ink-dim); font-size:.85rem; margin-top:.25rem; }
    .detail { padding:1.1rem 1.2rem; }
    .detail-head { display:flex; justify-content:space-between; align-items:center; }
    .split { display:grid; grid-template-columns: 1.1fr 1fr; gap:1rem; }
    @media (max-width: 800px){ .split { grid-template-columns: 1fr; } }
    .anim { background: #141c46; border-radius: 12px; padding: .5rem; display:flex; flex-direction:column; gap:.4rem; }
    .fig { width: 100%; height: 220px; }
    .slider-row { display:flex; gap:.6rem; align-items:center; color:var(--ink-dim); font-size:.9rem; }
  `],
})
export class ConceptsComponent {
  concepts = CONCEPTS;
  open = signal<string | null>(null);
  active = computed(() => CONCEPTS.find(c => c.id === this.open()) ?? null);

  readonly tick = signal(0);
  readonly six = [0,1,2,3,4,5];
  readonly eight = [0,1,2,3,4,5,6,7];

  ionsRows = (() => {
    const out: {x:number;y:number}[] = [];
    for (let y = 80; y <= 140; y += 20)
      for (let x = 40; x <= 300; x += 30) out.push({x, y});
    return out;
  })();

  resSlider = signal(0.5);
  get resSliderModel(): number { return this.resSlider(); }
  set resSliderModel(v: number) { this.resSlider.set(+v); }

  constructor() {
    setInterval(() => this.tick.update(v => v + 1), 40);
  }

  pulse(): number { return 0.4 + 0.3 * Math.abs(Math.sin(this.tick()/15)); }
  acPath(): string {
    let d = 'M20,130';
    for (let x = 20; x <= 300; x += 4) {
      const y = 130 + 30 * Math.sin((x + this.tick()) / 12);
      d += ` L${x},${y.toFixed(1)}`;
    }
    return d;
  }
}
