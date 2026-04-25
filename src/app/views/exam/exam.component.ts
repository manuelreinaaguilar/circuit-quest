import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameStateService, TopicKey } from '../../services/game-state.service';

type QType = 'mcq' | 'calc' | 'short' | 'match';

interface BaseQ {
  id: string; type: QType; topic: TopicKey; stem: string;
  hint: string; simpler?: SimpleQ;   // simpler follow-up if wrong
  explain: string;
}
interface MCQ   extends BaseQ { type: 'mcq'; options: string[]; correct: number; }
interface Calc  extends BaseQ { type: 'calc'; answer: number; unit: string; tolerance?: number; }
interface Short extends BaseQ { type: 'short'; acceptable: string[]; }
interface Match extends BaseQ { type: 'match'; pairs: { left: string; right: string }[]; }

type Q = MCQ | Calc | Short | Match;

interface SimpleQ { q: string; correct: string; }

const BANK: Q[] = [
  { id:'u1', type:'mcq', topic:'current-charge', stem:'Which unit is the ampere a measure of?',
    options:['Energy','Charge','Current','Voltage'], correct:2,
    hint:'An ampere is a coulomb per second.',
    explain:'Current is measured in amperes (A). 1 A = 1 C/s.' },
  { id:'u2', type:'mcq', topic:'voltage-energy', stem:'The volt is best described as…',
    options:['A joule per coulomb','A coulomb per second','An ohm per ampere','A watt per second'], correct:0,
    hint:'Voltage = energy per charge.',
    explain:'1 V = 1 J/C — a volt tells you how many joules each coulomb delivers.' },
  { id:'c1', type:'calc', topic:'current-charge',
    stem:'A current of 0.4 A flows for 2 minutes. Find the charge Q in coulombs.',
    answer:48, unit:'C', hint:'Convert minutes to seconds first.',
    simpler:{ q:'What is 120 × 0.4?', correct:'48' },
    explain:'t = 120 s, Q = I × t = 0.4 × 120 = 48 C.' },
  { id:'c2', type:'calc', topic:'resistance',
    stem:'A 12 V supply sends current through an 8 Ω resistor. Find I (A).',
    answer:1.5, unit:'A', hint:'I = V / R',
    simpler:{ q:'12 ÷ 8 = ?', correct:'1.5' },
    explain:'I = V / R = 12 / 8 = 1.5 A.' },
  { id:'c3', type:'calc', topic:'power-energy',
    stem:'An iron draws 5 A from a 230 V mains supply. Find the power in W.',
    answer:1150, unit:'W', tolerance:5, hint:'P = I × V',
    simpler:{ q:'5 × 230 = ?', correct:'1150' },
    explain:'P = IV = 5 × 230 = 1150 W (about 1.15 kW).' },
  { id:'c4', type:'calc', topic:'power-energy',
    stem:'A 60 W bulb runs for 300 s. Find energy transferred (J).',
    answer:18000, unit:'J', tolerance:50, hint:'E = P × t',
    simpler:{ q:'60 × 300 = ?', correct:'18000' },
    explain:'E = Pt = 60 × 300 = 18 000 J.' },
  { id:'m1', type:'mcq', topic:'mains-safety',
    stem:'Which fuse is best for a 1.2 kW kettle on a 230 V supply?',
    options:['3 A','5 A','13 A','30 A'], correct:2,
    hint:'Find the normal current with P = IV, then choose the next standard fuse up.',
    explain:'I = 1200/230 ≈ 5.2 A — the right fuse is 13 A.' },
  { id:'s1', type:'short', topic:'components', stem:'Why does an LED only light when wired one way?',
    acceptable:['one way','forward','diode','polarity','direction'],
    hint:'Think of an LED as a one-way valve.',
    explain:'An LED is a diode — it only conducts in the forward direction.' },
  { id:'ac1', type:'mcq', topic:'ac-dc', stem:'Which of these is d.c.?',
    options:['UK mains','A chemical cell','A generator in a power station','A socket outlet'], correct:1,
    hint:'Batteries are d.c.',
    explain:'A chemical cell is d.c. — current flows in one direction.' },
  { id:'p1', type:'mcq', topic:'circuits',
    stem:'Two identical lamps in parallel on a 6 V battery. The voltage across each is…',
    options:['3 V','6 V','12 V','0 V'], correct:1,
    hint:'Parallel components share the same two nodes.',
    explain:'Parallel components always have the same voltage — here 6 V.' },
  { id:'me1', type:'mcq', topic:'meters',
    stem:'How is a voltmeter connected?',
    options:['In series in the main loop','In parallel across the component','Inside the battery','Anywhere on the wire'], correct:1,
    hint:'It reads the potential difference across a component.',
    explain:'Voltmeter in parallel; ammeter in series.' },
  { id:'j1', type:'calc', topic:'circuits',
    stem:'2.0 A enters a junction. One branch carries 0.7 A. Find the current in the other branch (A).',
    answer:1.3, unit:'A', hint:'Currents in = currents out (conservation).',
    simpler:{ q:'2.0 − 0.7 = ?', correct:'1.3' },
    explain:'Conservation of charge: 2.0 − 0.7 = 1.3 A.' },
];

type Stage = 'pick' | 'quiz' | 'summary';

@Component({
  selector: 'cq-exam',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section>
    <div class="head"><h1>📝 Exam Practice</h1>
      <p>Real-style questions with friendly coaching. Pick a topic or try a mixed quiz.</p>
    </div>

    <ng-container [ngSwitch]="stage()">
      <!-- Pick topic -->
      <div *ngSwitchCase="'pick'" class="pick">
        <button class="card tile" (click)="start('all')">🎲 Mixed quiz (10 questions)</button>
        <button class="card tile" *ngFor="let t of topics" (click)="start(t.key)">
          <div class="title">{{ t.label }}</div>
          <div class="sub">{{ countFor(t.key) }} questions</div>
        </button>
      </div>

      <!-- Quiz -->
      <div *ngSwitchCase="'quiz'" class="quiz">
        <div class="progress"><div class="track"><div class="fill" [style.width.%]="progressPct()"></div></div>
          <span class="chip">Question {{ index()+1 }} / {{ queue().length }}</span></div>

        <div class="card question" *ngIf="current() as q">
          <div class="qhead">
            <span class="chip">{{ topicLabel(q.topic) }}</span>
            <span class="chip">{{ typeLabel(q.type) }}</span>
          </div>
          <h2>{{ q.stem }}</h2>

          <!-- MCQ -->
          <div class="options" *ngIf="q.type==='mcq'">
            <button class="ghost" *ngFor="let opt of $any(q).options; let i=index"
                    [class.picked]="picked()===i"
                    (click)="pickMcq(q, i)">{{ opt }}</button>
          </div>
          <!-- CALC -->
          <div class="calc" *ngIf="q.type==='calc'">
            <label>Your answer:
              <input type="number" step="any" [(ngModel)]="numAnswer">
              <span>{{ $any(q).unit }}</span>
            </label>
            <button (click)="submitCalc(q)">Submit</button>
          </div>
          <!-- SHORT -->
          <div class="short" *ngIf="q.type==='short'">
            <textarea rows="2" [(ngModel)]="textAnswer" placeholder="Write a short answer…"></textarea>
            <button (click)="submitShort(q)">Submit</button>
          </div>

          <!-- Feedback -->
          <div *ngIf="lastFeedback() as f" class="coach" [class.good]="f.good" [class.bad]="!f.good">
            <span class="bot">{{ f.good ? '🎉' : '🤖' }}</span>
            <div>
              <div [innerHTML]="f.text"></div>
              <div class="explain" *ngIf="showExplain()">💡 {{ q.explain }}</div>
            </div>
          </div>

          <!-- Hint and simpler sub-question flow -->
          <div class="rescue" *ngIf="rescueState()==='hint' && q.hint">
            <div class="coach warn"><span class="bot">🗝️</span><div>{{ q.hint }}</div></div>
            <button (click)="trySimpler(q)" *ngIf="q.simpler">Give me a simpler version</button>
          </div>
          <div class="rescue simpler" *ngIf="rescueState()==='simpler' && q.simpler">
            <div class="coach"><span class="bot">🤝</span>
              <div><b>Simpler version:</b> {{ q.simpler.q }}</div>
            </div>
            <label>Your answer:
              <input type="text" [(ngModel)]="simplerAnswer">
            </label>
            <button (click)="submitSimpler(q)">Check</button>
          </div>

          <!-- Confidence + advance -->
          <div class="foot-row" *ngIf="lastFeedback()">
            <div class="confidence" *ngIf="!confidenceGiven()">
              <span>How did that feel?</span>
              <button class="ghost" (click)="confidence(q,'guessed')">I guessed</button>
              <button class="ghost" (click)="confidence(q,'sort-of')">Sort of get it</button>
              <button class="ghost" (click)="confidence(q,'teach-it')">I can teach this</button>
            </div>
            <button (click)="next()" class="ok">{{ index() < queue().length - 1 ? 'Next question →' : 'Finish quiz 🏁' }}</button>
          </div>
        </div>
      </div>

      <!-- Summary -->
      <div *ngSwitchCase="'summary'" class="summary card">
        <h2>🏁 Quiz Summary</h2>
        <p>You answered <b>{{ correctCount() }}</b> of <b>{{ queue().length }}</b> correctly on the first try.</p>
        <div class="bars">
          <div class="bar">
            <div class="bar-head"><span>Mastery of this session</span><span>{{ pctCorrect() }}%</span></div>
            <div class="track"><div class="fill good" [style.width.%]="pctCorrect()"></div></div>
          </div>
        </div>
        <div class="coach good">
          <span class="bot">🌟</span>
          <div>{{ masteryMessage() }}</div>
        </div>
        <div class="actions">
          <button (click)="stage.set('pick')">Pick another topic</button>
          <button class="ghost" (click)="start(lastFilter())">Try same topic again</button>
        </div>
      </div>
    </ng-container>
  </section>
  `,
  styles: [`
    .head h1 { margin:.2rem 0; } .head p { color:var(--ink-dim); }
    .pick { display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:.7rem; }
    .tile { text-align:left; padding:1rem; cursor:pointer; color:var(--ink); background: var(--panel); }
    .tile .title { font-weight:700; }
    .tile .sub { color: var(--ink-dim); font-size: .85rem; }
    .quiz .progress { display:flex; gap:.6rem; align-items:center; margin-bottom:.5rem; }
    .track { flex:1; height:10px; background: rgba(255,255,255,.08); border-radius:999px; overflow:hidden; }
    .fill { height:100%; background: var(--accent); transition: width .3s; }
    .fill.good { background: var(--good); }
    .question { padding:1rem 1.2rem; }
    .qhead { display:flex; gap:.35rem; margin-bottom:.3rem; }
    .options { display:grid; gap:.35rem; }
    .options button { text-align:left; }
    .options button.picked { outline: 2px solid var(--accent); }
    .calc, .short { display:flex; gap:.5rem; align-items:flex-end; }
    .calc input { padding:.4rem .5rem; font-size:1rem; border-radius:8px; border:1px solid rgba(255,255,255,.15); background:rgba(0,0,0,.25); color:var(--ink); }
    .short textarea { flex:1; padding:.5rem; background:rgba(0,0,0,.25); color:var(--ink); border:1px solid rgba(255,255,255,.15); border-radius:8px; }
    .explain { margin-top:.3rem; color:#dfffea; }
    .rescue { margin-top:.6rem; display:grid; gap:.4rem; }
    .rescue.simpler { background: rgba(255,210,63,.08); padding:.6rem; border-radius: 10px; }
    .foot-row { display:flex; justify-content:space-between; align-items:center; margin-top:.7rem; gap:.4rem; flex-wrap:wrap; }
    .confidence { display:flex; gap:.3rem; align-items:center; font-size:.85rem; color:var(--ink-dim); flex-wrap:wrap; }
    .summary { padding:1rem 1.2rem; }
    .bars { margin:.6rem 0; }
    .bar-head { display:flex; justify-content: space-between; font-size:.85rem; color:var(--ink-dim); }
    .actions { display:flex; gap:.4rem; flex-wrap:wrap; }
  `],
})
export class ExamComponent {
  private gs = inject(GameStateService);

  topics = [
    { key: 'circuits' as TopicKey, label: 'Series & Parallel' },
    { key: 'current-charge' as TopicKey, label: 'Current & Charge' },
    { key: 'voltage-energy' as TopicKey, label: 'Voltage & Energy' },
    { key: 'resistance' as TopicKey, label: 'Resistance (V = IR)' },
    { key: 'power-energy' as TopicKey, label: 'Power & Energy' },
    { key: 'ac-dc' as TopicKey, label: 'a.c. vs d.c.' },
    { key: 'mains-safety' as TopicKey, label: 'Mains Safety' },
    { key: 'components' as TopicKey, label: 'Components' },
    { key: 'meters' as TopicKey, label: 'Meters' },
  ];

  stage = signal<Stage>('pick');
  lastFilter = signal<string>('all');
  queue = signal<Q[]>([]);
  index = signal<number>(0);
  firstTryCorrect = signal<Set<string>>(new Set());
  picked = signal<number | null>(null);
  numAnswer: number | null = null;
  textAnswer = '';
  simplerAnswer = '';
  lastFeedback = signal<{ good: boolean; text: string } | null>(null);
  rescueState = signal<'none' | 'hint' | 'simpler' | 'retry' | 'done'>('none');
  showExplain = signal(false);
  confidenceGiven = signal(false);

  current = computed<Q | null>(() => this.queue()[this.index()] ?? null);
  progressPct = computed(() => this.queue().length ? Math.round((this.index()) / this.queue().length * 100) : 0);
  correctCount = computed(() => this.firstTryCorrect().size);
  pctCorrect = computed(() => this.queue().length ? Math.round(this.correctCount() / this.queue().length * 100) : 0);

  countFor(k: TopicKey): number { return BANK.filter(q => q.topic === k).length; }
  typeLabel(t: QType): string { return ({ mcq: 'Multiple choice', calc: 'Calculation', short: 'Short answer', match: 'Match-up' } as any)[t]; }
  topicLabel(k: TopicKey): string { return this.topics.find(t => t.key === k)?.label ?? k; }

  start(filter: string): void {
    this.lastFilter.set(filter);
    const pool = filter === 'all' ? BANK.slice() : BANK.filter(q => q.topic === filter);
    // shuffle
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    this.queue.set(pool.slice(0, Math.min(10, pool.length)));
    this.index.set(0);
    this.firstTryCorrect.set(new Set());
    this.resetQuestionState();
    this.stage.set('quiz');
  }

  resetQuestionState(): void {
    this.picked.set(null);
    this.numAnswer = null;
    this.textAnswer = '';
    this.simplerAnswer = '';
    this.lastFeedback.set(null);
    this.rescueState.set('none');
    this.showExplain.set(false);
    this.confidenceGiven.set(false);
  }

  next(): void {
    if (this.index() < this.queue().length - 1) {
      this.index.update(i => i + 1);
      this.resetQuestionState();
    } else {
      this.stage.set('summary');
      if (this.pctCorrect() >= 80) this.gs.awardBadge('🎓 Quiz Ace');
    }
  }

  private outcome(q: Q, good: boolean, firstTry: boolean): void {
    this.gs.recordAttempt(q.topic, good);
    if (good) {
      this.lastFeedback.set({ good: true, text: firstTry
        ? 'Nice — first try!'
        : 'Got there in the end — that’s how learning works.' });
      this.showExplain.set(true);
      if (firstTry) {
        const s = new Set(this.firstTryCorrect()); s.add(q.id); this.firstTryCorrect.set(s);
        this.gs.bumpStreak();
      }
      this.rescueState.set('done');
    } else {
      this.lastFeedback.set({ good: false, text: 'Not quite — tap for a hint, then a simpler version.' });
      this.rescueState.set('hint');
      this.gs.resetStreak();
    }
  }

  pickMcq(q: Q, i: number): void {
    if (q.type !== 'mcq') return;
    this.picked.set(i);
    const good = i === q.correct;
    this.outcome(q, good, this.rescueState() === 'none');
  }

  submitCalc(q: Q): void {
    if (q.type !== 'calc') return;
    if (this.numAnswer == null) return;
    const tol = q.tolerance ?? Math.max(0.05, Math.abs(q.answer) * 0.03);
    const good = Math.abs((this.numAnswer as number) - q.answer) <= tol;
    this.outcome(q, good, this.rescueState() === 'none');
  }

  submitShort(q: Q): void {
    if (q.type !== 'short') return;
    const t = (this.textAnswer || '').toLowerCase();
    const good = q.acceptable.some(s => t.includes(s));
    this.outcome(q, good, this.rescueState() === 'none');
  }

  trySimpler(q: Q): void {
    if (!q.simpler) return;
    this.rescueState.set('simpler');
  }

  submitSimpler(q: Q): void {
    if (!q.simpler) return;
    const good = (this.simplerAnswer || '').trim().toLowerCase() === q.simpler.correct.toLowerCase();
    if (good) {
      this.lastFeedback.set({ good: true, text: 'Well done! Now let’s try the original question again.' });
      // allow student to retry the main question
      this.rescueState.set('retry');
    } else {
      this.lastFeedback.set({ good: false, text: 'Close — try again. The answer is ' + q.simpler.correct + '.' });
    }
  }

  confidence(q: Q, rating: 'guessed' | 'sort-of' | 'teach-it'): void {
    this.gs.recordConfidence(q.topic, rating);
    this.confidenceGiven.set(true);
  }

  masteryMessage(): string {
    const p = this.pctCorrect();
    if (p >= 80) return 'Brilliant mastery — you’re secure on this topic. 🌟';
    if (p >= 50) return 'Solid progress. Review the explanations and try again to push higher.';
    return 'Good effort — revisit the Learn and Missions sections for this topic, then try again.';
  }
}
