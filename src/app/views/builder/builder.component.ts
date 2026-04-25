import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CircuitEngine, CircuitComponent, ComponentKind, Circuit } from '../../services/circuit-engine';
import { GameStateService } from '../../services/game-state.service';
import { CircuitSlotComponent } from './circuit-slot.component';

interface PaletteItem {
  kind: ComponentKind;
  label: string;
  emoji: string;
  hint: string;
  defaults?: Partial<CircuitComponent>;
}

const PALETTE: PaletteItem[] = [
  { kind: 'wire',      label: 'Wire',         emoji: '➖', hint: 'Connector with near-zero resistance.' },
  { kind: 'switch',    label: 'Switch',       emoji: '🔘', hint: 'Break or complete the circuit.', defaults: { closed: true } },
  { kind: 'resistor',  label: 'Resistor',     emoji: '📏', hint: 'Fixed resistance (try 10 Ω).', defaults: { resistance: 10 } },
  { kind: 'var-resistor', label: 'Variable R', emoji: '🎚️', hint: 'Change the resistance with the slider.', defaults: { resistance: 100, setting: 0.5 } },
  { kind: 'bulb',      label: 'Bulb',         emoji: '💡', hint: 'Filament lamp — gets brighter with more current.', defaults: { resistance: 4, ratedPower: 2 } },
  { kind: 'lamp',      label: 'Lamp',         emoji: '🪔', hint: 'Household-style lamp (filament).', defaults: { resistance: 40, ratedPower: 5 } },
  { kind: 'led',       label: 'LED',          emoji: '🔆', hint: 'Only works one way round.', defaults: { forward: true } },
  { kind: 'diode',     label: 'Diode',        emoji: '▶️', hint: 'One-way valve for current.', defaults: { forward: true } },
  { kind: 'fuse',      label: 'Fuse',         emoji: '🧨', hint: 'Blows if current exceeds rating.', defaults: { fuseRating: 3 } },
  { kind: 'breaker',   label: 'Breaker',      emoji: '🛑', hint: 'Trips if current exceeds rating.', defaults: { fuseRating: 5 } },
  { kind: 'ammeter',   label: 'Ammeter',      emoji: '🅰️', hint: 'Put in series to measure current.' },
  { kind: 'voltmeter', label: 'Voltmeter',    emoji: '🆅', hint: 'Place across a component (parallel).' },
  { kind: 'ldr',       label: 'LDR',          emoji: '🌞', hint: 'Resistance drops in bright light.' },
  { kind: 'thermistor',label: 'Thermistor',   emoji: '🌡️', hint: 'Resistance drops as temperature rises.' },
  { kind: 'heater',    label: 'Heater',       emoji: '🔥', hint: 'Domestic appliance, ~50 Ω.', defaults: { resistance: 50 } },
];

let __nextId = 1;
const mkId = () => `c${__nextId++}`;

@Component({
  selector: 'cq-builder',
  standalone: true,
  imports: [CommonModule, FormsModule, CircuitSlotComponent],
  template: `
  <section class="shell">
    <aside class="palette card">
      <h3>Components</h3>
      <p class="hint">Click a component, then click an empty slot to drop it. Click a placed part to edit or remove.</p>
      <div class="items">
        <button class="item" *ngFor="let p of palette"
                [class.active]="pickedKind()===p.kind"
                (click)="pick(p.kind)">
          <span class="e">{{ p.emoji }}</span>
          <span class="l">{{ p.label }}</span>
        </button>
      </div>

      <h4>Supply</h4>
      <div class="supply">
        <label><input type="radio" name="sup" value="dc" [(ngModel)]="supply"> d.c.</label>
        <label><input type="radio" name="sup" value="ac" [(ngModel)]="supply"> a.c.</label>
      </div>

      <label class="slider-row">
        <span>Source voltage: <b>{{ source().emf }} V</b></span>
        <input type="range" min="1.5" max="24" step="0.5" [ngModel]="source().emf" (ngModelChange)="setEmf($event)">
      </label>

      <h4>Topology</h4>
      <div class="topo">
        <button [class.active]="topology()==='series'" (click)="setTopology('series')">Series</button>
        <button [class.active]="topology()==='parallel'" (click)="setTopology('parallel')">Parallel</button>
      </div>

      <h4>Environment</h4>
      <label class="slider-row">
        <span>☀️ Light: <b>{{ (lightLevel()*100).toFixed(0) }}%</b></span>
        <input type="range" min="0" max="1" step="0.01" [(ngModel)]="lightLevelModel">
      </label>
      <label class="slider-row">
        <span>🌡️ Temperature: <b>{{ tempC() }}°C</b></span>
        <input type="range" min="0" max="100" step="1" [(ngModel)]="tempModel">
      </label>

      <div class="actions">
        <button class="ghost" (click)="clearAll()">🧹 Clear</button>
        <button class="ghost" (click)="loadExample()">📦 Example</button>
      </div>
    </aside>

    <section class="stage card">
      <div class="stage-head">
        <h2>Sandbox — {{ topology() === 'series' ? 'Series circuit' : 'Parallel circuit' }} ({{ supply }})</h2>
        <div class="readouts">
          <span class="chip good">I = {{ fmt(result().totalCurrent) }} A</span>
          <span class="chip">V<sub>supply</sub> = {{ result().supplyVoltage | number:'1.1-1' }} V</span>
          <span class="chip" [class.good]="result().valid" [class.bad]="!result().valid">
            {{ result().valid ? '⚡ Current flowing' : '⛔ No current' }}
          </span>
        </div>
      </div>

      <!-- Diagram -->
      <svg class="diagram" viewBox="0 0 900 360" role="img" aria-label="Circuit diagram">
        <defs>
          <linearGradient id="wireG" x1="0" x2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#ffd23f"/></linearGradient>
        </defs>

        <!-- Source on the left -->
        <g (click)="editSource()" style="cursor:pointer">
          <rect x="40" y="150" width="70" height="60" rx="10" fill="#1b2454" stroke="#ffd23f"/>
          <text x="75" y="145" text-anchor="middle" fill="#ffd23f" font-size="14" font-weight="700">
            {{ supply === 'ac' ? '~ a.c.' : '⎓ d.c.' }}
          </text>
          <text x="75" y="186" text-anchor="middle" fill="#fff" font-size="18" font-weight="700">{{ source().emf }}V</text>
          <!-- AC wave indicator -->
          <path *ngIf="supply==='ac'" d="M50,205 Q60,195 70,205 T90,205 T110,205" stroke="#7cf3ff" stroke-width="2" fill="none"/>
          <!-- DC lines -->
          <g *ngIf="supply==='dc'">
            <line x1="52" y1="205" x2="62" y2="205" stroke="#7cf3ff" stroke-width="2"/>
            <line x1="68" y1="205" x2="70" y2="205" stroke="#7cf3ff" stroke-width="2"/>
            <line x1="76" y1="205" x2="86" y2="205" stroke="#7cf3ff" stroke-width="2"/>
            <line x1="92" y1="205" x2="94" y2="205" stroke="#7cf3ff" stroke-width="2"/>
          </g>
        </g>

        <!-- SERIES layout: single loop with up to 4 slots -->
        <ng-container *ngIf="topology()==='series'">
          <!-- top wire -->
          <path d="M110,160 H790" stroke="url(#wireG)" stroke-width="4" fill="none"
                [class.flowing]="result().valid"/>
          <!-- right wire -->
          <path d="M790,160 V260" stroke="url(#wireG)" stroke-width="4" fill="none"
                [class.flowing]="result().valid"/>
          <!-- bottom wire -->
          <path d="M790,260 H110" stroke="url(#wireG)" stroke-width="4" fill="none"
                [class.flowing]="result().valid"/>
          <!-- left wire -->
          <path d="M110,260 V210" stroke="url(#wireG)" stroke-width="4" fill="none"
                [class.flowing]="result().valid"/>
          <path d="M110,150 V160" stroke="url(#wireG)" stroke-width="4" fill="none"
                [class.flowing]="result().valid"/>

          <!-- 4 slots along the top -->
          <g *ngFor="let slot of mainline(); let i = index; trackBy: trackId"
             cqSlot [comp]="slot" [idx]="i" [r]="byId(slot.id)"
             [attr.transform]="'translate(' + seriesSlotX(i) + ',130)'"
             (click)="onSlotClick('main', i)"
             style="cursor:pointer">
          </g>
        </ng-container>

        <!-- PARALLEL layout: 2 branches between two nodes -->
        <ng-container *ngIf="topology()==='parallel'">
          <!-- entry wire to junction -->
          <path d="M110,180 H250" stroke="url(#wireG)" stroke-width="4" fill="none" [class.flowing]="result().valid"/>
          <!-- branch top -->
          <path d="M250,180 V90 H650 V180" stroke="url(#wireG)" stroke-width="4" fill="none" [class.flowing]="result().valid"/>
          <!-- branch bottom -->
          <path d="M250,180 V270 H650 V180" stroke="url(#wireG)" stroke-width="4" fill="none" [class.flowing]="result().valid"/>
          <!-- exit wire -->
          <path d="M650,180 H790 V260 H110 V210" stroke="url(#wireG)" stroke-width="4" fill="none" [class.flowing]="result().valid"/>

          <!-- branch 1 slots (top) -->
          <g *ngFor="let slot of branches()[0].components; let i = index; trackBy: trackId"
             cqSlot [comp]="slot" [idx]="i" [r]="byId(slot.id)"
             [attr.transform]="'translate(' + parallelSlotX(i) + ',60)'"
             (click)="onSlotClick('b0', i)"
             style="cursor:pointer">
          </g>
          <!-- branch 2 slots (bottom) -->
          <g *ngFor="let slot of branches()[1].components; let i = index; trackBy: trackId"
             cqSlot [comp]="slot" [idx]="i" [r]="byId(slot.id)"
             [attr.transform]="'translate(' + parallelSlotX(i) + ',240)'"
             (click)="onSlotClick('b1', i)"
             style="cursor:pointer">
          </g>
          <!-- junction dots -->
          <circle cx="250" cy="180" r="4" fill="#ffd23f"/>
          <circle cx="650" cy="180" r="4" fill="#ffd23f"/>
        </ng-container>
      </svg>

      <!-- Coach panel -->
      <div class="coach-wrap">
        <div *ngIf="result().reasons.length" class="coach warn">
          <span class="bot">🤖</span>
          <div>
            <strong>Coach:</strong>
            <ul><li *ngFor="let r of result().reasons">{{ r }}</li></ul>
          </div>
        </div>
        <div *ngIf="result().valid && !result().reasons.length" class="coach good">
          <span class="bot">🎉</span>
          <div>
            <strong>Nice work!</strong>
            Current is flowing. Total current I = <b>{{ fmt(result().totalCurrent) }} A</b>.
            Try swapping a resistor for a variable one — watch how the current changes.
          </div>
        </div>
        <div *ngIf="result().warnings.length" class="coach">
          <span class="bot">💡</span>
          <div>
            <strong>Notes:</strong>
            <ul><li *ngFor="let w of result().warnings">{{ w }}</li></ul>
          </div>
        </div>
      </div>

      <!-- Edit panel -->
      <div class="edit" *ngIf="selected() as s">
        <h3>Edit: {{ s.comp.kind }}</h3>
        <p class="hint">{{ hintFor(s.comp.kind) }}</p>

        <ng-container *ngIf="hasField(s.comp, 'resistance')">
          <label>Resistance: <b>{{ s.comp.resistance }} Ω</b>
            <input type="range" min="1" max="1000" step="1" [(ngModel)]="s.comp.resistance" (ngModelChange)="bump()">
          </label>
        </ng-container>
        <ng-container *ngIf="s.comp.kind==='var-resistor'">
          <label>Setting: <b>{{ ((s.comp.setting ?? 0)*100).toFixed(0) }}%</b>
            <input type="range" min="0" max="1" step="0.01" [(ngModel)]="s.comp.setting" (ngModelChange)="bump()">
          </label>
        </ng-container>
        <ng-container *ngIf="s.comp.kind==='switch'">
          <label><input type="checkbox" [(ngModel)]="s.comp.closed" (ngModelChange)="bump()"> Closed?</label>
        </ng-container>
        <ng-container *ngIf="s.comp.kind==='fuse' || s.comp.kind==='breaker'">
          <label>Rating: <b>{{ s.comp.fuseRating }} A</b>
            <input type="range" min="0.5" max="13" step="0.5" [(ngModel)]="s.comp.fuseRating" (ngModelChange)="bump()">
          </label>
          <button class="ghost" *ngIf="s.comp.blown || s.comp.tripped" (click)="reset(s.comp)">Reset</button>
        </ng-container>
        <ng-container *ngIf="s.comp.kind==='led' || s.comp.kind==='diode'">
          <label><input type="checkbox" [(ngModel)]="s.comp.forward" (ngModelChange)="bump()"> Forward direction (▶)</label>
        </ng-container>

        <div class="readings">
          <span class="chip">I = {{ fmt(byId(s.comp.id).current) }} A</span>
          <span class="chip">V = {{ byId(s.comp.id).voltage | number:'1.2-2' }} V</span>
          <span class="chip">P = {{ byId(s.comp.id).power  | number:'1.2-2' }} W</span>
        </div>
        <div class="actions">
          <button class="danger" (click)="removeSelected()">🗑️ Remove</button>
          <button class="ghost" (click)="deselect()">Close</button>
        </div>
      </div>

      <!-- House wiring mini-board -->
      <details class="house card">
        <summary><h3 style="display:inline">🏠 Domestic wiring mini-board</h3></summary>
        <p class="hint">A safe household circuit uses insulation, a fuse (or breaker) in the <b>live</b> wire, and an <b>earth</b> wire on metal cases. Toggle protections to see the effect.</p>
        <div class="house-grid">
          <label><input type="checkbox" [(ngModel)]="hasInsulation"> Insulation</label>
          <label><input type="checkbox" [(ngModel)]="hasEarth"> Earth wire</label>
          <label><input type="checkbox" [(ngModel)]="hasFuse"> Fuse/breaker on live</label>
          <label><input type="checkbox" [(ngModel)]="doubleInsulated"> Double insulated (symbol ▢▢)</label>
        </div>
        <div class="coach" [class.bad]="!safeDomestic()" [class.good]="safeDomestic()">
          <span class="bot">{{ safeDomestic() ? '✅' : '⚠️' }}</span>
          <div>{{ domesticVerdict() }}</div>
        </div>
      </details>
    </section>
  </section>
  `,
  styles: [`
    .shell { display: grid; grid-template-columns: 320px 1fr; gap: 1rem; }
    @media (max-width: 1000px){ .shell { grid-template-columns: 1fr; } }
    .palette { padding: 1rem; position: sticky; top: 80px; align-self: flex-start; max-height: calc(100vh - 100px); overflow:auto; }
    .palette h3, .palette h4 { margin: .4rem 0 .4rem; }
    .palette .hint { color: var(--ink-dim); font-size: .8rem; margin: 0 0 .5rem; }
    .items { display: grid; grid-template-columns: repeat(3, 1fr); gap: .35rem; }
    .item {
      display:flex; flex-direction:column; align-items:center; gap:.2rem;
      padding:.5rem .3rem; border-radius: 10px;
      background: rgba(255,255,255,.06); color: var(--ink);
      box-shadow: none; cursor:pointer;
    }
    .item .e { font-size: 1.3rem; }
    .item .l { font-size:.75rem; color: var(--ink-dim); }
    .item.active { background: rgba(255,210,63,.2); color: var(--accent); outline: 2px solid var(--accent); }
    .slider-row { display:flex; flex-direction:column; gap:.25rem; font-size:.85rem; margin-top:.3rem; }
    .supply, .topo { display:flex; gap:.5rem; }
    .topo button { padding:.3rem .6rem; font-size:.85rem; }
    .topo button.active { outline: 2px solid var(--accent); }
    .actions { display:flex; gap:.3rem; margin-top:.6rem; flex-wrap:wrap; }
    .stage { padding: 1rem 1.2rem; }
    .stage-head { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:.4rem; margin-bottom:.5rem; }
    .readouts { display:flex; gap:.35rem; flex-wrap:wrap; }
    .diagram { width: 100%; background:
      repeating-linear-gradient(0deg, rgba(255,255,255,.03) 0 1px, transparent 1px 22px),
      repeating-linear-gradient(90deg, rgba(255,255,255,.03) 0 1px, transparent 1px 22px),
      #141c46;
      border-radius: 12px; margin-top:.5rem; }
    .coach-wrap { display:grid; gap:.4rem; margin-top:.7rem; }
    .edit { margin-top: .8rem; padding: .8rem 1rem; background: rgba(255,255,255,.05); border-radius: 12px; display: grid; gap:.4rem; }
    .edit label { display:flex; flex-direction:column; gap:.2rem; font-size:.9rem; }
    .readings { display:flex; gap:.35rem; flex-wrap: wrap; }
    .house { margin-top: 1rem; padding: .8rem 1rem; }
    .house-grid { display:grid; grid-template-columns: repeat(2, 1fr); gap:.3rem; margin:.5rem 0; }
  `],
})
export class BuilderComponent {
  private gs = inject(GameStateService);

  readonly palette = PALETTE;
  readonly pickedKind = signal<ComponentKind | null>(null);
  readonly topology = signal<'series' | 'parallel'>('series');
  supply: 'ac' | 'dc' = 'dc';

  readonly source = signal<CircuitComponent>({ id: 'SRC', kind: 'battery', emf: 6 });

  readonly mainline = signal<CircuitComponent[]>([this.emptyWire(), this.emptyWire(), this.emptyWire(), this.emptyWire()]);
  readonly branches = signal<{ components: CircuitComponent[] }[]>([
    { components: [this.emptyWire(), this.emptyWire()] },
    { components: [this.emptyWire(), this.emptyWire()] },
  ]);

  // environment
  readonly lightLevel = signal<number>(0.6);
  readonly tempC = signal<number>(22);
  get lightLevelModel(): number { return this.lightLevel(); }
  set lightLevelModel(v: number) { this.lightLevel.set(+v); }
  get tempModel(): number { return this.tempC(); }
  set tempModel(v: number) { this.tempC.set(+v); }

  // domestic wiring
  hasInsulation = true;
  hasEarth = true;
  hasFuse = true;
  doubleInsulated = false;

  readonly selected = signal<{ area: string; idx: number; comp: CircuitComponent } | null>(null);

  readonly result = computed(() => {
    const circuit: Circuit = {
      topology: this.topology(),
      supply: this.supply,
      source: this.source(),
      mainline: this.topology() === 'series'
        ? this.mainline()
        : this.mainline().slice(0, 0), // parallel: no mainline slots in this layout
      branches: this.topology() === 'series'
        ? [{ components: [] }]
        : this.branches(),
      lightLevel: this.lightLevel(),
      temperatureC: this.tempC(),
    };
    return CircuitEngine.solve(circuit);
  });

  safeDomestic = computed(() => this.hasInsulation && this.hasFuse && (this.hasEarth || this.doubleInsulated));
  domesticVerdict = computed(() => {
    if (this.safeDomestic()) return 'This is a safe setup: insulation stops accidental contact, a fuse/breaker cuts the live wire in a fault, and either an earth wire or double insulation protects metal cases.';
    const missing: string[] = [];
    if (!this.hasInsulation) missing.push('insulation');
    if (!this.hasFuse) missing.push('fuse/breaker on the live wire');
    if (!this.hasEarth && !this.doubleInsulated) missing.push('earth wire OR double insulation');
    return `Missing: ${missing.join(', ')}. A fault could leave metal parts live and give a dangerous shock.`;
  });

  pick(k: ComponentKind): void { this.pickedKind.set(this.pickedKind() === k ? null : k); }

  onSlotClick(area: 'main' | 'b0' | 'b1', idx: number): void {
    const k = this.pickedKind();
    const list = this.listFor(area);
    const current = list[idx];
    if (k) {
      const pal = PALETTE.find(p => p.kind === k)!;
      const comp: CircuitComponent = { id: mkId(), kind: k, ...(pal.defaults ?? {}) };
      list[idx] = comp;
      this.writeList(area, list);
      this.pickedKind.set(null);
      this.selected.set({ area, idx, comp });
    } else if (current.kind !== 'wire') {
      this.selected.set({ area, idx, comp: current });
    } else {
      this.selected.set(null);
    }
  }

  removeSelected(): void {
    const s = this.selected(); if (!s) return;
    const list = this.listFor(s.area as any);
    list[s.idx] = this.emptyWire();
    this.writeList(s.area as any, list);
    this.selected.set(null);
  }
  reset(c: CircuitComponent): void { c.blown = false; c.tripped = false; this.bump(); }
  deselect(): void { this.selected.set(null); }
  bump(): void {
    // force recompute by replacing signals
    this.mainline.set([...this.mainline()]);
    this.branches.set(this.branches().map(b => ({ components: [...b.components] })));
  }

  setEmf(v: number): void { this.source.set({ ...this.source(), emf: +v }); }
  setTopology(t: 'series' | 'parallel'): void { this.topology.set(t); this.selected.set(null); }

  clearAll(): void {
    this.mainline.set([this.emptyWire(), this.emptyWire(), this.emptyWire(), this.emptyWire()]);
    this.branches.set([
      { components: [this.emptyWire(), this.emptyWire()] },
      { components: [this.emptyWire(), this.emptyWire()] },
    ]);
    this.selected.set(null);
  }

  loadExample(): void {
    // series: switch, bulb, ammeter, resistor
    this.topology.set('series');
    this.mainline.set([
      { id: mkId(), kind: 'switch', closed: true },
      { id: mkId(), kind: 'bulb', resistance: 4, ratedPower: 2 },
      { id: mkId(), kind: 'ammeter' },
      { id: mkId(), kind: 'resistor', resistance: 6 },
    ]);
    this.source.set({ id: 'SRC', kind: 'battery', emf: 6 });
  }

  listFor(area: 'main' | 'b0' | 'b1'): CircuitComponent[] {
    if (area === 'main') return [...this.mainline()];
    return [...this.branches()[area === 'b0' ? 0 : 1].components];
  }
  writeList(area: 'main' | 'b0' | 'b1', list: CircuitComponent[]): void {
    if (area === 'main') this.mainline.set(list);
    else {
      const b = this.branches().map((x, i) => ({ components: [...x.components] }));
      b[area === 'b0' ? 0 : 1].components = list;
      this.branches.set(b);
    }
  }
  emptyWire(): CircuitComponent { return { id: mkId(), kind: 'wire' }; }

  editSource(): void {
    const v = prompt('Source EMF (V)?', String(this.source().emf ?? 6));
    if (v == null) return;
    const n = parseFloat(v); if (!isFinite(n) || n <= 0) return;
    this.setEmf(n);
  }

  hintFor(k: ComponentKind): string { return PALETTE.find(p => p.kind === k)?.hint ?? ''; }
  hasField(c: CircuitComponent, f: keyof CircuitComponent): boolean {
    return ['resistor','heater','lamp','bulb'].includes(c.kind) && f === 'resistance';
  }
  fmt(v: number): string { return v < 0.01 ? v.toExponential(2) : v.toFixed(3); }
  byId(id: string) { return this.result().perComponent[id] ?? { id, current: 0, voltage: 0, power: 0 }; }
  trackId(_: number, c: CircuitComponent) { return c.id; }

  seriesSlotX(i: number): number { return 200 + i * 160; }  // 200, 360, 520, 680
  parallelSlotX(i: number): number { return 330 + i * 160; } // 330, 490
}
