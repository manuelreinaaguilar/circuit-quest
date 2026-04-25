import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameStateService, TopicKey } from '../../services/game-state.service';

interface Formula {
  id: string;
  title: string;
  expr: string;                      // pretty
  vars: { sym: string; name: string; unit: string; desc: string }[];
  topic: TopicKey;
  worked: { problem: string; steps: string[]; answer: string };
  /** Build the equation value: given a partial dict of known, find the missing. */
  solve: (known: Record<string, number>, missing: string) => number;
  mistakes: string[];
}

const FORMULAS: Formula[] = [
  {
    id: 'viR', title: 'Voltage, current, resistance', expr: 'V = I × R',
    topic: 'resistance',
    vars: [
      { sym: 'V', name: 'Voltage', unit: 'V (volt)', desc: 'Energy per charge — the “push”.' },
      { sym: 'I', name: 'Current', unit: 'A (ampere)', desc: 'Rate of flow of charge.' },
      { sym: 'R', name: 'Resistance', unit: 'Ω (ohm)', desc: 'How hard the component resists current.' },
    ],
    worked: { problem: 'A 12 V battery pushes current through a 4 Ω resistor. What is I?',
      steps: ['I = V / R', 'I = 12 / 4', 'I = 3 A'], answer: '3 A' },
    solve: (k, m) => m === 'V' ? k['I'] * k['R'] : m === 'I' ? k['V'] / k['R'] : k['V'] / k['I'],
    mistakes: ['Using volts where ohms should go.', 'Mixing up V = IR and P = IV.'],
  },
  {
    id: 'pIV', title: 'Power, current, voltage', expr: 'P = I × V',
    topic: 'power-energy',
    vars: [
      { sym: 'P', name: 'Power', unit: 'W (watt)', desc: 'Energy transferred per second.' },
      { sym: 'I', name: 'Current', unit: 'A', desc: 'Rate of flow of charge.' },
      { sym: 'V', name: 'Voltage', unit: 'V', desc: 'Energy per charge.' },
    ],
    worked: { problem: 'A hairdryer uses 9 A from a 230 V supply. What is its power?',
      steps: ['P = I × V', 'P = 9 × 230', 'P = 2070 W (≈ 2.1 kW)'], answer: '2070 W' },
    solve: (k, m) => m === 'P' ? k['I'] * k['V'] : m === 'I' ? k['P'] / k['V'] : k['P'] / k['I'],
    mistakes: ['Forgetting that 1 kW = 1000 W.', 'Confusing with P = V/R (wrong!).'],
  },
  {
    id: 'eivt', title: 'Energy transferred', expr: 'E = I × V × t',
    topic: 'power-energy',
    vars: [
      { sym: 'E', name: 'Energy', unit: 'J (joule)', desc: 'Total energy delivered.' },
      { sym: 'I', name: 'Current', unit: 'A', desc: 'Rate of flow of charge.' },
      { sym: 'V', name: 'Voltage', unit: 'V', desc: 'Energy per charge.' },
      { sym: 't', name: 'Time', unit: 's (seconds)', desc: 'How long current flows.' },
    ],
    worked: { problem: 'A 3 A current at 12 V flows for 60 s. How much energy?',
      steps: ['E = I × V × t', 'E = 3 × 12 × 60', 'E = 2160 J'], answer: '2160 J' },
    solve: (k, m) => m === 'E' ? k['I'] * k['V'] * k['t']
                   : m === 'I' ? k['E'] / (k['V'] * k['t'])
                   : m === 'V' ? k['E'] / (k['I'] * k['t'])
                   : k['E'] / (k['I'] * k['V']),
    mistakes: ['Using minutes instead of seconds.', 'Forgetting to multiply by t.'],
  },
  {
    id: 'qIt', title: 'Charge, current, time', expr: 'Q = I × t',
    topic: 'current-charge',
    vars: [
      { sym: 'Q', name: 'Charge', unit: 'C (coulomb)', desc: 'Total charge that has flowed.' },
      { sym: 'I', name: 'Current', unit: 'A', desc: 'Rate of flow of charge.' },
      { sym: 't', name: 'Time', unit: 's', desc: 'Duration in seconds.' },
    ],
    worked: { problem: 'A 0.25 A current flows for 120 s. Find Q.',
      steps: ['Q = I × t', 'Q = 0.25 × 120', 'Q = 30 C'], answer: '30 C' },
    solve: (k, m) => m === 'Q' ? k['I'] * k['t'] : m === 'I' ? k['Q'] / k['t'] : k['Q'] / k['I'],
    mistakes: ['Time must be in seconds.', 'Q is a total (in C), not a rate.'],
  },
  {
    id: 'eQV', title: 'Energy, charge, voltage', expr: 'E = Q × V',
    topic: 'voltage-energy',
    vars: [
      { sym: 'E', name: 'Energy', unit: 'J', desc: 'Total energy transferred.' },
      { sym: 'Q', name: 'Charge', unit: 'C', desc: 'Total charge.' },
      { sym: 'V', name: 'Voltage', unit: 'V = J/C', desc: 'Energy per charge.' },
    ],
    worked: { problem: '20 C of charge passes through a 9 V cell. What is E?',
      steps: ['E = Q × V', 'E = 20 × 9', 'E = 180 J'], answer: '180 J' },
    solve: (k, m) => m === 'E' ? k['Q'] * k['V'] : m === 'Q' ? k['E'] / k['V'] : k['E'] / k['Q'],
    mistakes: ['Thinking 1 V = 1 J. It doesn’t — 1 V = 1 J per coulomb.'],
  },
];

@Component({
  selector: 'cq-formula-coach',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section>
    <div class="head"><h1>🧮 Formula Coach</h1>
      <p>Learn the five electricity formulas — what they mean, what each letter is, and how to rearrange them.</p>
    </div>

    <div class="tabs">
      <button *ngFor="let f of formulas" class="ghost"
              [class.active]="active().id===f.id" (click)="pick(f)">
        {{ f.expr }}
      </button>
    </div>

    <div class="grid">
      <div class="card pane">
        <h2>{{ active().title }}</h2>
        <div class="expr">{{ active().expr }}</div>
        <table class="vars">
          <tr *ngFor="let v of active().vars">
            <td class="sym">{{ v.sym }}</td>
            <td>{{ v.name }}</td>
            <td class="unit">{{ v.unit }}</td>
            <td class="desc">{{ v.desc }}</td>
          </tr>
        </table>
        <h3>Worked example</h3>
        <p class="q">{{ active().worked.problem }}</p>
        <ol><li *ngFor="let s of active().worked.steps">{{ s }}</li></ol>
        <p><b>Answer: {{ active().worked.answer }}</b></p>
        <div class="coach warn" *ngIf="active().mistakes.length">
          <span class="bot">🤔</span>
          <div><b>Common mistakes:</b>
            <ul><li *ngFor="let m of active().mistakes">{{ m }}</li></ul>
          </div>
        </div>
      </div>

      <div class="card pane">
        <h3>Your turn</h3>
        <p>Pick which value to find, type the others, and get instant feedback.</p>
        <div class="inputs">
          <div class="choose">
            <span>Find:</span>
            <button *ngFor="let v of active().vars"
                    class="ghost" [class.active]="missing()===v.sym" (click)="setMissing(v.sym)">{{ v.sym }}</button>
          </div>
          <div class="fields">
            <label *ngFor="let v of active().vars" [class.hidden]="missing()===v.sym">
              {{ v.sym }} ({{ v.unit }})
              <input type="number" [(ngModel)]="values[v.sym]" (input)="check()" step="any">
            </label>
          </div>
          <div class="goal">
            Target: <b>{{ missing() }}</b> = ?
          </div>
          <label>Your answer:
            <input type="number" [(ngModel)]="answer" (input)="check()" step="any">
          </label>
          <div class="coach" [class.good]="feedback()?.good" [class.bad]="feedback()?.good===false">
            <span class="bot">{{ feedback()?.good ? '✅' : feedback()?.good===false ? '❌' : '🤖' }}</span>
            <div [innerHTML]="feedback()?.text ?? 'Fill in values above, then try your answer.'"></div>
          </div>
          <div class="actions">
            <button class="ghost" (click)="reveal()">Show me how</button>
            <button (click)="newProblem()">🎲 New problem</button>
          </div>
        </div>
      </div>
    </div>
  </section>
  `,
  styles: [`
    .head h1 { margin:.2rem 0; } .head p { color: var(--ink-dim); }
    .tabs { display:flex; gap:.35rem; flex-wrap:wrap; margin:.6rem 0 .8rem; }
    .tabs button { padding:.4rem .7rem; }
    .tabs button.active { background: rgba(255,210,63,.2); color: var(--accent); outline:2px solid var(--accent); }
    .grid { display:grid; grid-template-columns: 1fr 1fr; gap:.8rem; }
    @media (max-width:900px){ .grid { grid-template-columns: 1fr; } }
    .pane { padding:1rem 1.1rem; }
    .expr { font-family: 'JetBrains Mono', monospace; font-size: 1.6rem; background: rgba(255,210,63,.1); padding:.5rem .8rem; border-radius:10px; display:inline-block; }
    .vars { border-collapse: collapse; margin:.6rem 0; font-size:.9rem; width:100%; }
    .vars td { padding:.25rem .4rem; border-bottom: 1px solid rgba(255,255,255,.08); }
    .sym { font-weight:700; color: var(--accent); width: 2rem; }
    .unit { color: var(--ink-dim); white-space: nowrap; }
    .q { background: rgba(124,243,255,.08); padding:.5rem .7rem; border-radius: 10px; }
    .inputs { display:grid; gap:.6rem; }
    .choose { display:flex; gap:.3rem; align-items:center; flex-wrap:wrap; }
    .choose button { padding:.3rem .55rem; }
    .choose button.active { background: rgba(255,210,63,.2); color:var(--accent); outline:2px solid var(--accent); }
    .fields { display:grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap:.4rem; }
    .fields label { display:flex; flex-direction:column; font-size:.85rem; gap:.2rem; color: var(--ink-dim); }
    .fields label.hidden { display:none; }
    input[type=number] { padding:.4rem .5rem; border-radius: 8px; border: 1px solid rgba(255,255,255,.15); background: rgba(0,0,0,.25); color: var(--ink); font-size:1rem; }
    .goal { color: var(--accent); font-size:.9rem; }
    .actions { display:flex; gap:.4rem; }
  `],
})
export class FormulaCoachComponent {
  private gs = inject(GameStateService);

  formulas = FORMULAS;
  active = signal<Formula>(FORMULAS[0]);
  missing = signal<string>('V');
  values: Record<string, number | null> = {};
  answer: number | null = null;
  feedback = signal<{ good?: boolean; text: string } | null>(null);

  constructor() { this.newProblem(); }

  pick(f: Formula): void {
    this.active.set(f);
    this.missing.set(f.vars[0].sym);
    this.newProblem();
  }
  setMissing(sym: string): void { this.missing.set(sym); this.newProblem(); }

  newProblem(): void {
    this.values = {};
    this.answer = null;
    const vars = this.active().vars.map(v => v.sym).filter(v => v !== this.missing());
    for (const v of vars) {
      this.values[v] = +(Math.random() * 9 + 1).toFixed(1);
    }
    this.feedback.set(null);
  }

  check(): void {
    const known: Record<string, number> = {};
    for (const v of this.active().vars) {
      if (v.sym === this.missing()) continue;
      const n = this.values[v.sym];
      if (n == null || isNaN(n)) { this.feedback.set(null); return; }
      known[v.sym] = +n;
    }
    if (this.answer == null || isNaN(this.answer as number)) { this.feedback.set(null); return; }
    const target = this.active().solve(known, this.missing());
    const tol = Math.max(0.05, Math.abs(target) * 0.03);
    const good = Math.abs((this.answer as number) - target) <= tol;
    this.feedback.set({
      good,
      text: good
        ? `🎉 Correct! ${this.missing()} = <b>${target.toFixed(2)}</b> ${this.unitFor(this.missing())}`
        : `Not quite. Try the rearrangement and recompute. Hint: the correct answer is close to <b>${target.toFixed(2)} ${this.unitFor(this.missing())}</b>.`,
    });
    this.gs.recordAttempt(this.active().topic, good);
  }

  reveal(): void {
    const known: Record<string, number> = {};
    for (const v of this.active().vars) {
      if (v.sym === this.missing()) continue;
      known[v.sym] = +(this.values[v.sym] ?? 0);
    }
    const target = this.active().solve(known, this.missing());
    this.answer = +target.toFixed(2);
    this.feedback.set({ good: true, text: `Here’s the working: ${this.missing()} = ${target.toFixed(2)} ${this.unitFor(this.missing())}. Try the next one yourself!` });
  }

  unitFor(sym: string): string {
    return this.active().vars.find(v => v.sym === sym)?.unit ?? '';
  }
}
